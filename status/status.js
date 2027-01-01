// The status page (status/index.html): draws status/sources.json and, when asked, tries every service from this browser.
const DATA = "sources.json";
const WORDS = { ok: "funguje", partial: "funguje jen zčásti", slow: "neodpovídá včas", empty: "vrací prázdnou odpověď", cors: "nepovoluje čtení z prohlížeče (CORS)", blocked: "odmítá dotaz (403)", down: "nefunguje", nokey: "nemá klíč" };
const LETTER = { o: "ok", p: "partial", s: "slow", e: "empty", c: "cors", b: "blocked", d: "down", k: "nokey" };
const $ = (id) => document.getElementById(id);
const names = new Intl.DisplayNames(["cs"], { type: "region" });
const country = (c) => (c ? names.of(c) : "Celý svět");
const day = (t) => new Date(t).toLocaleDateString("cs-CZ", { day: "numeric", month: "numeric", year: "numeric" });
const time = (t) => new Date(t).toLocaleString("cs-CZ", { day: "numeric", month: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
const many = (n, one, few, more) => `${n} ${n === 1 ? one : n > 1 && n < 5 ? few : more}`;
// An element with its properties and children; text goes in as text, never as HTML (the notes come from foreign servers).
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter((k) => k !== null && k !== undefined)); return e; };
let data = null, mine = new Map(); // mine: key → the state found from this browser

