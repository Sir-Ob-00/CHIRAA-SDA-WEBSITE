import { isDeepStrictEqual } from 'node:util'
import { defaultContent, wcmSections } from '../../../frontend/src/content/defaults.js'
import { publicPageDefaults } from '../../../frontend/src/content/publicPageDefaults.js'

// Upgrade only the exact untouched starter rows. A deliberately emptied editor is preserved.
export function isStarterSection(id, row) {
  if (id === 'children' && Number(row.revision) === 1) {
    const original = structuredClone(publicPageDefaults.children)
    original.sections[2].description = original.sections[2].description.replace('the faith journey of their children.', 'the faith journey of their children journey.')
    return isDeepStrictEqual(row.value, original)
  }
  const expectedTitle = { about: 'About Chiraa District SDA', events: 'Events & Announcements' }[id]
  return expectedTitle && Number(row.revision) === 1 && Object.keys(row.value || {}).length === 2 && row.value.title === expectedTitle && Array.isArray(row.value.sections) && row.value.sections.length === 0
}
export async function completeWebsiteDefaults(client) {
  const changed = []
  for (const section of wcmSections) {
    const current = await client.query('SELECT value,revision FROM wcm_sections WHERE section_id=$1 FOR UPDATE', [section.id])
    if (!current.rowCount) {
      await client.query('INSERT INTO wcm_sections (section_id,value) VALUES ($1,$2::jsonb)', [section.id, JSON.stringify(defaultContent[section.id])])
      changed.push(section.id)
    } else if (isStarterSection(section.id, current.rows[0])) {
      await client.query('UPDATE wcm_sections SET value=$2::jsonb,revision=revision+1,updated_at=NOW() WHERE section_id=$1', [section.id, JSON.stringify(defaultContent[section.id])])
      changed.push(section.id)
    }
  }
  return changed
}
