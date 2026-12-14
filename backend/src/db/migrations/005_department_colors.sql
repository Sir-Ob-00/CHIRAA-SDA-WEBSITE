ALTER TABLE departments
  ADD COLUMN color TEXT NOT NULL DEFAULT '#2563eb'
  CHECK (color ~ '^#[0-9a-fA-F]{6}$');

UPDATE departments SET color = CASE id
  WHEN 'sabbath-school' THEN '#047857'
  WHEN 'women' THEN '#be185d'
  WHEN 'men' THEN '#0f766e'
  WHEN 'children' THEN '#b45309'
  WHEN 'music' THEN '#7c3aed'
  ELSE '#2563eb'
END;
