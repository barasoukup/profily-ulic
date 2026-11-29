// The Czech ids of the data before 29. 11. 2026, and their English names (Bára 28. 11. 2026, docs/english-ids.md): what a
// saved file, a link, the browser's storage, the address or the log still carry from before is read through this one
// table, as legacy-cs-keys.json is for the texts. Only the new names are written. The code knows only the new names;
// tests/legacy-ids.test.js makes sure no old name is written anywhere and every old one is turned into the new one.
// (A new name is never an old one of the same table, so a file read twice comes out the same.)

export const LEGACY = {
  // Kinds of the parts (types.js TYPES; segment.type).
  type: {
    chodnik: "sidewalk", chodnik_kola: "sidewalk_bikes", stezka_sdilena: "shared_path", predzahradka: "front_garden",
    zelen: "green", stromorad: "tree_row", nastupiste: "platform", cyklostezka: "cycle_track", cyklopruh: "cycle_lane",
    ochranny_pruh: "advisory_cycle_lane", parkovani: "parking", pruh: "lane", pruh_piktokoridor: "sharrow_lane",
    obsluzna: "access_road", krajnice: "shoulder", bus_cyklo: "bus_bike", tramvaj_v_pruhu: "tram_mixed",
    tramvaj_pruh: "tram_lane", tramvaj: "tramway", delici: "median", plocha: "paved_area", zahradka: "outdoor_seating",
    pruleh: "swale", ryha: "infiltration_trench", nadrz: "retention_basin", voda: "water", zed: "wall", nezname: "unknown",
  },
  // Where a part's width comes from (types.js SOURCES; segment.source).
  source: { pasport: "passport", odhad: "estimate", ortofoto: "orthophoto", tsk: "parking_data" },
  // Furniture and barriers in a part (types.js ITEMS; segment.items[].kind).
  item: {
    strom: "tree", lampa: "lamp", lavicka: "bench", stojan_kola: "bike_rack", sdilena_kola: "bike_share", pristresek: "shelter",
    rozcestnik: "signpost", sloupek: "bollard", sloup_trakce: "overhead_pole", oznacnik: "stop_post", kvetinac: "planter",
    svodidlo: "crash_barrier", zabradli: "railing", plot: "fence", pristresek_zeleny: "shelter_green", oporna_zed: "retaining_wall",
    zivy_plot: "hedge", svah: "slope", zahradka: "outdoor_seating",
  },
  // A separate tram bed's surface (types.js TRAM_BEDS; segment.bed).
  bed: { panely: "panels", strk: "gravel", trava: "grass", asfalt: "asphalt" },
  // A rainwater object under a part (types.js HDV_UNDER; segment.under).
  under: { ryha: "trench", nadrz: "tank", sachta: "soakaway" },
  // An unpaved surface (types.js SURFACES; segment.permeable).
  permeable: { nezpevneny: "unpaved" },
  // The manner of parking (segment.orient; the plates of the parking sign are the same words).
  orient: { podelne: "parallel", kolme: "perpendicular", sikme: "angled" },
  // Reserved parking (types.js PARKING_USE; segment.use).
  use: { ztp: "disabled", zasobovani: "loading", specialni: "reserved" },
  // The street's class for the width rules (derive/tags.js classGroup; segment.roadClass).
  roadClass: { dalnice: "motorway", mk1: "local1", mk2: "local2", mk3: "local3", mk4: "local4", sil1: "road1", sil2: "road2", sil3: "road3" },
  // Traffic signs (signs.js SIGNS; segment.signs[].k) and their plates (signs.js PLATES; segment.signs[].plate).
  sign: { zona30: "zone30", cyklozona: "cycle_zone", sdilena: "shared_zone", ztp: "disabled" },
  plate: { kola: "cyclists", kolo: "cycles_allowed", protismer: "contraflow", obsluha: "access_only", podelne: "parallel", kolme: "perpendicular", sikme: "angled" },
  // What ends a side of the profile (validate.js EDGE_KINDS; edges.left, edges.right).
  edge: { budova: "building", stavba: "structure", zahrada: "garden", zelen: "green", voda: "water", parkoviste: "car_park", plot: "fence", volno: "open" },
  // The looks of the buildings (draw/buildings/style.js BUILDING_STYLES; edges.leftStyle, edges.rightStyle). The five
  // oldest names (before 11/2026) go to the look they became. (Not the names of OSM's building=*: villa, school …)
  style: {
    sikma: "pitched", sorela: "socialist_realist", typovy: "brick_block", povalecny: "postwar", funkce: "functionalist", plocha: "panel",
    moderni: "modern", kancelar: "office_block", nizky: "town_house", vila: "villa_house", kostka: "cube_house", novyrd: "new_house",
    statek: "village_house", mestan: "burgher_house", skola: "school_house", kostel: "church_house", garaz: "garage_house", hala: "hall",
    stredomori: "mediterranean", kypr: "cypriot", cihlovy: "brick", stit: "gable", dansky: "danish", drevak: "wooden", hanza: "hanseatic",
    centrum: "pitched", "centrum-obchod": "pitched", sidliste: "panel", "sidliste-lodzie": "panel", rd: "villa_house",
  },
  // The cities and the states' rest (city.js CITIES; cut.city, the log's city, ?city=). Names of places stay (brno, plzen).
  city: { cesko: "czechia", slovensko: "slovakia", cizina: "abroad", praha: "prague" },
  // The modes of the page (state.mode; the log's kinds of the buttons, sessionStorage).
  mode: { stav: "existing", navrh: "proposal", porovnat: "compare" },
  // The fields of a saved file and of the last cut in the browser (app/files.js, app/storage.js).
  file: { stav: "existing", navrh: "proposal", navrhEdited: "proposalEdited", zdroje: "credits" },
  // The link of a cut: #rez=…&navrh=…&stav=… (share.js).
  link: { rez: "cut", navrh: "proposal", stav: "existing" },
  // The switches of the address (flags.js FLAGS): their names, ?off=<fix> names and values.
  param: {
    mesto: "city", stit: "gable", odhadstani: "lawparking", site: "networks", mapa: "surfacemap", orto: "ortho",
    aiplochy: "aiareas", dosah: "reach", orez: "trim", pasport: "passport", symboly: "symbols", hrany: "edges",
    bolognadomy: "bolognahouses", parisstani: "parisparking",
  },
  off: {
    buskrajnice: "busshoulder", kolodvakrat: "bikedouble", mostdeska: "bridgedeck", mostvoda: "bridgewater", obsluzne: "serviceroads",
    osafix: "axisfix", osaroad: "axismedian", osmdomy: "osmhouses", pesizona: "pedzone", pocetpruhu: "lanecount", podkrovi: "attic",
    protejsi: "opposite", ruiandomy: "ruianhouses", srafy: "hatching", staramapa: "oldmap", ulicky: "alleys", ulickysve: "alleyshapes",
    vsedomy: "allhouses", zabradli: "railing",
  },
  value: { osm: { balik: "pack" }, gable: { cely: "full" } },
  // The local server's API (app/server.mjs; the replay's recordings keep the old paths).
  api: { parkovani: "parking", podlaznost: "floors", linie: "lines", body: "points" },
  // The keys of the browser's storage (the old value is moved to the new key once).
  storage: { "streetdesign-pilot-bez-orto": "streetdesign-pilot-no-ortho", "profily-rezim": "profily-mode", "profily-site": "profily-networks",
    "profily-napoveda": "profily-help", "profily-znacky": "profily-signs" },
  // The signs' row shown or hidden (localStorage).
  yesNo: { ano: "yes", ne: "no" },
  // The log (logging/worker.js): kinds, details, the fields of a report and of an edit.
  logKind: {
    rez: "cut", ulozeni: "save", sdileni: "share", navrh: "proposal", porovnat: "compare", oprava: "correction", hledani: "search",
    upravy: "edits", hlaseni: "report", bez_ulice: "no_street",
  },
  logDetail: { klik: "click", posun: "move", odkaz: "link", oprava: "correction", navrh: "proposal", bez_ulice: "no_street", bez_dat: "no_data",
    adresa: "address", ulice: "street", misto: "place" },
  logReport: { co: "topics", vypocet: "computed", stav: "existing", opraveno: "corrected" },
  logTopic: {
    "šířky": "widths", pruhy: "lanes", "chodník": "sidewalk", "parkování": "parking", tramvaj: "tram", "cyklisté": "cyclists",
    "zeleň a stromy": "greenery", domy: "buildings", "značky": "signs", "jiné": "other",
  },
  logEdit: { pred: "before", po: "after" },
};

