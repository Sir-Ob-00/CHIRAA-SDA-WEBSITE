import { cloudinary } from '../config/cloudinary.js'
import { pool } from '../config/db.js'
import { ApiError } from '../middleware/errors.js'

export async function canWriteWcm(officerId, assignmentRole) {
  if (assignmentRole === 'system-admin') return true
  const result = await pool.query(
    "SELECT 1 FROM content_assignments WHERE officer_id=$1 AND permission='district-editor' AND status='Active'",
    [officerId],
  )
  return result.rowCount > 0
}

export function getWcmAssetIds(value) {
  const ids = new Set()
  const visit = item => {
    if (typeof item === 'string' && item.startsWith('asset:')) {
      const id = item.slice('asset:'.length)
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
        throw new ApiError(422, 'VALIDATION_ERROR', 'The content contains an invalid media reference.')
      }
      ids.add(id)
    } else if (Array.isArray(item)) {
      item.forEach(visit)
    } else if (item && typeof item === 'object') {
      Object.values(item).forEach(visit)
    }
  }
  visit(value)
  return [...ids]
}

export async function reconcileWcmMediaReferences(client, resourceType, resourceId, value) {
  const ids = getWcmAssetIds(value)
  if (ids.length) {
    const assets = await client.query(
      "SELECT id FROM media_assets WHERE id=ANY($1::uuid[]) AND scope='wcm' AND delivery_type='authenticated'",
      [ids],
    )
    if (assets.rowCount !== ids.length) {
      throw new ApiError(422, 'VALIDATION_ERROR', 'One or more selected images are unavailable.')
    }
  }

  const previous = await client.query(
    'SELECT asset_id FROM media_asset_references WHERE resource_type=$1 AND resource_id=$2',
    [resourceType, resourceId],
  )
  const previousIds = previous.rows.map(row => row.asset_id)
  await client.query(
    'DELETE FROM media_asset_references WHERE resource_type=$1 AND resource_id=$2',
    [resourceType, resourceId],
  )
  for (const id of ids) {
    await client.query(
      'INSERT INTO media_asset_references (asset_id,resource_type,resource_id) VALUES ($1,$2,$3)',
      [id, resourceType, resourceId],
    )
  }
  return previousIds.filter(id => !ids.includes(id))
}

export async function renderPublicWcmValue(value, resourceType, resourceId) {
  const ids = getWcmAssetIds(value)
  const urls = new Map()
  if (ids.length) {
    const result = await pool.query(
      `SELECT a.id,a.cloudinary_public_id,a.format
       FROM media_assets a
       JOIN media_asset_references r ON r.asset_id=a.id
       WHERE a.id=ANY($1::uuid[]) AND r.resource_type=$2 AND r.resource_id=$3`,
      [ids, resourceType, resourceId],
    )
    for (const asset of result.rows) {
      urls.set(`asset:${asset.id}`, cloudinary.url(asset.cloudinary_public_id, {
        type: 'authenticated',
        sign_url: true,
        secure: true,
        format: asset.format,
      }))
    }
  }
  const visit = item => {
    if (typeof item === 'string' && item.startsWith('asset:')) return urls.get(item) || ''
    if (Array.isArray(item)) return item.map(visit)
    if (item && typeof item === 'object') {
      return Object.fromEntries(Object.entries(item).map(([key, child]) => [key, visit(child)]))
    }
    return item
  }
  return visit(value)
}

export async function queueAndCleanUnreferencedAssets(assetIds) {
  for (const id of new Set(assetIds)) {
    const result = await pool.query(
      `INSERT INTO media_asset_cleanup (asset_id)
       SELECT $1::uuid
       WHERE NOT EXISTS (SELECT 1 FROM media_asset_references WHERE asset_id=$1::uuid)
       ON CONFLICT (asset_id) DO NOTHING`,
      [id],
    )
    if (result.rowCount) await cleanQueuedAsset(id)
  }
}

export async function cleanQueuedAsset(assetId) {
  const result = await pool.query(
    `SELECT a.cloudinary_public_id,a.delivery_type
     FROM media_assets a
     JOIN media_asset_cleanup q ON q.asset_id=a.id
     WHERE a.scope='wcm'
       AND a.id=$1 AND NOT EXISTS (
       SELECT 1 FROM media_asset_references r WHERE r.asset_id=a.id
     )`,
    [assetId],
  )
  if (!result.rowCount) return true

  try {
    const deleted = await cloudinary.uploader.destroy(result.rows[0].cloudinary_public_id, {
      resource_type: 'image',
      type: result.rows[0].delivery_type,
      invalidate: true,
    })
    if (!['ok', 'not found'].includes(deleted.result)) throw new Error('CLEANUP_FAILED')
    await pool.query('DELETE FROM media_assets WHERE id=$1', [assetId])
    return true
  } catch (error) {
    const errorCode = /^[A-Z0-9_]+$/.test(error?.code || '') ? error.code : 'CLEANUP_FAILED'
    await pool.query(
      `UPDATE media_asset_cleanup
       SET attempts=attempts+1,last_error=$2,last_attempt_at=NOW()
       WHERE asset_id=$1`,
      [assetId, errorCode],
    )
    return false
  }
}