function since(s) {
  let first = null;
  for (let i = s.history.length - 1; i >= 0 && s.history[i] !== "o"; i--) if (s.history[i] !== "-") first = i;
  return first === null ? null : { at: data.runs[data.runs.length - s.history.length + first], always: !s.history.slice(0, first).includes("o") };
}
const history = (s) => el("span", { className: "hist", title: "poslední kontroly, vpravo nejnovější" }, ...[...s.history].slice(-30).map((c, i, a) => {
  const st = LETTER[c];
  return el("i", { className: st ? `s-${st}` : "", title: `${time(data.runs[data.runs.length - a.length + i])}: ${st ? WORDS[st] : "neptali jsme se"}` });
}));
const uses = (s) => {
  const by = new Map();
  for (const u of s.uses || []) by.set(u.kind, [...new Set([...(by.get(u.kind) || []), u.place].filter(Boolean))]);
  const own = [...by].map(([kind, places]) => (places.length ? `${kind} (${places.length > 4 ? `${places.slice(0, 3).join(", ")} a ${many(places.length - 3, "další místo", "další místa", "dalších míst")}` : places.join(", ")})` : kind)).join(", ");
  return [own && `Profily: ${own}`, s.db?.length && `Databáze: ${s.db.join(", ")}`].filter(Boolean).join(" · ");
};
function item(s, full) {
  const from = s.state === "ok" ? null : since(s), m = mine.get(s.key);
  return el("div", { className: "item" },
    el("div", { className: "row" }, el("span", { className: "name grow" }, full ? `${country(s.country)}: ${s.host}` : s.host), el("span", { className: `state s-${s.state}` }, WORDS[s.state])),
    el("div", { className: "path" }, s.path, s.layers?.length ? ` · vrstva ${s.layers.slice(0, 5).join(", ").slice(0, 160)}` : ""),
    el("p", {}, uses(s)),
    el("div", { className: "row soft" }, history(s), from && el("span", {}, from.always ? `potíže od první kontroly ${day(from.at)}` : `od ${day(from.at)}`), s.note && s.state !== "ok" ? el("span", { className: "grow" }, s.note) : null,
      s.url ? el("a", { href: s.url, target: "_blank", rel: "noreferrer noopener" }, "zkušební dotaz") : null),
    m ? el("p", {}, "Z tohoto prohlížeče teď: ", el("span", { className: `state s-${m}` }, WORDS[m])) : null);
}
// The troubles of one server under one heading: a server that is down takes all its services with it.
const byHost = (list) => Object.values(list.reduce((m, s) => { (m[s.host] ||= []).push(s); return m; }, {})).sort((a, b) => country(a[0].country).localeCompare(country(b[0].country), "cs"));
function group(ss) {
  if (ss.length === 1) return item(ss[0], true);
  const states = [...new Set(ss.map((s) => s.state))], d = el("details", { className: "item" }, el("summary", {}, el("span", { className: "row" }, el("span", { className: "name grow" }, `${country(ss[0].country)}: ${ss[0].host}`),
    el("span", { className: `state s-${states[0]}` }, states.length === 1 ? WORDS[states[0]] : "potíže"), el("span", { className: "soft" }, many(ss.length, "služba", "služby", "služeb"))),
  el("span", { className: "what" }, uses({ uses: ss.flatMap((s) => s.uses || []), db: [...new Set(ss.flatMap((s) => s.db || []))] }))), ...ss.map((s) => item(s, false)));
  d.dataset.c = ss[0].host;
  return d;
}
function draw() {
  const bad = data.services.filter((s) => s.state !== "ok"), good = data.services.length - bad.length, p = data.packs;
  $("nums").replaceChildren(el("div", { className: bad.length ? "s-down" : "s-ok" }, el("b", {}, String(bad.length)), "s problémem"), el("div", {}, el("b", {}, String(good)), "funguje"),
    ...(p ? [el("div", {}, el("b", {}, `${(p.mb / 1000).toLocaleString("cs-CZ", { maximumFractionDigits: 1 })} GB`), `dat OSM z ${p.limit / 1000} GB zdarma`)] : []));
  $("bad").replaceChildren(el("h2", {}, "Co nefunguje"), bad.length || data.lost?.length ? el("div", { className: "card" }, ...byHost(bad).map(group), ...(data.lost || []).map((l) => el("div", { className: "item" }, el("span", { className: "name" }, `${l.place}: ${l.kind}`), el("p", { className: "soft" }, l.note)))) : el("p", {}, "Všechny služby odpovídají."));
  drawAll();
  if (p) drawPacks(p);
}
function drawAll() {
  const old = $("all"), q = (old.querySelector("input")?.value || "").trim().toLowerCase(), who = old.querySelector("select")?.value || "";
  const open = new Set([...old.querySelectorAll("details[open]")].map((d) => d.dataset.c));
  const mineOf = { profiles: (s) => s.uses?.length, database: (s) => s.db?.length, both: (s) => s.uses?.length && s.db?.length }[who] || (() => true);
  const list = data.services.filter((s) => mineOf(s) && (!q || `${country(s.country)} ${s.key} ${s.layers?.join(" ")} ${uses(s)}`.toLowerCase().includes(q)));
  const groups = Map.groupBy ? Map.groupBy(list, (s) => s.country) : list.reduce((m, s) => m.set(s.country, [...(m.get(s.country) || []), s]), new Map());
  const cards = [...groups].sort((a, b) => country(a[0]).localeCompare(country(b[0]), "cs")).map(([c, ss]) => {
    const n = ss.filter((s) => s.state !== "ok").length, d = el("details", { open: open.has(c) || !!q }, el("summary", {}, country(c), el("span", { className: n ? "s-down" : "soft" }, ` · ${many(ss.length, "služba", "služby", "služeb")}${n ? `, ${n} s problémem` : ""}`)), ...ss.map((s) => item(s, false)));
    d.dataset.c = c;
    return d;
  });
  const body = el("div", { className: "card" }, ...(cards.length ? cards : [el("p", { className: "item" }, "Nic takového tu není.")]));
  if (old.querySelector(".tools")) { old.querySelector(".card").replaceWith(body); return; }
  const input = el("input", { type: "search", placeholder: "Hledat službu, město nebo vrstvu", ariaLabel: "Hledat službu, město nebo vrstvu", oninput: drawAll });
  const select = el("select", { ariaLabel: "Kdo službu používá", onchange: drawAll }, ...[["", "Používá kdokoli"], ["profiles", "Používají Profily"], ["database", "Používá Databáze"], ["both", "Používají oba"]].map(([value, t]) => el("option", { value }, t)));
  old.replaceChildren(el("h2", {}, "Všechny služby"), el("div", { className: "tools" }, input, ...(data.services.some((s) => s.db?.length) ? [select] : [])), body);
}
const STALE = 9; // days: every pack is built anew within a week
function drawPacks(p) {
  const old = p.files.filter((f) => !f.date || (Date.parse(data.updated) - Date.parse(f.date)) / 864e5 > STALE), share = p.mb / p.limit;
  $("packs").replaceChildren(el("h2", {}, "Naše data OSM"), el("div", { className: "card" },
    el("div", { className: "item" }, el("p", {}, `${p.mb.toLocaleString("cs-CZ")} MB z ${p.limit.toLocaleString("cs-CZ")} MB zdarma (${Math.round(share * 100)} %)`),
      el("div", { className: `bar ${share > 1 ? "over" : share > 0.9 ? "near" : ""}` }, el("i", { style: `width:${Math.min(100, share * 100)}%` })),
      el("p", { className: old.length ? "s-down" : "soft" }, old.length ? `Starší než ${STALE} dní: ${old.map((f) => f.code).join(", ")}` : `Všech ${p.files.length} balíků je mladších než ${STALE} dní.`)),
    el("details", {}, el("summary", {}, "Jednotlivé balíky"), el("div", { className: "packs" }, ...p.files.map((f) => el("div", {}, el("span", {}, f.code), el("span", { className: "soft" }, `${f.date ? day(f.date) : "?"} · ${f.mb ?? "?"} MB`)))))));
}

