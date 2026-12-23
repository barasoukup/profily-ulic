// A tram track added in the editor next to another one (app/public/app/track-pair.js).
import test from "node:test";
import assert from "node:assert/strict";
import { pairTracks } from "../app/public/app/track-pair.js";

const track = (dir = "forward", source = "user") => ({ type: "tramway", width: 3.5, dir, source });
const lane = () => ({ type: "lane", width: 3, dir: "forward", source: "user" });
const dirs = (segs, at, leftHand) => { pairTracks(segs, at, leftHand); return segs.map((s) => s.dir); };

test("the second track added makes a pair: the right one goes away from the viewer, the left one towards", () => {
  assert.deepEqual(dirs([lane(), track(), track(), lane()], 2), ["forward", "backward", "forward", "forward"]);
  assert.deepEqual(dirs([track(), track()], 0), ["backward", "forward"]);
});
test("where traffic keeps left, the pair is the other way round", () => {
  assert.deepEqual(dirs([track(), track()], 1, true), ["forward", "backward"]);
});
test("a track from the data keeps its direction, the new one goes against it", () => {
  assert.deepEqual(dirs([track("forward", "osm"), track()], 1), ["forward", "backward"]);
  assert.deepEqual(dirs([track("backward", "osm"), track()], 1), ["backward", "forward"]);
});
test("a track on its own, a third track and another part keep the default direction", () => {
  assert.deepEqual(dirs([lane(), track(), lane()], 1), ["forward", "forward", "forward"]);
  assert.deepEqual(dirs([track("backward"), track(), track()], 2), ["backward", "forward", "forward"]);
  assert.deepEqual(dirs([track(), lane()], 1), ["forward", "forward"]);
});
