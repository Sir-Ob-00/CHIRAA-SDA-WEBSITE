-- Additive FF03 upgrade. Existing names, IDs, statuses and notes remain intact.
ALTER TABLE members
  ADD COLUMN membership_id TEXT,
  ADD COLUMN surname TEXT,
  ADD COLUMN given_names TEXT,
  ADD COLUMN maiden_name TEXT,
  ADD COLUMN place_of_birth TEXT,
  ADD COLUMN date_of_birth DATE CHECK (date_of_birth IS NULL OR date_of_birth <= CURRENT_DATE),
  ADD COLUMN gender TEXT CHECK (gender IS NULL OR gender IN ('Male','Female')),
  ADD COLUMN marital_status TEXT CHECK (marital_status IS NULL OR marital_status IN ('Single','Married','Widowed','Divorced')),
  ADD COLUMN occupation TEXT,
  ADD COLUMN education TEXT,
  ADD COLUMN prior_church_affiliation TEXT,
  ADD COLUMN date_of_baptism DATE,
  ADD COLUMN baptized_by TEXT,
  ADD COLUMN date_of_acceptance DATE,
  ADD COLUMN date_accepted_in_local_church DATE,
  ADD COLUMN date_left_local_church DATE,
  ADD COLUMN reason_for_leaving TEXT CHECK (reason_for_leaving IS NULL OR reason_for_leaving IN ('Transfer','Disfellowship','Resignation','Death')),
  ADD COLUMN phone TEXT,
  ADD COLUMN alternative_phone TEXT,
  ADD COLUMN residential_address TEXT,
  ADD COLUMN postal_address TEXT,
  ADD COLUMN gps_address TEXT,
  ADD COLUMN nationality TEXT,
  ADD COLUMN hometown TEXT,
  ADD COLUMN membership_category TEXT,
  ADD COLUMN household TEXT,
  ADD COLUMN emergency_contact JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN registration_state TEXT NOT NULL DEFAULT 'Legacy' CHECK (registration_state IN ('Legacy','Draft','Complete')),
  ADD COLUMN archived_at TIMESTAMPTZ,
  ADD COLUMN created_by TEXT REFERENCES officers(id),
  ADD COLUMN updated_by TEXT REFERENCES officers(id),
  ADD COLUMN updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

UPDATE members SET membership_id=id WHERE membership_id IS NULL;
ALTER TABLE members ALTER COLUMN registration_state SET DEFAULT 'Complete';
CREATE UNIQUE INDEX members_membership_id_unique ON members(lower(membership_id)) WHERE membership_id IS NOT NULL;
CREATE INDEX members_ff03_names ON members(lower(surname),lower(given_names),date_of_birth);
CREATE INDEX members_phone ON members(phone) WHERE phone IS NOT NULL;
CREATE INDEX members_registration_scope ON members(church_id,registration_state,archived_at);

CREATE TABLE member_office_history (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  member_id TEXT NOT NULL REFERENCES members(id),
  office TEXT NOT NULL,
  office_reference TEXT,
  place TEXT,
  congregation_id TEXT REFERENCES congregations(id),
  date_from DATE,
  date_to DATE,
  position INTEGER NOT NULL DEFAULT 0,
  created_by TEXT REFERENCES officers(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  removed_at TIMESTAMPTZ,
  CHECK (date_to IS NULL OR date_from IS NULL OR date_to >= date_from)
);
CREATE INDEX member_office_history_member ON member_office_history(member_id,position);

CREATE TABLE membership_history (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  member_id TEXT NOT NULL REFERENCES members(id),
  church_id TEXT REFERENCES congregations(id),
  event_type TEXT NOT NULL,
  previous_status TEXT,
  new_status TEXT,
  reason TEXT,
  recorded_by TEXT REFERENCES officers(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX membership_history_member ON membership_history(member_id,created_at);

CREATE TABLE membership_import_jobs (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  district_id TEXT NOT NULL REFERENCES districts(id),
  church_id TEXT NOT NULL REFERENCES congregations(id),
  status TEXT NOT NULL DEFAULT 'Uploaded' CHECK (status IN ('Uploaded','Processing','Pending Review','Draft','Completed','Failed','Cancelled')),
  document_id TEXT,
  file_hash TEXT NOT NULL,
  extraction_method TEXT,
  raw_extraction JSONB NOT NULL DEFAULT '{}'::jsonb,
  extracted_information JSONB NOT NULL DEFAULT '{}'::jsonb,
  field_confidence JSONB NOT NULL DEFAULT '{}'::jsonb,
  field_regions JSONB NOT NULL DEFAULT '{}'::jsonb,
  validation_errors JSONB NOT NULL DEFAULT '[]'::jsonb,
  corrected_information JSONB,
  processing_message TEXT,
  rotation INTEGER NOT NULL DEFAULT 0 CHECK (rotation IN (0,90,180,270)),
  attempts INTEGER NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  lease_token TEXT,
  uploaded_by TEXT NOT NULL REFERENCES officers(id),
  reviewed_by TEXT REFERENCES officers(id),
  reviewed_at TIMESTAMPTZ,
  member_id TEXT REFERENCES members(id),
  revision INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(church_id,file_hash)
);
CREATE INDEX membership_import_queue ON membership_import_jobs(status,locked_until,created_at);
CREATE INDEX membership_import_scope ON membership_import_jobs(district_id,church_id,created_at);

CREATE TABLE membership_documents (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  member_id TEXT REFERENCES members(id),
  import_job_id TEXT REFERENCES membership_import_jobs(id),
  church_id TEXT NOT NULL REFERENCES congregations(id),
  document_type TEXT NOT NULL DEFAULT 'Completed FF03',
  original_filename TEXT NOT NULL,
  storage_provider TEXT NOT NULL CHECK (storage_provider IN ('local','cloudinary')),
  storage_identifier TEXT NOT NULL,
  mime_type TEXT NOT NULL CHECK (mime_type IN ('application/pdf','image/jpeg','image/png')),
  file_size INTEGER NOT NULL CHECK (file_size > 0),
  file_hash TEXT NOT NULL,
  uploaded_by TEXT NOT NULL REFERENCES officers(id),
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processing_status TEXT NOT NULL DEFAULT 'Uploaded',
  deleted_at TIMESTAMPTZ
);
ALTER TABLE membership_import_jobs ADD CONSTRAINT membership_import_document_fk FOREIGN KEY(document_id) REFERENCES membership_documents(id);
CREATE INDEX membership_documents_member ON membership_documents(member_id);

COMMENT ON TABLE member_office_history IS 'Historical office appointments only; never grants system roles or dashboard access.';
COMMENT ON COLUMN members.notes IS 'Existing notes retained as FF03 Comments/Observations.';
