CREATE TABLE IF NOT EXISTS facility_claim_requests (
  id BIGSERIAL PRIMARY KEY,
  cdss_facility_number VARCHAR(9) NOT NULL REFERENCES facilities(cdss_facility_number) ON DELETE CASCADE,
  contact_name VARCHAR(120) NOT NULL,
  role VARCHAR(40) NOT NULL,
  email VARCHAR(160) NOT NULL,
  phone VARCHAR(32) NOT NULL,
  phone_matches_cdss BOOLEAN NOT NULL DEFAULT FALSE,
  open_beds INTEGER,
  monthly_rate_range VARCHAR(80),
  notes TEXT,
  verification_status VARCHAR(32) NOT NULL DEFAULT 'pending_verification',
  submitter_ip_hash VARCHAR(64),
  user_agent VARCHAR(256),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_claim_requests_facility_created
  ON facility_claim_requests (cdss_facility_number, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_claim_requests_ip_created
  ON facility_claim_requests (submitter_ip_hash, created_at DESC);
