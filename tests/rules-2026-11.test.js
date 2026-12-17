// Rules of 11/2026 (evaluation/archive/rules-2026-11/REPORT.md): parked cars estimated by the law, three kinds of
// tram, driving lanes by the class of the street (Prague's TSK).
import { test } from "node:test";
import assert from "node:assert/strict";
import { localFrame, techLines, classGroup } from "../app/public/derive.js";
import { lawKerbs } from "../app/public/ai-kerbs.js";
import { checkRules } from "../app/public/rules.js";
import { signFits } from "../app/public/signs.js";
import { cleanProfile } from "../app/public/validate.js";
import { packProfile, unpackProfile } from "../app/public/share.js";
import { toStreetmix } from "../app/public/streetmix.js";
import { bedOrtho, bedPixels, classifyBed, sleeperRepeat, tramOffsets } from "../app/public/ortho.js";
import { deflateSync } from "node:zlib";
import { mtvuRect, deriveOn } from "./helpers/osm.js";
import { P as ORTHO_P } from "../app/public/ortho-osm.js";

// A street running north; the cut runs west–east through y = 0 (t = −x). Houses, sidewalks of 3 m, and
// between them what `middle` lists as [code, width] from west to east.
const frame = localFrame(50.08, 14.42);
const rect = mtvuRect;
const ll = (x, y) => { const [lon, lat] = frame.toLonLat(x, y); return { lon, lat }; };
const line = (x) => [ll(x, -60), ll(x, 60)];
function street(middle, tags, { extra = [], lines = [], axis = 0, ortho, walk = 3 } = {}) {
  const total = middle.reduce((a, [, w]) => a + w, 0);
  let x = -total / 2;
  const polys = [rect(601, x - 5 - walk, x - walk), rect(702, x - walk, x)];
  for (const [code, w] of middle) { polys.push(rect(code, x, x + w)); x += w; }
  polys.push(rect(702, x, x + walk), rect(601, x + walk, x + walk + 5));
  const way = { type: "way", id: 1, tags: { highway: "residential", ...tags }, geometry: line(axis) };
  return deriveOn({ polys, elements: [way, ...extra], frame, way, inZps: false, lines, ortho });
}
const road = (w, tags, opts) => street([[701, w]], tags, opts);
const guessed = (p) => p.segments.filter((s) => s.type === "parking" && s.source === "estimate").length;
const lanes = (p) => p.segments.filter((s) => s.type === "lane");

test("odhad stání podle zákona: obousměrka od 8 m na jedné straně, od 10 m na obou", () => {
  assert.equal(guessed(road(4.85, {})), 0, "Smetanova v České Třebové, 4,85 m");
  assert.equal(guessed(road(7, {})), 0, "Jiráskova, 7 m");
  assert.equal(guessed(road(7.9, {})), 0);
  assert.equal(guessed(road(8, {})), 1);
  assert.equal(guessed(road(9.9, {})), 1);
  assert.equal(guessed(road(10, {})), 2);
  // The lanes beside keep 3 m each (no shared lane of 2.5 m any more).
  for (const w of [8, 9, 10, 12]) assert.ok(lanes(road(w, {})).every((s) => s.width >= 3 - 1e-9), `${w} m`);
});

test("odhad stání podle zákona: jednosměrka od 5 m na jedné straně, od 7 m na obou", () => {
  assert.equal(guessed(road(4.9, { oneway: "yes" })), 0);
  assert.equal(guessed(road(5, { oneway: "yes" })), 1);
  assert.equal(guessed(road(6.9, { oneway: "yes" })), 1);
  assert.equal(guessed(road(7, { oneway: "yes" })), 2);
  assert.ok(lanes(road(5, { oneway: "yes" })).every((s) => s.width >= 3 - 1e-9));
});

test("odhad stání: v zástavbě chodník u obruby nerozhoduje, zakázané stání a placená zóna platí dál", () => {
  // Green and no sidewalk at the curb.
  const p = street([[400, 4], [701, 10], [400, 4]], {});
  assert.equal(guessed(p), 2);
  assert.equal(guessed(road(10, { "parking:both": "no" })), 0);
  assert.equal(guessed(road(10, { highway: "tertiary" })), 0, "jen místní ulice");
});

test("odhad stání: mimo zástavbu jen u obruby s chodníkem, v obytné zóně vůbec", () => {
  // A road of 10 m between fields (green to 30 m on each side), no building near: no estimate.
  const field = (west, east, tags = {}, extra = []) => {
    const polys = [];
    let x = -5;
    for (const [code, w] of [...west].reverse()) { polys.push(rect(code, x - w, x)); x -= w; }
    polys.push(rect(701, -5, 5));
    x = 5;
    for (const [code, w] of east) { polys.push(rect(code, x, x + w)); x += w; }
    const way = { type: "way", id: 1, tags: { highway: "residential", ...tags }, geometry: line(0) };
    return deriveOn({ polys, elements: [way, ...extra], frame, way, inZps: false });
  };
  const green = [[400, 30]];
  assert.equal(guessed(field(green, green)), 0, "silnice mezi poli");
  // A sidewalk behind a green strip of 3 m on one side: the estimate there (Ostrava Betonářská).
  assert.equal(guessed(field(green, [[400, 3], [702, 2], [400, 25]])), 1);
  // OSM's sidewalk tags count too.
  assert.equal(guessed(field(green, green, { sidewalk: "both" })), 2);
  // A house of OSM 15 m from the kerb (village street): built-up, the estimate by the law stays on that side.
  // With floors: the built-up test counts the OSM houses it was tuned on (derive.js TUNED_BUILDING).
  const house = { type: "area", id: 5, tags: { building: "house", "building:levels": "1" }, geometry: [ll(20, -5), ll(28, -5), ll(28, 5), ll(20, 5), ll(20, -5)] };
  assert.equal(guessed(field(green, green, {}, [house])), 1);
  // A house of the surfaces 30 m out counts, one 45 m out does not.
  assert.equal(guessed(field(green, [[400, 30], [601, 8]])), 1);
  assert.equal(guessed(field(green, [[400, 45], [601, 8]])), 0);
  // Residential zone (§ 39): parking only in marked places, so no estimate; OSM's tagged parking stays.
  assert.equal(guessed(road(10, { highway: "living_street" })), 0);
  const tagged = road(10, { highway: "living_street", "parking:both": "lane" });
  assert.equal(tagged.segments.filter((x) => x.type === "parking" && x.source !== "estimate").length, 2);
});

