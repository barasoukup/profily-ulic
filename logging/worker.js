// Cloudflare Worker for Profily ulic: takes the events the page sends (app/public/log.js) and keeps them
// in a D1 database (logging/schema.sql). The page sends them with navigator.sendBeacon as text, so the
// browser needs no preflight and the click never waits for it.
//   POST /log      one event as JSON, from the allowed origins only; answers 204
//   GET  /export   all events as CSV (or ?since=2026-11-01), with the header "Authorization: Bearer <EXPORT_TOKEN>"
//   POST /contact  a message from the About dialog (app/public/about.js), kept in the table contacts; answers 204
// Setup: logging/README.md.
import { eventNow } from "./events.js";

// The kinds of events (English since 29. 11. 2026). A page of before (still open in a browser, or cached) sends the Czech
// names (rez, upravy, hlaseni …): they are taken and stored under the new ones (app/public/legacy-ids.js), so the table
// holds one name for each kind from the deploy on; the rows of before keep their old names (edits.mjs and reports.mjs read both).
const KINDS = new Set(["cut", "export", "save", "share", "proposal", "compare", "correction", "search", "edits", "report", "no_street"]);
// Whether the kerb model read the cut, or why not (app/cut-core.js kerbModelOf).
const KERB_MODEL = new Set(["used", "ran", "late", "no_image", "failed", "no_ortho", "off"]);
// An edit record carries two short profiles (log.js shortProfile), a report a visitor's text and the profile.
const MAX_BODY = 16384;
// Per address, a few events a second at most (one isolate's memory: a guard against a loop, not a wall).
const hits = new Map();
const tooMany = (ip) => {
  const now = Date.now(), h = (hits.get(ip) || []).filter((t) => now - t < 10000);
  h.push(now);
  hits.set(ip, h);
  if (hits.size > 5000) hits.clear();
  return h.length > 30;
};
// Stored whole or not at all (a cut-off JSON could not be read back).
const profileText = (p) => { const s = JSON.stringify(p); return s.length <= 15000 ? s : null; };
const num = (v, lo, hi) => (typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi ? v : null);
// A report's profile kept within bounds whatever the page sent: the text 1 000 characters, ten short categories.
const reportOf = (p) => ({ ...p, text: str(p.text, 1000), topics: Array.isArray(p.topics) ? p.topics.slice(0, 10).map((c) => str(c, 30)).filter(Boolean) : [] });
const str = (v, n) => (typeof v === "string" && v ? v.slice(0, n) : null);

