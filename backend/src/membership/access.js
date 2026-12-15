import { ApiError } from '../middleware/errors.js'

export function requireMembership(req, res, next) {
  if (!['system-admin','local-church-clerk'].includes(req.assignment?.role)) throw new ApiError(403, 'FORBIDDEN', 'This role does not have access to detailed membership records.')
  next()
}

export function assertMembershipScope(req, churchId) {
  if (req.assignment.role === 'local-church-clerk' && req.assignment.church_id !== churchId) throw new ApiError(403, 'FORBIDDEN', 'This record is outside your assigned congregation.')
}

export async function validateCongregation(client, req, churchId) {
  assertMembershipScope(req, churchId)
  const result = await client.query('SELECT id,district_id,name FROM congregations WHERE id=$1', [churchId])
  if (!result.rowCount) throw new ApiError(422, 'VALIDATION_ERROR', 'Choose an existing congregation.', { churchId: 'Congregation not found.' })
  if (req.assignment.role !== 'system-admin' && req.assignment.district_id && result.rows[0].district_id !== req.assignment.district_id) throw new ApiError(403, 'FORBIDDEN', 'Congregation is outside your district.')
  return result.rows[0]
}

export async function membershipAudit(client, req, action, entityType, entityId, churchId, metadata = {}) {
  await client.query('INSERT INTO audit_events (actor_id,action,entity_type,entity_id,after_values,request_id) VALUES ($1,$2,$3,$4,$5::jsonb,$6)', [req.auth.officerId, action, entityType, entityId, JSON.stringify({ churchId, ...metadata }), req.requestId])
}