test("odhad stání u tramvaje: od kolejnice 3,5 m", () => {
  // Two tracks 3 m apart in the middle: rails 0.72 m beside the axes.
  const tram = (x) => ({ type: "way", id: 10 + x, tags: { railway: "tram" }, geometry: line(x) });
  const withTracks = (w) => road(w, { embedded_rails: "tram" }, { extra: [tram(-1.5), tram(1.5)] });
  assert.equal(guessed(withTracks(14)), 0, "obruba 4,8 m od kolejnice");
  // Right at the limit: a stall of 2 m and 3.5 m to the rail need 5.5 m from the rail to the kerb.
  assert.equal(guessed(withTracks(15.2)), 0, "obruba 5,38 m od kolejnice");
  assert.equal(guessed(withTracks(15.6)), 2, "obruba 5,58 m od kolejnice");
  assert.equal(guessed(withTracks(16)), 2, "obruba 5,8 m od kolejnice");
});

test("tři druhy tramvaje: vyhrazený pruh, tramvaj v pruhu, samostatné těleso", () => {
  const tram = (x, tags = {}) => ({ type: "way", id: 20 + x, tags: { railway: "tram", ...tags }, geometry: line(x) });
  const tracks = [tram(-1.5), tram(1.5)];
  const types = (p) => p.segments.map((s) => s.type);
  // Spálená: embedded_rails, lanes:forward=1 + lanes:backward=1 fit beside the tracks.
  const spalena = road(13, { embedded_rails: "tram", "lanes:forward": "1", "lanes:backward": "1", highway: "tertiary" }, { extra: tracks });
  assert.deepEqual(types(spalena).filter((t) => t.startsWith("tram")), ["tram_lane", "tram_lane"]);
  assert.equal(types(spalena).filter((t) => t === "lane").length, 2);
  // OSM counts no lanes: the tram shares the lane with the cars.
  const shared = road(9, { embedded_rails: "tram", highway: "tertiary" }, { extra: tracks });
  assert.ok(types(shared).every((t) => t !== "tram_lane" && t !== "tramway"));
  assert.ok(types(shared).includes("tram_mixed"));
  // MTVU 705 between two roadways: a raised bed; 7 m wide without a surface in OSM: gravel, as an estimate.
  const bed = street([[701, 6.5], [705, 7], [701, 6.5]], { highway: "tertiary" }, { extra: tracks });
  const beds = bed.segments.filter((s) => s.type === "tramway");
  assert.equal(beds.length, 2);
  assert.ok(beds.every((s) => s.bed === "gravel" && s.bedGuess));
  // Tracks through a green area: a bed of grass. Buses on the track (psv=yes): a part for trams and buses.
  const grass = street([[701, 6.5], [400, 7], [701, 6.5]], { highway: "tertiary" }, { extra: [tram(-1.5, { psv: "yes" }), tram(1.5)], axis: 6.75 });
  const g = grass.segments.filter((s) => s.type === "tramway");
  assert.deepEqual(g.map((s) => s.bed), ["grass", "grass"]);
  assert.equal(g.filter((s) => s.withBus).length, 1);
});

test("druh tramvaje projde kontrolou uloženého profilu", () => {
  const p = cleanProfile({ segments: [{ type: "tramway", width: 3.5, bed: "gravel", withBus: true }, { type: "tramway", width: 3.5, bed: "beton" }, { type: "tram_lane", width: 3, withBus: "ano" }] });
  assert.equal(p.segments[0].bed, "gravel");
  assert.equal(p.segments[0].withBus, true);
  assert.equal(p.segments[1].bed, undefined);
  assert.equal(p.segments[2].withBus, undefined);
});

test("třída TSK: skupina ČSN 73 6110 pro varování o šířce pruhu", () => {
  assert.equal(classGroup({ mk: 1 }), "local1");
  assert.equal(classGroup({ mk: 0, road: 2 }), "road2");
  assert.equal(classGroup({ motorway: 1, mk: 1 }), "motorway");
  assert.equal(classGroup({ mk: 0, road: 0 }), null);
  const lvl = (width, roadClass) => checkRules({ segments: [{ type: "lane", width, roadClass }] }).map((f) => f.level).join();
  assert.equal(lvl(2.9, "local1"), "min", "sběrná: pod 3 m");
  assert.equal(lvl(3, "local2"), "");
  assert.equal(lvl(2.9, "local3"), "zaklad", "obslužná: 2,75–3 m");
  assert.equal(lvl(2.7, "local3"), "min");
  assert.equal(lvl(2.6, "local4"), "zaklad", "zklidněná: 2,5–2,75 m");
  assert.equal(lvl(3.25, "motorway"), "zaklad", "dálnice: 3,5 m");
  assert.equal(lvl(2.9, undefined), "zaklad", "bez třídy jako dřív");
  assert.equal(lvl(2.4, undefined), "min");
  // A lane added in the design takes the class of the street's other lanes.
  const added = checkRules({ segments: [{ type: "lane", width: 3.2, roadClass: "local1" }, { type: "lane", width: 2.9 }] });
  assert.deepEqual(added.map((f) => `${f.i}:${f.level}`), ["1:min"]);
});

