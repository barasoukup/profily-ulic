import { test } from "node:test";
import assert from "node:assert/strict";
import { advisoryShare } from "../app/public/derive/advisory.js";
import { P } from "../app/public/ortho/settings.js";

const adv = { bike: "advisory_cycle_lane" };

test("two protective lanes share what is left rather than one going (Hardtgasse, Vienna)", () => {
  assert.equal(advisoryShare([adv, adv], 2.75, false, [1.75, 1.75]), 1.375);
});

test("no sharing where both fit, below 1.2 m each, on a one-way street or with one protective lane", () => {
  assert.equal(advisoryShare([adv, adv], 3.6, false, [1.75, 1.75]), null);
  assert.equal(advisoryShare([adv, adv], 2.2, false, [1.75, 1.75]), null);
  assert.equal(advisoryShare([adv, adv], 2.75, true, [1.75, 1.75]), null);
  assert.equal(advisoryShare([adv, { bike: "cycle_lane" }], 2.75, false, [1.75, 1.75]), null);
});

test("?off=advisoryshare keeps the old behaviour", () => {
  const was = P.off;
  P.off = new Set(["advisoryshare"]);
  try { assert.equal(advisoryShare([adv, adv], 2.75, false, [1.75, 1.75]), null); } finally { P.off = was; }
});
