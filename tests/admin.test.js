// The admin pages (admin/): nobody in without Access's own signature for the one address; the check's door only with its token.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import worker, { allowed } from "../admin/worker.js";
import door from "../admin/check.js";

const TEAM = "https://team.cloudflareaccess.com", NOW = Date.now(), b64 = (x) => Buffer.from(typeof x === "string" ? x : JSON.stringify(x)).toString("base64url");
const pair = () => crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
const good = await pair(), other = await pair(), jwk = { ...(await crypto.subtle.exportKey("jwk", good.publicKey)), kid: "k1" };
const token = async (claims = {}, { key = good, alg = "RS256" } = {}) => {
  const text = `${b64({ alg, kid: "k1" })}.${b64({ iss: TEAM, aud: ["app"], email: "bara@example.com", exp: NOW / 1000 + 600, ...claims })}`;
  return `${text}.${Buffer.from(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key.privateKey, Buffer.from(text))).toString("base64url")}`;
};
const memory = (rows = {}) => ({ rows, prepare: (sql) => ({ bind: (...v) => ({ first: async () => (rows[v[0]] ? { v: rows[v[0]], ts: new Date().toISOString() } : null), run: async () => { assert.match(sql, /^INSERT INTO admin_store/); rows[v[0]] = v[1]; } }) }) });
const env = (o = {}) => ({ ACCESS_TEAM: TEAM, ACCESS_AUD: "app", ADMIN_EMAIL: "Bara@example.com", DB: memory({ stats: '{"s":1}', sources: '{"q":1}' }), ASSETS: { fetch: async () => new Response("<h1>page</h1>") }, ...o });
const ask = (path, jwt) => new Request(`https://x.workers.dev${path}`, { headers: jwt ? { "Cf-Access-Jwt-Assertion": jwt } : {} });

test("the pages: only with Access's signature, for this application, in time and for the one address", async (t) => {
  t.mock.method(globalThis, "fetch", async (url) => { assert.equal(String(url), `${TEAM}/cdn-cgi/access/certs`); return Response.json({ keys: [jwk] }); });
  const ok = async (jwt, e = env()) => allowed(ask("/", jwt), e);
  assert.equal(await ok(await token()), true);
  for (const claims of [{ email: "nekdo@example.com" }, { email: undefined }, { aud: ["jina"] }, { iss: "https://cizi.cloudflareaccess.com" }, { exp: NOW / 1000 - 10 }, { exp: undefined }]) assert.equal(await ok(await token(claims)), false, JSON.stringify(claims));
  assert.equal(await ok(await token({}, { key: other })), false, "a foreign key");
  assert.equal(await ok(await token({}, { alg: "none" })), false);
  for (const bad of ["", "a.b.c", "x"]) assert.equal(await ok(bad), false);
  // not set up yet: closed
  for (const o of [{ ACCESS_TEAM: "" }, { ACCESS_AUD: "" }, { ADMIN_EMAIL: undefined }]) assert.equal(await ok(await token(), env(o)), false);

  for (const path of ["/", "/stats.json", "/sources.json", "/status.js"]) {
    const r = await worker.fetch(ask(path), env({ ASSETS: { fetch: () => assert.fail("a page without the sign-in") } }));
    assert.equal(r.status, 403, path);
  }
  const jwt = await token(), page = await worker.fetch(ask("/", jwt), env());
  assert.deepEqual([page.status, page.headers.get("cache-control"), await page.text()], [200, "no-store", "<h1>page</h1>"]);
  assert.match(page.headers.get("content-security-policy"), /frame-ancestors 'none'/);
  assert.equal(await (await worker.fetch(ask("/stats.json", jwt), env())).text(), '{"s":1}');
  assert.equal(await (await worker.fetch(ask("/sources.json", jwt), env())).text(), '{"q":1}');
});

test("the check's door: its token alone, and only a result is taken", async () => {
  const e = { CHECK_TOKEN: "t".repeat(40), DB: memory({ database: "[]" }) };
  const go = (path, { method = "GET", body, as = e.CHECK_TOKEN } = {}, en = e) => door.fetch(new Request(`https://y.workers.dev${path}`, { method, body, headers: as ? { Authorization: `Bearer ${as}` } : {} }), en);
  assert.equal((await go("/database.json", { as: null })).status, 401);
  assert.equal((await go("/database.json", { as: "x".repeat(40) })).status, 401);
  assert.equal((await go("/database.json", { as: "short" }, { ...e, CHECK_TOKEN: "short" })).status, 401);
  assert.equal(await (await go("/database.json")).text(), "[]");
  assert.equal((await go("/sources.json")).status, 404);
  assert.equal((await go("/sources.json", { method: "PUT", body: "{}" })).status, 400);
  assert.equal((await go("/sources.json", { method: "PUT", body: '{"services":[],"runs":[]}' })).status, 204);
  assert.equal(await (await go("/sources.json")).text(), '{"services":[],"runs":[]}');
  assert.equal((await go("/database.json", { method: "PUT", body: "[]" })).status, 404);
});

test("the local results never go up with the pages", () => {
  const ignored = fs.readFileSync(new URL("../status/.assetsignore", import.meta.url), "utf8").split("\n");
  for (const f of ["sources.json", "stats.json"]) assert.ok(ignored.includes(f), f);
  assert.match(fs.readFileSync(new URL("../admin/wrangler.toml", import.meta.url), "utf8"), /run_worker_first = true/);
});