test("jednosměrka s cyklisty v protisměru: vozovka 4 m, nejméně 3 m (Manuál C.2)", () => {
  const ip4c = [{ k: "oneway", plate: "contraflow" }];
  const lvl = (segs) => checkRules({ segments: segs }).map((f) => `${f.i}:${f.level}`).join();
  const park = { type: "parking", width: 2, orient: "parallel" };
  assert.equal(lvl([park, { type: "lane", width: 3.5, signs: ip4c }, park]), "1:zaklad");
  assert.equal(lvl([{ type: "lane", width: 2.9, signs: ip4c }]), "0:min");
  // Lane and hard shoulder count together (Orlická 4,5 + 1,1 m); no lane warning of its own.
  assert.equal(lvl([park, { type: "sharrow_lane", width: 3, signs: ip4c }, { type: "shoulder", width: 1.1 }, park]), "");
  // A contraflow cycle lane: the lane is checked as a lane.
  assert.equal(lvl([{ type: "cycle_lane", width: 1.5 }, { type: "lane", width: 3.5, signs: ip4c }]), "");
  assert.equal(lvl([{ type: "lane", width: 3.5, signs: [{ k: "oneway" }] }]), "");
});

test("menší než cyklostezka 2,5 m, nástupiště 2 m a řadicí pruh 2,5 m: oranžově", () => {
  const lvl = (seg) => checkRules({ segments: [seg] }).map((f) => f.level).join();
  assert.equal(lvl({ type: "cycle_track", width: 1.2 }), "zaklad");
  assert.equal(lvl({ type: "cycle_track", width: 2.5 }), "");
  assert.equal(lvl({ type: "platform", width: 1.5 }), "zaklad");
  assert.equal(lvl({ type: "platform", width: 2 }), "");
  assert.equal(lvl({ type: "lane", width: 2.6, turn: "left", roadClass: "local1" }), "", "řadicí lane od 2,5 m");
  assert.equal(lvl({ type: "lane", width: 2.2, turn: "left" }), "zaklad");
});

test("strop pruhu v MK I je 3,75 m, zbytek je krajnice", () => {
  const section = techLines({ features: [{ attributes: { CTMTP_KOD: "od_usek", MK: 1, SIL: 0, DALNICE: 0, TYP: 3 }, geometry: { paths: [[[ll(0.5, -50).lon, ll(0.5, -50).lat], [ll(0.5, 50).lon, ll(0.5, 50).lat]]] } }] }, frame);
  const p = road(10.5, { highway: "secondary" }, { lines: section });
  assert.deepEqual(lanes(p).map((s) => s.width), [3.75, 3.75]);
  assert.ok(lanes(p).every((s) => s.roadClass === "local1"));
  assert.equal(p.segments.filter((s) => s.type === "shoulder").length, 2);
  // 8.6 m: MK I leaves a shoulder, elsewhere the rest under 1 m stays in the lanes (at 10.5 m both have 3.75 m, roomylane).
  assert.deepEqual(lanes(road(8.6, { highway: "secondary" }, { lines: section })).map((s) => s.width), [3.75, 3.75]);
  assert.deepEqual(lanes(road(8.6, { highway: "secondary" })).map((s) => s.width), [4.3, 4.3]);
});

test("povrch tělesa bez údajů: autobusy asfalt, široké mezi vozovkami a těleso u kraje štěrk, jinak panely", () => {
  const tram = (x, tags = {}) => ({ type: "way", id: 40 + x, tags: { railway: "tram", ...tags }, geometry: line(x) });
  const beds = (p) => p.segments.filter((s) => s.type === "tramway");
  const kinds = (p) => beds(p).map((s) => s.bed).join();
  // Between two carriageways: 7 m gravel, 5.5 m panels.
  assert.equal(kinds(street([[701, 6.5], [705, 7], [701, 6.5]], { highway: "tertiary" }, { extra: [tram(-1.5), tram(1.5)] })), "gravel,gravel");
  assert.equal(kinds(street([[701, 6.5], [705, 5.5], [701, 6.5]], { highway: "tertiary" }, { extra: [tram(-1.5), tram(1.5)] })), "panels,panels");
  // Buses on a track (psv=yes): asphalt, both tracks of the bed.
  assert.equal(kinds(street([[701, 6.5], [705, 7], [701, 6.5]], { highway: "tertiary" }, { extra: [tram(-1.5, { psv: "yes" }), tram(1.5)] })), "asphalt,asphalt");
  // Beside the street (a roadway on one side only): gravel.
  const side = street([[705, 7], [701, 6.5]], { highway: "tertiary" }, { extra: [tram(-4.75), tram(-1.75)], axis: 3.5 });
  assert.equal(kinds(side), "gravel,gravel");
  // OSM's surface wins and is no estimate; asphalt is a surface of its own.
  const osm = street([[701, 6.5], [705, 7], [701, 6.5]], { highway: "tertiary" }, { extra: [tram(-1.5, { surface: "asphalt" }), tram(1.5)] });
  assert.equal(kinds(osm), "asphalt,asphalt");
  assert.ok(beds(osm).every((s) => !s.bedGuess));
  // Every estimate stays marked; a bed of asphalt passes the check of a saved profile.
  assert.ok(beds(side).every((s) => s.bedGuess));
  assert.equal(cleanProfile({ segments: [{ type: "tramway", width: 3.5, bed: "asphalt" }] }).segments[0].bed, "asphalt");
});

