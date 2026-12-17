// The Worker of the log of cuts (logging/worker.js) with a fake D1: a cut is stored exactly, a foreign origin
// and a bad kind are refused, the export needs the token. And the page sends nothing without LOG_URL.
import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "../logging/worker.js";

function fakeDb() {
  const rows = [];
  return {
    rows,
    prepare(sql) {
      return {
        bind: (...v) => ({
          run: async () => { rows.push(v); },
          all: async () => ({ results: rows.map((r, i) => ({ id: i + 1, ts: "2026-11-10T10:00:00Z", kind: r[0], street: r[3], lat: r[6], lon: r[7] })) }),
        }),
      };
    },
  };
}
const env = (db) => ({ DB: db, ALLOWED_ORIGINS: "https://barasoukup.github.io,http://localhost:5173", EXPORT_TOKEN: "t" });
// Each event from an address of its own (the Worker lets 30 events in 10 s through from one).
let sender = 0;
const post = (body, origin = "https://barasoukup.github.io") => new Request("https://w.example/log", { method: "POST", body: JSON.stringify(body), headers: { Origin: origin, "Content-Type": "text/plain", "CF-Connecting-IP": `10.0.0.${++sender % 250}` } });

test("záznam řezu: uloží se přesně, cizí původ a neznámý druh se odmítnou", async () => {
  const db = fakeDb();
  const cut = { kind: "rez", detail: "klik", city: "most", street: "tř. Budovatelů", highway: "secondary", wayId: 46195319, lat: 50.4998439, lon: 13.6384523, bearing: 25, reachLeft: 22, reachRight: 37.6, session: "s1" };
  assert.equal((await worker.fetch(post(cut), env(db))).status, 204);
  // A page of before 29. 11. 2026 sends the Czech names (rez, klik): kept under the English ones.
  assert.deepEqual(db.rows[0], ["cut", "click", "most", "tř. Budovatelů", "secondary", 46195319, 50.4998439, 13.6384523, 25, 22, 37.6, "s1", null, null]);
  assert.equal((await worker.fetch(post(cut, "https://evil.example"), env(db))).status, 403);
  assert.equal((await worker.fetch(post({ ...cut, kind: "x" }), env(db))).status, 400);
  // A click with no street (outside the data): only where, rounded, and why.
  assert.equal((await worker.fetch(post({ kind: "no_street", detail: "no_data", city: "czechia", lat: 48.21, lon: 16.37, session: "s1" }), env(db))).status, 204);
  db.rows.pop();
  for (const body of [null, 123, []]) assert.equal((await worker.fetch(post(body), env(db))).status, 400);
  assert.equal(db.rows.length, 1);
});

test("záznam úprav: dva krátké profily, jen u druhu upravy", async () => {
  const db = fakeDb();
  const { shortProfile } = await import("../app/public/log.js");
  const pred = shortProfile({ edges: { left: "building", right: "building" }, segments: [{ type: "sidewalk", width: 3, items: [{ kind: "lamp" }] }, { type: "lane", width: 6.5, dir: "forward", signs: [{ k: "b20a", v: 30 }] }] });
  assert.deepEqual(pred, { l: "building", r: "building", s: [{ t: "sidewalk", w: 3 }, { t: "lane", w: 6.5, d: "forward", z: ["b20a:30"] }] });
  const po = { ...pred, s: [pred.s[0], { t: "cycle_lane", w: 1.5 }, { t: "lane", w: 5 }] };
  assert.equal((await worker.fetch(post({ kind: "edits", detail: "proposal", profile: { pred, po } }), env(db))).status, 204);
  // The fields of before (pred, po; Czech ids in the parts) are kept as the new ones.
  assert.deepEqual(JSON.parse(db.rows[0][12]), { before: pred, after: po });
  const old = { l: "budova", r: "volno", s: [{ t: "chodnik", w: 3 }, { t: "parkovani", w: 2, o: "kolme" }, { t: "pruh", w: 3, z: ["ip11a+podelne", "zona30"] }] };
  await worker.fetch(post({ kind: "upravy", detail: "navrh", city: "praha", profile: { pred: old, po: old } }), env(db));
  const now = { l: "building", r: "open", s: [{ t: "sidewalk", w: 3 }, { t: "parking", w: 2, o: "perpendicular" }, { t: "lane", w: 3, z: ["ip11a+parallel", "zone30"] }] };
  assert.deepEqual(db.rows.at(-1).slice(0, 3), ["edits", "proposal", "prague"]);
  assert.deepEqual(JSON.parse(db.rows.at(-1)[12]), { before: now, after: now });
  db.rows.pop();
  await worker.fetch(post({ kind: "rez", profile: { pred, po } }), env(db));
  assert.equal(db.rows[1][12], null);
});

