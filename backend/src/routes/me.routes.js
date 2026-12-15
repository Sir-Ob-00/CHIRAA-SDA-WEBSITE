import express from 'express'
import { z } from 'zod'
import { pool } from '../config/db.js'
import { authOptional, loadAssignment, requireAuth } from '../middleware/auth.js'
import { ApiError, asyncHandler } from '../middleware/errors.js'
import { pagination, listMeta } from '../utils/pagination.js'

export const meRouter = express.Router()
meRouter.use(authOptional, requireAuth, loadAssignment)

meRouter.get('/', asyncHandler(async (req, res) => {
  const result = await pool.query('SELECT id,name,email,status,notes,revision FROM officers WHERE id=$1', [req.auth.officerId])
  res.set('ETag', `"rev-${result.rows[0].revision}"`)
  res.json({ data: result.rows[0] })
}))

meRouter.get('/workspace-settings', asyncHandler(async (req, res) => {
  const result = await pool.query('SELECT district_label,support_email,show_reminders FROM settings WHERE id=1')
  res.json({ data: result.rows[0] || {} })
}))

meRouter.patch('/', asyncHandler(async (req, res) => {
  const body = z.object({ name: z.string().trim().min(1) }).parse(req.body)
  const result = await pool.query("UPDATE officers SET name=$1,revision=revision+1 WHERE id=$2 RETURNING id,name,email,status,notes,revision", [body.name, req.auth.officerId])
  res.set('ETag', `"rev-${result.rows[0].revision}"`)
  res.json({ data: result.rows[0] })
}))

meRouter.get('/assignments', asyncHandler(async (req, res) => {
  const result = await pool.query("SELECT * FROM role_assignments WHERE officer_id=$1 AND status='Active' ORDER BY assigned_at", [req.auth.officerId])
  res.json({ data: result.rows })
}))

meRouter.get('/context', asyncHandler(async (req, res) => {
  const session = await pool.query('SELECT assignment_id,period_id FROM sessions WHERE id=$1', [req.auth.sessionId])
  res.json({ data: session.rows[0] || { assignmentId: req.assignment?.id || null, periodId: null } })
}))

meRouter.patch('/context', asyncHandler(async (req, res) => {
  const body = z.object({ assignmentId: z.string(), periodId: z.string().optional() }).parse(req.body)
  const assignment = await pool.query("SELECT id FROM role_assignments WHERE id=$1 AND officer_id=$2 AND status='Active'", [body.assignmentId, req.auth.officerId])
  if (!assignment.rowCount) throw new ApiError(403, 'FORBIDDEN', 'Assignment is not owned by this officer.')
  if (body.periodId) {
    const period = await pool.query('SELECT id FROM reporting_periods WHERE id=$1', [body.periodId])
    if (!period.rowCount) throw new ApiError(422, 'VALIDATION_ERROR', 'Invalid reporting period.')
  }
  await pool.query('UPDATE sessions SET assignment_id=$1,period_id=$2 WHERE id=$3', [body.assignmentId, body.periodId || null, req.auth.sessionId])
  res.json({ data: { assignmentId: body.assignmentId, periodId: body.periodId || null } })
}))

meRouter.get('/capabilities', asyncHandler(async (req, res) => {
  const role = req.assignment?.role
  const roleMap = {
    'system-admin': ['dashboard','churches','departments','members','programmes','reports','finance','wcm','users','assignments','audit','settings','periods'],
    'district-pastor': ['dashboard','churches','programmes','reports','calendar'],
    'district-clerk': ['dashboard','membership-statistics','clerk-inbox','district-reports','transfer-tracker','programmes','reports'],
    'local-church-clerk': ['dashboard','members','baptisms','transfers','attendance','clerk-reports','programmes','reports'],
    'district-treasury': ['dashboard','treasury-summaries','treasury-inbox','consolidated-reports'],
    'local-treasurer': ['dashboard','treasury-receipts','treasury-expenses','treasury-documents','treasury-reports'],
    'district-department-leader': ['dashboard','programmes','department-reports','department-attendance'],
    'local-department-leader': ['dashboard','programmes','department-reports'],
  }
  res.json({ data: { role, assignmentId: req.assignment?.id || null, sections: roleMap[role] || [] } })
}))

meRouter.get('/content-assignments', asyncHandler(async (req, res) => {
  const result = await pool.query("SELECT permission,status FROM content_assignments WHERE officer_id=$1 AND status='Active'", [req.auth.officerId])
  res.json({ data: result.rows })
}))

meRouter.get('/notifications', asyncHandler(async (req, res) => {
  const { page, pageSize, offset } = pagination(req)
  let sql = 'SELECT * FROM notifications WHERE officer_id=$1'
  const params = [req.auth.officerId]
  if (req.query.unread === 'true') { sql += ' AND read_at IS NULL' }
  if (req.query.periodId) { params.push(req.query.periodId); sql += ` AND period_id=$${params.length}` }
  const count = await pool.query(sql.replace('SELECT *','SELECT count(*)'), params)
  const result = await pool.query(`${sql} ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`, [...params, pageSize, offset])
  res.json({ data: result.rows, meta: listMeta(req, Number(count.rows[0].count), { periodId: req.query.periodId || null }) })
}))

meRouter.patch('/notifications/:notificationId', asyncHandler(async (req, res) => {
  z.object({ read: z.literal(true) }).parse(req.body)
  const result = await pool.query("UPDATE notifications SET read_at=NOW() WHERE id=$1 AND officer_id=$2 AND read_at IS NULL RETURNING *", [req.params.notificationId, req.auth.officerId])
  if (!result.rowCount) throw new ApiError(404, 'NOT_FOUND', 'Notification does not exist or is not visible.')
  res.json({ data: result.rows[0] })
}))

meRouter.post('/notifications/read-all', asyncHandler(async (req, res) => {
  let sql = 'UPDATE notifications SET read_at=NOW() WHERE officer_id=$1 AND read_at IS NULL'
  const params = [req.auth.officerId]
  if (req.body?.periodId) { params.push(req.body.periodId); sql += ` AND period_id=$${params.length}` }
  await pool.query(sql, params)
  res.status(204).send()
}))