test("povrch tělesa z ortofota: zelená je tráva, jinak rozhodne pravidlo", () => {
  const tracks = [-1.5, 1.5].map((x) => ({ type: "way", id: 50 + x, tags: { railway: "tram" }, geometry: line(x) }));
  const run = (look) => street([[701, 6.5], [705, 7], [701, 6.5]], { highway: "tertiary" }, { extra: tracks, ortho: { look } });
  const got = [];
  const grass = run((s, e, rails) => { got.push([s, e, rails.length]); return { kind: "grass" }; });
  assert.deepEqual(grass.segments.filter((s) => s.type === "tramway").map((s) => [s.bed, s.bedGuess]), [["grass", true], ["grass", true]]);
  assert.equal(got.length, 1, "jedno těleso, jeden pohled");
  assert.equal(got[0][2], 2, "obě koleje tělesa");
  assert.ok(Math.abs(got[0][1] - got[0][0] - 7) < 0.01);
  // Nothing seen (shade, no answer): the rule.
  assert.deepEqual(run(() => null).segments.filter((s) => s.type === "tramway").map((s) => s.bed), ["gravel", "gravel"]);
});

// Synthetic orthophoto rows (bedPixels: rows across the cut, pixels along the street).
const rows = (n, len, f, res = 0.25) => { const r = Array.from({ length: n }, (_, i) => Array.from({ length: len }, (_, j) => f(i, j))); r.res = res; return r; };
test("třídění pixelů tělesa: tráva podle zelené, stín a chybějící pixely nic", () => {
  assert.equal(classifyBed(rows(20, 24, () => [105, 118, 88])).kind, "grass", "matná tráva ortofota");
  assert.equal(classifyBed(rows(20, 24, () => [120, 112, 105])).kind, null, "štěrk, panels");
  assert.equal(classifyBed(rows(20, 24, (i, j) => (j % 2 ? [105, 118, 88] : [128, 128, 128]))).kind, "grass", "půl na půl");
  assert.equal(classifyBed(rows(20, 24, (i, j) => (j % 4 ? [128, 128, 128] : [105, 118, 88]))).kind, null, "čtvrtina zelená");
  assert.equal(classifyBed(rows(20, 24, () => [20, 25, 20])), null, "stín");
  assert.equal(classifyBed(rows(1, 24, () => [105, 118, 88])), null, "málo pixelů");
  assert.equal(classifyBed(rows(20, 24, () => null)), null, "mimo obrázek");
});

test("pixely tělesa: bez kolejnic a okrajů, pražce se opakují", () => {
  // A cut along x (t), the street along y; rails of a track at t = 0 at ±0.7175 m.
  const seen = [];
  const px = bedPixels((x, y) => { seen.push(x); return [100, 100, 100]; }, -3.5, 3.5, [0], (t) => [t, 0], [0, 1], 0.25);
  assert.ok(px.length > 0);
  assert.ok(seen.every((x) => Math.abs(Math.abs(x) - 0.7175) >= 0.3 - 1e-9), "kolejnice vynechané");
  assert.ok(seen.every((x) => x >= -3.1 - 1e-9 && x <= 3.1 + 1e-9), "okraje vynechané");
  assert.ok(px.some((r) => r.sleeper) && px.some((r) => !r.sleeper));
  // Sleepers every 0.7 m at 0.1 m/px: a clear repeat; an even surface with noise: none.
  const sleepers = Array.from({ length: 60 }, (_, j) => (j % 7 < 2 ? [170, 165, 160] : [110, 104, 98]));
  assert.ok(sleeperRepeat(sleepers, 0.1) > 0.6);
  let seed = 7;
  const even = Array.from({ length: 60 }, () => { seed = (seed * 1103515245 + 12345) % 2147483648; const v = 125 + (seed % 11); return [v, v, v]; });
  assert.ok(sleeperRepeat(even, 0.1) < 0.4);
  assert.equal(sleeperRepeat([...sleepers.slice(0, 10), null], 0.1), null);
});

// A PNG of one colour (RGB, 8 bits), as ČÚZK's WMS answers.
function solidPng(w, h, [r, g, b]) {
  const crc = (buf) => { let c = ~0; for (const x of buf) { c ^= x; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); } return ~c >>> 0; };
  const chunk = (name, data) => { const out = Buffer.alloc(12 + data.length); out.writeUInt32BE(data.length, 0); out.write(name, 4, "ascii"); data.copy(out, 8); out.writeUInt32BE(crc(out.subarray(4, 8 + data.length)), 8 + data.length); return out; };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) raw.set([r, g, b], y * (w * 3 + 1) + 1 + x * 3);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
test("ortofoto tělesa: jeden obrázek jen u řezu přes koleje, chyba nechá pravidlo", async () => {
  const tram = (x) => ({ type: "way", id: 60 + x, tags: { railway: "tram" }, geometry: line(x) });
  const osm = { elements: [tram(-1.5), tram(1.5)] };
  assert.deepEqual(tramOffsets(osm, frame, [0, 0], [0, 1], 40).map((t) => Math.round(t * 10) / 10).sort(), [-1.5, 1.5]);
  const urls = [];
  const green = (url) => { urls.push(url); return Promise.resolve(new Response(solidPng(60, 60, [105, 118, 88]))); };
  const o = await bedOrtho({ osm, frame, dir: [0, 1], fetchImpl: green });
  assert.equal(urls.length, 1);
  assert.match(urls[0], /ORTOFOTO\/MapServer\/WMSServer.*format=image%2Fpng/);
  const at = (t) => [-t, 0]; // t = −x, as street() lays the cut
  assert.equal(o.look(-3.5, 3.5, [-1.5, 1.5], at, [0, 1]).kind, "grass");
  // No tracks: no request. A failed answer or a broken image: null, the rules decide.
  assert.equal(await bedOrtho({ osm: { elements: [] }, frame, dir: [0, 1], fetchImpl: green }), null);
  assert.equal(urls.length, 1);
  assert.equal(await bedOrtho({ osm, frame, dir: [0, 1], fetchImpl: () => Promise.resolve(new Response("", { status: 503 })) }), null);
  assert.equal(await bedOrtho({ osm, frame, dir: [0, 1], fetchImpl: () => Promise.reject(new Error("timeout")) }), null);
  assert.equal(await bedOrtho({ osm, frame, dir: [0, 1], fetchImpl: () => Promise.resolve(new Response("<html>")) }), null);
});