// A message to Bára from the About dialog (Bára 24. 11. 2026): the text (required, at most CONTACT_MAX characters), an
// e-mail for a reply and the link of the cut (both optional), the page's language and the cut's state. A hidden field
// only a robot fills: answered 204, nothing kept. The rate limit (the review of 24. 11. 2026): the table contact_rate
// counts one row an hour per address (IPv6 per /64, a network has 2^64 addresses) by a SHA-256 of the hour, the address
// and the secret RATE_SALT; without the salt the Worker refuses messages (503) rather than keep hashes anyone could
// reverse. Each count is one INSERT … ON CONFLICT DO UPDATE … RETURNING, so parallel requests cannot all read zero:
// at most CONTACT_PER_HOUR messages an hour are kept from one address, and nothing caps the others (no switch that turns
// the form off for everyone). The e-mail is capped lower: the first MAIL_PER_HOUR of an address and MAIL_ALL_HOUR from
// everyone (the row "mail|<hour>"); the messages beyond are only kept in D1. The rows of past hours are deleted by the
// hourly cron trigger (wrangler.toml, scheduled below) and at each message. With the send_email binding MAIL and the
// variables CONTACT_FROM and CONTACT_TO (logging/README.md: the addresses only in the Worker's settings, never here)
// the message also comes as an e-mail; a failed e-mail leaves the message kept.
export const CONTACT_MAX = 3000, CONTACT_PER_HOUR = 5, MAIL_PER_HOUR = 2, MAIL_ALL_HOUR = 10;
const EMAIL = /^[^\s@<>()",;:]{1,64}@[A-Za-z0-9.-]{1,190}\.[A-Za-z]{2,24}$/;
// The cut's link: our own page (a path and the switches of its query, ?lang=sk&vilnius=1) with only the position after
// #rez= (the review: anything after an allowed start passed, a script or a CR/LF too).
const CUT_PATH = /^\/[A-Za-z0-9._~\/-]{0,200}(\?[A-Za-z0-9._~=&%-]{0,200})?#(?:cut|rez)=[0-9.,-]{1,120}$/;
const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
const b64 = (s) => { let bin = ""; for (const b of new TextEncoder().encode(s)) bin += String.fromCharCode(b); return btoa(bin); };
// The address as it is counted: IPv4 whole, IPv6 its first 64 bits (expanded, so "2001:db8::1" and "2001:db8:0:0::2" are one).
export function rateAddress(ip) {
  if (!ip || !ip.includes(":")) return ip || "?";
  if (ip.includes(".")) return ip.slice(ip.lastIndexOf(":") + 1); // ::ffff:1.2.3.4 is IPv4
  const [head, tail = ""] = ip.toLowerCase().split("%")[0].split("::");
  const a = head ? head.split(":") : [], b = ip.includes("::") ? (tail ? tail.split(":") : []) : [];
  const groups = ip.includes("::") ? [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill("0"), ...b] : a;
  return groups.slice(0, 4).map((g) => (parseInt(g, 16) || 0).toString(16)).join(":") + "::/64";
}
export const cutOf = (cut, origins) => {
  if (typeof cut !== "string" || cut.length > 400) return null;
  const o = origins.find((x) => cut.startsWith(x + "/"));
  return o && CUT_PATH.test(cut.slice(o.length)) ? cut : null;
};
const count = async (env, k, hour) => (await env.DB.prepare("INSERT INTO contact_rate (k, hour, n) VALUES (?, ?, 1) ON CONFLICT(k) DO UPDATE SET n = n + 1 RETURNING n").bind(k, hour).first())?.n ?? Infinity;
const sweep = (env, hour) => env.DB.prepare("DELETE FROM contact_rate WHERE hour < ?").bind(hour).run();
async function mailContact(env, m) {
  if (!env.MAIL || !env.CONTACT_FROM || !env.CONTACT_TO) return;
  const body = [m.message, "", m.email ? `E-mail: ${m.email}` : "E-mail: –", m.cut ? `Řez: ${m.cut}` : null, m.lang ? `Jazyk: ${m.lang}` : null, m.country ? `Stát: ${m.country}` : null].filter((x) => x !== null).join("\n");
  const raw = [`From: Profily ulic <${env.CONTACT_FROM}>`, `To: ${env.CONTACT_TO}`, m.email ? `Reply-To: ${m.email}` : null,
    `Subject: =?UTF-8?B?${b64("Profily ulic: zpráva")}?=`, `Message-ID: <${crypto.randomUUID()}@${env.CONTACT_FROM.split("@")[1]}>`,
    `Date: ${new Date().toUTCString()}`, "MIME-Version: 1.0", "Content-Type: text/plain; charset=utf-8", "Content-Transfer-Encoding: base64", "",
    b64(body).replace(/.{76}/g, "$&\r\n")].filter((x) => x !== null).join("\r\n");
  try {
    const { EmailMessage } = await import("cloudflare:email");
    await env.MAIL.send(new EmailMessage(env.CONTACT_FROM, env.CONTACT_TO, raw));
  } catch (err) { console.warn("contact e-mail", String(err?.message || err)); }
}
async function contact(req, env, cors, origins) {
  const text = await req.text();
  if (text.length > CONTACT_MAX * 3 + 4000) return new Response("size", { status: 413, headers: cors });
  let e;
  try { e = JSON.parse(text); } catch { return new Response("json", { status: 400, headers: cors }); }
  if (!e || typeof e !== "object" || Array.isArray(e)) return new Response("json", { status: 400, headers: cors });
  // The robots' field: thanked, not kept.
  if (e.website) return new Response(null, { status: 204, headers: cors });
  const message = typeof e.message === "string" ? e.message.trim() : "";
  if (!message) return new Response("message", { status: 400, headers: cors });
  if (message.length > CONTACT_MAX) return new Response("size", { status: 413, headers: cors });
  const email = typeof e.email === "string" && e.email.trim() ? e.email.trim() : null;
  if (email && !EMAIL.test(email)) return new Response("email", { status: 400, headers: cors });
  const cut = cutOf(e.cut, origins);
  if (!env.RATE_SALT) return new Response("not configured", { status: 503, headers: cors });
  const hour = new Date().toISOString().slice(0, 13);
  const n = await count(env, await sha(`${hour}|${rateAddress(req.headers.get("CF-Connecting-IP"))}|${env.RATE_SALT}`), hour);
  if (n > CONTACT_PER_HOUR) return new Response(null, { status: 429, headers: cors });
  const m = { message, email, cut, lang: typeof e.lang === "string" && /^[a-z]{2}$/.test(e.lang) ? e.lang : null, country: typeof e.country === "string" && /^[A-Z]{2}$/.test(e.country) ? e.country : null };
  await env.DB.prepare("INSERT INTO contacts (message, email, cut, lang, country) VALUES (?, ?, ?, ?, ?)").bind(m.message, m.email, m.cut, m.lang, m.country).run();
  if (n <= MAIL_PER_HOUR && (await count(env, `mail|${hour}`, hour)) <= MAIL_ALL_HOUR) await mailContact(env, m);
  await sweep(env, hour);
  return new Response(null, { status: 204, headers: cors });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const origin = req.headers.get("Origin") || "";
    const origins = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
    const allowed = origins.includes(origin);
    const cors = allowed ? { "Access-Control-Allow-Origin": origin, Vary: "Origin" } : {};
    if (req.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: { ...cors, "Access-Control-Allow-Methods": "POST", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400" } });
    }
    if (req.method === "POST" && url.pathname === "/log") {
      if (!allowed) return new Response("origin", { status: 403 });
      if (tooMany(req.headers.get("CF-Connecting-IP") || "?")) return new Response(null, { status: 429, headers: cors });
      const text = await req.text();
      if (text.length > MAX_BODY) return new Response("size", { status: 413, headers: cors });
      let e;
      try { e = JSON.parse(text); } catch { return new Response("json", { status: 400, headers: cors }); }
      if (!e || typeof e !== "object" || Array.isArray(e)) return new Response("kind", { status: 400, headers: cors });
      eventNow(e);
      if (!KINDS.has(e.kind)) return new Response("kind", { status: 400, headers: cors });
      // The state of the cut (ISO 3166-1, step 4b of docs/architecture-countries.md) next to its city.
      const values = [
        e.kind, str(e.detail, 20), str(e.city, 30), str(e.street, 120), str(e.highway, 40),
        Number.isSafeInteger(e.wayId) ? e.wayId : null,
        // Any valid position: boxes of the app's states went out of date with every new state and dropped the rest
        // (the review of 23. 11. 2026; Washington DC 25. 11. 2026).
        num(e.lat, -90, 90), num(e.lon, -180, 180), num(e.bearing, -360, 360),
        num(e.reachLeft, 0, 100), num(e.reachRight, 0, 100), str(e.session, 40),
        e.profile && typeof e.profile === "object" && (e.kind === "edits" || e.kind === "report") ? profileText(e.kind === "report" ? reportOf(e.profile) : e.profile) : null,
      ];
      const country = typeof e.country === "string" && /^[A-Z]{2}$/.test(e.country) ? e.country : null;
      const COLS = "kind, detail, city, street, highway, way_id, lat, lon, bearing, reach_left, reach_right, session, profile";
      // The columns added later, each only when the page sent it (lang, kerb_model: Bára 17. 12. 2026).
      const more = [["country", country]];
      if (typeof e.lang === "string" && /^[a-z]{2}$/.test(e.lang)) more.push(["lang", e.lang]);
      if (KERB_MODEL.has(e.kerbModel)) more.push(["kerb_model", e.kerbModel]);
      for (;;) {
        try {
          await env.DB.prepare(`INSERT INTO events (${[COLS, ...more.map(([c]) => c)].join(", ")}) VALUES (${[...values, ...more].map(() => "?").join(", ")})`).bind(...values, ...more.map(([, v]) => v)).run();
          break;
        } catch (err) {
          // A database without the column yet (README: ALTER TABLE … ADD COLUMN): the row without it.
          const missing = /no column named (\w+)/.exec(String(err?.message))?.[1], at = more.findIndex(([c]) => c === missing);
          if (at < 0) throw err;
          more.splice(at, 1);
        }
      }
      return new Response(null, { status: 204, headers: cors });
    }
    if (req.method === "POST" && url.pathname === "/contact") {
      if (!allowed) return new Response("origin", { status: 403 });
      return contact(req, env, cors, origins);
    }
    if (req.method === "GET" && url.pathname === "/export") {
      if (!env.EXPORT_TOKEN || req.headers.get("Authorization") !== `Bearer ${env.EXPORT_TOKEN}`) return new Response("token", { status: 401 });
      const since = url.searchParams.get("since") || "0000";
      const { results } = await env.DB.prepare("SELECT * FROM events WHERE ts >= ? ORDER BY id").bind(since).all();
      const cols = ["id", "ts", "kind", "detail", "city", "country", "street", "highway", "way_id", "lat", "lon", "bearing", "reach_left", "reach_right", "session", "profile", "lang", "kerb_model"];
      const cell = (v) => (v === null || v === undefined ? "" : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
      const csv = [cols.join(","), ...results.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\n");
      return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": "attachment; filename=profily-ulic.csv" } });
    }
    return new Response("Profily ulic – záznam řezů", { status: 404 });
  },
  // The hourly cron trigger (wrangler.toml): the rate rows of past hours go, even when no message comes after them.
  async scheduled(event, env) {
    await sweep(env, new Date(event?.scheduledTime ?? Date.now()).toISOString().slice(0, 13));
  },
};
