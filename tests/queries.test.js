import { test } from "node:test";
import assert from "node:assert/strict";
import { podlaznostInfo, parkingFields, parkingLayer, LINE_WHERE } from "../app/public/queries.js";

test("podlažnost: plocha z Web Mercatoru se přepočte na zem", () => {
  const lat = 50;
  const json = { features: [{ attributes: { pocet_podlazi: 5, ustup_stres: 1, podlaz_celk: 6, strecha: 1, typ: 7, SHAPE__Area: 1000 } }] };
  const info = podlaznostInfo(json, lat);
  assert.equal(info.cornice, 5);
  assert.equal(info.roof, 1);
  assert.equal(info.area, Math.round(1000 * Math.cos((lat * Math.PI) / 180) ** 2));
});

test("podlažnost: bez budovy prázdný objekt", () => {
  assert.deepEqual(podlaznostInfo({ features: [] }, 50), {});
});

test("dotazy: pole parkování a kódy linií", () => {
  assert.equal(parkingFields(3), "ZPS_ID,TYPZONY,PS_ZPS");
  assert.equal(parkingFields("7"), "ZPS_ID");
  assert.match(LINE_WHERE, /^CTMTP_KOD IN \(55010,/);
});

test("podlažnost: nová budova podle IPR", () => {
  const info = (v) => podlaznostInfo({ features: [{ attributes: { pocet_podlazi: 5, nova_budova: v } }] }, 50).newBuild;
  assert.equal(info(1), true);
  assert.equal(info(2), false);
  assert.equal(info(null), false);
});

test("parkování: když první server IPR neodpoví, odpoví druhý a pole mají stejná jména", async () => {
  const asked = [];
  const ask = (up) => async (url, fields, backup) => {
    asked.push(new URL(url).hostname);
    if (!backup && !up) throw new Error("ECONNRESET");
    assert.equal(fields, backup ? "zps_id,typzony,ps_zps" : "ZPS_ID,TYPZONY,PS_ZPS");
    return { features: [{ attributes: backup ? { zps_id: "1", ps_zps: "7" } : { ZPS_ID: "1", PS_ZPS: "7" }, geometry: { rings: [] } }] };
  };
  const first = await parkingLayer("3", "useky", ask(true));
  assert.deepEqual(asked.splice(0), ["gs-pub.praha.eu"]);
  assert.deepEqual(await parkingLayer("3", "useky", ask(false)), first);
  assert.deepEqual(asked, ["gs-pub.praha.eu", "mp.iprpraha.cz"]);
  assert.deepEqual(first[0].attributes, { ZPS_ID: "1", PS_ZPS: "7", KIND: "useky" });
  await assert.rejects(parkingLayer("3", "useky", async () => { throw new Error("down"); }));
});
