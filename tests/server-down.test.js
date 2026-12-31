import { test } from "node:test";
import assert from "node:assert/strict";
import { getJSON } from "../app/public/gis.js";

// Plzeň's server blocked for browsers: the first request tries three times, the next ones once, until it answers.
test("a server that cannot be reached is asked once from then on, until it answers", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 1e12 });
  t.mock.method(console, "warn", () => {});
  let asked = 0, up = false, status = 200;
  t.mock.method(globalThis, "fetch", async () => {
    asked++;
    if (!up) throw new TypeError("Failed to fetch");
    return new Response("{}", { status });
  });
  const settle = async (p) => {
    let done = null;
    p.then(() => (done = "ok"), (e) => (done = e.name));
    for (let i = 0; i < 40 && !done; i++) { await new Promise((r) => setImmediate(r)); if (i % 5 === 4) t.mock.timers.tick(1000); }
    return done;
  };
  const get = (host = "a.example") => { asked = 0; return settle(getJSON(`https://${host}/x`)); };
  assert.deepEqual([await get(), asked], ["TypeError", 3]);
  assert.deepEqual([await get(), asked], ["TypeError", 1]);
  assert.deepEqual([await get("b.example"), asked], ["TypeError", 3]); // another server
  up = true;
  assert.deepEqual([await get(), asked], ["ok", 1]);
  up = false;
  assert.deepEqual([await get(), asked], ["TypeError", 3]); // it answered in between: the retries again
  t.mock.timers.tick(5 * 60e3 + 1);
  assert.deepEqual([await get(), asked], ["TypeError", 3]);
  up = true; status = 503;
  assert.deepEqual([await get(), asked], ["Error", 3]); // an overloaded server that answers keeps its retries
});
