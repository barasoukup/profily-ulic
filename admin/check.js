// The door of the sources' check (.github/workflows/zdroje.yml) to the admin pages' results, a Worker of its own: Cloudflare Access stands
// before the pages (worker.js) and a workflow cannot sign in there. With "Authorization: Bearer CHECK_TOKEN" (a secret) only:
//   GET /database.json  the street database's list of services (the repository is public, the list is not)
//   GET /sources.json   the earlier runs; PUT /sources.json  the new result
import { answer, json, stored, store } from "./shared.js";

const MAX_RESULT = 1.5e6, MIN_TOKEN = 32;
const digest = async (s) => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
// Compared in the same time whatever they are.
async function same(a, b) {
  const [x, y] = [await digest(a), await digest(b)];
  return x.reduce((d, v, i) => d | (v ^ y[i]), 0) === 0;
}

export default {
  async fetch(req, env) {
    const path = new URL(req.url).pathname, given = /^Bearer (.+)$/.exec(req.headers.get("Authorization") || "")?.[1];
    if (!given || (env.CHECK_TOKEN || "").length < MIN_TOKEN || !(await same(given, env.CHECK_TOKEN))) return answer("token", 401);
    if (req.method === "GET" && (path === "/sources.json" || path === "/database.json")) {
      const r = await stored(env, path.slice(1, -5));
      return r ? json(r.v) : answer("none", 404);
    }
    if (req.method !== "PUT" || path !== "/sources.json") return answer("no", 404);
    const body = await req.text();
    let d = null;
    try { d = JSON.parse(body); } catch { /* said below */ }
    if (body.length > MAX_RESULT || !Array.isArray(d?.services) || !Array.isArray(d?.runs)) return answer("result", 400);
    await store(env, "sources", body, new Date().toISOString());
    return answer(null, 204);
  },
};