test("hlášení chyby: text a profil se uloží", async () => {
  const db = fakeDb();
  const profile = { topics: ["lanes"], text: "vlevo chybí cyklopruh", computed: { l: "building", r: "building", s: [{ t: "lane", w: 3.5 }] } };
  assert.equal((await worker.fetch(post({ kind: "report", street: "Národní", profile }), env(db))).status, 204);
  assert.deepEqual(JSON.parse(db.rows[0][12]), profile);
  // The text is cut to 1 000 characters and the categories to ten, so the record is always whole JSON.
  await worker.fetch(post({ kind: "report", profile: { ...profile, text: "x".repeat(5000), topics: Array(50).fill("lanes") } }), env(db));
  const long = JSON.parse(db.rows[1][12]);
  assert.equal(long.text.length, 1000);
  assert.equal(long.topics.length, 10);
  // A report of before 29. 11. 2026: kind hlaseni, fields co, vypocet, opraveno, the topic in Czech.
  await worker.fetch(post({ kind: "hlaseni", profile: { co: ["pruhy"], text: "x", vypocet: { l: "budova", r: "budova", s: [{ t: "pruh", w: 3.5 }] }, opraveno: true } }), env(db));
  assert.equal(db.rows.at(-1)[0], "report");
  assert.deepEqual(JSON.parse(db.rows.at(-1)[12]), { topics: ["lanes"], text: "x", computed: profile.computed, corrected: true });
});

test("export jen s tokenem", async () => {
  const db = fakeDb();
  await worker.fetch(post({ kind: "export", detail: "png" }), env(db));
  assert.equal((await worker.fetch(new Request("https://w.example/export"), env(db))).status, 401);
  const r = await worker.fetch(new Request("https://w.example/export", { headers: { Authorization: "Bearer t" } }), env(db));
  assert.equal(r.status, 200);
  assert.match(await r.text(), /^id,ts,kind/);
});

test("bez LOG_URL stránka nic neposílá", async () => {
  let sent = 0;
  globalThis.navigator ??= {};
  const nav = globalThis.navigator;
  const old = nav.sendBeacon;
  nav.sendBeacon = () => { sent++; return true; };
  const { log } = await import("../app/public/log.js");
  log("rez", { city: "prague" });
  nav.sendBeacon = old;
  assert.equal(sent, 0);
});

// Step 4b (docs/architecture-countries.md): the cut's state next to its city, the position of Košice or Bregenz kept, and a
// database without the new column still takes the row.
test("záznam řezu: stát vedle města, poloha v celém Slovensku a Rakousku", async () => {
  const db = fakeDb();
  const cut = { kind: "rez", detail: "klik", city: "kosice", country: "SK", lat: 48.7206, lon: 21.258, bearing: 10, session: "s1" };
  assert.equal((await worker.fetch(post(cut), env(db))).status, 204);
  assert.equal(db.rows[0].at(-1), "SK");
  assert.equal(db.rows[0][7], 21.258);
  assert.equal((await worker.fetch(post({ ...cut, country: "Slovensko" }), env(db))).status, 204);
  assert.equal(db.rows[1].at(-1), null);
  const old = { rows: [], prepare: (sql) => ({ bind: (...v) => ({ run: async () => { if (sql.includes("country")) throw new Error("table events has no column named country"); old.rows.push(v); } }) }) };
  assert.equal((await worker.fetch(post(cut), env(old))).status, 204);
  assert.equal(old.rows[0].length, 13);
});

