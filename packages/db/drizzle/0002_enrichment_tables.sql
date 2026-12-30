-- Migration 0002: Tier 1 & Tier 2 Data Enrichments
-- 1. CA HCAI General Acute Care Hospitals (for PostGIS nearest-hospital / ER context)
-- 2. US Census County Senior Demographics & SAIPE Median Household Income (58 CA counties)
-- 3. Functional index on normalized licensee for fast operator/sister-facility portfolio rollups

CREATE TABLE IF NOT EXISTS healthcare_facilities (
  oshpd_id VARCHAR(16) PRIMARY KEY,
  facility_name TEXT NOT NULL,
  facility_category VARCHAR(96) NOT NULL,
  facility_level VARCHAR(64),
  er_service_level VARCHAR(64),
  has_emergency_dept BOOLEAN NOT NULL DEFAULT FALSE,
  total_beds INTEGER,
  address TEXT,
  city VARCHAR(128),
  county VARCHAR(64),
  zip VARCHAR(16),
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  geom geography(Point, 4326) NOT NULL,
  source_url TEXT NOT NULL,
  row_hash VARCHAR(64) NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_healthcare_facilities_geom
  ON healthcare_facilities USING GIST (geom);

CREATE INDEX IF NOT EXISTS idx_healthcare_facilities_county_er
  ON healthcare_facilities (county, has_emergency_dept);

CREATE TABLE IF NOT EXISTS county_demographics (
  county VARCHAR(64) PRIMARY KEY,
  county_fips VARCHAR(5) NOT NULL UNIQUE,
  pop_vintage_year INTEGER NOT NULL,
  income_vintage_year INTEGER,
  total_population INTEGER NOT NULL,
  pop_65_plus INTEGER NOT NULL,
  pop_75_plus INTEGER NOT NULL,
  pop_85_plus INTEGER NOT NULL,
  median_age NUMERIC(4, 1),
  median_household_income INTEGER,
  source_url TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_facilities_licensee_upper
  ON facilities ((UPPER(TRIM(licensee))))
  WHERE licensee IS NOT NULL AND TRIM(licensee) <> '';
