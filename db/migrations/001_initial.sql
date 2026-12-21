CREATE TABLE IF NOT EXISTS guests (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  email_or_phone TEXT NOT NULL,
  side TEXT NOT NULL CHECK (side IN ('BRIDE', 'GROOM', 'MUTUAL')),
  lookup_code TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS rsvps (
  id TEXT PRIMARY KEY,
  guest_id TEXT NOT NULL UNIQUE REFERENCES guests(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('YES', 'TENTATIVE', 'NO')),
  tentative_confirm_by TEXT,
  headcount INTEGER NOT NULL CHECK (headcount BETWEEN 1 AND 10),
  plus_one_names TEXT NOT NULL DEFAULT '[]',
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS rsvp_events (
  rsvp_id TEXT NOT NULL REFERENCES rsvps(id) ON DELETE CASCADE,
  event_slug TEXT NOT NULL CHECK (event_slug IN ('mehendi', 'haldi', 'sangeet', 'phere', 'reception')),
  PRIMARY KEY (rsvp_id, event_slug)
);

CREATE TABLE IF NOT EXISTS travel_details (
  rsvp_id TEXT PRIMARY KEY REFERENCES rsvps(id) ON DELETE CASCADE,
  mode TEXT CHECK (mode IN ('FLIGHT', 'TRAIN', 'BUS', 'CAR', 'LOCAL')),
  hub TEXT CHECK (hub IN ('RPR', 'RJN', 'OTHER')),
  arrival_timestamp TEXT,
  carrier_number TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_guests_lookup_code ON guests(lookup_code);
CREATE INDEX IF NOT EXISTS idx_rsvps_status ON rsvps(status);