// One service from here: read as the app reads it; refused, asked again without reading, which tells a server that runs but does not
// let a browser read it (CORS) from one that does not answer.
async function tryOne(s) {
  const first = await tryOnce(s);
  return first === "ok" || first === "slow" ? first : new Promise((done) => setTimeout(done, 2000)).then(() => tryOnce(s));
}
async function tryOnce(s) {
  const signal = () => AbortSignal.timeout(12000), plain = { cache: "no-store", credentials: "omit", referrerPolicy: "strict-origin-when-cross-origin" };
  try {
    const r = await fetch(s.url, { ...plain, signal: signal() });
    const error = (r.headers.get("content-type") || "").includes("json") && /^\s*\{"error"/.test((await r.text()).slice(0, 200));
    return r.ok && !error ? "ok" : r.status === 403 || r.status === 401 ? "blocked" : "down";
  } catch (err) {
    if (err.name === "TimeoutError") return "slow";
    return fetch(s.url, { ...plain, mode: "no-cors", signal: signal() }).then(() => (s.nocors ? "ok" : "cors"), () => "down");
  }
}
async function tryAll() {
  const list = data.services.filter((s) => s.url), queue = [...list].sort((a, b) => (b.state === "ok") - (a.state === "ok")) /* the troubled ones last: they take the longest */;
  let done = 0;
  $("try").disabled = true;
  mine = new Map();
  $("said").replaceChildren(el("p", {}, `Ověřuji: 0 z ${list.length}`));
  const next = async () => { for (let s = queue.shift(); s; s = queue.shift()) { mine.set(s.key, await tryOne(s)); $("said").replaceChildren(el("p", {}, `Ověřuji: ${++done} z ${list.length}`)); } };
  await Promise.all(Array.from({ length: 10 }, next));
  const wrong = list.filter((s) => mine.get(s.key) !== "ok"), better = list.filter((s) => s.state !== "ok" && mine.get(s.key) === "ok"), ours = wrong.filter((s) => s.state === "ok" && mine.get(s.key) === "cors"), worse = wrong.filter((s) => s.state === "ok" && !ours.includes(s));
  $("said").replaceChildren(el("p", {}, `Z tohoto prohlížeče teď funguje ${list.length - wrong.length} z ${many(list.length, "služby", "služeb", "služeb")}.`),
    ...(better.length ? [el("p", {}, `Odsud fungují, i když je kontrola hlásí: ${better.map((s) => s.host).join(", ")}`)] : []),
    ...(worse.length ? [el("p", { className: "s-down" }, `Nově nefungují: ${worse.map((s) => `${s.host} (${WORDS[mine.get(s.key)]})`).join(", ")}`)] : []),
    ...(ours.length ? [el("p", { className: "soft" }, `Čtení z prohlížeče povolují jen webu streetspace.eu, tady proto ověřit nejdou: ${ours.map((s) => s.host).join(", ")}`)] : []),
    ...(data.services.length > list.length ? [el("p", { className: "soft" }, `${many(data.services.length - list.length, "služba", "služby", "služeb")} se odsud ověřit nedá (potřebuje klíč nebo jiný druh dotazu).`)] : []));
  $("try").disabled = false;
  draw();
}
$("try").onclick = tryAll;

try {
  const r = await fetch(DATA, { cache: "no-cache" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  data = await r.json();
  $("said").replaceChildren(el("p", { className: "soft" }, `Poslední kontrola ${time(data.updated)}.`));
  $("try").disabled = false;
  draw();
} catch (err) {
  $("said").replaceChildren(el("p", { className: "s-down" }, `Výsledky kontroly se nepodařilo načíst (${err.message}).`));
}
