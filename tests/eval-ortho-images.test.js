// The pictures of the A/Bs (evaluation/lib/ortho-images.js for evaluation/slovakia/ab/images.mjs and its copy for Lombardy) ask the
// app's registry of orthophotos (review 29. 11. 2026: they imported constants of lanes-ortho.js the registry had removed, none ran).
// Offline: every branch of the scripts gives at a place of its state the URL of its image or of its tiles.
import { test } from "node:test";
import assert from "node:assert/strict";
import { orthoRequests, isRegistryBranch } from "../evaluation/lib/ortho-images.js";
import { setDkToken, setDkOrthoKey } from "../app/public/keys.js";

const PLACES = {
  de: [13.405, 52.52], pl: [19.9449, 50.0647], fr: [2.3522, 48.8566], si: [14.5058, 46.0569], fi: [24.9384, 60.1699], es: [-3.7038, 40.4168],
  pt: [-9.1393, 38.7223], be: [4.3517, 50.8503], dk: [12.5683, 55.6761], sk: [17.1077, 48.1486], at: [16.3738, 48.2082], ch: [8.5417, 47.3769],
  nl: [4.9041, 52.3676], ee: [24.7536, 59.437],
};
const BOX = [1.6e6, 6.4e6, 1.60004e6, 6.40002e6];

test("obrázky A/B: každá větev ORTHO postaví adresu ortofota svého státu z registru", async () => {
  setDkToken("test-token");
  setDkOrthoKey("test-key");
  try {
    for (const [branch, [lon, lat]] of Object.entries(PLACES)) {
      assert.ok(isRegistryBranch(branch), branch);
      const asks = await orthoRequests(branch, lon, lat);
      assert.ok(asks.length >= 1, `${branch}: no source at its place`);
      for (const a of asks) {
        const url = a.tiles ? a.tiles.url(140000, 90000) : a.box(BOX, 400, 200);
        assert.match(url, /^https:\/\/[^/]+\//, `${branch} ${a.id}`);
        if (a.tiles) assert.ok(a.tiles.z >= 18 && a.tiles.px >= 256, `${branch} ${a.id}`);
        else assert.ok(/1600000/.test(decodeURIComponent(url)), `${branch} ${a.id}: the box in the URL`);
      }
    }
    // A chain picks by the place: Berlin's Land, Brussels's region (then Flanders and Wallonia), Lisbon's newest flight first.
    assert.equal((await orthoRequests("de", 13.405, 52.52))[0].id, "de-BE");
    assert.equal((await orthoRequests("pt", -9.1393, 38.7223))[0].id, "pt-25");
    assert.ok((await orthoRequests("dk", 12.5683, 55.6761))[0].box(BOX, 400, 200).includes("apikey=test-key"));
  } finally { setDkToken(""); setDkOrthoKey(""); }
});
