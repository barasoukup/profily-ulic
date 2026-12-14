// ALKIS parcels: a Land that does not answer marks the result failed, so the session does not keep it (cut-core.js
// parcelsOf; Fable's review of 14. 12. 2026), while the other Länder's parcels still serve the cut.
import { test } from "node:test";
import assert from "node:assert/strict";

test("a Land that does not answer marks the ALKIS parcels failed, the rest still used", async () => {
  const { alkisParcels } = await import("../app/public/towns/germany-alkis.js");
  const real = globalThis.fetch;
  const path = [[7.4650, 51.5130], [7.4660, 51.5136]]; // Dortmund
  try {
    let n = 0;
    globalThis.fetch = async (url) => {
      if (String(url).includes("laender.json")) throw new Error("offline");
      if (n++ === 0) throw new Error("timeout");
      return new Response("<wfs:FeatureCollection/>", { status: 200 });
    };
    const bad = await alkisParcels(path);
    assert.equal(bad.failed, true);
    assert.deepEqual(bad.features, []);
    globalThis.fetch = async (url) => {
      if (String(url).includes("laender.json")) throw new Error("offline");
      return new Response("<wfs:FeatureCollection/>", { status: 200 });
    };
    const ok = await alkisParcels(path);
    assert.equal(ok.failed, undefined);
  } finally {
    globalThis.fetch = real;
  }
});
