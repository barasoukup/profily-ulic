# Záznam řezů, kontakt a O aplikaci

Logování řezů, kontaktní formulář a dialog O aplikaci.

## O aplikaci (Bára 24. 11. 2026, větev estonia, nenasazené)

- Menu Soubor → „O aplikaci“ (`app/public/about.js`, dialog v `index.html`): text o aplikaci, autorka podle jazyka
  stránky (od 26. 11. 2026 `about.authorFullName`: česky a slovensky Bára Soukupová, jinde Bara Soukup), MIT a odkazy na repo
  a `LICENSES-AND-SOURCES.md`. Od 5. 12. 2026 u autorky odkazy na její LinkedIn a Bluesky, pod tím „Sledujte Profily ulic“:
  projektové účty `streetspace.eu` na Instagramu, Threads a Facebooku (osobní účty u autorky, projektové u aplikace).
- Mapa pokrytí `app/public/coverage.json` (379 kB, po síti gzip asi 117 kB; test hlídá gzip pod 200 kB) dělá `node tools/build_coverage.mjs` z modulů: `SURFACE_MAPS` v každém
  `towns/*.js` („all“, id z AREAS, klíč hranic, „-NUTS3“ vynechá), `laneOrtho` států a částečná ortofota z `lanes-ortho.js`.
  Nový zdroj = upravit `SURFACE_MAPS` a přestavět; `tests/coverage.test.js` hlídá aktuálnost, zařazení všech států a modulů
  a třídy v bodech (i těsně za hranicí města). Města z obdélníků AREAS se kreslí hranicí obce (GISCO LAU 2024,
  `LAU_TOWNS`, `tools/coverage-lau.json`, `--lau=<soubor>`), pod legendou „mapu povrchů bereme jen tam, kde má ulici pod řezem“.
  Státy bez děr a překryvů (Bára 19. 12. 2026): `tools/build_coverage_states.py` (Python z QGIS se shapely, návod v hlavičce)
  sešije hranice států ze `states*.json` do jedné sítě (překryv dostane stát dřív v `states.json`, štěrbinu mezi sousedy ten
  s delší společnou hranicí) a zjednoduší ji najednou (`tools/coverage-states.json`); města a kraje přes stát s ní srovná
  (`tools/coverage-snap.json`, s otiskem vstupu). Po změně hranic státu nebo města: Python, `node tools/build_coverage.mjs
  --overlays=<soubor>`, Python s `--overlays=<soubor>`, `node tools/build_coverage.mjs`; test ohlásí, co srovnat.
- Kontaktní formulář přes Workera (`POST /contact`, tabulky `contacts` a `contact_rate`, skryté pole, 5 zpráv za hodinu
  z adresy, IPv6 po /64, počítáno atomicky `INSERT … RETURNING`, bez celkového stropu; e-mail 2× z adresy a 10× za hodinu
  celkem; bez `RATE_SALT` odpověď 503; staré řádky maže hodinový cron; Bára 24. 11. 2026: jen limit, žádný Turnstile),
  e-mail přes `send_email` (vazba `MAIL` ve `wrangler.toml`; zapnuto 27. 11. 2026: Email Routing pro streetspace.eu,
  tajné `CONTACT_FROM=profily@streetspace.eu` a `CONTACT_TO` – Bářina adresa, ne v kódu); nasazení v `logging/README.md`.
  Bez `LOG_URL` „zatím nejde“. 

## Záznam řezů

Po každém řezu a u několika akcí (export, uložení, sdílení, Návrh, Porovnání, oprava dat, hledání) pošle
`public/log.js` krátkou zprávu přes `navigator.sendBeacon` do Cloudflare Workeru s databází D1 (`logging/`, návod
v `logging/README.md`). Řez se ukládá přesně (střed, azimut, dosah, město, ulice, typ ulice, čas), bez IP adres
a cookies. Dál úpravy (jak návštěvník opravil data a co navrhl, zkrácené profily) a hlášení chyb: tlačítko
„Nahlásit chybu“ ve Stavu a v menu Soubor pošle kategorie, text návštěvníka, řez a profil a počká na odpověď
Workeru (při chybě text v okně zůstane). Adresa Workeru je v proměnné repozitáře `LOG_URL`; bez ní (i lokálně) se
nic neposílá a tlačítko hlášení se neukáže. Krátké upozornění je v patičce aplikace.

Od 17. 12. 2026 (nasazené, Worker i web) má řez i jazyk stránky (`lang`) a to, zda ho četl model obrubníků, a když ne, proč (`kerb_model`,
i u úprav a hlášení; `kerbModelOf` v `app/cut-core.js`, hodnoty a příkazy v `logging/README.md`). V samotném řezu ani v uloženém souboru to není.

Týdenní přehled oprav (13. 12. 2026): `node logging/weekly.mjs [--since=YYYY-MM-DD] [--out=soubor.md]` sestaví z řezů a úprav Markdown s opravami podle státu a druhu změny a s odkazy na řezy (konec posunutý dovnitř či ven, pruh jiné šířky, přidaný, odebraný, jiného druhu, druh okraje) a s řezy, u nichž návštěvník přetáhl konec bez uložené úpravy; s `--judge` posoudí opravy na ortofotu přes Batch API (kdo má pravdu, příčina, návrh do backlogu); podrobně `logging/README.md`.