// The page's language and the kerb model (Bára 17. 12. 2026), over a real SQLite with schema.sql: kept in their columns,
// a bad value dropped; a database without the columns, or with one of them, still takes the row.
test("záznam řezu: jazyk a model obrubníků, i do databáze bez nových sloupců", async () => {
  const { DatabaseSync } = await import("node:sqlite");
  const schema = (await import("node:fs")).readFileSync(new URL("../logging/schema.sql", import.meta.url), "utf8");
  const d1 = (...dropped) => {
    const d = new DatabaseSync(":memory:");
    d.exec(schema);
    for (const c of dropped) d.exec(`ALTER TABLE events DROP COLUMN ${c}`);
    return { last: () => ({ ...d.prepare("SELECT * FROM events ORDER BY id DESC LIMIT 1").get() }), prepare: (sql) => ({ bind: (...v) => ({ run: async () => d.prepare(sql).run(...v) }) }) };
  };
  const cut = { kind: "cut", detail: "click", city: "prague", country: "CZ", lat: 50.1, lon: 14.4, lang: "en", kerbModel: "late", session: "s1" };
  const kept = async (db, e) => { assert.equal((await worker.fetch(post(e), env(db))).status, 204); const r = db.last(); return [r.country, r.lang, r.kerb_model]; };
  const now = d1();
  assert.deepEqual(await kept(now, cut), ["CZ", "en", "late"]);
  assert.deepEqual(await kept(now, { ...cut, lang: "EN'", kerbModel: "x" }), ["CZ", null, null]);
  assert.deepEqual(await kept(now, { ...cut, lang: undefined, kerbModel: undefined }), ["CZ", null, null], "stará stránka");
  assert.deepEqual(await kept(d1("kerb_model"), cut), ["CZ", "en", undefined]);
  assert.deepEqual(await kept(d1("lang", "kerb_model"), cut), ["CZ", undefined, undefined]);
  assert.deepEqual(await kept(d1("lang", "kerb_model", "country"), cut), [undefined, undefined, undefined]);
});

// The review of 23. 11. 2026: the position of cuts in the south, Estonia and Cyprus was dropped.
// Any valid position since 25. 11. 2026 (Washington DC, Toronto, Auckland), nothing that is no position.
test("záznam řezu: každá platná poloha (Kanáry, Kypr, Estonsko, Washington, Auckland), neplatná ne", async () => {
  const db = fakeDb();
  for (const [lat, lon] of [[27.643, -17.981], [37.74, -25.67], [35.17, 33.36], [59.437, 24.75], [44.494, 11.343], [38.9072, -77.0369], [43.651, -79.383], [-36.848, 174.763]]) {
    assert.equal((await worker.fetch(post({ kind: "rez", detail: "klik", city: "x", lat, lon, session: "s1" }), env(db))).status, 204);
    assert.deepEqual(db.rows.at(-1).slice(6, 8), [lat, lon]);
  }
  for (const [lat, lon] of [[91, 181], ["50", "14"], [null, undefined]]) {
    await worker.fetch(post({ kind: "rez", detail: "klik", city: "x", lat, lon, session: "s1" }), env(db));
    assert.deepEqual(db.rows.at(-1).slice(6, 8), [null, null]);
  }
});

// The contact form of the About dialog (POST /contact): a message is kept with its e-mail and cut, a robot's field and an
// empty message are not, one address sends at most five an hour. The fake D1 keeps SQLite's order: each statement runs
// whole, with a delay before it answers (the review of 24. 11. 2026: a read, then a write, let 40 parallel messages pass).
function contactDb({ delay = 0 } = {}) {
  const contacts = [], rate = new Map(), wait = () => new Promise((r) => setTimeout(r, delay));
  return {
    contacts, rate,
    prepare(sql) {
      const exec = (v) => {
        if (/^INSERT INTO contacts/.test(sql)) contacts.push(v);
        else if (/^INSERT INTO contact_rate .* RETURNING n$/.test(sql)) { const r = { hour: v[1], n: (rate.get(v[0])?.n || 0) + 1 }; rate.set(v[0], r); return { n: r.n }; }
        else if (/^DELETE FROM contact_rate WHERE hour < \?$/.test(sql)) { for (const [k, r] of rate) if (r.hour < v[0]) rate.delete(k); }
        else throw new Error(`unknown SQL ${sql}`);
        return null;
      };
      return { bind: (...v) => ({ run: async () => { exec(v); await wait(); }, first: async () => { const r = exec(v); await wait(); return r; } }) };
    },
  };
}
const contactEnv = (db, more = {}) => ({ ...env(db), RATE_SALT: "s", ...more });
const contactPost = (body, ip = "1.2.3.4", origin = "https://barasoukup.github.io") => new Request("https://w.example/contact", { method: "POST", body: JSON.stringify(body), headers: { Origin: origin, "Content-Type": "text/plain", "CF-Connecting-IP": ip } });

