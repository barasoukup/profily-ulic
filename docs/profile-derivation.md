# How a profile is composed

Rules for deriving a profile from data (`derive.js` and its surroundings), numbered points.

## How a profile is composed

1. The nearest OSM street is found and the cut runs perpendicular to its axis. Streets under bridges and underground paths
   are ignored. A click farther than 60 m from a street (field, river, railway yard) makes no cut and says so; outside the
   covered states (no OSM data) the message says the state is not supported yet. A link or an embedded position with an
   azimuth lies exactly where it was saved, but only when the cut crosses the street found in reach at an angle of at least
   45°; otherwise it is placed like a click, perpendicular to the street. A link carries the position and azimuth exactly, so
   it gives the same profile as the click (all decided 1. 12. 2026).
2. The cut is divided by the areas of the technical map (road, sidewalk, cycle path, car park, tram body, greenery,
   gardens…). The profile ends at the first building, at a garden (drawn as an edge outside the street), or 22 m from the
   axis. A house beyond the default reach, reached only by lawns, paths, roadways and parking lanes, pulls the profile
   toward it (up to 40 m); a yard, garden, field or unknown stretch stops it. By dragging the end of the cut, the reach on
   each side can be shortened or extended separately (3–67 m, data are read up to 70 m): a shortened side ends with a free
   edge, an extended one goes through fences, gardens and lawns to the next building or to the dragged end.