// Parking on the sidewalk from OSM (on_kerb, half_on_kerb; Bára 10. 11. 2026): the car's strip comes out of the
// sidewalk at the kerb (on_kerb), or half of it out of the sidewalk and half out of the roadway (half_on_kerb).
const parts = (p) => p.segments.map((s) => `${s.type}${s.position ? "/" + s.position : ""} ${s.width}`);

test("stání na chodníku: auto z chodníku u obruby, zbytek chodníku zůstává, vozovka beze změny", () => {
  assert.deepEqual(parts(road(6, { "parking:both": "on_kerb" })),
    ["sidewalk 1", "parking/on_kerb 2", "lane 3", "lane 3", "parking/on_kerb 2", "sidewalk 1"]);
  // One side only; the old scheme parking:lane:<side>:parallel=on_kerb alike.
  assert.deepEqual(parts(road(6, { "parking:right": "on_kerb" })).filter((x) => x.startsWith("parking")), ["parking/on_kerb 2"]);
  assert.deepEqual(parts(road(6, { "parking:lane:right": "parallel", "parking:lane:right:parallel": "on_kerb" })).filter((x) => x.startsWith("parking")), ["parking/on_kerb 2"]);
  // No estimate in the roadway beside cars on the sidewalk.
  assert.equal(guessed(road(10, { "parking:both": "on_kerb" })), 0);
});

test("stání napůl na chodníku: jedna část přes obrubu, 1 m z chodníku a 1 m z vozovky", () => {
  const p = road(8, { "parking:both": "half_on_kerb" });
  assert.deepEqual(parts(p), ["sidewalk 2", "parking/half_on_kerb 2", "lane 3", "lane 3", "parking/half_on_kerb 2", "sidewalk 2"]);
  assert.equal(p.notice, undefined);
  assert.deepEqual(parts(road(8, { "parking:lane:both": "parallel", "parking:lane:both:parallel": "half_on_kerb" })), parts(p));
  // § 25(3) holds here too: a two-way street of 6 m keeps 4 m; the cars stay (the data say so), the notice says it.
  const narrow = road(6, { "parking:both": "half_on_kerb" });
  assert.deepEqual(parts(narrow), ["sidewalk 2", "parking/half_on_kerb 2", "lane 4", "parking/half_on_kerb 2", "sidewalk 2"]);
  assert.match(narrow.notice, /zůstává 4,00 m\. § 25 odst\. 3 .* žádá 6,00 m/);
});

test("stání na úzkém chodníku: auto užší, chodníku zůstane 0,5 m; na příliš úzkém žádné", () => {
  // Perpendicular on a sidewalk of 3 m: 2.5 m of the 5 m, the notice says so, the rules warn.
  const p = road(6, { "parking:right": "on_kerb", "parking:right:orientation": "perpendicular" });
  assert.deepEqual(parts(p).filter((x) => /parking|sidewalk/.test(x)), ["sidewalk 3", "parking/on_kerb 2.5", "sidewalk 0.5"]);
  assert.match(p.notice, /užší a chodníku zbývá 0,50 m/);
  const warn = checkRules(p).map((f) => f.text).join(" ");
  assert.match(warn, /zbytek chodníku vedle stání na chodníku/);
  // Sidewalks of 1.2 m between the houses and a roadway of 6 m: no car fits, none is drawn, the notice says so.
  const polys = [rect(601, -15, -4.2), rect(702, -4.2, -3), rect(701, -3, 3), rect(702, 3, 4.2), rect(601, 4.2, 15)];
  const way = { type: "way", id: 1, tags: { highway: "residential", "parking:both": "on_kerb" }, geometry: line(0) };
  const tight = deriveOn({ polys, elements: [way], frame, way, inZps: false });
  assert.equal(tight.segments.filter((s) => s.type === "parking").length, 0);
  assert.match(tight.notice, /chodník má jen 1,20 m, auta nejsou nakreslena/);
});

test("poloha stání projde kontrolou, odkazem a do Streetmixu", async () => {
  const p = cleanProfile({ segments: [{ type: "parking", width: 2, position: "half_on_kerb" }, { type: "parking", width: 2, position: "vedle" }, { type: "sidewalk", width: 2, position: "on_kerb" }, { type: "parking", width: 2, position: "on_kerb" }] });
  assert.deepEqual(p.segments.map((s) => s.position), ["half_on_kerb", undefined, undefined, "on_kerb"]);
  const back = await unpackProfile(await packProfile(p));
  assert.equal(back.segments[0].position, "half_on_kerb");
  const sm = toStreetmix(p, "Test").data.street.segments;
  assert.deepEqual(sm.map((s) => [s.type, s.elevation > 0]), [["parking-lane", false], ["parking-lane", false], ["sidewalk", true], ["parking-lane", true]]);
});

