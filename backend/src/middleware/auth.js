import { pool } from '../config/db.js'
import { ApiError, asyncHandler } from './errors.js'
import { env } from '../config/env.js'

export const authOptional = asyncHandler(async (req, res, next) => {
  const token = req.cookies?.[env.sessionCookieName]
  if (!token) return next()
  const result = await pool.query(`
    SELECT s.id, s.officer_id, s.expires_at, s.assignment_id,
           o.name, o.email, o.status AS officer_status
    FROM sessions s
    JOIN officers o ON o.id = s.officer_id
    WHERE s.token = $1 AND s.expires_at > NOW()
  `, [token])
  if (result.rowCount) {
    req.auth = {
      sessionId: result.rows[0].id,
      officerId: result.rows[0].officer_id,
      assignmentId: req.get('X-Assignment-Id') || result.rows[0].assignment_id,
      officer: result.rows[0],
    }
  }
  next()
})

export function requireAuth(req, res, next) {
  if (req.auth?.officer?.officer_status && req.auth.officer.officer_status !== 'Active') throw new ApiError(403, 'FORBIDDEN', 'This account is suspended.')
  if (!req.auth) throw new ApiError(401, 'UNAUTHENTICATED', 'Missing or expired authenticated session.')
  next()
}

export const loadAssignment = asyncHandler(async (req, res, next) => {
  if (!req.auth) return next()
  const assignmentId = req.get('X-Assignment-Id') || req.auth.assignmentId
  if (!assignmentId) return next()
  const result = await pool.query(
    "SELECT * FROM role_assignments WHERE officer_id=$1 AND status='Active' AND id=$2",
    [req.auth.officerId, assignmentId],
  )
  if (!result.rowCount) return next()
  req.assignment = result.rows[0]
  req.auth.assignmentId = result.rows[0].id
  next()
})

export function requireRole(...roles) {
  return (req, res, next) => {
    requireAuth(req, res, () => {
      if (!req.assignment || !roles.includes(req.assignment.role)) {
        throw new ApiError(403, 'FORBIDDEN', 'The active assignment is not authorized for this action.')
      }
      next()
    })
  }
}

export function requireAssignment(req, res, next) {
  if (!req.assignment) throw new ApiError(403, 'FORBIDDEN', 'Select an active role assignment.');
  next();
}

export function registerScopeParameters(router) {
  router.param('districtId', (req, res, next, id) => {
    if (req.assignment?.district_id && req.assignment.role !== 'system-admin' && req.assignment.district_id !== id) {
      return next(new ApiError(403, 'FORBIDDEN', 'District is outside your active assignment.'));
    }
    next();
  });
  router.param('churchId', (req, res, next, id) => {
    if(req.assignment?.role==='district-pastor')return pool.query('SELECT district_id FROM congregations WHERE id=$1',[id]).then(result=>{
      if(!req.assignment.district_id || result.rows[0]?.district_id!==req.assignment.district_id)return next(new ApiError(403,'FORBIDDEN','Congregation is outside your assigned district.'))
      next()
    }).catch(next)
    if (req.assignment?.church_id && req.assignment.church_id !== id) {
      return next(new ApiError(403, 'FORBIDDEN', 'Congregation is outside your active assignment.'));
    }
    next();
  });
}
