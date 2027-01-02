CREATE TABLE IF NOT EXISTS pro_access_requests (
  id BIGSERIAL PRIMARY KEY,
  contact_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL,
  organization VARCHAR(160),
  role VARCHAR(40) NOT NULL,
  preferred_channel VARCHAR(32) NOT NULL,
  wtp_band VARCHAR(32) NOT NULL,
  source VARCHAR(32) NOT NULL DEFAULT 'direct',
  source_tool VARCHAR(64),
  use_case_notes TEXT,
  status VARCHAR(32) NOT NULL DEFAULT 'new',
  submitter_ip_hash VARCHAR(64),
  user_agent VARCHAR(256),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pro_access_created
  ON pro_access_requests (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_pro_access_ip_created
  ON pro_access_requests (submitter_ip_hash, created_at DESC);
