# Accuracy measurement and testing a new source

Universal accuracy measurement, A/B test of a source and results by state.

## Accuracy measurement (17. 11. 2026, re-measured 24. 11. 2026)

- One universal method for all states: skill `measure-accuracy`, code and report in `evaluation/universal/`. It evaluates the
  composition of the street space first, then the width; only cuts with a street photo (Mapillary, in Czechia also Mapy.com).
- Rules since 24. 11. 2026 in **all** states (one method counts every row): a side without a facade is compared, in width and
  in composition, only up to the edge of the street, and nothing behind it is evaluated, not even greenery (ending at the kerb
  is right for the user; a green strip behind the kerb was rejected, `evaluation/ortho-osm/green-strip/REPORT.md`); cuts on
  `service=driveway`, `parking_aisle` and `drive-through` are left out (the way marker comes from the state's OSM pack,
  `results/sluzebni-<iso>.json`; `BRIEF.md`).
- Collected again on 25. 11. 2026 (the same judgements, 467 cuts exactly at the judged place, code b4b8964, `results/staty.md`):
  composition agreement CZ 58 %, SK 84 %, AT 58 %, DE 57 %, CH 62 %, LI 69 %, NL 59 %, BE 47 %, LU 51 %, PL 65 %, FR 58 %,
  ES 56 %, PT 64 %, CY 55 %, MT 58 %, IT 56 %, EE 44 %, SI 62 %, LT 75 %, FI 52 %, DK 59 % (FI and DK were judged by Opus, not
  Sonnet). Shared changes of 24.–25. 11. (mapFill, lawlanes, parkshare, junctions and axes, widereach) switched on against off in
  the same collection: 59 of 402 cuts differ, better 9, worse 10, overall 58 → 58 %; 226 new streets blind: mapFill 8 : 7
  (Zaragoza 0 : 4, elsewhere 8 : 3), lawlanes 7 : 8. Bugs found (sharrow, `markIslands`, a one-way street split into two
  lanes) fixed 25. 11. (7af8747, AT 60 %, ES 55 %, PT 65 %). On 571 new streets `lawlanes` against off 34 : 21 (composition
  11 : 11, widths 23 : 10), officially 1 : 3 with no change in agreement: it stays on, the maintainer decides
  (`evaluation/archive/unification/measure2/REPORT.md`). SK parking estimate on 12 : 7, without `lawlanes` 16 : 11.
- Re-measurement of 24. 11. 2026 (earlier rows in `evaluation/universal/REPORT.md`):
  CZ and PL collected again the same evening: CZ after fixing the reading of regional DTM (digital technical map) through the
  JVF DTM 1.5 (63b9726; cuts with regional DTM 34 → 51 %, Prague, Brno, Plzeň, Jihlava 68 %), PL after the return of the
  Geoportal orthophoto (orthophoto in 23 of 29 cuts). Before → after and the explanation in `evaluation/universal/REPORT.md`
  (section 24. 11.). CZ again on 25. 11. with the fill around the map in Czechia too: 58 % unchanged (2 of 40 cuts differ,
  olomouc-4 better).
- More precise instruction for the judges (25. 11. 2026, `BRIEF.md`: every part from 0.5 m and also grass strips at the kerb,
  parking by lane, not by cars): 40 European cuts 54 → 55 %, a check with the old instruction 50 % (judge noise);
  recommendation: do not judge the old states again, keep using the instruction (the maintainer decides;
  `evaluation/universal/REPORT.md`).
- The fill around the surface map (mapFill: parking from the model's cars in the map roadway, the legal lane without cars
  back, OSM parking may take 0.3 m from lanes) applies since 25. 11. 2026 in all states including Czechia, the state flag is
  removed, only `?off=mapfill` switches it off (an exception only with a measurement). A/B of 90 new Czech cuts: 7 changed,
  better 6 : 2 (regions 4 : 1, Prague 1 : 0, Brno 1 : 1), `evaluation/archive/mapfill-cz/REPORT.md`.