test("pruh BUS z bus:lanes=yes se zavřeným pruhem (access:lanes=no), s cyklisty (share_busway)", () => {
  // Českobrodská (way 112501241).
  const tags = { highway: "primary", lanes: "3", "lanes:forward": "2", "lanes:backward": "1", "bus:lanes:forward": "|yes", "access:lanes:forward": "|no", "cycleway:right": "share_busway" };
  const types = (t) => road(13.5, t).segments.map((s) => s.type).filter((x) => x !== "shoulder");
  assert.equal(types(tags).filter((x) => x === "bus_bike").length, 1);
  // Without the closed lane buses only may use an ordinary lane.
  const open = { ...tags }; delete open["access:lanes:forward"];
  assert.equal(types(open).filter((x) => x.startsWith("bus")).length, 0);
});

test("nabídka značek podle části: dálnice ne pod chodníkem, parkoviště jen u stání", () => {
  assert.equal(signFits("ip14a", "sidewalk"), false);
  assert.equal(signFits("ip14a", "lane"), true);
  assert.equal(signFits("ip11a", "parking"), true);
  assert.equal(signFits("ip11a", "lane"), false);
  assert.equal(signFits("b30", "sidewalk"), true);
  assert.equal(signFits("ip20a", "bus_bike"), true);
  assert.equal(signFits("b29", "green"), false);
});

// The widths of CLAUDE.md, each tried on both sides of its limit.
const kinds = (p) => p.segments.map((s) => s.type);
const widthsOf = (p, type) => p.segments.filter((s) => s.type === type).map((s) => +s.width.toFixed(2));

test("cyklopruh z OSM: 1,50 u obruby, 1,75 vedle podélného stání, 2,00 vedle kolmého", () => {
  const bike = { highway: "tertiary", "cycleway:right": "lane" };
  assert.deepEqual(widthsOf(road(12, bike), "cycle_lane"), [1.5]);
  assert.deepEqual(widthsOf(road(14, { ...bike, "parking:right": "lane" }), "cycle_lane"), [1.75]);
  assert.deepEqual(widthsOf(road(16, { ...bike, "parking:right": "lane", "parking:right:orientation": "perpendicular" }), "cycle_lane"), [2]);
});

test("krajnice se kreslí až od 1 m, menší zbytek zůstane v pruzích (strop pruhu 4 m)", () => {
  // Secondary: lanes of 4 m at most. 8.8 m leaves 0.8 m, kept in the lanes; 9.6 m leaves 1.6 m, so the lanes are 3.75 m (roomylane).
  assert.deepEqual(widthsOf(road(8.8, { highway: "secondary" }), "lane"), [4.4, 4.4]);
  assert.ok(!kinds(road(8.8, { highway: "secondary" })).includes("shoulder"));
  assert.deepEqual(widthsOf(road(9.6, { highway: "secondary" }), "shoulder"), [1.05, 1.05]);
  // One at each curb.
  assert.deepEqual(widthsOf(road(10.2, { highway: "secondary" }), "shoulder"), [1.35, 1.35]);
});

test("počet pruhů podle šířky (?off=lanesbywidth): hlavní silnice bez počtu pruhů v OSM má pruhy podle šířky vozovky, místní ulice ne", () => {
  const on = (f) => f();
  const offW = (f) => { globalThis.PROFILY_OPTS = { off: "lanesbywidth" }; try { return f(); } finally { delete globalThis.PROFILY_OPTS; } };
  // A one-way avenue of 11.4 m: three lanes, not one of 4 m and two shoulders of 3.7 m.
  assert.deepEqual(on(() => widthsOf(road(11.4, { highway: "secondary", oneway: "yes" }), "lane")), [3.8, 3.8, 3.8]);
  // Two-way: an even number (15 m: four lanes); OSM's count decides where it has one.
  assert.equal(on(() => widthsOf(road(15, { highway: "primary" }), "lane")).length, 4);
  assert.equal(on(() => widthsOf(road(15, { highway: "primary", lanes: "2" }), "lane")).length, 2);
  // A local street keeps its wide lane; ?off=lanesbywidth the old one lane.
  assert.equal(on(() => widthsOf(road(11.4, { oneway: "yes", "parking:both": "no" }), "lane")).length, 1);
  assert.equal(offW(() => widthsOf(road(11.4, { highway: "secondary", oneway: "yes" }), "lane")).length, 1);
  // A roundabout keeps OSM's default.
  assert.equal(on(() => widthsOf(road(11.4, { highway: "secondary", oneway: "yes", junction: "roundabout" }), "lane")).length, 1);
});

test("počet pruhů podle šířky na tertiary nejdřív odečte místo na stání (?off=lanesparkfirst; Fable 2. 12. 2026, Nezvalova)", () => {
  const offP = (f) => { globalThis.PROFILY_OPTS = { off: "lanesparkfirst" }; try { return f(); } finally { delete globalThis.PROFILY_OPTS; } };
  // 13.4 m of a tertiary road: 2 lanes (9.4 m after 2 × 2 m), not 4 of 3.34 m.
  assert.equal(widthsOf(road(13.4, { highway: "tertiary" }), "lane").length, 2);
  assert.equal(offP(() => widthsOf(road(13.4, { highway: "tertiary" }), "lane")).length, 4);
  // Parking tagged no on both sides: the whole width counts.
  assert.equal(widthsOf(road(13.4, { highway: "tertiary", "parking:both": "no" }), "lane").length, 4);
  // A secondary road keeps the count by its whole width.
  assert.equal(widthsOf(road(13.4, { highway: "secondary" }), "lane").length, 4);
});

test("v místní ulici je strop pruhu 4,5 m", () => {
  const p = road(9.5, { "parking:both": "no" });
  assert.deepEqual(widthsOf(p, "lane"), [4.75, 4.75], "0,5 m navíc zůstane v pruzích");
  assert.deepEqual(widthsOf(road(10.6, { "parking:both": "no" }), "shoulder"), [1.55, 1.55]);
});

