import { cloudinaryConfigured } from '../config/cloudinary.js'
import { pool } from '../config/db.js'
import { cleanQueuedAsset } from '../utils/wcm-media.js'

if (!cloudinaryConfigured) throw new Error('Cloudinary is not configured; cleanup was not run.')

await pool.query(
  `INSERT INTO media_asset_cleanup (asset_id)
   SELECT a.id FROM media_assets a
   WHERE a.scope='wcm'
     AND a.created_at < NOW() - INTERVAL '24 hours'
     AND NOT EXISTS (SELECT 1 FROM media_asset_references r WHERE r.asset_id=a.id)
   ON CONFLICT (asset_id) DO NOTHING`,
)
const pending = await pool.query('SELECT asset_id FROM media_asset_cleanup ORDER BY queued_at')
let failed = 0
for (const row of pending.rows) {
  if (!(await cleanQueuedAsset(row.asset_id))) failed++
}
const remaining = await pool.query('SELECT COUNT(*)::integer AS count FROM media_asset_cleanup')
await pool.end()

console.log(`Cleanup attempted: ${pending.rowCount}; still pending: ${remaining.rows[0].count}.`)
if (failed) process.exitCode = 1
