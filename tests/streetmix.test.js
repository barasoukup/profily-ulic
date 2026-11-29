import { test } from "node:test";
import assert from "node:assert/strict";
import { toStreetmix } from "../app/public/streetmix.js";

const profile = {
  segments: [
    { type: "sidewalk", width: 2.5 }, { type: "parking", width: 2 }, { type: "lane", width: 3, dir: "forward" },
    { type: "lane", width: 3, dir: "backward" }, { type: "sidewalk", width: 2.5 },
  ],
  edges: { left: "building", right: "building" },
};

test("export do Streetmixu zachová šířku ulice", () => {
  const { data } = toStreetmix(profile, "Testovací");
  assert.equal(data.street.width, 13);
  assert.equal(data.street.segments.length, 5);
  assert.ok(data.street.segments.every((s) => typeof s.type === "string" && s.width > 0));
});

test("veřejná ulice ve Streetmixu nese uvedení zdrojů", async () => {
  const { name } = toStreetmix(profile, "Testovací");
  assert.match(name, /^Testovací /);
  assert.match(name, /IPR Praha/);
  assert.match(name, /OpenStreetMap/);
  // The credit is the cut's city's (Bára 12. 11. 2026: not always IPR).
  const { setCity } = await import("../app/public/city.js");
  setCity("brno");
  const brno = toStreetmix(profile, "Testovací").name;
  assert.match(brno, /Statutární město Brno/);
  assert.doesNotMatch(brno, /IPR/);
  setCity("czechia");
  assert.match(toStreetmix(profile, "Testovací", { region: "Středočeský kraj" }).name, /technická mapa © Středočeský kraj, IS DMVS ČÚZK/);
  setCity("prague");
});

test("tramvajové těleso v trávě jde do Streetmixu jako tramvaj na trávě, ostatní na barevném pásu", () => {
  const segs = (bed) => toStreetmix({ segments: [{ type: "tramway", width: 3.5, dir: "forward", bed }, { type: "tramway", width: 3.5, dir: "backward", bed }] }, "T").data.street.segments;
  assert.deepEqual(segs("grass").map((s) => s.variantString), ["outbound|grass", "inbound|grass"]);
  assert.deepEqual(segs("panels").map((s) => s.variantString), ["outbound|colored", "inbound|colored"]);
});

test("Kypr a Malta jezdí vlevo: export do Streetmixu to řekne (leftHandTraffic)", async () => {
  const { setCity } = await import("../app/public/city.js");
  try {
    for (const [id, left] of [["cyprus", true], ["malta", true], ["prague", false], ["brno", false]]) {
      setCity(id);
      assert.equal(toStreetmix(profile, "T").data.street.leftHandTraffic, left, id);
    }
  } finally { setCity("prague"); }
});