test("dvousměrná ulice s jednou osou má polovinu pruhů každým směrem, jeden pruh bez šipky", () => {
  const dirs = (p) => lanes(p).map((s) => s.dir ?? "-");
  assert.deepEqual(dirs(road(7, { highway: "tertiary", lanes: "2" })), ["backward", "forward"]);
  assert.deepEqual(dirs(road(14, { highway: "secondary", lanes: "4" })), ["backward", "backward", "forward", "forward"]);
  // The axis off the middle of the roadway changes nothing (Jihlava, Polenská).
  assert.deepEqual(dirs(road(7, { highway: "tertiary", lanes: "2" }, { axis: 2.5 })), ["backward", "forward"]);
  assert.deepEqual(dirs(road(4, { highway: "residential", lanes: "1", "parking:both": "no" })), ["-"]);
  assert.deepEqual(dirs(road(7, { highway: "secondary", oneway: "yes", lanes: "2" })), ["forward", "forward"]);
});

test("úzký pruh dlažby u domu se zelení za ním je okapový chodník (zpevněná plocha), ne chodník pod minimem", () => {
  // Bára, Vysoké Mýto, Komenského: house · 0,70 m · green 6,30 m · sidewalk · roadway.
  const p = street([[400, 6.3], [702, 2.25], [701, 7]], {}, { walk: 0.7 });
  assert.deepEqual(parts(p).slice(0, 3), ["paved_area 0.7", "green 6.3", "sidewalk 2.25"]);
  assert.ok(!checkRules(p).some((x) => x.i === 0), "u domu žádné varování (to na druhé straně u vozovky zůstává)");
  // A sidewalk of 0.7 m beside the roadway stays a sidewalk (too narrow, and the rules say so).
  assert.equal(parts(street([[701, 7]], {}, { walk: 0.7 }))[0], "sidewalk 0.7");
});

test("zatravňovací dlažba z OSM (surface=grass_paver) je propustný povrch", () => {
  // Bára 12. 11. 2026: the one rainwater object the data show along streets (about 300 car parks and 900 ways in Czechia).
  const area = { type: "area", id: 9, tags: { amenity: "parking", surface: "grass_paver" }, geometry: [ll(-6.5, -10), ll(-3.5, -10), ll(-3.5, 10), ll(-6.5, 10), ll(-6.5, -10)] };
  const path = { type: "way", id: 8, tags: { highway: "footway", surface: "grass_paver" }, geometry: line(5) };
  const p = street([[701, 7]], {}, { extra: [area, path] });
  const walks = p.segments.filter((s) => s.type === "sidewalk");
  assert.deepEqual(walks.map((s) => !!s.permeable), [true, true], parts(p).join(" | "));
  assert.ok(!p.segments.some((s) => s.type === "lane" && s.permeable), "vozovka zůstává");
  assert.ok(!street([[701, 7]], {}).segments.some((s) => s.permeable));
});

test("nezpevněný povrch z OSM (mlat, štěrk, hlína) je zvlášť od propustné dlažby", () => {
  // Bára: unpaved cycle paths and footways soak the rain in too, but are no paving (5.1.2).
  const path = (x, surface) => ({ type: "way", id: 10 + x, tags: { highway: "cycleway", surface }, geometry: line(x) });
  const p = street([[701, 7]], {}, { extra: [path(5, "compacted"), path(-5, "grass_paver")] });
  // The cycleways make the sidewalks paths for cyclists (derive.js); their surfaces follow the ways.
  assert.deepEqual(p.segments.filter((s) => s.permeable).map((s) => s.permeable), [true, "unpaved"], p.segments.map((s) => `${s.type} ${s.permeable}`).join(" | "));
  assert.ok(!street([[701, 7]], {}, { extra: [path(5, "asphalt")] }).segments.some((s) => s.permeable));
});

test("průchod nad ulicí (pás „ostatní stavby“ po celém řezu, ulice jím vede) není zeď: ulice se odhadne z OSM (Na Klaudiánce, 17. 11. 2026)", () => {
  const cut = (piece) => {
    const way = { type: "way", id: 1, tags: { highway: "residential", lanes: "2", sidewalk: "both" }, geometry: line(0) };
    return deriveOn({ polys: [piece], elements: [way], frame, way, inZps: false }).segments.map((s) => s.type);
  };
  const through = cut(rect(602, -25, 25));
  assert.ok(!through.includes("wall"), "žádná zeď");
  assert.equal(through.filter((t) => t === "lane").length, 2, "dva pruhy z OSM");
  // A piece under 10 m is a structure of its own (a wall, a gate): it stays what the map says.
  assert.deepEqual(cut(rect(602, -4, 4)), ["wall"]);
});

test("osy kolejí blíž než 2,5 m jsou jedna kolej (výhybka v křižovatce), souběžná dvoukolejka zůstává (Smetanovo nábřeží, 17. 11. 2026)", () => {
  const trams = (xs) => {
    const extra = xs.map((x, i) => ({ type: "way", id: 100 + i, tags: { railway: "tram" }, geometry: line(x) }));
    return road(36, { embedded_rails: "tram", lanes: "2" }, { extra }).segments.filter((s) => s.type === "tram_lane").length;
  };
  assert.equal(trams([-1.6, 0, 1.6, 4.7]), 2, "čtyři osy 1,6, 1,6 a 3,1 m od sebe jsou dvě koleje");
  assert.equal(trams([-1.5, 1.5]), 2, "dvoukolejka s osovou vzdáleností 3 m");
  assert.equal(trams([0]), 1);
});

