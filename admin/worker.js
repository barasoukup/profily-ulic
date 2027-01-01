// The admin pages (status/: the sources' state, the statistics), not public (Bára 1. 1. 2027), on Cloudflare behind Cloudflare Access: it asks for
// the e-mail and a code and remembers the browser for a month. Access stands before the Worker; the Worker proves its signature
// again, so that a switched-off or a loosened Access opens nothing, and lets in only the address in the secret ADMIN_EMAIL.
//   GET /              the pages of status/ (the binding ASSETS, run_worker_first in wrangler.toml)
//   GET /stats.json    the numbers of logging/stats.mjs from the log's database, kept for STATS_HOURS (the free D1 gives 5 million rows read a day, one count takes most of a million)
//   GET /sources.json  the last result of the sources' check (brought by check.js)
// ACCESS_TEAM (https://<team>.cloudflareaccess.com) and ACCESS_AUD (the application's tag) are in wrangler.toml; neither is a secret.
import { statsOf } from "../logging/stats.mjs";
import { SAFE, answer, json, stored, store } from "./shared.js";

const STATS_HOURS = 24, KEYS_MS = 36e5;
let keys = null; // { at, team, list }: Access's public keys, asked anew after an hour or for a key not among them

async function keyOf(team, kid, now) {
  const fresh = keys && keys.team === team && now - keys.at < KEYS_MS;
  if (!fresh || (!keys.list.some((k) => k.kid === kid) && now - keys.at > 60e3)) {
    const r = await fetch(`${team}/cdn-cgi/access/certs`);
    if (!r.ok) return null;
    keys = { at: now, team, list: (await r.json()).keys || [] };
  }
  const jwk = keys.list.find((k) => k.kid === kid);
  return jwk ? crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]) : null;
}
const bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const part = (s) => JSON.parse(new TextDecoder().decode(bytes(s)));
/** Is the request signed by Access for this application and Bára's address? */
export async function allowed(req, env, now = Date.now()) {
  const team = (env.ACCESS_TEAM || "").replace(/\/+$/, ""), [head, body, sig, more] = (req.headers.get("Cf-Access-Jwt-Assertion") || "").split(".");
  if (!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(team) || !env.ACCESS_AUD || !env.ADMIN_EMAIL || !sig || more !== undefined) return false;
  try {
    const h = part(head), c = part(body);
    if (h.alg !== "RS256" || c.iss !== team || ![c.aud].flat().includes(env.ACCESS_AUD) || !(c.exp * 1000 > now) || (c.nbf ?? 0) * 1000 > now + 60e3) return false;
    if (typeof c.email !== "string" || c.email.toLowerCase() !== env.ADMIN_EMAIL.trim().toLowerCase()) return false;
    const key = await keyOf(team, h.kid, now);
    return !!key && (await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, bytes(sig), new TextEncoder().encode(`${head}.${body}`)));
  } catch { return false; }
}

async function stats(env, now) {
  const old = await stored(env, "stats");
  if (old && now - Date.parse(old.ts) < STATS_HOURS * 36e5) return json(old.v);
  const at = new Date(now).toISOString(), v = JSON.stringify(await statsOf(async (sql) => (await env.DB.prepare(sql).all()).results, at));
  await store(env, "stats", v, at);
  return json(v);
}

export default {
  async fetch(req, env) {
    const { pathname: path } = new URL(req.url), now = Date.now();
    if (!(await allowed(req, env, now))) return answer("Přístup jen po přihlášení.", 403, { "Content-Type": "text/plain; charset=utf-8" });
    if (req.method !== "GET" && req.method !== "HEAD") return answer("method", 405);
    if (path === "/stats.json") return stats(env, now);
    if (path === "/sources.json") { const r = await stored(env, "sources"); return r ? json(r.v) : answer("none", 404); }
    const page = await env.ASSETS.fetch(req), headers = new Headers(page.headers);
    for (const [k, v] of Object.entries(SAFE)) headers.set(k, v);
    return new Response(page.body, { status: page.status, headers });
  },
};
