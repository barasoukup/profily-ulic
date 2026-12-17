-- Profily ulic: what visitors do, one row per event (the Worker of logging/worker.js writes it).
-- A cut is stored exactly (Bára: there is nothing personal in a cut): its position, bearing and reach as in
-- the link #cut=… (#rez=… before 29. 11. 2026), the city, street and street type. No IP address, no cookie: "session" is a random id
-- of one page load, so the cuts of one visit can be counted together.
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  kind TEXT NOT NULL,        -- cut | export | save | share | proposal | compare | correction | search | edits | report | no_street
                             -- (the rows of before 29. 11. 2026: rez | ulozeni | sdileni | navrh | porovnat | oprava | hledani | upravy | hlaseni | bez_ulice; app/public/legacy-ids.js)
  detail TEXT,               -- cut: click | move | link; export: png | svg; edits: correction | proposal; no_street: no_street | no_data | too_far
  city TEXT,                 -- city.js id: prague, brno, bratislava, wien … or the rest of a state: czechia, slovakia, austria, abroad
  country TEXT,              -- the state of the cut, ISO 3166-1 (CZ, SK, AT; empty abroad)
  street TEXT,
  highway TEXT,              -- OSM highway of the street
  way_id INTEGER,            -- OSM way
  lat REAL, lon REAL,        -- the cut's centre (WGS 84)
  bearing REAL,              -- degrees, as in #cut=
  reach_left REAL, reach_right REAL,
  session TEXT,
  profile TEXT,              -- edits: {before, after} short profiles (log.js shortProfile); report: {topics, text, computed, existing, corrected}
  lang TEXT,                 -- cut: the page's language, ISO 639-1 (cs, en …)
  kerb_model TEXT            -- cut, edits, report: the kerb model at the cut: used | ran (no kerb is its) | late | no_image | failed | no_ortho | off; empty: not asked
);
-- Added 11. 11. 2026 to the existing database: ALTER TABLE events ADD COLUMN profile TEXT;
-- Added 16. 11. 2026 (cities of every state, the state apart): ALTER TABLE events ADD COLUMN country TEXT;
-- Added 17. 12. 2026 (two commands): ALTER TABLE events ADD COLUMN lang TEXT; ALTER TABLE events ADD COLUMN kerb_model TEXT;
CREATE INDEX IF NOT EXISTS events_ts ON events (ts);
CREATE INDEX IF NOT EXISTS events_kind_city ON events (kind, city);

-- Messages from the About dialog (Bára 24. 11. 2026; worker.js POST /contact). For the existing database run this file
-- again (logging/README.md): every table is IF NOT EXISTS, nothing else changes.
CREATE TABLE IF NOT EXISTS contacts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  message TEXT NOT NULL,     -- at most 3 000 characters
  email TEXT,                -- for a reply, only when the visitor gave one
  cut TEXT,                  -- the link of the cut (#cut=…), only when attached
  lang TEXT,                 -- the page's language (cs, en …)
  country TEXT               -- the state of the cut, ISO 3166-1
);
-- The rate limit of messages (worker.js contact): a count an hour by a SHA-256 of the hour, the address (IPv6 by its /64)
-- and the secret RATE_SALT (the address itself is never kept), and the row "mail|<hour>" counting the e-mails of the
-- hour. The rows of past hours are deleted by the Worker's hourly cron trigger (wrangler.toml) and at each message.
CREATE TABLE IF NOT EXISTS contact_rate (
  k TEXT PRIMARY KEY,
  hour TEXT NOT NULL,
  n INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS contact_rate_hour ON contact_rate (hour);
