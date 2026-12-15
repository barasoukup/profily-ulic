// Parking by the vote of the cuts along the section (derive/park-vote.js; Bára 15. 12. 2026).
import { test } from "node:test";
import assert from "node:assert/strict";
import { parkingVote, withParkingVote } from "../app/public/derive/park-vote.js";

const seg = (type, width, source = "estimate") => ({ type, width, source });
const lanes = (l = 3.5) => [seg("lane", l, "osm"), seg("lane", l, "osm")];
const cut = (segs, bearing = 10) => ({ segments: segs, bearing });
const walk = seg("sidewalk", 2, "dtm");
const parked = (src = "orthophoto") => cut([walk, seg("parking", 2.2, src), ...lanes(3), walk]);
const bare = (l = 3.5) => cut([walk, ...lanes(l), walk]);

test("most cuts along park at a kerb: parking added there from the lane beside", () => {
  const vote = parkingVote([bare(5), parked(), parked(), parked(), bare()]);
  assert.deepEqual(Object.keys(vote), ["left"]);
  assert.equal(vote.left.n, 3);
  const { segments, changed } = withParkingVote(bare(5).segments, vote);
  assert.deepEqual(changed, ["left"]);
  assert.deepEqual(segments.map((s) => [s.type, s.width]), [["sidewalk", 2], ["parking", 2.2], ["lane", 3.9], ["lane", 3.9], ["sidewalk", 2]]);
});

test("no room beside the lanes: nothing added", () => {
  const vote = parkingVote([bare(3), parked(), parked(), parked()]);
  assert.deepEqual(withParkingVote(bare(3).segments, vote).changed, []);
});

test("a guessed parking most cuts along do not have is dropped into the lane, the rest a shoulder", () => {
  const vote = parkingVote([parked(), bare(), bare(), bare()]);
  assert.ok(vote.left.drop);
  const { segments } = withParkingVote(parked().segments, vote);
  assert.deepEqual(segments.map((s) => s.type), ["sidewalk", "shoulder", "lane", "lane", "sidewalk"]);
  assert.equal(segments[2].width, 4);
  assert.equal(segments[1].width, 1.2);
});

test("parking of data stays, and data in the section stop the vote", () => {
  assert.deepEqual(parkingVote([parked("parking_data"), bare(), bare(), bare()]), {});
  assert.deepEqual(parkingVote([bare(4), parked("dtm"), parked(), parked()]), {});
});

test("a cut along turned round votes for the other side; fewer than 3 cuts along vote not", () => {
  const right = cut([walk, ...lanes(3), seg("parking", 2.2, "orthophoto"), walk], 190);
  assert.ok(parkingVote([bare(5), right, right, right]).left?.add);
  assert.deepEqual(parkingVote([bare(4), parked(), parked()]), {});
});
