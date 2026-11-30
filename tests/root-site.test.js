import { test } from "node:test";
import assert from "node:assert/strict";
import { SEND } from "../tools/build_root_site.mjs";

// Where the root page and 404.html send an address (tools/build_root_site.mjs).
const sent = (href) => {
  const u = new URL(href);
  let to = null;
  const location = { hostname: u.hostname, pathname: u.pathname, search: u.search, hash: u.hash, replace: (x) => { to = x; } };
  new Function("location", `return ${SEND}`)(location);
  return to;
};

test("kořen webu: staré odkazy, /profily/, /profile/ a kořen domény vedou do profiles/ i s řezem, adresy v profiles/ zůstávají", () => {
  assert.equal(sent("https://streetspace.eu/"), "/profiles/");
  assert.equal(sent("https://streetspace.eu/#rez=50.1,14.4,-99,22.0,22.0"), "/profiles/#rez=50.1,14.4,-99,22.0,22.0");
  assert.equal(sent("https://streetspace.eu/#rez=50.1,14.4,-98.6,22.0,22.0"), "/profiles/#rez=50.1,14.4,-98.6,22.0,22.0");
  assert.equal(sent("https://streetspace.eu/#rez=50.1,14.4,-99,22.0,22.0,4441474&navrh=abc"), "/profiles/#rez=50.1,14.4,-99,22.0,22.0,4441474&navrh=abc");
  assert.equal(sent("https://streetspace.eu/?mesto=brno#rez=49.2,16.6,10"), "/profiles/?mesto=brno#rez=49.2,16.6,10");
  assert.equal(sent("https://streetspace.eu/brno/#rez=49.2,16.6,10"), "/profiles/brno/#rez=49.2,16.6,10");
  assert.equal(sent("https://streetspace.eu/profiles/neni.html"), null);
  assert.equal(sent("https://streetspace.eu/profile"), "/profiles/");
  assert.equal(sent("https://streetspace.eu/profile/#rez=50.1,14.4,0"), "/profiles/#rez=50.1,14.4,0");
  // The app's address of 16.–30. 11. 2026: every link shared then, its cut, city and subpages.
  assert.equal(sent("https://streetspace.eu/profily/"), "/profiles/");
  assert.equal(sent("https://streetspace.eu/profily/#cut=50.087,14.421,90"), "/profiles/#cut=50.087,14.421,90");
  assert.equal(sent("https://streetspace.eu/profily/?lang=sk&city=brno#cut=49.2,16.6,10"), "/profiles/?lang=sk&city=brno#cut=49.2,16.6,10");
  assert.equal(sent("https://streetspace.eu/profily/brno/"), "/profiles/brno/");
  assert.equal(sent("https://streetspace.eu/profily/data/LICENSES-AND-SOURCES.md"), "/profiles/data/LICENSES-AND-SOURCES.md");
  // Before the domain is set, and what GitHub sends on from it: the project site of GitHub Pages.
  assert.equal(sent("https://barasoukup.github.io/profily-ulic/#rez=50.1,14.4,0"), "/profily-ulic/profiles/#rez=50.1,14.4,0");
  assert.equal(sent("https://barasoukup.github.io/profily-ulic/jihlava/"), "/profily-ulic/profiles/jihlava/");
  assert.equal(sent("https://barasoukup.github.io/profily-ulic/profily/#cut=50.1,14.4,0"), "/profily-ulic/profiles/#cut=50.1,14.4,0");
});

// A language's page (/profiles/<lang>/): the app one folder up in that language, the cut and the query kept.
test("stránky jazyků: aplikace v jazyce i s řezem", async () => {
  const { sendLang } = await import("../tools/build_root_site.mjs");
  const go = (href, lang) => {
    const u = new URL(href);
    let to = null;
    new Function("location", sendLang(lang))({ search: u.search, hash: u.hash, replace: (x) => { to = x; } });
    return to;
  };
  assert.equal(go("https://streetspace.eu/profiles/de/", "de"), "../?lang=de");
  assert.equal(go("https://streetspace.eu/profiles/cs/#cut=50.1,14.4,0", "cs"), "../?lang=cs#cut=50.1,14.4,0");
  assert.equal(go("https://streetspace.eu/profiles/nl/?city=brno#cut=1,2,3", "nl"), "../?city=brno&lang=nl#cut=1,2,3");
});