test("kontaktní formulář: zpráva se uloží, robot a prázdná zpráva ne, nejvýš pět za hodinu", async () => {
  const db = contactDb(), e = contactEnv(db);
  const cut = "https://barasoukup.github.io/profily-ulic/#rez=50.08,14.42,90,20.0,20.0";
  let r = await worker.fetch(contactPost({ message: " Dobrý den ", email: "a@b.cz", cut, lang: "cs", country: "CZ" }), e);
  assert.equal(r.status, 204);
  assert.equal(r.headers.get("Access-Control-Allow-Origin"), "https://barasoukup.github.io");
  assert.deepEqual(db.contacts[0], ["Dobrý den", "a@b.cz", cut, "cs", "CZ"]);
  // A cut of another site is dropped, the message kept.
  await worker.fetch(contactPost({ message: "x", cut: "https://evil.example/#rez=1,2,3" }), e);
  assert.equal(db.contacts[1][2], null);
  assert.equal((await worker.fetch(contactPost({ message: "spam", website: "http://spam" }), e)).status, 204);
  assert.equal(db.contacts.length, 2, "pole pro roboty");
  assert.equal((await worker.fetch(contactPost({ message: "  " }), e)).status, 400);
  assert.equal((await worker.fetch(contactPost({ message: "x", email: "a@b.cz\r\nBcc: c@d.cz" }), e)).status, 400);
  assert.equal((await worker.fetch(contactPost({ message: "x".repeat(3001) }), e)).status, 413);
  assert.equal((await worker.fetch(contactPost({ message: "x" }, "1.2.3.4", "https://evil.example"), e)).status, 403);
  for (let i = 0; i < 3; i++) assert.equal((await worker.fetch(contactPost({ message: `m${i}` }), e)).status, 204);
  assert.equal((await worker.fetch(contactPost({ message: "šestá" }), e)).status, 429);
  assert.equal((await worker.fetch(contactPost({ message: "jiná adresa" }, "5.6.7.8"), e)).status, 204);
  // The address itself is never kept.
  assert.ok(![...db.rate.keys()].some((k) => k.includes("1.2.3.4")));
});

test("kontaktní formulář: souběžné zprávy limit neobejdou, IPv6 po /64, bez soli nic", async () => {
  const db = contactDb({ delay: 1 }), e = contactEnv(db);
  const codes = await Promise.all(Array.from({ length: 40 }, (_, i) => worker.fetch(contactPost({ message: `m${i}` }), e).then((r) => r.status)));
  assert.equal(db.contacts.length, 5);
  assert.equal(codes.filter((c) => c === 204).length, 5);
  assert.equal(codes.filter((c) => c === 429).length, 35);
  // One /64 is one address, however its last 64 bits are written; another network has its own count.
  const v6 = await Promise.all(Array.from({ length: 20 }, (_, i) => worker.fetch(contactPost({ message: "v6" }, `2001:db8:0:1::${(i + 1).toString(16)}`), e).then((r) => r.status)));
  assert.equal(v6.filter((c) => c === 204).length, 5);
  assert.equal((await worker.fetch(contactPost({ message: "v6" }, "2001:db8:0:2:aa::1"), e)).status, 204);
  // No cap over everyone: a hundred addresses do not switch the form off for the next one.
  for (let i = 0; i < 100; i++) await worker.fetch(contactPost({ message: "x" }, `10.0.${i >> 8}.${i & 255}`), e);
  assert.equal((await worker.fetch(contactPost({ message: "poctivá" }, "9.9.9.9"), e)).status, 204);
  // Without RATE_SALT: not configured, nothing kept, nothing counted.
  const bare = contactDb();
  assert.equal((await worker.fetch(contactPost({ message: "x" }), { ...env(bare) })).status, 503);
  assert.equal(bare.contacts.length + bare.rate.size, 0);
});

