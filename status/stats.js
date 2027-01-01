// The statistics page (stats.html): draws stats.json (logging/stats.mjs). Texts of visitors go in as text, never as HTML.
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter((k) => k !== null && k !== undefined)); return e; };
const svg = (tag, attrs = {}, ...kids) => { const e = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); e.append(...kids); return e; };
const num = (n) => n.toLocaleString("cs-CZ");
const day = (t) => new Date(t).toLocaleDateString("cs-CZ", { day: "numeric", month: "numeric", year: "numeric" });
const regions = new Intl.DisplayNames(["cs"], { type: "region" }), languages = new Intl.DisplayNames(["cs"], { type: "language" });
const country = (c) => (c ? regions.of(c) : "jinde");
const TOWNS = { prague: "Praha", plzen: "Plzeň", usti: "Ústí nad Labem", prerov: "Přerov", trebic: "Třebíč", karvina: "Karviná", "frydek-mistek": "Frýdek-Místek", budejovice: "České Budějovice", hradec: "Hradec Králové", zlin: "Zlín", wien: "Vídeň", paris: "Paříž",
  newyork: "New York", bostonmetro: "okolí Bostonu", sanfrancisco: "San Francisco", trencin: "Trenčín", kosice: "Košice", linz: "Linec", graz: "Štýrský Hradec", bystrica: "Banská Bystrica", zilina: "Žilina", presov: "Prešov", helsinki: "Helsinky" };
// The ids of the rest of a state, outside its towns: the states' list says those.
const STATES = new Set("czechia slovakia austria germany switzerland liechtenstein netherlands belgium luxembourg poland france spain portugal monaco cyprus malta italy san_marino vatican estonia slovenia finland denmark lithuania usa canada new_zealand australia abroad".split(" "));
const ROADS = { residential: "běžná ulice (residential)", living_street: "obytná zóna", tertiary: "silnice III. třídy", secondary: "silnice II. třídy", primary: "silnice I. třídy", trunk: "silnice pro motorová vozidla", motorway: "dálnice", service: "účelová", unclassified: "místní bez zařazení", pedestrian: "pěší zóna", footway: "chodník", cycleway: "cyklostezka", path: "pěšina", track: "polní cesta", busway: "ulice pro autobusy" };
const TOPICS = { lanes: "jízdní pruhy", parking: "parkování", sidewalk: "chodník", cyclists: "cyklisté", tram: "tramvaj", greenery: "zeleň", widths: "šířky", signs: "značky", buildings: "budovy", other: "jiné" };
const USES = [["proposal", "otevřeli Návrh"], ["compare", "porovnali Stav a Návrh"], ["search", "hledali adresu"], ["correction", "opravovali data"], ["export", "stáhli obrázek"], ["share", "sdíleli odkaz"], ["save", "uložili soubor"], ["report", "nahlásili chybu"]];
// The big cities where the app does not work, for a name beside a place someone clicked (60 km around).
const CITIES = Object.entries({ "Londýn": [51.5, -0.1], "Birmingham": [52.5, -1.9], "Manchester": [53.5, -2.2], "Leeds": [53.8, -1.5], "Bristol": [51.5, -2.6], "Edinburgh": [55.95, -3.2], "Glasgow": [55.9, -4.3], "Cardiff": [51.5, -3.2], "Dublin": [53.3, -6.3], "Belfast": [54.6, -5.9], "Oslo": [59.9, 10.75],
  "Bergen": [60.4, 5.3], "Trondheim": [63.4, 10.4], "Stockholm": [59.3, 18.1], "Göteborg": [57.7, 12], "Malmö": [55.6, 13], "Riga": [56.95, 24.1], "Budapešť": [47.5, 19.05], "Bukurešť": [44.4, 26.1], "Kluž": [46.8, 23.6], "Sofie": [42.7, 23.3], "Bělehrad": [44.8, 20.5], "Záhřeb": [45.8, 16], "Split": [43.5, 16.4],
  "Sarajevo": [43.85, 18.4], "Skopje": [42, 21.4], "Tirana": [41.3, 19.8], "Athény": [38, 23.7], "Soluň": [40.6, 22.9], "Istanbul": [41, 29], "Ankara": [39.9, 32.9], "Kyjev": [50.45, 30.5], "Lvov": [49.8, 24], "Moskva": [55.75, 37.6], "Petrohrad": [59.9, 30.3], "Minsk": [53.9, 27.6], "Tbilisi": [41.7, 44.8], "Tel Aviv": [32.1, 34.8],
  "Jeruzalém": [31.8, 35.2], "Sulajmáníja": [35.6, 45.4], "Dubaj": [25.2, 55.3], "Rabat": [34, -6.8], "Casablanca": [33.6, -7.6], "Káhira": [30, 31.2], "Kapské Město": [-33.9, 18.4], "Johannesburg": [-26.2, 28], "Dillí": [28.6, 77.2], "Bombaj": [19.1, 72.9], "Bengalúr": [13, 77.6], "Singapur": [1.35, 103.8], "Hongkong": [22.3, 114.2],
  "Peking": [39.9, 116.4], "Šanghaj": [31.2, 121.5], "Tchaj-pej": [25, 121.5], "Soul": [37.55, 127], "Tokio": [35.7, 139.7], "Ósaka": [34.7, 135.5], "Sydney": [-33.9, 151.2], "Brisbane": [-27.5, 153], "Perth": [-31.95, 115.9], "Montréal": [45.5, -73.6], "Vancouver": [49.3, -123.1], "Chicago": [41.9, -87.6],
  "Los Angeles": [34.05, -118.2], "Seattle": [47.6, -122.3], "Portland": [45.5, -122.7], "Filadelfie": [39.95, -75.2], "Denver": [39.7, -105], "Austin": [30.3, -97.7], "Atlanta": [33.75, -84.4], "Miami": [25.8, -80.2], "Minneapolis": [45, -93.3], "Ciudad de México": [19.4, -99.1], "Bogotá": [4.7, -74.1], "Medellín": [6.25, -75.6],
  "Lima": [-12, -77], "Santiago": [-33.4, -70.7], "Buenos Aires": [-34.6, -58.4], "Montevideo": [-34.9, -56.2], "São Paulo": [-23.55, -46.6], "Rio de Janeiro": [-22.9, -43.2], "Reykjavík": [64.1, -21.9], "Réunion": [-21, 55.5] });
