-- Lightweight post metrics stored in Cloudflare D1.
-- Content itself lives in Git and is compiled at build time.
CREATE TABLE IF NOT EXISTS post_metrics (
  slug TEXT PRIMARY KEY,
  views INTEGER NOT NULL DEFAULT 0,
  likes INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
