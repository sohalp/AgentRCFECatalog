-- Migration 0003: Official CDSS Clinical Clearances (Dementia, Delayed Egress, Hospice Waiver, Non-Ambulatory, Bedridden)
-- Populated from official CDSS CCLD Transparency API FacilityDetail JSON with event-driven + rolling stale-TTL refresh.

ALTER TABLE facilities
  ADD COLUMN IF NOT EXISTS dementia_care_cleared BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS delayed_egress_approved BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS hospice_waiver_approved BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS hospice_waiver_capacity INTEGER,
  ADD COLUMN IF NOT EXISTS non_ambulatory_capacity INTEGER,
  ADD COLUMN IF NOT EXISTS bedridden_capacity INTEGER,
  ADD COLUMN IF NOT EXISTS cdss_client_served_codes JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS cdss_clearance_comments TEXT,
  ADD COLUMN IF NOT EXISTS district_office_name VARCHAR(128),
  ADD COLUMN IF NOT EXISTS district_office_phone VARCHAR(32),
  ADD COLUMN IF NOT EXISTS clinical_source_hash VARCHAR(64),
  ADD COLUMN IF NOT EXISTS clinical_verified_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_facilities_clinical_flags
  ON facilities (license_status, dementia_care_cleared, hospice_waiver_approved)
  WHERE license_status = 'Licensed';

CREATE INDEX IF NOT EXISTS idx_facilities_clinical_verified_at
  ON facilities (clinical_verified_at ASC NULLS FIRST)
  WHERE license_status = 'Licensed';
