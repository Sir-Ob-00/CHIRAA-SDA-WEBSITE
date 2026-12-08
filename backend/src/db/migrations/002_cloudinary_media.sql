CREATE TABLE media_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cloudinary_public_id TEXT NOT NULL UNIQUE,
  delivery_type TEXT NOT NULL DEFAULT 'authenticated'
    CHECK (delivery_type = 'authenticated'),
  scope TEXT NOT NULL DEFAULT 'wcm'
    CHECK (scope IN ('wcm', 'member_profile', 'officer_profile', 'congregation')),
  format TEXT NOT NULL,
  bytes BIGINT NOT NULL CHECK (bytes > 0),
  width INTEGER,
  height INTEGER,
  secure_url TEXT NOT NULL,
  source_path TEXT UNIQUE,
  uploaded_by TEXT REFERENCES officers(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE media_asset_references (
  asset_id UUID NOT NULL REFERENCES media_assets(id) ON DELETE CASCADE,
  resource_type TEXT NOT NULL CHECK (resource_type IN ('wcm_section', 'wcm_page')),
  resource_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (asset_id, resource_type, resource_id)
);

CREATE INDEX media_asset_references_resource_idx
  ON media_asset_references (resource_type, resource_id);

CREATE TABLE media_asset_cleanup (
  asset_id UUID PRIMARY KEY REFERENCES media_assets(id) ON DELETE CASCADE,
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  queued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_attempt_at TIMESTAMPTZ
);

CREATE TABLE media_migration_state (
  name TEXT PRIMARY KEY,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
