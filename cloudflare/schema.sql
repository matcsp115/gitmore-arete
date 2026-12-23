-- arete private storage on Cloudflare D1
CREATE TABLE IF NOT EXISTS accounts (
  provider TEXT NOT NULL,
  email TEXT NOT NULL,
  label TEXT NOT NULL,
  connected_at TEXT,
  PRIMARY KEY (provider, email)
);
CREATE TABLE IF NOT EXISTS emails (
  id TEXT PRIMARY KEY,
  account TEXT NOT NULL,
  email TEXT NOT NULL,
  sender TEXT,
  subject TEXT,
  received_at TEXT NOT NULL,
  status TEXT,
  snippet TEXT
);
CREATE INDEX IF NOT EXISTS idx_emails_received ON emails (received_at DESC);
CREATE TABLE IF NOT EXISTS verified_emails (
  email TEXT PRIMARY KEY,
  label TEXT,
  verified_at TEXT
);
CREATE TABLE IF NOT EXISTS post_queue (
  id TEXT PRIMARY KEY,
  text TEXT NOT NULL,
  channels TEXT NOT NULL,
  scheduled_time TEXT,
  approved INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT
);
