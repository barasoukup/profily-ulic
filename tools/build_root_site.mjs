// The root of the web: the app lives at streetspace.eu/profiles/ (Bára 30. 11. 2026, before at /profily/ since 16. 11. 2026).
// The domain's root and every address outside profiles/ send there with the rest of the address kept, so old links keep
// working: GitHub sends barasoukup.github.io/profily-ulic/<path> to streetspace.eu/<path>, and <path> (#cut=, #rez=, ?city=,
// brno/…) goes on to streetspace.eu/profiles/<path>; streetspace.eu/profily/… and /profile/… too (the first part dropped).
// The root, /profily/ and /profile/ are real pages (HTTP 200, a link preview, the canonical address), not 404.html:
// the networks make no preview of a 404 and search engines drop it (Fable's review of docs/promotion.md, Bára 30. 11. 2026).
// Every language has a page of its own, /profiles/<lang>/, with the link preview in that language (the networks read no
// script, so the app's own page can show only one): it opens the app with ?lang=<lang>, the cut kept. Its image is
// og/<lang>.png, the card with that language's texts (tools/build_og.mjs --all).
// On barasoukup.github.io (before the domain is set) the base is /profily-ulic/.
//   node tools/build_root_site.mjs _site     (after the app was moved to _site/profiles)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const APP = "profiles/";
export const SITE = "https://streetspace.eu/";
// The script of the root, the old addresses and 404.html: the address under the site's base moved into the app's folder.
export const SEND = `(function () {
  var base = /\\.github\\.io$/.test(location.hostname) ? "/" + location.pathname.split("/")[1] + "/" : "/";
  var rest = location.pathname.indexOf(base) === 0 ? location.pathname.slice(base.length) : "";
  if (rest.indexOf("${APP}") === 0) return false;
  // The app's former address /profily/ (16.–30. 11. 2026) and the English /profile/ (16. 11. 2026): the same app.
  rest = rest.replace(/^(?:profily|profile)(\\/|$)/, "");
  location.replace(base + "${APP}" + rest + location.search + location.hash);
  return true;
})()`;
// The script of a language's page: the app one folder up, in that language, with the rest of the address.
export const sendLang = (lang) => `(function () {
  var q = location.search ? location.search + "&lang=${lang}" : "?lang=${lang}";
  location.replace("../" + q + location.hash);
})()`;

// The Open Graph locale of each language of the app (i18n.js LANGS).
export const OG_LOCALE = {
  cs: "cs_CZ", sk: "sk_SK", en: "en_GB", de: "de_DE", fr: "fr_FR", nl: "nl_NL", pl: "pl_PL", da: "da_DK", sv: "sv_SE",
  fi: "fi_FI", et: "et_EE", lt: "lt_LT", lv: "lv_LV", hu: "hu_HU", ro: "ro_RO", bg: "bg_BG", el: "el_GR", ga: "ga_IE",
  mt: "mt_MT", es: "es_ES", it: "it_IT", pt: "pt_PT", hr: "hr_HR", sl: "sl_SI",
};

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// The texts of a language (the app's locales/<lang>.json).
const words = (out, lang) => JSON.parse(fs.readFileSync(path.join(out, APP, "locales", `${lang}.json`), "utf8"));

// The link preview of a page in a language: title, description, image, the page's own address (og:url, canonical).
export function previewTags(L, lang, url) {
  const title = L["common.streetProfile"], text = L["page.streetProfileBuildsCross"];
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(text)}">`,
    `<link rel="canonical" href="${url}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(text)}">`,
    `<meta property="og:locale" content="${OG_LOCALE[lang]}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${SITE}${APP}og/${lang}.png">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="${esc(L["page.crossSectionCzechStreet"])}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
  ].join("\n");
}

const page = (lang, head, script, body) => `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${head}
<script>${script}</script>
</head><body style="font-family: system-ui, sans-serif; margin: 2rem">${body}</body></html>
`;
const link = (L, href) => `<p><a href="${href}">${esc(L["common.streetProfile"])}</a></p>`;

// The app's own page (profiles/index.html): its preview in English (the page itself stays Czech for the tests and
// without JavaScript; the app translates it), the address /profiles/.
export function appPreview(out) {
  const file = path.join(out, APP, "index.html"), L = words(out, "en");
  const set = (html, attr, name, value) => html.replace(new RegExp(`(<meta ${attr}="${name}" content=")[^"]*(")`), (all, a, b) => a + esc(value) + b);
  let html = fs.readFileSync(file, "utf8");
  html = set(html, "property", "og:title", L["common.streetProfile"]);
  html = set(html, "property", "og:description", L["page.streetProfileBuildsCross"]);
  html = set(html, "property", "og:locale", OG_LOCALE.en);
  html = set(html, "property", "og:image:alt", L["page.crossSectionCzechStreet"]);
  html = set(html, "property", "og:image", `${SITE}${APP}og/en.png`);
  fs.writeFileSync(file, html);
}

// The root pages of the built site (tools/build_site.mjs calls it; the app is already in <out>/profiles).
export function writeRootSite(out) {
  if (!fs.existsSync(path.join(out, APP, "index.html"))) throw new Error(`${out}/${APP}index.html is missing: move the app there first`);
  const cs = words(out, "cs"), en = words(out, "en");
  // The root and /profily/ in Czech (the links shared so far were Czech), /profile/ in English; all point to the app.
  fs.writeFileSync(path.join(out, "index.html"), page("cs", previewTags(cs, "cs", `${SITE}${APP}cs/`), SEND, link(cs, APP)));
  for (const [dir, L, lang] of [["profily", cs, "cs"], ["profile", en, "en"]]) {
    fs.mkdirSync(path.join(out, dir), { recursive: true });
    fs.writeFileSync(path.join(out, dir, "index.html"), page(lang, previewTags(L, lang, `${SITE}${APP}${lang === "en" ? "" : `${lang}/`}`), SEND, link(L, `/${APP}`)));
  }
  // A page per language, its preview in that language.
  for (const lang of Object.keys(OG_LOCALE)) {
    const L = words(out, lang);
    fs.mkdirSync(path.join(out, APP, lang), { recursive: true });
    fs.writeFileSync(path.join(out, APP, lang, "index.html"), page(lang, previewTags(L, lang, `${SITE}${APP}${lang}/`), sendLang(lang), link(L, `../?lang=${lang}`)));
  }
  appPreview(out);
  // GitHub Pages answers a missing address with 404.html: inside profiles/ it is a real "not found".
  fs.writeFileSync(path.join(out, "404.html"), page("cs", `<title>Stránka nenalezena</title>\n<meta name="robots" content="noindex">`, SEND,
    `<p>Tahle stránka neexistuje. <a href="/${APP}">${esc(cs["common.streetProfile"])}</a></p>`));
  console.log(`${out}/index.html, profily/, profile/, ${APP}<${Object.keys(OG_LOCALE).length} jazyků>/, 404.html → ${APP}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv[2]) writeRootSite(process.argv[2]);
