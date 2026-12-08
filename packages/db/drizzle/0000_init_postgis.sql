-- Phase 1 Initial Schema: California RCFE Catalog + PostGIS
CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE IF NOT EXISTS sync_runs (
  id BIGSERIAL PRIMARY KEY,
  job_type VARCHAR(32) NOT NULL,
  status VARCHAR(24) NOT NULL,
  source_url TEXT,
  source_filename TEXT,
  source_sha256 VARCHAR(64),
  records_read INTEGER NOT NULL DEFAULT 0,
  records_inserted INTEGER NOT NULL DEFAULT 0,
  records_updated INTEGER NOT NULL DEFAULT 0,
  records_unchanged INTEGER NOT NULL DEFAULT 0,
  records_failed INTEGER NOT NULL DEFAULT 0,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  error_message TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_sync_runs_job_started
  ON sync_runs (job_type, started_at DESC);

CREATE TABLE IF NOT EXISTS facilities (
  cdss_facility_number VARCHAR(9) PRIMARY KEY,
  raw_facility_type VARCHAR(128),
  facility_type VARCHAR(64) NOT NULL,
  name TEXT NOT NULL,
  licensee TEXT,
  administrator TEXT,
  phone VARCHAR(32),
  phone_normalized VARCHAR(16),
  address TEXT,
  address_normalized TEXT,
  city VARCHAR(128),
  county VARCHAR(64),
  state VARCHAR(8) NOT NULL DEFAULT 'CA',
  zip VARCHAR(16),
  regional_office VARCHAR(32),
  capacity INTEGER,
  raw_license_status VARCHAR(64),
  license_status VARCHAR(32) NOT NULL,
  license_first_date DATE,
  closed_date DATE,
  last_visit_date DATE,
  accepts_alw_medi_cal BOOLEAN NOT NULL DEFAULT FALSE,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  geom GEOGRAPHY(Point, 4326),
  geocode_source VARCHAR(32) NOT NULL DEFAULT 'none',
  geocode_status VARCHAR(32) NOT NULL DEFAULT 'pending',
  geocoded_address_hash VARCHAR(64),
  inspection_visits INTEGER NOT NULL DEFAULT 0,
  complaint_visits INTEGER NOT NULL DEFAULT 0,
  other_visits INTEGER NOT NULL DEFAULT 0,
  total_visits INTEGER NOT NULL DEFAULT 0,
  inspect_type_a INTEGER NOT NULL DEFAULT 0,
  inspect_type_b INTEGER NOT NULL DEFAULT 0,
  other_type_a INTEGER NOT NULL DEFAULT 0,
  other_type_b INTEGER NOT NULL DEFAULT 0,
  complaint_type_a INTEGER NOT NULL DEFAULT 0,
  complaint_type_b INTEGER NOT NULL DEFAULT 0,
  total_allegations INTEGER NOT NULL DEFAULT 0,
  inconclusive_allegations INTEGER NOT NULL DEFAULT 0,
  substantiated_allegations INTEGER NOT NULL DEFAULT 0,
  unsubstantiated_allegations INTEGER NOT NULL DEFAULT 0,
  unfounded_allegations INTEGER NOT NULL DEFAULT 0,
  source_url TEXT NOT NULL,
  row_hash VARCHAR(64) NOT NULL,
  first_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_verified_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_facilities_geom ON facilities USING GIST (geom);
CREATE INDEX IF NOT EXISTS idx_facilities_county_status ON facilities (county, license_status);
CREATE INDEX IF NOT EXISTS idx_facilities_status_alw ON facilities (license_status, accepts_alw_medi_cal);
CREATE INDEX IF NOT EXISTS idx_facilities_addr_zip ON facilities (address_normalized, zip);
CREATE INDEX IF NOT EXISTS idx_facilities_phone_zip ON facilities (phone_normalized, zip);
CREATE INDEX IF NOT EXISTS idx_facilities_geocode_status ON facilities (geocode_status, county);

CREATE TABLE IF NOT EXISTS inspections (
  id BIGSERIAL PRIMARY KEY,
  cdss_facility_number VARCHAR(9) NOT NULL REFERENCES facilities(cdss_facility_number) ON DELETE CASCADE,
  visit_date DATE NOT NULL,
  visit_category VARCHAR(32) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inspections_facility_date
  ON inspections (cdss_facility_number, visit_date DESC);

CREATE TABLE IF NOT EXISTS citations (
  id BIGSERIAL PRIMARY KEY,
  cdss_facility_number VARCHAR(9) NOT NULL REFERENCES facilities(cdss_facility_number) ON DELETE CASCADE,
  ordinal INTEGER NOT NULL,
  raw_code VARCHAR(64) NOT NULL,
  base_section VARCHAR(32) NOT NULL,
  authority VARCHAR(32) NOT NULL,
  poc_date DATE,
  plain_english_note TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_citations_facility ON citations (cdss_facility_number, ordinal);
CREATE INDEX IF NOT EXISTS idx_citations_base_section ON citations (base_section);

CREATE TABLE IF NOT EXISTS complaints (
  id BIGSERIAL PRIMARY KEY,
  cdss_facility_number VARCHAR(9) NOT NULL REFERENCES facilities(cdss_facility_number) ON DELETE CASCADE,
  ordinal INTEGER NOT NULL,
  complaint_date DATE,
  substantiated_count INTEGER NOT NULL DEFAULT 0,
  inconclusive_count INTEGER NOT NULL DEFAULT 0,
  unsubstantiated_count INTEGER NOT NULL DEFAULT 0,
  unfounded_count INTEGER NOT NULL DEFAULT 0,
  type_a_count INTEGER NOT NULL DEFAULT 0,
  type_b_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_complaints_facility_date
  ON complaints (cdss_facility_number, complaint_date DESC);

CREATE TABLE IF NOT EXISTS dhcs_alw_rosters (
  id BIGSERIAL PRIMARY KEY,
  roster_key VARCHAR(64) NOT NULL UNIQUE,
  npi_number VARCHAR(20) NOT NULL,
  legal_name TEXT,
  business_name TEXT,
  capacity_per_peu INTEGER,
  address TEXT,
  address_2 TEXT,
  address_normalized TEXT,
  city VARCHAR(128),
  county VARCHAR(64),
  zip VARCHAR(16),
  phone VARCHAR(32),
  phone_normalized VARCHAR(16),
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  cdss_facility_number VARCHAR(9) REFERENCES facilities(cdss_facility_number) ON DELETE SET NULL,
  match_method VARCHAR(32) NOT NULL DEFAULT 'unmatched',
  match_confidence NUMERIC(4, 2) NOT NULL DEFAULT 0.00,
  row_hash VARCHAR(64) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_dhcs_alw_facility ON dhcs_alw_rosters (cdss_facility_number);
CREATE INDEX IF NOT EXISTS idx_dhcs_alw_match ON dhcs_alw_rosters (match_method, is_active);

CREATE TABLE IF NOT EXISTS facility_change_events (
  id BIGSERIAL PRIMARY KEY,
  sync_run_id BIGINT REFERENCES sync_runs(id) ON DELETE SET NULL,
  cdss_facility_number VARCHAR(9) NOT NULL REFERENCES facilities(cdss_facility_number) ON DELETE CASCADE,
  event_type VARCHAR(40) NOT NULL,
  field_name VARCHAR(64) NOT NULL,
  old_value TEXT,
  new_value TEXT,
  detected_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_change_events_facility_time
  ON facility_change_events (cdss_facility_number, detected_at DESC);
CREATE INDEX IF NOT EXISTS idx_change_events_type_time
  ON facility_change_events (event_type, detected_at DESC);
