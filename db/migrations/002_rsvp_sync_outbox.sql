CREATE TABLE IF NOT EXISTS rsvp_sync_outbox (
  event_id TEXT PRIMARY KEY,
  lookup_code TEXT NOT NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('created', 'updated')),
  created_at TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  next_attempt_at TEXT NOT NULL,
  last_error TEXT,
  delivered_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_rsvp_sync_pending
  ON rsvp_sync_outbox(delivered_at, next_attempt_at, created_at);
