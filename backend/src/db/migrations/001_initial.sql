CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE districts (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  location TEXT,
  settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  revision INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE congregations (
  id TEXT PRIMARY KEY,
  district_id TEXT NOT NULL REFERENCES districts(id),
  name TEXT NOT NULL,
  code TEXT,
  location TEXT,
  address TEXT,
  email TEXT,
  meeting_times JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'Active',
  notes TEXT,
  revision INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (district_id, name),
  UNIQUE (district_id, code)
);

CREATE TABLE departments (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  full_name TEXT,
  status TEXT NOT NULL DEFAULT 'Active',
  notes TEXT,
  revision INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE officers (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  congregation_id TEXT REFERENCES congregations(id),
  status TEXT NOT NULL DEFAULT 'Active',
  notes TEXT,
  revision INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE role_assignments (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  officer_id TEXT NOT NULL REFERENCES officers(id),
  role TEXT NOT NULL,
  district_id TEXT REFERENCES districts(id),
  church_id TEXT REFERENCES congregations(id),
  department_id TEXT REFERENCES departments(id),
  status TEXT NOT NULL DEFAULT 'Active',
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at TIMESTAMPTZ,
  revoke_reason TEXT,
  revision INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE content_assignments (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  officer_id TEXT NOT NULL REFERENCES officers(id),
  permission TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Active',
  granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE sessions (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  token TEXT NOT NULL UNIQUE,
  officer_id TEXT NOT NULL REFERENCES officers(id),
  assignment_id TEXT REFERENCES role_assignments(id),
  period_id TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE reporting_periods (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  starts_on DATE NOT NULL,
  ends_on DATE NOT NULL,
  status TEXT NOT NULL
);

CREATE TABLE reporting_quarters (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  starts_on DATE NOT NULL,
  ends_on DATE NOT NULL,
  period_ids TEXT[] NOT NULL
);

CREATE TABLE settings (
  id SMALLINT PRIMARY KEY DEFAULT 1,
  district_label TEXT NOT NULL,
  support_email TEXT,
  show_reminders BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE audit_events (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  actor_id TEXT REFERENCES officers(id),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  before_values JSONB,
  after_values JSONB,
  request_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE notifications (
  id TEXT PRIMARY KEY,
  officer_id TEXT NOT NULL REFERENCES officers(id),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  path TEXT,
  period_id TEXT,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE members (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  church_id TEXT NOT NULL REFERENCES congregations(id),
  department_id TEXT REFERENCES departments(id),
  name TEXT NOT NULL,
  email TEXT,
  status TEXT NOT NULL DEFAULT 'Active',
  joined_on DATE,
  notes TEXT,
  revision INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE baptisms (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  church_id TEXT NOT NULL REFERENCES congregations(id),
  member_id TEXT NOT NULL UNIQUE REFERENCES members(id),
  date DATE NOT NULL,
  notes TEXT,
  revision INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE attendance_records (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  church_id TEXT NOT NULL REFERENCES congregations(id),
  date DATE NOT NULL,
  service TEXT NOT NULL,
  adults INTEGER NOT NULL DEFAULT 0,
  children INTEGER NOT NULL DEFAULT 0,
  visitors INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  revision INTEGER NOT NULL DEFAULT 1,
  UNIQUE (church_id, date, service)
);

CREATE TABLE membership_transfers (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  member_id TEXT REFERENCES members(id),
  member_name TEXT,
  from_church_id TEXT REFERENCES congregations(id),
  to_church_id TEXT REFERENCES congregations(id),
  from_label TEXT,
  to_label TEXT,
  date DATE NOT NULL,
  status TEXT NOT NULL,
  notes TEXT
);

CREATE TABLE clerk_reports (
  id TEXT PRIMARY KEY,
  church_id TEXT NOT NULL REFERENCES congregations(id),
  quarter TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Draft',
  figures JSONB NOT NULL,
  submitted_snapshot JSONB,
  narrative TEXT,
  correction_note TEXT,
  response_note TEXT,
  submission_count INTEGER NOT NULL DEFAULT 0,
  revision INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (church_id, quarter)
);

CREATE TABLE clerk_report_history (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  report_id TEXT NOT NULL REFERENCES clerk_reports(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  actor_id TEXT REFERENCES officers(id),
  note TEXT,
  figures JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE programmes (
  id TEXT PRIMARY KEY,
  scope TEXT NOT NULL,
  district_id TEXT REFERENCES districts(id),
  church_id TEXT REFERENCES congregations(id),
  department_id TEXT REFERENCES departments(id),
  title TEXT NOT NULL,
  date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'Planned',
  description TEXT,
  expected_attendance INTEGER NOT NULL DEFAULT 0,
  revision INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE programme_reports (
  id TEXT PRIMARY KEY,
  programme_id TEXT NOT NULL UNIQUE REFERENCES programmes(id),
  church_id TEXT REFERENCES congregations(id),
  department_id TEXT REFERENCES departments(id),
  month TEXT NOT NULL,
  attendance INTEGER NOT NULL DEFAULT 0,
  summary TEXT,
  outcomes TEXT,
  challenges TEXT,
  next_steps TEXT,
  status TEXT NOT NULL DEFAULT 'Draft',
  review_note TEXT,
  revision INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE programme_report_history (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  report_id TEXT NOT NULL REFERENCES programme_reports(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  actor_id TEXT REFERENCES officers(id),
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE treasury_entries (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  church_id TEXT NOT NULL REFERENCES congregations(id),
  kind TEXT NOT NULL,
  category TEXT NOT NULL,
  amount_minor INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'GHS',
  date DATE NOT NULL,
  reference TEXT,
  giver TEXT,
  note TEXT,
  revision INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE treasury_documents (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  church_id TEXT NOT NULL REFERENCES congregations(id),
  period_id TEXT NOT NULL,
  title TEXT NOT NULL,
  date DATE NOT NULL,
  category TEXT,
  reference TEXT,
  status TEXT NOT NULL DEFAULT 'Attached',
  amount_minor INTEGER NOT NULL DEFAULT 0,
  note TEXT
);

CREATE TABLE treasury_reports (
  id TEXT PRIMARY KEY,
  church_id TEXT NOT NULL REFERENCES congregations(id),
  period_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Draft',
  figures JSONB NOT NULL,
  submitted_snapshot JSONB,
  summary TEXT,
  correction_note TEXT,
  response_note TEXT,
  submission_count INTEGER NOT NULL DEFAULT 0,
  revision INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (church_id, period_id)
);

CREATE TABLE treasury_report_history (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  report_id TEXT NOT NULL REFERENCES treasury_reports(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  actor_id TEXT REFERENCES officers(id),
  note TEXT,
  figures JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE finance_entries (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  church_id TEXT NOT NULL REFERENCES congregations(id),
  kind TEXT NOT NULL,
  category TEXT NOT NULL,
  amount_minor INTEGER NOT NULL,
  date DATE NOT NULL,
  note TEXT,
  revision INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE wcm_sections (
  section_id TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  revision INTEGER NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE wcm_pages (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  title TEXT NOT NULL,
  path TEXT NOT NULL UNIQUE,
  page JSONB NOT NULL,
  revision INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE wcm_page_placements (
  page_id TEXT NOT NULL REFERENCES wcm_pages(id) ON DELETE CASCADE,
  navbar BOOLEAN NOT NULL DEFAULT FALSE,
  footer BOOLEAN NOT NULL DEFAULT FALSE,
  footer_column INTEGER NOT NULL DEFAULT 0,
  label TEXT,
  PRIMARY KEY (page_id)
);

CREATE TABLE idempotency_keys (
  key TEXT NOT NULL,
  actor_id TEXT NOT NULL REFERENCES officers(id),
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id TEXT,
  response_status INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (key, actor_id, action)
);
