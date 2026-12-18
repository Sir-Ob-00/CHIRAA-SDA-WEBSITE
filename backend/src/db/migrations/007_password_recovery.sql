CREATE TABLE password_reset_tokens (
  token_hash TEXT PRIMARY KEY,
  officer_id TEXT NOT NULL REFERENCES officers(id),
  created_by TEXT NOT NULL REFERENCES officers(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ
);
CREATE INDEX password_reset_tokens_officer ON password_reset_tokens(officer_id);