test("kontaktní formulář: e-mail nejvýš dvakrát z adresy a desetkrát za hodinu, staré řádky pryč", async () => {
  const W = await import("../logging/worker.js");
  assert.equal(W.rateAddress("2001:DB8:0:1::5"), W.rateAddress("2001:db8:0:1:ffff:1:2:3"));
  assert.notEqual(W.rateAddress("2001:db8:0:1::5"), W.rateAddress("2001:db8:0:2::5"));
  assert.equal(W.rateAddress("::ffff:1.2.3.4"), "1.2.3.4");
  // The cut's link: only our page and a position after #rez=.
  const O = ["https://streetspace.eu", "http://localhost:5173"];
  assert.ok(W.cutOf("https://streetspace.eu/profily/?lang=sk#rez=48.1,17.1,90,20.0,20.0", O));
  assert.ok(W.cutOf("https://streetspace.eu/profiles/?lang=de#cut=48.1,17.1,90,20.0,20.0", O), "nová adresa /profiles/");
  assert.ok(W.cutOf("https://streetspace.eu/profily/#rez=48.1,17.1,-90,20.0,20.0,123456789", O), "odkaz s cestou OSM");
  assert.ok(W.cutOf("https://streetspace.eu/profily/#rez=48.1,17.1,-90.4,20.0,20.0,123456789", O), "azimut s desetinou");
  for (const bad of ["https://streetspace.eu/x?<script>#rez=1", "https://streetspace.eu/@evil.example/#rez=1", "http://localhost:5173/#rez=1\r\nBcc: a@b.cz", "https://streetspace.eu.evil.example/#rez=1"]) assert.equal(W.cutOf(bad, O), null, bad);
  // The e-mail: with a binding, the first two of an address, at most ten of everyone (the rest only in D1). Node has no
  // cloudflare:email, so the sending is counted by its attempts (the import fails after the decision).
  const db = contactDb(), sent = [];
  const e = contactEnv(db, { MAIL: { send: async (m) => sent.push(m) }, CONTACT_FROM: "f@x.example", CONTACT_TO: "t@x.example" });
  let tried = 0;
  const warn = console.warn;
  console.warn = () => { tried++; };
  try {
    for (let i = 0; i < 4; i++) await worker.fetch(contactPost({ message: "a" }, "1.1.1.1"), e);
    assert.equal(tried, 2, "dva e-maily z jedné adresy");
    for (let i = 0; i < 20; i++) await worker.fetch(contactPost({ message: "b" }, `10.1.0.${i}`), e);
    assert.equal(tried, 10, "deset e-mailů za hodinu");
  } finally { console.warn = warn; }
  assert.equal(db.contacts.length, 24, "uloží se všechny");
  // The hourly cron trigger deletes the rows of past hours.
  db.rate.set("old", { hour: "2000-01-01T00", n: 3 });
  await worker.scheduled({ scheduledTime: Date.now() }, e);
  assert.ok(!db.rate.has("old") && db.rate.size > 0);
});

test("kontaktní formulář na stránce: bez adresy Workera se nic neposílá", async () => {
  const { sendContact, CONTACT_URL } = await import("../app/public/about.js");
  assert.equal(CONTACT_URL, "");
  assert.equal(await sendContact({ message: "x" }), "off");
  assert.equal(await sendContact({ message: "x" }, { url: "https://w.example/contact", fetchFn: async () => new Response(null, { status: 204 }) }), "ok");
  assert.equal(await sendContact({ message: "x" }, { url: "https://w.example/contact", fetchFn: async () => new Response(null, { status: 429 }) }), "limit");
  assert.equal(await sendContact({ message: "x" }, { url: "https://w.example/contact", fetchFn: async () => { throw new Error("down"); } }), "off");
});

test("záznam řezu: poloha ve Španělsku, Francii, Belgii, v Amsterdamu i mimo Evropu se uloží (každá platná poloha)", async () => {
  const db = fakeDb();
  const at = async (lat, lon) => { await worker.fetch(post({ kind: "rez", city: "x", lat, lon, session: "s" }), env(db)); const r = db.rows.pop(); return [r[6], r[7]]; };
  assert.deepEqual(await at(40.4168, -3.7038), [40.4168, -3.7038]); // Madrid
  assert.deepEqual(await at(48.8566, 2.3522), [48.8566, 2.3522]); // Paris
  assert.deepEqual(await at(52.3676, 4.9041), [52.3676, 4.9041]); // Amsterdam
  assert.deepEqual(await at(28.1235, -15.4363), [28.1235, -15.4363]); // Las Palmas
  // Any valid position since 25. 11. 2026 (Washington DC was dropped by the box of the European states).
  assert.deepEqual(await at(38.9, -77.03), [38.9, -77.03]); // Washington
});


// Bára 26. 11. 2026: in Czech and Slovak the author is "Bára Soukupová", in the other languages "Bara Soukup".
test("O aplikaci: autorka česky a slovensky Bára Soukupová, jinde Bara Soukup", async () => {
  const { readFileSync } = await import("node:fs");
  const pick = (l) => JSON.parse(readFileSync(`app/public/locales/${l}.json`, "utf8"))["about.authorFullName"];
  assert.equal(pick("cs"), "Bára Soukupová");
  assert.equal(pick("sk"), "Bára Soukupová");
  assert.equal(pick("en"), "Bara Soukup");
});