// The new name of an id of a table (the id itself when it is new or unknown).
export const newId = (table, id) => (typeof id === "string" && Object.hasOwn(LEGACY[table], id) ? LEGACY[table][id] : id);

const SEGMENT_FIELDS = [["type", "type"], ["source", "source"], ["bed", "bed"], ["under", "under"], ["permeable", "permeable"], ["orient", "orient"], ["use", "use"], ["roadClass", "roadClass"]];
// A part's settings as they are now.
function segmentNow(s) {
  if (!s || typeof s !== "object") return;
  for (const [k, table] of SEGMENT_FIELDS) if (k in s) s[k] = newId(table, s[k]);
  if (Array.isArray(s.items)) for (const it of s.items) if (it && typeof it === "object") it.kind = newId("item", it.kind);
  if (Array.isArray(s.signs)) {
    for (const x of s.signs) {
      if (!x || typeof x !== "object") continue;
      x.k = newId("sign", x.k);
      if ("plate" in x) x.plate = newId("plate", x.plate);
    }
  }
}
// A profile (Stav or Návrh: { segments, edges }) with the new ids, changed in place and returned.
export function profileNow(p) {
  if (!p || typeof p !== "object") return p;
  if (Array.isArray(p.segments)) p.segments.forEach(segmentNow);
  const e = p.edges;
  if (e && typeof e === "object") {
    for (const side of ["left", "right"]) {
      if (side in e) e[side] = newId("edge", e[side]);
      if (`${side}Style` in e) e[`${side}Style`] = newId("style", e[`${side}Style`]);
    }
  }
  return p;
}
// A cut (cut.city) with the new ids.
export function cutNow(cut) {
  if (cut && typeof cut === "object" && "city" in cut) cut.city = newId("city", cut.city);
  return cut;
}
// A saved file or the browser's last cut (fields stav, navrh, navrhEdited, zdroje) with the new names, in place.
export function savedNow(data) {
  if (!data || typeof data !== "object") return data;
  for (const [old, now] of Object.entries(LEGACY.file)) {
    if (!(old in data)) continue;
    if (!(now in data)) data[now] = data[old];
    delete data[old];
  }
  profileNow(data.existing);
  profileNow(data.proposal);
  cutNow(data.cut);
  return data;
}
// The pairs of an address (or of a script's switches) with the new names: ?mesto=praha is ?city=prague, ?off=srafy is
// ?off=hatching, ?osm=balik is ?osm=pack.
export function paramsNow(pairs) {
  return pairs.map(([k0, v]) => {
    const k = newId("param", k0);
    if (k === "off" && typeof v === "string") return [k, v.split(",").map((x) => newId("off", x)).join(",")];
    if (k === "city") return [k, newId("city", v)];
    const values = LEGACY.value[k];
    return [k, values && Object.hasOwn(values, v) ? values[v] : v];
  });
}