function near(lat, lon) {
  const far = ([, [a, b]]) => Math.hypot((a - lat) * 111, (b - lon) * 111 * Math.cos((lat * Math.PI) / 180)), best = CITIES.reduce((m, c) => (far(c) < far(m) ? c : m));
  return far(best) < 60 ? best[0] : `${lat.toLocaleString("cs-CZ")}, ${lon.toLocaleString("cs-CZ")}`;
}
let data = null;

const change = (a, b) => { if (!b) return null; const p = Math.round((a / b - 1) * 100); return el("small", {}, p === 0 ? "stejně jako předtím" : `o ${num(Math.abs(p))} % ${p > 0 ? "víc" : "míň"} než předtím`); };
const tile = (n, what, was) => el("div", {}, el("b", {}, num(n)), what, change(n, was));
const list = (title, rows, note) => el("section", {}, el("h2", {}, title), note ? el("p", { className: "soft" }, note) : null, el("div", { className: "card rows" }, ...(rows.length ? rows : [el("p", { className: "soft" }, "Zatím nic.")])));
const bars = (items, text = num) => { const max = Math.max(...items.map((i) => i[1]), 1); return items.map(([name, n, more]) => el("div", { className: "r", title: more || "" }, el("span", {}, name), el("span", { className: "b" }, el("i", { style: `width:${(n / max) * 100}%` })), el("span", {}, text(n)))); };

