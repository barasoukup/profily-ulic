-- The admin pages' own table (admin/shared.js) in the log's database; nothing of the log is changed.
CREATE TABLE IF NOT EXISTS admin_store (
  k TEXT PRIMARY KEY,        -- sources | stats | database
  v TEXT NOT NULL,           -- JSON
  ts TEXT NOT NULL
);
