UPDATE congregations AS congregation
SET name = names.new_name, revision = congregation.revision + 1
FROM (VALUES
  ('cedar', 'Central Church'),
  ('river', 'Newtown Church'),
  ('hill', 'Maranatha Church')
) AS names(id, new_name)
WHERE congregation.id = names.id
  AND congregation.district_id = 'chiraa'
  AND congregation.name IS DISTINCT FROM names.new_name;