3. The roadway is divided by OSM tags into parking lanes, cycle lanes and traffic lanes:
   `cycleway:*=lane` → cycle lane 1.5 m, `soft_lane` → protective lane 1.5 m, `shared_lane` → sharrow in the outer lane;
   cyclists in the opposite direction (`oneway:bicycle=no` on a one-way street, `opposite_lane`, `opposite`,
   `cycleway:*:oneway=-1`) get the direction opposite to cars and the label "cyclists in the opposite direction";
   `parking:*=lane|street_side` → parking lane (unless a car park from the technical map or an OSM area is already there);
   a bay (`street_side`) is left out of a measured roadway of a main road where the lanes beside it would be under 3 m and are
   at most 4 m without it (`baysBeside`, 2. 1. 2027; many maps' roadway takes the bay in, so the width tells);
   a surface of the roadway that no road of OSM crosses (past the profile's end too) is a paved area, when the street's own roadway
   lies elsewhere and gives each of its lanes 2.75 m (`yardBeside`, 2. 1. 2027; Těžební in Brno; 24 of about 1,280 recorded cuts:
   yards, car parks, drives, track beds); each part of a roadway has in `wayId` the road of OSM whose axis lies in that surface, a
   missing one means it is not known whose it is;
   a service road (`highway=service` without `service=*`) with `lanes` of 2 or more on a surface of 2.75 to 5 m a lane has those
   lanes, otherwise it is an access road of at most 5.5 m (`serviceLanes`, 2. 1. 2027; Fajtlova in Prague);
   `lanes:forward`/`lanes:backward` give the number of lanes in each direction and `turn:lanes(:forward|:backward)` their
   order (left, straight, right). A two-way street with one axis has half of the lanes in each direction; a local two-way
   street is split into two lanes from 5.0 m of roadway (2 × 2.5 m). The lane direction is taken from the nearest OSM axis
   in the roadway, so it also fits directionally divided roads. Where tracks run through the roadway, a lane with the tram
   arises around each track axis, with traffic lanes for cars next to it.

   **Three kinds of tram** (A/B in `evaluation/archive/rules-2026-11/REPORT.md`):
   - *Tram in the lane* (`tramvaj_v_pruhu`): tracks in the roadway (`embedded_rails=tram`) and cars drive on them, because
     not all the lanes OSM counts fit next to them, or OSM does not count them.
   - *Tram lane* (`tramvaj_pruh`, reserved within the roadway): all lanes from OSM (`lanes`, `lanes:forward`,
     `lanes:backward`) fit next to the tracks (Národní, Spálená), or the tracks in the roadway of a street with
     `embedded_rails` have no cars next to them. Drawn at roadway level with a wide line by the car lanes.
   - *Tram body* (`tramvaj`, separate): MTVU (Prague's technical map of surfaces) 705 and similar areas of towns, tracks in
     greenery (grass) and tracks in a roadway without cars next to them, when the street has no `embedded_rails`
     (Patočkova). Drawn raised between kerbs. The surface (`bed`) follows `surface` of the tram line in OSM; otherwise grass
     where a small orthophoto crop from ČÚZK (Czech land survey office) is green (`ortho.js`, only for a cut with tracks,
     in parallel with the other queries), and otherwise by the rules as an estimate: asphalt where buses run, gravel at the
     street edge or between roadways from 6 m, panels elsewhere and in a pedestrian zone.
   - A tram line with `psv` or `bus` = `yes`/`designated` (or `highway=busway`) gives the part the property `withBus`
     ("+ BUS"). All three kinds go to Streetmix as streetcar.

4. A sidewalk (MTVU 702) with an OSM axis on which bicycles are allowed: `segregated=yes` → separated path C 10 (sidewalk
   and cycle path, each half, bicycles nearer the roadway), `bicycle=designated` (or `segregated=no`) → shared path for
   pedestrians and cyclists C 9, `bicycle=yes` → sidewalk with cyclists permitted. Without its own axis, the street tag
   `sidewalk:<side>:bicycle` decides. C 9 goes to Streetmix as a cycle lane at sidewalk level, a sidewalk with bicycles as
   a sidewalk.

   A cycle path (MTVU 703) gets its direction from the OSM cycle path that runs along it: a one-way one goes with its axis,
   a two-way one is split into two halves. A narrow raised paved strip (up to 6 m) between two roadways is marked as a
   median / island.

5. A lane is at most 4 m wide (motorways and motor roads 3.75 m, local streets 4.5 m; in Prague, MK I (local roads of
   class I) and motorways by the TSK (Prague road administration) classification 3.75 m, even when OSM has them as primary or
   residential). The rest of the roadway from 1 m is drawn as a **shoulder / hatching** and marked as an estimate: the
   technical map has no road markings. The roadway of a directionally divided road has a shoulder only at the outer edge,
   other roadways (also one-way streets in a town) at both kerbs.
   Where two or more lanes at that cap would leave a shoulder already, the lanes are 3.75 m and the rest is the shoulder
   (Bára 17. 12. 2026; a visitor's correction of Marszałkowska in Warsaw; `?off=roomylane`): lines of the orthophoto on 39 such
   streets give 3.75 m in the middle (half of the lanes 3.33–4.11; motorways 3.6), the new width is nearer to them on 23 and
   the old on 10 (mean error 0.43 against 0.49 m; 0.87 on 14 of them wide enough for a local street's cap of 4.5 m). 8 m stay
   two lanes of 4 m. Of 1 480 cuts 76 changed: the orthophoto judge better 1, worse 0, same 71; Prague and Brno unchanged.

   **Number of lanes by width** (1. 12. 2026, **on**, `?off=lanesbywidth`, `lanes.js lanesByWidth`): a main road
   (motorway, trunk, primary, secondary, tertiary and their `_link`) for which OSM gives no number of lanes (no `lanes`,
   `lanes:forward`, `lanes:backward`) gets as many lanes as fit the roadway width after parking, cycle lanes and bus lanes
   from the data: rounded width / 4 m (not roundabouts), a two-way road an even number, at least the current 1 (one-way) or
   2, and no lane under 2.5 m. Before, it was one or two lanes at the cap and the rest a shoulder. Local streets
   (residential, unclassified, service) and zones stay at 1/2: a wide lane between parked cars is common there. Only a roadway
   with a single OSM axis and no tracks. Set on 1245 roadways of the replay samples where OSM counts the lanes (count
   hidden): main roads correct 35 → 71 % (CZ 30 → 70, rest of Europe 39 → 70, North America 33 → 72 %; a divisor of
   3.7–3.9 m gives the same), local streets by width 86 → 75 %, so unchanged. The Prague and Brno regression unchanged (a
   shoulder and a lane are both roadway). The replay changes 20 of 2 450 cuts (`sample` 3/369, `sample-cz` 0/56,
   `sample-states` 2/248, `ax-na` 3/305, other `ax-*` 12) and 9 of 612 `holdout`; the control set 0 changes. A blind A/B
   over orthophoto and photos (27 changed cuts + 6 controls, 2 Sonnet judges): by cuts 11 : 8 for the new (8 undecided),
   verdicts 25 : 17, inconclusive, so first off. Switched on 1. 12. 2026 (decided to finish it) with a divisor of 4 m and
   without roundabouts: a test with hidden lanes on 193 roadways of three samples (without roundabouts) exactly 137 against
   the current 58 (CZ 15/25, rest of Europe 109/150, North America 13/18), more lanes than in reality 18× (3.75 m: 135, 25×);
   `tools/measure_change.mjs` changes 3 cuts of 673 (Slančíkovej in Nitra 2 lanes and a shoulder → 4 lanes, on the ZBGIS
   orthophoto 4 lanes, the A/B judges were wrong there; Skuteckého in B. Bystrica lane 4.92 and a shoulder → 2 lanes;
   Victoria in Malta a shoulder and a lane → 2 lanes), the control set 0. Hatching from the model (`?aihatch=1`) did not
   help, even under a surface map (`evaluation/lane-hatch/REPORT.md`, `evaluation/hradec-hatch/`).

   **On a tertiary road parking first** (2. 12. 2026, `?off=lanesparkfirst`, `lanes.js parkRoomOf`): before the width is
   divided, 2 m are subtracted at each kerb where the law's parking estimate would also try (a kerb with a sidewalk, OSM neither
   tags parking there nor forbids it, no cycle lane, outside a paid zone); the lanes are counted on the rest, the room stays in
   the roadway as a shoulder or the parking the model sees. Fable's user testing (2. 12.): Nezvalova (Hradec Králové)
   4 × 3.34 → 2 lanes and shoulders of 2.67 m, Picton Street (Auckland) 3 lanes → 2 and the model's parking, Dalton Street
   (Napier) 4 → 2 and shoulders. `measure_change.mjs`: 1 change of 673, Slančíkovej in Nitra (14 m, 4 lanes on the
   orthophoto) back to 2 lanes and shoulders; by its width it is not told from Nezvalova, and the kerb model takes its moving
   cars for parked ones (tried, hence without the model). Control set unchanged. Secondary and above unchanged.
   **A bus bay** (7. 12. 2026, **on**, `?off=busbay`; a user's report of 6. 12. 2026, Hodžova in Trenčín: two lanes of 3 m
   and a stop's bay of some 2.7 m came out as two lanes of 4.1 m, on the live site as lanes of 3.27 and 4.73 m). The bay is
   a part of the kind bus lane with the property `bay` (named "Bus bay", `types.busBay`, without the bus lane's sign; the
   property is not kept by a shared link, as `hatched`). Two sources:
   - *the lines on the orthophoto beside a stop of OSM* (`ortho/lanes.js splitBusBays`; a point `highway=bus_stop` within
     15 m along the street and from 1 m inside to 8 m outside that kerb): a narrow piece (from 1.5 m) behind a line at that
     kerb is the bay; a piece too wide for a lane (over 4.75 m), or a lane wider than the other lanes found by 1.2 m or
     more, is a lane as wide as the others (3–4.25 m) and the bay the rest (at most 3.6 m); never a lane more than the rules
     had. Before, a piece over 4.75 m dropped all the lines. This was why the live site and the local app differed on
     Hodžova: the same code, but the kerb of the model lay 0.2 m apart on the two devices (the browser draws the model's
     input on the GPU, `evaluation/replay/README.md`), so the piece beyond the centre line was 4.73 m (a lane, lines kept)
     on one and 4.93 m (no lane, the rules' two lanes of 4.1 m) on the other. Now both give lane 3.27, lane 3.27, bay.
   - *OSM's tag* `bus_bay=both|left|right` on the street (`derive/bus-bay.js busBaysByTag`), where the lines made none: a
     shoulder of the rules at that kerb (1.5–3.6 m) is the bay, else what the kerbside lane has over 3.0 m, then what the
     lanes beside it have (not lanes measured on the orthophoto), up to 2.5 m; under 1.5 m nothing changes. The OSM tiles
     do not hold the tag yet (`tools/build_osm_tiles.mjs KEEP` has it since 7. 12. 2026; it applies once the tiles and packs
     are rebuilt, `docs/osm.md`).
   - *the bay's own surface* (7. 12. 2026, **on**, `?off=baysurface`, `ortho/lanes.js baySurfaceBeyond`): the kerb model
     often ends the carriageway inside a bay paved differently from the lanes (concrete or setts beside asphalt), so the bay
     came out too narrow (Hodžova: 1.65 m where the orthophoto shows about 3.5 m; the model's kerb lay 1.8 m into the
     concrete, 2 m short of the real kerb, and no image feature is there). At a kerb with a stop: the columns across the cut
     (their median along the 40 m of the image) from the model's kerb inwards are a band unlike the middle of the
     carriageway (by 8 % of its brightness, as the parking band on its own surface) at least 1.2 m wide; outwards the
     columns stay like that band (within 8 %) for at least 0.5 m and then change; the two together are at most 4 m (a
     surface that runs on is the sidewalk's paving). The roadway then reaches to the end of that surface, the part beside
     (sidewalk, paved area, green, platform) gives the width and keeps at least 0.7 m, and the change is kept only when a
     bay comes of it at that kerb. Hodžova: lane 3.28, lane 3.27, bay 3.35, paved area 4.65 m (before bay 1.65, paved area
     6.55). `measure_change.mjs`: 0 of 673 cuts, control set 0, the Prague and Brno regression unchanged (the samples hold
     no such bay), so checked live at 200 bus stops of OSM in Trenčín, Žilina, Nitra, Banská Bystrica and Košice (a cut
     at each stop, on and off): 4 cuts changed, each nearer the orthophoto (Rajecká in Žilina bay 1.74 → 2.94 m, about
     2.8 m on the image; Dolnočermánska in Nitra 1.77 → 3.17 m and the sidewalk 3.6 → 2.2 m, about 2.8 and 1.9 m;
     Tajovského in Banská Bystrica 1.88 → 2.58 m, the concrete 3 m or more; Letná in Košice 2.65 → 3.20 m, about 3.1 m).
     The first try with an inner band from 0.5 m changed 8 of the 200 and was dropped (`docs/decisions.md`).
   `measure_change.mjs`: 1 change of 673 (`sample:106`, Skuteckého in Banská Bystrica: lane 4.92 and shoulder 2.48 → bay
   1.92, lane 3.00, shoulder 2.48; on the ZBGIS orthophoto a bay at that kerb by the stop of OSM, the zigzag of the opposite
   stop at the other), the control set 0 changes, the Prague and Brno regression unchanged.
6. **Estimated parallel parking** 2 m under § 25 of Act 361/2000 Coll.: when parking, a free traffic lane of at least 3 m
   must remain for each direction of travel. A two-way street gets it from 8 m of roadway on one side and from 10 m on both,
   a one-way street from 5 m and from 7 m; the lanes beside stay at least 3 m wide (as many as OSM counts). By a tram,
   3.5 m remains between the car and the rail (§ 25 para. 2). It is not estimated at a kerb toward a median, a tram body,
   greenery up to 15 m before another roadway, or toward another roadway. Also not outside built-up areas without a sidewalk:
   there is no sidewalk at the kerb (an area of sidewalk or path behind it, also behind greenery up to 10 m, the OSM tag
   `sidewalk`, or an OSM footpath along the street within 12 m) and there is no house on that side (OSM or town areas) within
   40 m of the kerb and ±40 m along the street. In a village and in narrow lanes houses are found and the estimate stays.
   It applies on residential and unclassified streets (not on main streets; in Prague not on MK I and II by the TSK either),
   only outside paid-parking zones: within 100 m of the cut there must be no TSK zone (the layer "Paid parking zones defined
   by tariff"). The zone boundaries are downloaded once by the script `node tools/build_zps.mjs` into `app/data/zps.json`
   (on the web at deployment), so IPR is not queried for them at a click. Without the file, the TSK sections around the cut
   decide. The estimate is not added where parking comes from town data or OSM or where a tag forbids it.
7. Residential and pedestrian zones (`living_street`, `pedestrian`) have the roadway as one lane regardless of the number of
   lanes in OSM, and without a shoulder (Streetmix has no shared space). There is no parking estimate in a residential zone
   (§ 39: parking only at marked places); parking from OSM or town data stays. In a zone closed to cars where public
   transport runs, the lane carries a bus, or a trolleybus under an overhead line.
   A residential zone whose OSM `width` (at least 2.5 m) is at least 1 m under the roadway (4. 12. 2026, **on**,
   `?off=livingwidth`, `derive/lanes.js livingWidth`): the zone's lane as wide as OSM says, the rest paved (`paved_area`) at
   both sides, not a sidewalk, as there is no kerb (Bára; Carrer del Consell de Cent in Barcelona: `width=5` between kerbs
   estimated 10.8 m apart had a lane of 10.8 m; photos of 2023 show a 5 m lane at one level, bounded by beds, benches and
   trees). `measure_change.mjs`: 0 changes of 673, the control set unchanged by the switch.
   The trees of a pedestrian zone stand also in the estimate's lanes and shoulders, which become its sidewalk after
   (4. 12. 2026, **on**, `?off=pedzonetrees`, `derive/items.js zoneSurface`; boulevard Anspach in Brussels: five OSM trees
   on the cut were dropped as standing in the roadway). Not in a map's surfaces. `measure_change.mjs`: 0 changes of 673.
8. A guard rail from the technical map with a road axis on both sides divides the roadway area and gives a **median** of
   0.6 m. For a street made of two one-way axes with the same name (opposite directions), the centre of the cut shifts to the
   middle between them (e.g. onto a tram belt), the reach is measured from there, and greenery between the roadways does not
   end the profile.
9. A click on the map moves the cut along the street at least 15 m from a junction, 12 m from a roundabout and turning head
   and 6 m from a crossing (a dragged cut stays where you put it).
10. Where the technical map has no paved area under the street axis (field, meadow, greenery, a hole in the map), the profile
    is an estimate from OSM and the application says so. A MTVU (704) car park at least 8 m wide ends the profile as a
    "car park" edge. A section cut off by the reach is kept whole or dropped when less than 1.5 m of it would remain.
    A fence or wall (technical map: fences and walls above 0.3 m; OSM: fence, wall, hedge) behind the outermost roadway ends
    the profile as a "fence" edge; a fence within 1 m of a building facade, however, leaves the building as the edge.
    Open land (a lawn, at least 8 m) that would end the profile as "green" does not end it where such a fence or wall crosses
    it within 5 m of where it begins: the lawn up to the fence belongs to the street and the edge is "fence" (13. 12. 2026,
    the street database: Jičínská in Prague, the fence of PVK's waterworks; `?off=greenfence`). A fence deeper in (a wood
    beyond the verge, Bedľová in Bratislava) leaves "green". (Since 1. 1. 2027 a lawn goes up to a fence
    anywhere within the reach, and 5 m of it is shown without one: `derive/lawn-edge.js`.) Measured: 13 of 673 cuts changed, each a lawn of 0.75–4.9 m
    before a fence.
    Such a fence or hedge with the same street's own side road behind it (an OSM road of the same name, the map drawing a paved
    surface under it) is no edge: the profile goes on past it (17. 12. 2026, a visitor: Hintham near 's-Hertogenbosch, hedges
    between the main roadway and the side roads; `?off=hedgeroad`). Measured: 0 of 1 480 recorded and 540 Dutch cuts changed; of
    264 cuts at places where OSM has a fence between two roads of one name (`evaluation/hedge-road/points.json`: Czechia, Vienna,
    New York, Washington, Boston) 10 changed, the orthophoto judge better 6, worse 2 (Lesní kolonie, Na Chmelnicích), same 1,
    unsure 1. Without the paved surface it was better 7, worse 3.
    Where no fence is mapped, the cadastre's parcels end the street (countries/<ISO>.js `streetParcels`;
    `derive/parcel-edge.js`; 13. 12. 2026, a user's correction of Vilová in Prague: the street's parcel, ostatní
    komunikace, ends at the sidewalk, the paving in front of the villa is a parcel of its own; `?off=parcelend`).
    The street's parcels: Czechia RÚIAN (silnice, dálnice, ostatní komunikace, ostatní dopravní plocha, zeleň), Germany
    ALKIS where a state serves it openly (Hamburg, Lower Saxony, North Rhine-Westphalia: Straßenverkehr, Weg, Platz;
    `towns/germany-alkis.js`), Slovakia ÚGKK's INSPIRE parcels without a use: there a parcel is the street's with 1 m of
    the street's own surfaces on it across the cut, or with them on most of it (a sidewalk often has a parcel of its own;
    `towns/slovakia-parcels.js`); likewise without a use Berlin's and Brandenburg's ALKIS parcels, France's cadastre (IGN's API
    carto), Spain's Catastro and the Netherlands' Kadaster (`towns/parcels.js`), and Washington's tax lots; New York's
    MapPLUTO lots with their use (homes as gardens; `towns/usa-parcels.js`). Where the road has no parcel (France, Spain,
    the USA), the first parcel beyond the sidewalk is a house's or a yard's. Without a use, a parcel with at least 2 m of
    a house across the cut is the house's plot, a garden (`?off=parcelhouse`; measured 13. 12. 2026: 23 of 369 cuts
    changed, all in Slovakia, family houses' gardens and front gardens, checked on the orthophoto). Where the roadway lies on no parcel
    (the cadastre leaves the public domain out: France, Spain, New York; read on the cut itself, not by the state), a
    parcel beyond the street's own surfaces is someone's land, green on it too (`?off=parcelgreen`; 15. 12. 2026, a
    visitor's report on Avenue de la République in Montreuil: 6 m of the houses' gardens drawn as the street's green;
    measured: 1 of 1480 cuts changed, the same). In every state, green on another parcel at most 40 m long along the
    street with a small house on it or within 3 m (OSM buildings wall to wall together up to 1200 m², none of them flats
    or over 3 floors: a row of terraced houses, not a block of flats mapped an entrance a building) is that house's
    front garden (`?off=parcelplot`; measured 15. 12. 2026: 13 cuts changed, 11 better, 1 worse (Bojnická, a strip by
    the gable of row houses), 1 the same; without the house the estates' green and the railway's verges went too, 8 worse). The cadastre is credited where its edge ended
    the profile (`sources.parcels`). The street's own surfaces (roadway, sidewalk, cycle track, parking) stay whole, with
    whatever lies between them and the roadway, and so does a verge of up to 4 m at the roadway's edge. Beyond them the
    profile ends where the cut leaves the street's parcels for at least 1.5 m of another one, on the nearest end of a
    map's area within 1 m. Green ends the street only on a garden or a house's plot (zahrada, zastavěná plocha a
    nádvoří, společný dvůr; Wohnbaufläche, Fläche gemischter Nutzung): a lawn on the town's or the railway's land is
    the street's verge. Water within 3 m beyond the edge ends nothing (a brook on its own parcel). The edge is "garden"
    for a garden or a house's plot, else green or open by the map. A dragged end is the user's. Measured: 51 of 673
    cuts changed (CZ 20, SK 31, the other states' sample none); 24 changed cuts checked on the orthophoto, the three
    worse ones (a public lawn or tree row cut off) led to the garden-only rule for green; the estimate's regression
    against MTVU unchanged. The other states (13. 12. 2026): 3 of the 55 cuts of FR, ES, NL, Berlin, New York and
    Washington changed, all in New York (a housing estate's lawn, front gardens); without a use green is never cut and
    profiles there mostly end at a house. On the larger sample `sample-more` (807 cuts abroad): 20 changed (FR 7, ES 3,
    NL 3, DE 3, US 3); 10 checked on the orthophoto: 4 better (yards, front gardens, a private slope in Nice), 1 worse
    (Valladolid, Calle de la Salud: a paved strip along the railway, public), 5 unsure (courtyards and open paving in
    France and Spain).
    A cut through a gap between two houses whose facades lie within 4 m of one line ends on the nearer of those facades
    (`ortho/osm-along.js` `gapFacade`; Bára 4. 12. 2026, Zvolen, Jozefa Kozáčeka; `?off=gapfacade`): a gap of at most 8 m
    (a passage, a lane), or of at most 20 m where a way of OSM runs through it (a side street; a driveway does not count).
    A wider gap without a way (a garden between villas) keeps its end.
    A sidewalk OSM maps as its own way (`footway=sidewalk`) 1 to 5 m inside the outline of the first house (the outline
    is the roof's, with a verandah or canopy over the sidewalk; `ortho/osm-along.js` `walkUnderRoof`, 7. 12. 2026, Adelaide
    Road in Wellington: 0.35 m of sidewalk where the orthophoto shows about 3.5 m; `?off=roofwalk`): the facade is half a
    sidewalk (1.25 m) beyond the way's line and the stretch under the outline is sidewalk. Not for a way nearer the
    outline than 1 m (rough drawing), deeper than 5 m (a passage), in a tunnel, of another level or tagged as an arcade.
11. **Lanes from orthophoto** (`public/lanes-ortho.js`, evaluation `evaluation/orthophoto/REPORT.md`): at a click, an
    orthophoto crop of ±25 m around the centre of the cut is downloaded in parallel (aligned to the source pixels, so dragging
    the ends of the cut does not change the result): Prague IPR 10 cm, Brno 2025 (shift 1.06 m east and 3.09 m north), Plzeň
    2024, elsewhere ČÚZK 12.5 cm. On each roadway of the technical map, lines along the street are found (one direction and
    one arc per roadway, solid and dashed by gaps) and the set whose gaps look like lanes (2.5–4.75 m) is chosen. By them, the
    lanes and shoulders are re-measured (source "by lines on the orthophoto", orange-brown in the legend):
    - a solid edge line at the kerb makes a shoulder even a narrow one (from 10 cm; 12. 11. 2026), behind a solid line there is
      a shoulder even up to a lane width where the rules had one; behind a dashed line there is a lane (a narrow piece is
      added to the lane: lane widening);
    - a strip between two solid lines with lanes on both sides is a central shoulder (a paved median strip);
    - on ČÚZK a line makes a shoulder only at both kerbs at once (at one it is usually the kerb or worn asphalt); on the town
      orthophotos a line 45 % weaker than the strongest is discarded (worn asphalt between wheel tracks);
    - a dashed line almost covered by a car is taken where the lanes do not work out without it;
    - a strip at the kerb of 1.6–2.8 m, different and uneven against smooth asphalt (parking paving), is parallel parking.
    What does not work out (a lane under 2.3 m or over 5 m) is left to the profile by the rules. `?orto=0` shows the profile
    without the orthophoto.
11a. **Without the technical map: orthophoto and OSM** (`public/ortho-osm.js`, 15. 11. 2026, evaluation
    `evaluation/ortho-osm/REPORT.md`). When the technical map does not answer, returns nothing or has no street surface at the
    axis, the profile is composed, instead of an estimate from OSM alone, from areas made from the orthophoto (the same crop as
    in point 11) and OSM:
    - **roadway:** kerbs are edges of brightness or green that hold along the street (in 5 m pieces over ±20 m). Among
      candidates the choice is by asphalt between the axis and the edge and by where OSM expects the kerb: `width`, otherwise
      `lanes` × 3.5 / 3.25 / 3.0 / 2.75 m by class, plus parking (`parking:*`), cycle lanes and OSM tracks in the roadway. A
      place 0.4 m behind a solid line is also a candidate. Where there is no edge, the width by OSM applies;
    - **houses:** OSM buildings (read also ±1 and ±2 m along the street; a house only beside the cut is added over the cut).
      They take precedence over OSM green areas (lawn, park, forest), which take precedence over sidewalks; water, allotment
      gardens and cemeteries end the profile. A street on a bridge (`bridge` and a level above ground) lies above water and OSM
      greenery: these are not taken under it, and the street ends behind the outermost sidewalk as with surface maps
      (`evaluation/archive/bridge-water/`, `?off=mostvoda` as before). Where OSM draws a bridge deck (`man_made=bridge`, in
      tiles since 27. 11. 2026), the street ends at its edge (at least 1 m behind the kerb) and water between two decks stays
      (`evaluation/archive/bridge-water/edge/`, `?off=mostdeska`). A railing is drawn at the edge of a street on a bridge
      (`?off=zabradli`).
      The **sidewalk** runs from the kerb to the house, at most 6 m. The rest, and with `sidewalk=no` the whole space, is
      greenery where the orthophoto is mostly green (share ≥ 0.1), otherwise an area up to 12 m, otherwise the profile ends
      there. Without a house, the sidewalk is only by OSM (`sidewalk*`, width `sidewalk:width` or 2.5 m) and the profile ends
      behind it;
    - **houses from RÚIAN** (Czechia, `countries/CZ.js estimateBuildings`, 23. 11. 2026: RÚIAN should have the best data):
      the buildings of the estimate are from RÚIAN, from OSM only where RÚIAN has none (`gis.js withBuildings`;
      `?off=ruiandomy`). Regression against MTVU (`RUIAN=first node evaluation/ortho-osm/regression.mjs`): more metres of
      correct composition in all four (Prague +13 and +12 m, Brno +2 and +18 m), sidewalk by metres −1 pp. RÚIAN houses fit
      the MTVU facade (within 0.25 m); the worse sides draw a sidewalk up to the house across greenery, parking or behind a
      wrong kerb (cuts 8, 74, 86, 87). Field and forest of the map (100, 200) under the estimate go behind it: a map that
      draws a field where new development stands is not redrawn yet (Devětsilová; `?off=staramapa`);
    - **a separate OSM sidewalk** (`footway=sidewalk`) behind the kerb and in front of the house is a sidewalk even across a
      ZBGIS lawn or OSM greenery (16. 11. 2026, Štúrova in Nitra): between the town map lines within 3 m of it, out toward
      the house within 4 m, otherwise 2 m around its line. `?off=osmwalk` switches it off;
    - **an OSM pedestrian area** (`highway=pedestrian`/`footway` as an area, `area:highway=footway|pedestrian`, a paved
      `place=square`; `osm-along.js WALK_AREA`, not a crossing, an island, an unpaved area, underground or another level) is
      sidewalk from the edge to the house (702 "pedestrian area (OSM)", `polys.js addOsmWalkAreas`), and the roadway's kerb
      does not reach past it (`road-tags.js limits`; not an area under the axis or within 2 m of it: a street led across a
      square). Wellington, Oriental Parade: a 9.30 m sidewalk instead of "paved area 10.20 m". The OSM tiles did not have
      it before (the `ways` export takes only lines, areas only `area:highway`): the `walkareas` export in
      `tools/build_osm_data.sh`, only near roads (`build_osm_tiles.mjs`); it applies once the packs are rebuilt.
      `?off=osmpedarea` switches it off;
    - **a stop's shelter stands on paving** (7. 12. 2026, **on**, `?off=shelterpaved`, `ortho/polys-sides.js readyRest`; a
      user's report of 6. 12. 2026, Hodžova in Trenčín: the paved waiting area of a bus stop between the kerb and the
      sidewalk was 6.35 m of greenery with the shelter drawn on it). The image's green share is taken along some 40 m of the
      street, so a lawn that begins a few metres beside the stop made the stretch green. A stretch of the estimate (from
      the kerb or the sidewalk's end to the house, or to the next thing of the street) of at most 12 m that holds a stop's
      shelter of OSM (a node `highway=bus_stop`, `public_transport=platform` or `railway=tram_stop` with `shelter=yes`, or
      `amenity=shelter` + `shelter_type=public_transport`) within 5 m of the cut along the street is a paved area whatever
      the image says. A stop without a shelter changes nothing (a post in a lawn strip is common). `measure_change.mjs`:
      0 changes of 673, the control set 0 changes, the Prague and Brno regression unchanged (no cut of the samples has
      such a shelter in a green stretch; checked on the reported cut only);
    - where the technical map has areas, just not at the axis, its sidewalks and houses limit the kerbs; kerbs are not
      searched for at the edge of the image coverage, and tree crowns above the axis leave the kerbs as in OSM;
    - everything except houses is an "estimate" and the message adds "Kerbs are estimated from the orthophoto and houses from
      RÚIAN, check the widths." The house source is the one the facades at the ends of the cut come from
      (`ortho-osm.js houseSources`, an element with `from`: RÚIAN from `gis.js ruianOutlines`, GRPK (Lithuanian georeferenced base cadastre) from
      `towns/lithuania.js`), otherwise OSM; two sources are joined by the page language's `Intl.ListFormat` ("from RÚIAN and
      OSM"), Czech names are not inflected (26. 11. 2026).
      Accuracy against MTVU (simple cuts of Prague and Brno): kerb within 0.5 m on 39–50 % of sides, within 1 m on 57–69 %. OSM
      alone has 26–34 % and 51–58 %. In villages and abroad it will probably be worse.
11b. **Roadway kerbs from AI** (on since 19. 11. 2026, `?ai=0` switches off; 18. 11. 2026, `public/ai-kerbs.js`, pilot and
    measurement `evaluation/ai-segmentation/`). Only in the estimate of point 11a and only both roadway kerbs at the axis: a
    square of orthophoto 83.2 m around the cut (416 px at 20 cm, north up, the same source as in point 11) and eight OSM layers
    on it (streets, street width by OSM, footpaths, cycle paths, tracks, buildings, greenery, car parks) go to a model that
    classifies every pixel into five kinds (roadway, sidewalk, greenery, building, other). Across the cut every 20 cm, the
    majority of three lines 3 m apart decides; the roadway is the stretch nearest the axis (gaps up to 0.6 m are bridged, up
    to 4 m from the axis), within the OSM limits. Sidewalks, greenery, parking and houses stay from point 11a. The model (int8,
    4.7 MB, about 4.2 MB compressed) and onnxruntime-web (11 MB, about 2.9 MB compressed) are downloaded only at the first cut
    with an estimate; the cut then takes about 0.6–0.8 s. In the target territory (road passports of Bratislava, Prešov,
    Žilina and Aachen): kerbs within 0.5 m 42 % against 26 %, within 1 m 63 % against 49 % (better in 22, worse in 14 of 43
    cuts); Brno within 1 m 74 % against 62 %. Both sets also served for choosing the model (validation, not an independent
    test; `evaluation/ai-segmentation/TOWNS.md`). Credit: the surface maps the model was trained on (credits.js aiKerbs).
    Links to click through: `evaluation/ai-segmentation/LINKS.md`.
12. End A is always west, B east; the button **⇄ Flip** swaps them (it mirrors the Existing state, the Proposal and the fixes;
    houses keep their colours).
13. An overhead-line pole farther than 4 m from the tracks (with car lanes between, 17. listopadu) has no bracket but holds a
    horizontal transverse wire over the tracks (`spanPlan` in `draw/overhead.js`, a hanger with a contact wire over each track
    under the wire): on the other side to the pole behind the tracks (before the next row of tracks; that one then has no
    bracket either), otherwise to a house at the edge if the facade reaches the height of the wire (a rosette), otherwise the
    wire ends at the edge of the tracks. On each side of a row of tracks the wire is held only by the pole nearest the tracks,
    the others stand without a bracket. Tracks with poles between them (Olšanská) have no wire. It follows the poles and the
    edges of the profile, so in the Proposal adding or deleting a pole or a different edge changes it (13. 11. 2026).
14. The local server does not cache IPR error responses and gives up IPR queries after 20 s; the IPR server often returns 503,
    and the application repeats the query.

**Tramvaj u křižovatek (8. 12. 2026, Ostrava, 28. října × 1. máje):** (1) technická mapa Ostravy má jednu osu uprostřed
dvoukolejky: osa v polovině mezi dvěma kolejemi OSM (2,5–4,5 m od sebe), bez osy na kterékoli z nich, znamená obě
(`?off=trampairaxis`); (2) odbočující koleje (přes 8° od ulice) vedle přímých se nepočítají, jinak se dvě přímé slily do jedné
(`?off=trambranch`); (3) zpevněný pruh mezi vozovkami se dvěma kolejemi je tramvajové těleso, ne dělicí pás
(`?off=islandtram`). (4) Vozovky po obou stranách tramvajového tělesa, v němž leží osa obousměrné ulice, dostanou jen pruhy svého směru a
značky vnější strany, zbytek šířky je u tělesa (`?off=tramhalves`). (5) Vedle kolejí ve vozovce se nekreslí víc pruhů směru,
než počítá OSM v `lanes:forward` / `:backward` (`?off=tramlanecount`). V 673 nahraných řezech se mění dva (Brno, Kounicova a
Hybešova: pruhy u tělesa dostaly směr).

**Tunely pod ulicí (8. 12. 2026, `?off=tunnelroads`, `derive/crossings.js`):** silnice a cesty v tunelu pod úrovní ulice řezu do
řezu nepatří (dřív jen koleje, `?off=tunneltracks`): jejich osy se počítaly do pruhů vozovky nad nimi a vytlačily například
cyklopruhy (Praha, Patočkova a Milady Horákové nad Blankou). Řez vedený tunelem je nechává. V nahraných řezech taková místa
nejsou (0 změn ze 673).

**Ochranné cyklopruhy (8. 12. 2026, Utrecht, Maliesingel; `?off=advisory`, `derive/advisory.js`):** `cycleway:*:lane=advisory`
(i `soft_lane`) je ochranný cyklopruh. Jsou-li po obou stranách obousměrné vozovky a nevejdou se mezi ně dva jízdní pruhy po
2,5 m, je uprostřed jeden pruh pro oba směry (bez šipky) a odhadované stání se do vozovky nepřidává; cyklopruhy jedou každý
ve svém směru. Stání zapsané v OSM dostane místo vedle dvojice; pruh pro oba směry s různou rychlostí ukáže obě. Dvojice ustoupí, kde ortofoto ukazuje středovou čáru (Trnava, Ferka Urbánka: na snímku nejsou dva ochranné
pruhy, ale čáry mezi pruhy). Zároveň opraveno, že ulice s jediným jízdním pruhem neměla značku rychlosti (`?off=onelanespeed`).
Kde jsou mezi dvěma ochrannými cyklopruhy dva jízdní pruhy (středová čára na ortofotu) a oba cyklopruhy se v plné šířce
nevejdou vedle pruhů po 2,5 m, rozdělí si zbylé místo (aspoň 1,2 m každý), místo aby jeden zmizel (12. 12. 2026, podnět
databáze ulic: Vídeň, Hardtgasse, 7,75 m mezi stáním, dřív jen jeden cyklopruh 1,75 a pruhy 3 + 3; `?off=advisoryshare`).


**Protisměrné stezky a pruhy (8. 12. 2026, hlášení Databáze řešení; `?off=contradir`):** `cycleway:<strana>:oneway=yes|-1`
platí po směru kreslení cesty, ne vůči straně (dřív `-1` obracelo výchozí směr strany a protisměrná stezka vlevo jela s auty:
Kodaň, Kronprinsessegade). Obecné `cycleway=track|lane` u jednosměrky s `cycleway:<levá>:oneway=-1` je na obou stranách
(Bremerholm); nevešla-li by se druhá stezka bez ztráty chodníku, vezme šířku širokým pruhům (nechá jim 3 m). Pás stezky
z mapy bez směru, užší než 2,5 m, na protisměrné straně jednosměrky s `oneway:bicycle=no` jede proti autům (Roudnice n. L.,
Budovatelů).

**Zbytek vozovky pod 1,5 m (8. 12. 2026, hlášení Databáze řešení; `?off=narrowlane`, `derive/slivers.js`):** na hotových dílech
není jízdní pruh. Kde jeho směr jiný pruh nemá, jede se po kolejích vedle (tramvaj v pruhu: Brno, Merhautova, Údolní, Cejl);
jinak je od 1 m krajnice a užší se přidá k sousedovi (koleje, pruh, dělicí pás, zeleň).

**Cyklopruh z OSM se neztratí (31. 12. 2026, podnět databáze ulic, `derive/bike-room.js`):** značený cyklopruh, na který chybí
kousek místa, se zúží až na 1,2 m a jízdní pruhy mu ustoupí nejvýš o 0,3 m každý; u kolejí stačí 1,2 m mezi průjezdem tramvaje a
obrubou; čáry z ortofota ho nezúží pod 1,2 m (`bikeroom`; Kolín, Třídvorská; Praha, Bubenské nábřeží). Rampa (`*_link`) bez údaje o
kolech nezruší cyklopruh obousměrné ulice (`bikeramp`; Brno, Hlinky). `cycleway=lane` platí proti `cycleway:both=no` (`bikeno`; Praha,
Vrbenského). Není-li místo ve změřené vozovce, leží pruh v chodníku hned za obrubou, zbude-li v něm 2 m (`bikewalk`; Ostrava,
Matiční). Cesta jen pro kola (`highway=cycleway`, `foot=no`) je v ploše chodníku cyklostezka, i když je její čára do 1 m vedle
(`biketrack`; Ostrava, Havlíčkovo nábřeží). Řez dojde přes široký trávník i hranici pozemku k vlastní stezce ulice
(`cycleway:<strana>=track`) v dosahu 22 m (`trackreach`; Bohumín, Šunychelská). Co se ani tak nevejde, je ve výstupu řezu
v `existing.bikeMissed` (strana, druh, důvod `room`); cyklopruh mezi dvěma cestami OSM v jedné vozovce, který se nenakreslil, tam má
důvod `between` (Praha, Ke Štvanici).

**Ulice uvnitř plochy „chodník“ (31. 12. 2026, Plzeň, Kaplířova, `derive/road-in-walk.js`):** technická mapa ČÚZK má pod druhou
polovinou ulice jeden „chodník“ široký 10 m. Vede-li vnitřkem takové plochy (aspoň 2 m od okrajů) řezaná ulice a není u ní do 10 m
vozovka bez vlastní cesty OSM, je tam vozovka v šířce pruhů a cyklopruhů z OSM (3,25 a 1,5 m) a zbytek zůstane chodníkem. Vyjde to
do 0,15 m stejně jako z mapy Plzně. `?off=roadinwalk`: jako dřív. (Pražské `roadOnPath` platí dál jen tam, kde v řezu není žádná vozovka.)

**Půlky ulice u tramvajového pásu a další opravy z databáze ulic (31. 12. 2026):**
- Pruhy s kolejemi, kam auta nesmějí (`railway:lanes…=tram|no` a `access:lanes…=no|yes` nebo `psv:lanes…=yes|no`), nejsou pruhy vozovky vedle samostatného tramvajového pásu (`derive/rail-lanes.js`;
  Křenová a Lidická v Brně měly pruh BUS navíc; v Kounicově auta do pruhu s kolejemi smějí, počet zůstává). `?off=raillanes`.
- Vozovka obousměrné ulice, ve které neleží žádná osa OSM, bere směr řezané cesty tak, jak je nakreslená (Lidická vede proti řezu, její půlky
  měly prohozené pruhy). `?off=axisdir`.
  U jednosměrné cesty platí totéž, jen když řez neprotíná silnici opačným směrem (1. 1. 2027; Vídeň, Vorgartenstraße). `?off=onewaydir`.
- Profil jen z tagů OSM (`derive/estimate.js`) má levou a pravou stranu i směry podle řezu, i když je cesta v OSM nakreslená proti němu,
  a čte i `oneway=-1` (1. 1. 2027; Kodaň, Rantzausgade; Sevilla, Calle Resolana). `?off=estimatedir`.
- Vozovka vedle pásu, kterou mapa kreslí až k domům a ve které OSM vede jen chodník, se rozdělí: u pásu pruhy podle
  `railway:lanes` (3,25 m na pruh), zbytek chodník (`walkInHalf` v `derive/road-in-walk.js`; Křenová měla místo pruhu chodník 12,7 m,
  na snímku je pruh). Šířka je odhad. `?off=walkinhalf`.
- Cesta, kterou řez protíná víckrát (smyčka, vratná cesta), má osu v průsečíku nejblíž středu řezu (`derive/profile-prepare.js`;
  Braga: osa 35 m vedle, prázdný profil). `?off=nearaxis`.
- Vozovka přečtená z čar technické mapy (`dmvs.js` `fromLines`) je jen ten kus plochy, kterým vede osa silnice, jinak kus nejblíž
  osy ulice (`streetPieces` v `derive/classify.js`; Rožnov pod Radhoštěm, Jasanová: plocha přetekla na dvůr, 12,9 m vozovky). `?off=linepieces`.
- Tramvajový pás s dvěma kolejemi rozříznutý hranou vozovky na díly užší než 2,2 m má dvě stejné koleje (`evenPairs` v
  `derive/tram.js`; Gdaňsk, Aleja Grunwaldzka 5,33 a 1,40 → 3,18 a 3,18 m). `?off=evenpair`.
- Vlastní vozovka služební cesty jen pro veřejnou dopravu má její pruhy a směr, kreslí se jako BUS (Roztylská). `?off=busroad`.
  Stezka pro cyklisty mezi ní a ulicí není dělicí pás. `?off=islandpath`.
- Plocha „cyklostezka“ je společná stezka při foot=designated a segregated=no, a chodník, když je v ní jen cesta pro chodce
  (foot=designated bez bicycle; K Hrnčířům). Má-li mapa cyklostezku a chodník hned vedle sebe, je to dělená stezka podle mapy, i když OSM říká
  segregated=no (Hodonín, Měšťanská: značka C 10 na fotce). `?off=tracksign`.
- Vedle cyklopruhu nebo pruhu BUS nepřidají čáry z ortofota pruh nad počet z OSM (Ocelkova: šrafy, Za Viaduktem: záliv). `?off=photolanes`.

**Okolí v řezech bez mapy povrchů (Bára 1. 1. 2027: „je to vždy useknuté hrozně blízko ulice“):**
- Řez stezkou, chodníkem, pěšinou nebo schody má kolem cesty i okolí jako ulice (`ortho/polys-path.js`): věci z OSM, mezery zelené nebo zpevněné
  podle ortofota, až k domu; kde OSM nic nemá, končí u cesty. Šířka cesty je z OSM nebo obvyklá, na snímku se nehledá a model obrub se
  nespouští. Dřív byla v profilu jen cesta, 1,5–2,5 m. `?off=pathsides`.
- Strana bez domu, plotu i jiné hranice končí poslední částí ulice nebo cesty; žádná šířka se nevymýšlí. Je-li za ní podle ortofota zeleň
  (5 m za okrajem, `ends.green`), okraj se kreslí jako zeleň bez kóty. Trávník až k lesu, poli nebo vodě se ukáže (`addAround`).
  Najde-li hranici až profil (zahrada nebo jiný pozemek katastru, parkoviště, plot), ukáže se prostor až k ní, zpevněný nejvýš 12 m (`boundSides`).
  Zahradu, jejíž hranici zná jen katastr, najde široký trávník sám (`lawnToGarden`, i s mapou povrchů); bez nakreslené zeleně se profil
  sestaví ještě jednou nanečisto s trávníkem za krajem a vezme se z něj jen poloha zahrady (`gardenEnds`). `?off=gardenbeyond`.
  Jeden den se tu kreslilo 5 m okolí navíc (Bára: „A fakt chceme těch 5 m přidávat?“): vypadalo jako změřené a zvětšovalo celkovou šířku
  (Serifou v Pafosu 17 m místo 7). Ještě dřív byly za vozovkou 2 m (`LAST_NONE`). `?off=streetaround`.
- Pěšina přes náměstí: zpevněná plocha až k domům, i širší než 12 m (Lyon). Pěšina uvnitř hřbitova nebo zahrádek je má kolem sebe jako zeleň (Cáchy).
- Trávník za krajem ulice (za posledním chodníkem, vozovkou nebo stromořadím) se nepočítá do podílu prostoru ani povrchu (`streetParts` v `shares.js`);
  zeleň přidaná v Návrhu ano.
- Široký trávník vedle ulice stejně s mapou povrchů i bez ní (`derive/lawn-edge.js`, Bára: „sjednotit chování“): ukáže se celý až k plotu,
  zdi, lesu, poli, zahradě nebo vodě v dosahu řezu (22 m od osy), jako k domu; bez nich profil končí tam, kde trávník začíná, a okraj je „zeleň“. Co ulici končí: z mapy povrchů
  pole, zahrada a voda, z OSM (`edgeLand` v `ortho/osm-along.js`) les, pole, vinice, sad, školka, voda, zahrádky, hřbitov, hřiště, golf, mokřad,
  pláž, skála, kolejiště a lom. Obytné a průmyslové zóny ne, jejich okraj je v OSM hrubý. Pole, vinice, školky, hřiště, golf, mokřady, pláže,
  kolejiště a lomy jsou v dlaždicích až od obnovy po nasazení (1. 1. 2027, `EDGE_LAND` v `tools/build_osm_tiles.mjs`). U samotného lesa (OSM `natural=wood/scrub/heath`,
  `landuse=forest`) a pole platí plot jen do 5 m (Bedľová v Bratislavě). Dřív platil plot jen do 5 m i u trávníku.
  `?off=lawnaround`.
- Měření (bez 5 m): z 673 řezů se proti stavu před úpravou okolí změnilo 119. Regrese Praha a Brno: obruby beze změny, složení správně
  71, 71, 70, 62 % (s 5 m okolí 67, 68, 68, 59 %).
- Autobusová ulice (`highway=busway`) se odhaduje jako jiné ulice (`?off=buswaysides`) a její pruhy jsou pro autobusy, i v profilu jen z tagů
  (`?off=buswaybus`).
- Řez přesně na konci cesty ji najde půl metru vedle (`?off=endcut`).

**Dvě cesty stejným směrem v jedné vozovce (31. 12. 2026, Praha, nábřeží Kapitána Jaroše, `derive/slip-lane.js`):** má-li ulice a její
odbočovací větev společnou vozovku, leží cyklopruh jedné z nich na straně druhé mezi nimi a zbytek šířky (od 1 m) je šrafovaný
ostrůvek mezi ním a pruhem jeho cesty (`slipbike`). Vedle kolejí se nekreslí víc pruhů, než kolik jich jednosměrné cesty OSM počítají
(`wayslanes`); dřív rozhodovala jen šířka po 2,75 m.

**Cyklopruh u kolejí (26. 12. 2026, `?off=railbike`, `derive/rail-cycle.js`):** kde je na straně značený cyklopruh a mezi kolejemi
a obrubou nebo stáním zbývá méně než 3 m, je zbytek cyklopruh (u stání 1,75 m), co přebývá, patří ke kolejím a auta jedou po nich
(tramvaj v pruhu: Brno, Údolní po přeznačení 2026). Jen obousměrné ulice.

**Poloha kolejí v pruhu (Bára 26. 12. 2026, `?off=railplace`, `derive/rail-places.js`):** kde díl s kolejí tvoří zčásti kolej a zčásti
volné místo, kreslí se kolejnice i tramvaj v ose koleje (technická mapa, jinak OSM), ne ve středu dílu; `rail` = metry od středu dílu.
Díly a šířky se nemění. Více kolejí v jednom dílu zůstává uprostřed.

**Stezky přes ulici a dělené stezky (9. 12. 2026, hlášení Databáze řešení):** cyklostezka, která se k ulici připojuje nebo ji
kříží v bodě její osy, odsune kliknutý řez o 6 m jako přechod; kde na ulici volné místo není (krátký úsek mezi křižovatkami),
klik na přechod nebo stezku se posune jen na nejbližší místo mimo ně, ne na „nejvolnější“ (Amsterdam, Prinses Irenestraat:
řez vedl podél stezky, pásy 7,7 m; `?off=pathjoin`). Dělená stezka (`segregated=yes`) bez šířky v pásu širším než 6 m: část pro
kola 2 m (jednosměrná) nebo 2,5 m, zbytek chodník; dřív půlka celého pásu (Havířov, tř. Osvobození: 7 + 7 m; `?off=segwide`).
Samostatná cyklostezka OSM přes odhadnutý pruh na kraji vozovky (10. 12. 2026, Berlín, Müllerstraße: levá vozovka měla místo
chráněného cyklopruhu dva pruhy po 4 m, pravou přečetlo ortofoto): stezka se vyřízne na kraj vozovky, ustoupí odhadnuté krajnice
a pak pruhy nejvýš na 3 m; pruhy změřené ortofotem nebo mapou zůstanou (`?off=lanetrack`).
Pás parkování z mapy povrchů nejvýš 4 m široký, kterým vede samostatná cyklostezka OSM (`highway=cycleway`, ne cesta pro
pěší s koly), je ta stezka i s odstupem (14. 12. 2026, Washington, L Street: chráněný cyklopruh se sloupky u severní obruby
měl v mapě parkování 3,5 m). Ne tam, kde je do 2 m od linie už cyklistický pás (stezka v mapě, linie OSM o metr vedle ve
stání; kontrola Fable 14. 12.). `?off=parktrack`, `derive/adjust.js` `carveCycleways`.
Pruh u obruby, který je jen v některých hodinách pro autobusy (`lanes:psv|bus:<směr>:conditional`, „1 @ (Mo-Fr
07:00-09:30)“; 15. 12. 2026, hlášení návštěvníka, 16th Street NW ve Washingtonu): stání u obruby toho směru dostane hodiny
(`peakBus`) a popisek „Parkování, ve špičce BUS“, ve všech státech (`derive/peak-bus.js`, `?off=peakbus`). Ne tam, kde
pruh BUS už nakreslený je. Zákazy stání v hodinách (`parking:<side>:restriction:conditional`) zatím nečteme.
Dělicí pás Berlína (Trennstreifen) podle materiálu Straßenbefahrung (Datenformatbeschreibung 2014: 15 Grün → zeleň, 1–14
a 16 zpevněné → dělicí pás); u 17 „sonstiges Material“ zeleň pozná ortofoto (jako mezery mapy Toronta) nebo trávník OSM přes
jeho střed na řezu. Dřív zpevněná plocha (Müllerstraße: trávník s keři 5,2 m, materiál 15; `?off=demedian`).

**Chyby řezů z posudků Databáze řešení ulic (22. 12. 2026).** Platí ve všech státech, každá má vypínač:
- Obousměrné vozovce, které stání z modelu (`parkFromAi`) nebo čáry z ortofota ubraly pruhy, zůstanou oba směry: krajní
  pruhy si směr nechají, jediný pruh je pro oba (`derive/directions.js`, `?off=bothways`). Dřív zbyly vždy první pruhy, tedy
  jeden směr (Neapol, Corso Secondigliano; Porto, Fernão de Magalhães). Osa OSM za to nemohla.
- Čáry nechají z více pruhů obousměrky jediný a vedle něj „krajnici“ od 2,5 m: je to druhý pruh se změřenou šířkou,
  a když je širší než pruh, zůstanou pruhy podle pravidel (Milán, Longanesi: 3,1 + 3,8 m; `?off=shoulderlane`). Když by z vozovky zbyly samé krajnice, zůstanou pruhy podle pravidel (Espoo,
  Karvasmäentie: druhá vozovka dělené silnice; `?off=laneless`).
- Čáry nechají o jeden pruh méně, než počítá OSM (`lanes` na každé ose ve vozovce), a u obruby zbude „krajnice“ od 1,7 m bez
  šraf: je to ten chybějící pruh (`ortho/kerb-lane.js`, `?off=kerblane`, 26. 12. 2026). Na ortofotu to bývá úzký odbočovací
  pruh se šipkami, jen obruba vyšla o půl metru blíž (Værløse, Fiskebækvej: 2,2 + 3,6 + 4,1 + 2,8 m pro čtyři pruhy).
  Nechá si šířku, nejméně 2,5 m, zbytek dají širší pruhy. Krajnice u obou obrub: pruh je ta širší (Aalborg, Humlebakken:
  druhá je cyklopruh); pás s cyklostezkou OSM zůstává jí (Berlín, Schönhauser Allee); liší-li se o méně než 0,4 m, zůstanou pruhy podle pravidel. Opačný případ (čáry dají víc pruhů než
  OSM) se nemění: před křižovatkou bývají pruhy opravdu nakreslené. Měření: z 1483 nahraných řezů databáze ulic se změnilo
  61, 20 z nich prohlédnuto na ortofotu, horší jen Schönhauser Allee (proto podmínka s cyklostezkou, vrácená i Bastille);
  vlastní vzorky 2 řezy z 673 (Nitra, Turín), regrese Prahy a Brna beze změny.
- Vozovka z modelu pod 4 m na obousměrce s `lanes` ≥ 2, když obruby z ortofota dávají aspoň 5 m: platí obruby z ortofota
  (Ferrara, Via Bacchelli: 3,8 m, na snímku asi 9 m; `?off=narrowmodel`).
- Cyklostezka OSM nejvýš 1,5 m uvnitř krajního pruhu, za jehož obrubou leží zpevněná plocha aspoň 1,5 m, je ta plocha
  (Barcelona, Ronda del Guinardó; Helsinky, Tyynenmerenkatu; `?off=kerbtrack`). Cyklostezka v odhadnutém středním pásu se do
  něj vyřízne (Eduard Maristany; `?off=mediantrack`).
- Totéž, když je za obrubou odhadnutý chodník, ve kterém vedle stezky zbude aspoň 1,5 m (Lisabon, Fontes Pereira de Melo;
  `?off=kerbwalk`, 26. 12. 2026). Pás 1 až 3 m od obruby k domu, ve kterém model žádný chodník nevidí a OSM ho na té straně má,
  je chodník (Lublaň, Dunajska cesta; `?off=taggedwalk`). Měření: vlastní vzorky 673 řezů, změny jen „zpevněná plocha“ → chodník
  (5 řezů: Villach, Eisenstadt, Madrid, Mosta, Lublaň), regrese beze změny.
- **Stání u středního pásu nebo trati** (`derive/median-parking.js`, 26. 12. 2026): má-li jednosměrná vozovka v OSM stání i na straně pásu
  (`parking:both`, `parking:left/right` = `yes`, `lane`, `street_side`, `on_kerb`, `half_on_kerb`), odhadnutý profil ho kreslí do odhadnutého pásu,
  chybějící šířku vezme z pruhu, kterému zbude aspoň 2,75 m (Brusel, Avenue de Jette; `?off=medianpark`). Dřív se u obruby k pásu nekreslilo nikdy.
  Bez údaje v OSM se tam auta nekreslí: model je vidí slabě (viz `docs/backlog.md`, Jette). Měření: vlastní vzorky 673 řezů a kontrolní sada
  beze změny (žádný takový řez v nich není), z devíti ulic se stáním u trati v OSM se změnily tři, dvě ověřené na ortofotu.
- Plocha z mapy povrchů, kterou vede jediná stezka OSM: cyklostezka přes 6 m a společná stezka přes 8 m má jen šířku z OSM
  (jinak 2–2,5 a 4 m), zbytek je chodník (Milán, Via Dezza: 15,5 m; `?off=widepath`).

Měření: `sample`, `sample-cz`, `sample-states`, `sample-more`, stav před a po. Prvních šest oprav změnilo 20 řezů, `widepath`
2 (Tallinn). Změněné řezy prohlédnuté na ortofotu v sezení (soudce přes API neběžel, došel kredit): horší žádný. Nejvíc jde o
směr jediného pruhu; chybějící pruh dostaly zpět Largo das Palmeiras (Lisabon), Panenská (Bratislava), Avenue Eugène Mascaux
(u Charleroi) a Dlhý rad (Bardejov). První podoba `shoulderlane` (pruhy podle pravidel vždy) byla v Salcburku horší, proto
změřená šířka. `kerbtrack` a `mediantrack` ve vzorcích nic nezměnily, ověřené jsou jen na příkladech. Regrese proti MTVU
Prahy a Brna beze změny (model obrub v ní neběží).

**Další vozovky a počet pruhů, druhá várka z Databáze řešení ulic (25. 12. 2026).** Platí ve všech státech, každá má vypínač:
- Protější vozovka dělené ulice se pozná i pod jiným jménem, když má stejné číslo silnice (`ref`), stejnou třídu a jede opačně
  (Brusel, Franklin Roosevelt a Chaussée de La Hulpe, R22; `?off=refpair`, `ortho/road-tags.js` `sameRoad`).
- Odhad kreslí i třetí a další jednosměrnou vozovku téže ulice, ne sjezdy `_link` (Katovice, Chorzowska; `?off=furtherroads`,
  `ortho/further-roads.js`). Dřív jen jednu další, ostatní byly zpevněná plocha.
- Vlámská mapa GRB: pás za čarou okraje vozovky, ve kterém leží osa jednosměrné vozovky ulice, je vozovka (Antverpy,
  Groenendaallaan; `?off=grbroads`).
- Obrubu omezí i souběžná silnice jiné úrovně, která je na snímku vidět, nikdy ne uvnitř vlastních pruhů ulice (Auckland,
  Nelson Street: 22 m a pět pruhů místo čtyř; `?off=levelroads`).
- Vedle aut z modelu stačí pruhu 2,5 m (jinak 2,75), když OSM počítá dva pruhy a víc (Marseille, Avenue de la Corse;
  `?off=countedlanes`).
- Polovina dělené ulice, užší než její dva pruhy z OSM, se rozšíří na 2,75 m na pruh (Aarhus, Hasle Ringvej). Jen kde se pruhy
  všech vozovek kolem svých os vejdou: Blumauerstraße v Linci (osy 4,6 m od sebe) jinak dostala tři pruhy jedním směrem
  (`?off=duallanes`).
- Ve chodníku přes 8 m, kde OSM vede chodník a vedle něj společnou stezku, je stezka vlastní část (Auckland, Hamer Street;
  `?off=pathinwalk`).
- Samostatná cyklostezka OSM ve stání u obruby nebo do 1,5 m za ním leží mezi stáním a chodníkem, šířku jí dá odhadnutý
  chodník (Wellington, Molesworth Street; `?off=parkedtrack`). Na ortofotu tam stání u stezky není, v OSM ale zapsané je.
- Klik na dálnici na estakádě, pod kterou do 8 m vede souběžná ulice, patří ulici, a pruhy dvou cest nad sebou se nesčítají
  (Melbourne, Footscray Road pod West Gate Tunnel; `?off=viaduct`).

Měření: `sample`, `sample-cz`, `sample-states`, `sample-more`, 15 z 1480 řezů jinak, řezy ČR žádný; regrese proti MTVU Prahy a Brna
beze změny. Nejvíc řezů mění `countedlanes` (druhý pruh místo širokého pruhu s krajnicí); u jednosměrek mezi auty
(Varšava, Emilii Plater; Lutych, Quai de la Boverie) se z ortofota nedá poznat, zda se tam jezdí ve dvou pruzích. Cestou vyřazeno, co
zhoršovalo: spojení dvou stran kruhového náměstí (Brusel, R20) a rozšíření vozovek s osami blízko u sebe (Linec, Limassol).

Zpřesněno 26. 12. 2026 po přepočtu Databáze řešení ulic: další vozovka (`furtherroads`) musí ležet do 10° od směru ulice a ze dvou
stejně vzdálených vozovek je druhou polovinou ta protisměrná (Kodaň, Sølvgade; Vratislav, Legnicka); `countedlanes` nedá víc pruhů, než
počítá OSM (Kodaň, Brostykkevej); `duallanes` nechá mezi polovinami aspoň 0,5 m od středu mezi osami (Rødovre Parkvej).
`lanepair` (`?off=lanepair`): vyhrazené cyklopruhy po obou stranách obousměrné ulice, kde OSM nepočítá pruhy a dva jízdní pruhy se mezi
ně nevejdou, zůstanou oba a uprostřed je jeden pruh pro oba směry (Eindhoven, Hoogstraat; Utrecht, Tolsteegsingel); dřív jeden
nebo oba zmizely. Měření: 2 z 1480 řezů jinak, regrese Prahy a Brna stejná (rozdíly do 1 % bodu).