- Unification of exceptions (24. 11. 2026: as shared as possible, an exception only with a measurement or a difference in law,
  standards or data; `evaluation/archive/unification/AUDIT.md`, `REPORT.md`): `besidePassport` everywhere (CZ too), OSM axes,
  service roads and lane mouths as junctions everywhere including Prague (`city.fix` removed,
  `evaluation/archive/unification/praha/REPORT.md`; the area of a lane only for the street it opens into, clicks
  `evaluation/clicks/REPORT.md`: blind fix 17 : 2, service roads stay, the shift limit not switched on; after a change of the
  placement rules `node evaluation/clicks/collect.mjs`), a longer reach of motorways and main streets by one rule of the cut
  data (`app.js widerSides`, flags `wideRoads`/`wideStreets` removed), a fix of model parking at the legal lane
  (`?off=parkshare`). The legal parking estimate also applies in Slovakia (25. 11.: its losses came from a bug in shared code,
  the legal lane lay in the roadway before the lanes were measured; now lanes first, `ai-kerbs.js lawKerbs`, `?off=lawlanes`,
  A/B fix 13 : 6, SK with the law 6 : 7 and CZ 5 : 5, `evaluation/archive/unification/slovakia-parking/REPORT.md`); only Monaco
  has a parking exception (law). A saved cut (`#rez=`, an embedded position with an azimuth) opens exactly where it was saved
  (`derive.js placeCut`); the junction and two-roadway-centre rules move only clicks. The link also carries the OSM way
  (`#rez=lat,lon,azimuth,left,right,way`, azimuth to 0.1° since 25. 11. 2026; `share.js`, `derive.js savedStreet`); an old link
  or a vanished way: the nearest street as before.

## Verification levels (29. 11. 2026)
Verification according to the size of the change; no more than the change needs.
1. **A trifle** (text, translation, credit, one small fix): `node --test tests/*.test.js` and `node evaluation/lib/control.mjs`
   (about 10 s). No agent, done by the main session.
2. **A fix of an estimate or data:** the change behind a switch and one command `node tools/measure_change.mjs --old='off=<switch>'`
   (replay of three samples in Node, new against old, the control set; about 5 min, no network; for an orthophoto estimate also
   `--regression`). A small A/B only on the cuts the command lists as changed (at most 20) on the orthophoto: `--judge` sends
  them to the API judge (`evaluation/ortho-judge/judge.mjs`, Claude Opus 5.5, about a cent a cut, the key `ANTHROPIC_API_KEY`
  in `.env`; Bára 13. 12. 2026) and lists the cuts it found worse or could not tell, which are then looked at by eye; without
  the key a Sonnet agent as before. The judge decides doubtful cases too (trial of 19 cuts: 13 better, 3 worse, 2 same,
  1 unsure; of 2 disagreements with an agent it was right once), so its "worse" is a cut to look at, not a verdict. No own replay
   scripts, no browser, no further samples. A change abroad that the 12 cuts a state of `sample-states` hardly touch is
   measured on `sample-more` too (807 cuts, 40 a state, 80 of the Netherlands; `--samples=sample-more`; Bára 13. 12. 2026).
3. **A new function or drawing:** plus a replay in the browser and a blind A/B with street photos.

**One comprehensive verification at the end of a series** (29. 11. 2026): when several changes are planned in a row, each gets
only its quick check (level 1, for an estimate of the target in Node); the browser replay, the Prague and Brno regression, full
samples and accuracy measurement only once after the last change of the series, before deployment. A worse result is then
searched for by switches (`flags.js`) one at a time. Trifles are collected into one batch.

**Fixed rules (1. 12. 2026)**, after the lane-count-by-width estimate, where an agent on Opus with the full set of
measurements ran for over 40 minutes for a change of 35 lines. Measurement effort is kept low and these rules are followed
strictly:
- Level 1 and small changes of level 2 are done by the main session itself, without an agent.
- Automated agents only for a larger task, model **Sonnet** (Opus/Fable only for hard design or debugging and adversarial
  reviews), at most 2–3 agents at a time. The assignment states the verification level, the exact commands and what counts as
  done; nothing more is measured.
- Working copy of an agent: first `sh tools/worktree_setup.sh` (node_modules, keys, application data and evaluation data).
- The Prague and Brno regression, full samples, browser replay and accuracy measurement only once before deploying a series,
  or when the maintainer asks.

