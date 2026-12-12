import { pool, withTransaction } from '../config/db.js';
import { defaultContent, wcmSections } from '../../../frontend/src/content/defaults.js';

function fillMissing(saved, defaults) {
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return saved;
  const next = { ...saved };
  for (const [key, value] of Object.entries(defaults)) {
    if (!Object.hasOwn(next, key)) next[key] = structuredClone(value);
    else if (value && typeof value === 'object' && !Array.isArray(value)) next[key] = fillMissing(next[key], value);
  }
  return next;
}

try {
  const changed = await withTransaction(async client => {
    const ids = [];
    for (const section of wcmSections.filter(item => !['navbar', 'footer'].includes(item.id))) {
      const result = await client.query('SELECT value FROM wcm_sections WHERE section_id=$1 FOR UPDATE', [section.id]);
      const saved = result.rows[0]?.value;
      const next = saved ? fillMissing(saved, defaultContent[section.id]) : defaultContent[section.id];
      if (JSON.stringify(saved) === JSON.stringify(next)) continue;
      await client.query(`INSERT INTO wcm_sections (section_id,value) VALUES ($1,$2::jsonb)
        ON CONFLICT (section_id) DO UPDATE SET value=EXCLUDED.value,revision=wcm_sections.revision+1,updated_at=NOW()`, [section.id, JSON.stringify(next)]);
      ids.push(section.id);
    }
    return ids;
  });
  console.log(`Published missing WCM structure: ${changed.join(', ') || 'already current'}. Existing fields were preserved.`);
} catch (error) {
  console.error(`WCM upgrade failed: ${error.code || error.message}`);
  process.exitCode = 1;
} finally { await pool.end(); }
