import { pool, withTransaction } from '../config/db.js'
import { completeWebsiteDefaults } from '../utils/website-defaults.js'
try {
  const changed = await withTransaction(completeWebsiteDefaults)
  console.log(changed.length ? `Completed missing/starter website sections: ${changed.join(', ')}` : 'Existing edited website content preserved; no starter sections need updating.')
} finally { await pool.end() }