## Small samples (27. 11. 2026, step 18 of the cleanup plan)
Never measure a whole sample in the browser just to find what changed. **Since 28. 11. 2026 (step 13b) A/B and checks are done
in Node**: `node evaluation/replay/node.mjs <sample> <run> [--switches='off=mapfill']` replays cuts with the cut core
(`app/public/app/cut-core.js`) over a recording without a browser, `compare.mjs <A> <B>` compares two runs (profile, cut,
credits, town, status line). The browser only for drawing (SVG, illustrations, Proposal cards) and for the final check; what
Node does not compare is in `evaluation/replay/README.md` (Replay in Node).

**After every change that touches drawing, credits or map layers, one replay in the browser is mandatory** (review of
29. 11. 2026): Node does not compare drawing, export or map layers, so its 0 differences say nothing about what a visitor will
see. In the summary of the Node run (`node.mjs` prints `canvas: N recorded, M drawn in Node`, the same in `_done.json`) watch the
count **drawn in Node**: that many canvases were drawn in Node instead of recorded, because the recording lacks them (new
drawing, changed order of image reading). Their result is close, not identical; the more of them, the less the Node run
proves. A Node run is always made into a new folder (without `--keep` it is deleted); `_done.json` with `ok: false` means the
run did not finish, and `compare.mjs` compares neither such a run nor runs of two different samples; uncaught cut errors are in
the `errors` field, which the control set also compares.

**The library `evaluation/lib/`** (step 19, 28. 11. 2026) holds what measurements repeat; a tool takes from it what it needs:
`sample.js` (a sample by network length `lengthWeighted`, a sample from a list `randomSubset`, distribution by groups `spread`,
recorded replay samples `loadSample`), `collect.js` (cut profiles in Node over a recording: `collect({ cuts, switches })`, a whole
sample in processes `collectRun`), `ab.js` (profile measures, `differs`, the verdict file `review.md`, summary, blind pairs
`blindPairs` with random and recorded order, `unblind`, `tally` with a sign test), `score.js` (composition and width score as in
`universal/`, a table row `tableRow`), `report.js` (skeleton of `REPORT.md`), `control.mjs` (the control set).

**Procedure: fix → targets offline → control set → A/B on targets → regression**
1. **The fix** is written behind a switch (`?off=…`, `flags.js`), so it can be compared with the state without it.
2. **Find the affected cuts offline**: a predicate in Node over the recorded replay inputs (`data/replay/`, `evaluation/replay/`)
   or over the stored inputs of the collectors (OSM tags, areas, stored parts), e.g. "the cut has `highway=service` and a
   stretch without free space". `loadSample("sample-cz")` gives the cuts, `targets(cuts, predicate)` selects the affected ones,
   `randomSubset(targets, 40, seed)` reduces them to 20–40 for the blind A/B (every changed cut is looked at). Output: a list of
   cuts the fix may change.
3. **The control set**: `node evaluation/lib/control.mjs` replays in Node 45 cuts in 23 states (`control.json`, in git; Prague,
   Brno, regions, SK, AT, 20 further states two each) and compares the hash of every output field with the stored one (state,
   cut, credits, town, status line…). **0 changes = OK**, otherwise it lists the changed cuts (field, profile before and after).
   It takes about a minute, each recording in a process of its own (26. 12. 2026: before, 38 of the 47 cuts found no street and
   carried the profile of the cut before, so results of the control set until then say nothing about the states abroad; the
   samples of `measure_change` were not affected). The order of cuts in the file does not change (a cut remembers the one before it, `AGAIN_M`).
   `--switches='off=mapfill'` shows which cuts a switch changes. A change that is meant to show: check the changed cuts, then
   `node evaluation/lib/control.mjs --make` (the new `control.json` goes in the same commit; the choice of cuts is held by the
   seed; add a new state to `replay/sample.mjs`, not here).
4. **A/B on targets**: `node evaluation/replay/node.mjs <sample> <run> --jobs=8` with the switch and without it and
   `node evaluation/replay/compare.mjs`, or an own script with `collect()`; pairs for judges `blindPairs(pairs, seed)` (the
   `key` goes into a file the judge does not get), after judging `unblind(verdicts, key)` and `tally(…)` (counts and p). Two
   judges, a neutral instruction, a cheaper model. The width measures and `review.md` from `ab.js` (`evaluation/ab.mjs` uses them).
