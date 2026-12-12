import { pool } from '../config/db.js'
import { ApiError, asyncHandler } from './errors.js'

export const requireIdempotency = asyncHandler(async (req, res, next) => {
  const key = req.get('Idempotency-Key')
  if (!key) throw new ApiError(400, 'VALIDATION_ERROR', 'Idempotency-Key is required.')
  req.idempotencyKey = key
  next()
})

export async function completeIdempotent(client, actorId, action, key, entityType, entityId, responseStatus) {
  await client.query(`
    INSERT INTO idempotency_keys (key, actor_id, action, entity_type, entity_id, response_status)
    VALUES ($1,$2,$3,$4,$5,$6)
    ON CONFLICT (key,actor_id,action) DO NOTHING
  `, [key, actorId, action, entityType, entityId, responseStatus])
}

export async function guardIdempotency(client, req) {
  if (!req.idempotencyKey) return;
  const lock = `${req.auth.officerId}:${req.idempotencyKey}`;
  await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [lock]);
  const previous = await client.query('SELECT entity_id FROM idempotency_keys WHERE actor_id=$1 AND key=$2', [req.auth.officerId, req.idempotencyKey]);
  if (previous.rowCount) throw new ApiError(409, 'DUPLICATE_REQUEST', 'This request has already been saved. Reload the records before retrying.');
}
