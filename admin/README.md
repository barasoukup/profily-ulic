# Administrátorské stránky (neveřejné)

Stav zdrojů a statistiky (`status/`) na Cloudflaru za přihlášením Cloudflare Access: e-mail, kód a prohlížeč si přihlášení
pamatuje měsíc (Bára 1. 1. 2027). Dva Workery nad databází záznamu řezů (`logging/`):

- `worker.js` (`wrangler.toml`): stránky, `/stats.json` (souhrny `logging/stats.mjs`, nejvýš 12 hodin staré) a `/sources.json`. Podpis
  Accessu ověřuje i sám a pustí jen adresu v `ADMIN_EMAIL`; bez nastavení nepustí nikoho.
- `check.js` (`check.toml`): dveře pro kontrolu zdrojů (`.github/workflows/zdroje.yml`) s tajným `CHECK_TOKEN`: vydá seznam služeb
  Databáze a dřívější běhy, převezme nový výsledek.

## Nasazení
Příkazy se spouštějí v `admin/`; pod Node 26 místo `npx wrangler` spustit `node <cesta k wrangleru>/bin/wrangler.js`.

1. Tabulka: `wrangler d1 execute profily-ulic-log --remote --file schema.sql`
2. Workery: `wrangler deploy` a `wrangler deploy --config check.toml`
3. Bára v Cloudflaru: Workers & Pages → `profily-ulic-admin` → Settings → Domains & Routes → u adresy `workers.dev` zapnout Cloudflare
   Access. V Zero Trust u té aplikace povolit jen svůj e-mail, přihlášení kódem (One-time PIN) a Session Duration 1 month.
4. Název týmu a Application Audience (AUD) tag do `wrangler.toml` (`ACCESS_TEAM`, `ACCESS_AUD`; nejsou tajné) a znovu `wrangler deploy`.
5. Tajné: `wrangler secret put ADMIN_EMAIL`, `wrangler secret put CHECK_TOKEN --config check.toml` (náhodných aspoň 32 znaků).
6. GitHub: tajné `ADMIN_CHECK_TOKEN` (totéž co `CHECK_TOKEN`) a proměnná `ADMIN_CHECK_URL` (adresa `profily-ulic-check`, bez lomítka na konci).
7. Seznam služeb Databáze (`private/status-database.json`) do tabulky `admin_store` pod klíčem `database`. Po jeho změně znovu.