5. A fix that only rewrites parts of the profile is verified offline over stored parts and tags; the browser only for a few targets.
6. **Regression** of Prague and Brno (`evaluation/ortho-osm/regression.mjs`) once after a series of fixes, not after each; a worse
   result is searched for by switching the fixes off one at a time (`flags.js`).
7. **Report**: `reportSkeleton({…})` from `report.js` gives the skeleton of `REPORT.md` (what changed, sample and collection,
   results, decision, what remains). Always write into an agent's assignment: the target filter, sample size, the control set,
   a cheaper model for the judges. Do not add new images from measurements to git.

What is still outside the library: tools that are not used get rewritten when they are used (`clicks/`, `holdout/`,
`ortho-osm/regression.mjs`, `variants/`, `streetview/`, `universal/` except `score-states.mjs`; that one, `ab.mjs` and
`sample.mjs` use the library).

## Recomputing a saved cut (26. 12. 2026)

- Send its centre **with its bearing and way** (`cut.wayId`; `#cut=lat,lon,bearing,left,right,way`,
  `evaluation/live-cut.mjs <lat> <lon> <bearing> --way=<OSM id>`). The centre of a street of two carriageways lies between them:
  a plain click there takes either one, and the comparison then shows a "change" the code did not make (47 of the street
  database's 59 cuts). With them a cut opened from its link is the same (54 of 54).
- A click within 200 m of the cut shown is placed by it: compare only cuts made in the same order, or each on its own.
- Throw away runs in which a service failed (surface map, lines, parcels, kerb model): the cut comes out without that source and
  looks like a worse derivation. `evaluation/live-cut.mjs … --fail='ags\.plzen\.eu'` makes such an outage on purpose, to see the backup's cut.
- To tell the code from its input, play the old code over today's recorded answers.

## Testing a new source (A/B)

**Rule: a new source (or a new use of an old one) goes into the application only if it wins over the orthophoto.**

- A variant is a file `evaluation/variants/<name>.mjs`. It exports replacements for some of the five sources of `sources.js`
  (`osm`, `surfaces`, `lines`, `parking`, `podlaznost`, with the same arguments and responses) and a short description
  `about`. What it does not replace is taken from the town's usual sources. The variant `city` is the current state (no file).
- `CITY=jihlava VARIANTS=city,my-variant node evaluation/ab.mjs [from] [to]` computes every cut of the sample
  (`evaluation/<town>/data/samples.json`) once per variant, on the same cut line. More variants (`city,x,y`) compare the first
  with each other one. `ONLY=9,10` only the chosen cuts; `CACHE=disk` stores the service responses (`data/ab-cache`) and a
  repeated run no longer asks the services. Queries to ČÚZK go politely through `evaluation/polite.mjs` (one at a time, 300 ms
  apart, a pause on 429 or 503).
- Output `evaluation/<town>/data/ab-<a>-<b>/`: `<n>.json` (both profiles, time, number of queries, measures: total width,
  roadway, sidewalk, edges, share of "Undetermined", estimate from OSM), `png/<n>.svg.png` (differing cuts over the
  orthophoto, A on top, B below) and `review.md` (a row for every differing cut: roadway or sidewalk by more than 0.5 m, a
  different edge).
- In `review.md` a verdict `a`, `b`, `both` or `none` is filled in instead of `?`. Then `… node evaluation/ab.mjs --summary`
  prints the agreement, medians of differences and totals of verdicts; `--render [n …]` redraws the images.
- Example: the road passport (city inventory of roads) of Jihlava, `evaluation/jihlava/PASSPORT.md`.
- **A change of a rule** (not of a source): the variant exports `deriveProfile` from a copy of the code before the change
  (`cp -R app/public/*.js app/public/towns evaluation/<folder>/data/kod-0`, pattern `variants/pred-zakon.mjs`). `ITEMS=1` also
  counts parking and objects, `PARTS=1` also the kinds of parts (e.g. the kind of tram) and the widths of lanes and shoulders.
  Example: `evaluation/archive/rules-2026-11/REPORT.md`.