function niceMax(v) { const p = 10 ** Math.floor(Math.log10(Math.max(v, 1))); return [1, 2, 5, 10].map((m) => m * p).find((m) => m >= v); }
// Visits by day: one series, a bar a day (a week when the days are many), each with its numbers on hover, focus and in the table.
function drawDays(n) {
  const all = [], first = data.days[0]?.d, by = new Map(data.days.map((d) => [d.d, d])), end = Date.parse(data.at.slice(0, 10));
  for (let t = n === "all" ? Date.parse(first) : end - (n - 1) * 864e5; t <= end; t += 864e5) { const d = new Date(t).toISOString().slice(0, 10); all.push(by.get(d) || { d, cuts: 0, visits: 0 }); }
  const W = Math.max(300, Math.min(1000, $("days").clientWidth - 34)), H = 200, left = 42, bottom = 24, max = niceMax(Math.max(...all.map((d) => d.visits))), w = (W - left) / all.length, y = (v) => 8 + (H - bottom - 8) * (1 - v / max);
  const tip = el("div", { className: "tip", hidden: true }), g = svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Návštěvy podle dne" });
  for (const v of [0, max / 2, max]) g.append(svg("line", { class: "grid", x1: left, x2: W, y1: y(v), y2: y(v) }), svg("text", { x: left - 8, y: y(v) + 4, "text-anchor": "end" }, num(v)));
  const step = Math.ceil(all.length / (W / 80));
  all.forEach((d, i) => {
    const x = left + i * w, h = y(0) - y(d.visits), gap = Math.min(2, w * 0.25), r = Math.min(4, (w - gap) / 2, h), bw = w - gap;
    const b = svg("g", { tabindex: 0, "aria-label": `${day(d.d)}: ${d.visits} návštěv, ${d.cuts} řezů` }, svg("rect", { x, y: 0, width: w, height: H - bottom, fill: "transparent" }));
    if (h > 0) b.append(svg("path", { class: "bar1", d: `M${x},${y(0)}v${-(h - r)}q0,${-r} ${r},${-r}h${bw - 2 * r}q${r},0 ${r},${r}v${h - r}z` }));
    const show = () => { tip.textContent = `${day(d.d)}: ${num(d.visits)} návštěv, ${num(d.cuts)} řezů`; tip.hidden = false; const box = g.getBoundingClientRect(), half = tip.offsetWidth / 2; tip.style.left = `${Math.min(box.width + 32 - half, Math.max(half, 16 + ((x + w / 2) / W) * box.width))}px`; };
    b.onmouseenter = b.onfocus = show; b.onmouseleave = b.onblur = () => { tip.hidden = true; };
    g.append(b);
    if (i % step === 0) g.append(svg("text", { x: x + bw / 2, y: H - 6, "text-anchor": i === 0 ? "start" : "middle" }, new Date(d.d).toLocaleDateString("cs-CZ", { day: "numeric", month: "numeric" })));
  });
  $("days").replaceChildren(el("h2", {}, "Návštěvy podle dne"), el("div", { className: "card" }, el("div", { className: "chart" }, g, tip),
    el("details", {}, el("summary", {}, "Tabulka"), el("div", { className: "scroll" }, el("table", {}, el("tr", {}, ...["Den", "Návštěvy", "Řezy"].map((x) => el("th", {}, x))), ...[...all].reverse().map((d) => el("tr", {}, el("td", {}, day(d.d)), el("td", {}, num(d.visits)), el("td", {}, num(d.cuts)))))))));
}
const cutLink = (r) => (r.bearing === null || r.reach[0] === null ? null : `https://streetspace.eu/profiles/#cut=${[r.lat.toFixed(6), r.lon.toFixed(6), r.bearing, ...r.reach].join(",")}`);
const safe = (u) => (/^https:\/\/(streetspace\.eu|barasoukup\.github\.io)\//.test(u || "") ? u : null);
const open = (href, text) => (href ? el("a", { href, target: "_blank", rel: "noreferrer noopener" }, text) : null);

function draw() {
  const n = $("period").value, p = data.periods[n], of = (k, i) => p.now[k]?.[i] || 0, was = (k, i) => p.before?.[k]?.[i], visits = of("cut", 1);
  $("nums").replaceChildren(tile(visits, "návštěv s řezem", was("cut", 1)), tile(of("cut", 0), "řezů", was("cut", 0)), el("div", {}, el("b", {}, visits ? (of("cut", 0) / visits).toLocaleString("cs-CZ", { maximumFractionDigits: 1 }) : "0"), "řezů na návštěvu"), tile(of("report", 0), "hlášení chyb", was("report", 0)));
  drawDays(n === "all" ? n : Number(n));
  const cuts = (rows, name) => bars(rows.slice(0, 12).map(([k, c, v]) => [name(k), c, `${num(c)} řezů, asi ${num(v)} návštěv`]));
  $("lists").replaceChildren(
    list("Státy", cuts(p.countries, country), "Počet řezů"),
    list("Města", cuts(p.towns.filter((t) => t[0] && !STATES.has(t[0])), (k) => TOWNS[k] || k[0].toUpperCase() + k.slice(1)), "Počet řezů. Jen města s vlastními daty nebo pravidly."),
    list("Co lidé dělají", bars(USES.map(([k, name]) => [name, visits ? (of(k, 1) / visits) * 100 : 0, `${num(of(k, 1))} návštěv`]).sort((a, b) => b[1] - a[1]), (v) => `${v.toLocaleString("cs-CZ", { maximumFractionDigits: 1 })} %`), "Podíl návštěv"),
    list("Jazyk stránky", cuts(p.langs, (k) => languages.of(k)), "Počet řezů, zaznamenává se od 17. 12. 2026."),
    list("Druh ulice", cuts(p.highways, (k) => ROADS[k.replace(/_link$/, "")] || k), "Počet řezů"),
    list("Kde nám chybí data", p.missed.map(([lat, lon, c, v]) => el("div", { className: "r" }, open(`https://www.openstreetmap.org/#map=10/${lat}/${lon}`, near(lat, lon)), el("span", { className: "soft" }, `${num(v)} ${v === 1 ? "návštěva" : v < 5 ? "návštěvy" : "návštěv"}`), el("span", {}, num(c)))), "Kde lidé klikali, ale aplikace tam nefunguje. Místa zhruba na 10 km, počet kliknutí."));
}
function drawWords() {
  const reports = data.reports.map((r) => el("div", { className: "item" }, el("div", { className: "row" }, el("span", { className: "name grow" }, [r.street || "ulice beze jména", country(r.country)].join(", ")), el("span", { className: "soft" }, day(r.ts)), open(cutLink(r), "řez")),
    r.topics.length ? el("p", { className: "soft" }, r.topics.map((t) => TOPICS[t] || t).join(", ")) : null, r.text ? el("blockquote", {}, r.text) : null));
  const messages = data.messages.map((m) => el("div", { className: "item" }, el("div", { className: "row" }, el("span", { className: "name grow" }, m.country ? country(m.country) : "Zpráva"), el("span", { className: "soft" }, day(m.ts)), open(safe(m.cut), "řez")), el("blockquote", {}, m.message), m.answer ? el("p", { className: "soft" }, "Nechal(a) e-mail na odpověď, najdete ho v poště.") : null));
  const block = (title, items) => [el("h2", {}, title), el("div", { className: "card" }, ...(items.length ? items.slice(0, 5) : [el("p", { className: "item" }, "Zatím nic.")]), ...(items.length > 5 ? [el("details", {}, el("summary", {}, `Starší (${items.length - 5})`), ...items.slice(5))] : []))];
  $("words").replaceChildren(...block("Hlášení chyb", reports), ...block("Zprávy", messages));
}

$("period").onchange = draw;
let wide = 0;
addEventListener("resize", () => { if (data && innerWidth !== wide) { wide = innerWidth; draw(); } });
try {
  const r = await fetch("stats.json", { cache: "no-cache" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  data = await r.json();
  $("said").replaceChildren(el("p", { className: "soft" }, `Stav k ${new Date(data.at).toLocaleString("cs-CZ", { day: "numeric", month: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })}`));
  draw(); drawWords();
} catch (err) { $("said").replaceChildren(el("p", { className: "s-down" }, `Statistiky se nepodařilo načíst (${err.message}).`)); }