// Calle de Yolanda de Bar, Avenida Sáinz de Varanda in Zaragoza (evaluation/archive/unification/measure2, 25. 11. 2026).
test("chodník mezi dvěma vozovkami zůstane chodníkem, když se zákonné stání odloží", () => {
  const poly = [rect(601, -24, -19), rect(702, -19, -16), rect(701, -16, -8), rect(702, -8, -4), rect(701, -4, 4), rect(702, 4, 7), rect(601, 7, 12)];
  const ways = [1, 2].map((id) => ({ type: "way", id, tags: { highway: "residential", oneway: "yes", lanes: "1" }, geometry: line(id === 1 ? 0 : -12) }));
  const derive = (extra) => deriveOn({ polys: poly, elements: ways, frame, way: ways[0], inZps: false, ...extra });
  const types = (p) => p.segments.map((s) => s.type).join(" ");
  const withLaw = derive({}), at = lawKerbs(withLaw);
  assert.ok(at.length >= 2 && !types(withLaw).includes("median"), types(withLaw));
  assert.ok(types(derive({ noParkGuess: true })).includes("median"), "bez znalosti zákonného stání ostrůvek");
  const again = derive({ noParkGuess: true, lawAt: at });
  assert.ok(!types(again).includes("median") && !types(again).includes("parking"), types(again));
});

test("koleje mezi dvěma jednosměrnými vozovkami (OSM bez embedded_rails) jsou samostatné těleso, i když mapa kreslí jednu vozovku (Střelničná, 23. 11. 2026)", () => {
  const rev = (x) => [ll(x, 60), ll(x, -60)];
  const types = (tags) => {
    const back = { type: "way", id: 2, tags: { highway: "secondary", oneway: "yes", lanes: "2", ...tags }, geometry: rev(7) };
    const extra = [back, ...[-1.5, 1.5].map((x, i) => ({ type: "way", id: 100 + i, tags: { railway: "tram" }, geometry: line(x) }))];
    return road(24, { highway: "secondary", oneway: "yes", lanes: "2", ...tags }, { axis: -7, extra }).segments.map((s) => s.type).filter((t) => t !== "sidewalk" && t !== "building");
  };
  assert.deepEqual(types({}), ["lane", "lane", "tramway", "tramway", "lane", "lane"]);
  // Rails in the roadway (embedded_rails): the tracks stay in it.
  assert.ok(!types({ embedded_rails: "tram" }).includes("tramway"));
});

test("OSM parking=lane bez orientace je podélné stání, ne šikmé podle hloubky plochy (Klánovická, 23. 11. 2026)", () => {
  const area = (tags) => ({ type: "area", id: 9, tags: { amenity: "parking", parking: "lane", ...tags }, geometry: [ll(-3.25, -10), ll(0.25, -10), ll(0.25, 10), ll(-3.25, 10), ll(-3.25, -10)] });
  // The axis beside the area (an area under the axis covers the carriageway and is left out).
  const orient = (tags) => road(6.5, { lanes: "2" }, { axis: 2, extra: [area(tags)] }).segments.find((s) => s.type === "parking")?.orient;
  assert.equal(orient({}), "parallel");
  assert.equal(orient({ orientation: "diagonal" }), "angled");
});

test("podélné stání z OSM (parking=lane) je nejvýš 2,5 m široké, zbytek hrubého polygonu je vozovka (Klánovická, 27. 11. 2026)", () => {
  const area = { type: "area", id: 9, tags: { amenity: "parking", parking: "lane" }, geometry: [ll(-4.4, -10), ll(-0.5, -10), ll(-0.5, 10), ll(-4.4, 10), ll(-4.4, -10)] };
  const width = () => road(6.5, { lanes: "2" }, { axis: 2, extra: [area] }).segments.filter((s) => s.type === "parking").map((s) => s.width);
  const w = width();
  assert.ok(w.length && w.every((x) => x <= 2.55), w);
});

test("pojmenovaná služební cesta přes pole je ulice, kterou mapa povrchů nemá: odhad z OSM (Devětsilová, 23. 11. 2026)", () => {
  const cut = (tags) => {
    const way = { type: "way", id: 1, tags: { highway: "service", ...tags }, geometry: line(0) };
    return deriveOn({ polys: [rect(100, -40, 40)], elements: [way], frame, way, inZps: false });
  };
  assert.ok(cut({ name: "Devětsilová" }).estimate);
  assert.ok(!cut({}).estimate, "nepojmenovaná polní cesta zůstává, jak ji mapa má");
});

test("odbočovací pruh je jen pruh bez šipky rovně (Fable 2. 12. 2026, Colombo Street: left;through)", async () => {
  const { turnOnly } = await import("../app/public/norms.js");
  assert.equal(turnOnly({ turn: "left" }), true);
  assert.equal(turnOnly({ turn: "left;right" }), true);
  assert.equal(turnOnly({ turn: "left;through" }), false);
  assert.equal(turnOnly({ turn: "through" }), false);
  assert.equal(turnOnly({}), false);
});

test("záliv kolmého stání podél ulice (plocha 25 × 6,7 m) je stání ulice, ?off=parkbay ne (Michalovce, Okružná, 2. 12. 2026)", () => {
  const bay = { type: "area", id: 11, tags: { amenity: "parking" }, geometry: [ll(-10.2, -12.5), ll(-3.5, -12.5), ll(-3.5, 12.5), ll(-10.2, 12.5), ll(-10.2, -12.5)] };
  const kinds = (p) => p.segments.filter((s) => s.type === "parking").map((s) => s.width);
  const p = street([[701, 7]], {}, { extra: [bay] });
  assert.ok(kinds(p).some((w) => w > 6), parts(p).join(" | "));
  const was = ORTHO_P.off;
  ORTHO_P.off = new Set(["parkbay"]);
  try { assert.ok(!kinds(street([[701, 7]], {}, { extra: [bay] })).some((w) => w > 6)); } finally { ORTHO_P.off = was; }
});
