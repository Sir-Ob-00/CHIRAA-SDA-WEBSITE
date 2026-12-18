import express from 'express'
import { z } from 'zod'
import { pool, withTransaction } from '../config/db.js'
import { authOptional, loadAssignment, requireAuth, requireRole,registerScopeParameters } from '../middleware/auth.js'
import { pastorDistrict } from '../utils/pastor-scope.js'
import { ApiError, asyncHandler } from '../middleware/errors.js'
import { pagination, listMeta } from '../utils/pagination.js'
import { setRevision, requireIfMatch } from '../utils/etag.js'

export const directoryRouter = express.Router()
directoryRouter.use(authOptional, requireAuth, loadAssignment)
registerScopeParameters(directoryRouter)

directoryRouter.get('/roles', (req, res) => res.json({ data: [
  'system-admin','district-pastor','district-clerk','local-church-clerk','district-treasury','local-treasurer','district-department-leader','local-department-leader'
].map(id => ({ id })) }))

directoryRouter.get('/districts', asyncHandler(async (req, res) => {
  const result = await pool.query('SELECT * FROM districts ORDER BY name')
  res.json({ data: result.rows })
}))

directoryRouter.get('/districts/:districtId', asyncHandler(async (req, res) => {
  const result = await pool.query('SELECT * FROM districts WHERE id=$1', [req.params.districtId])
  if (!result.rowCount) throw new ApiError(404, 'NOT_FOUND', 'District not found.')
  res.json({ data: result.rows[0] })
}))

directoryRouter.get('/congregations', asyncHandler(async (req, res) => {
  const { page, pageSize, offset } = pagination(req)
  const params = []
  const filters = []
  if(pastorDistrict(req)){params.push(pastorDistrict(req));filters.push(`district_id=$${params.length}`)}
  if (req.assignment?.church_id) { params.push(req.assignment.church_id); filters.push(`id=$${params.length}`) }
  if (req.query.districtId) { params.push(req.query.districtId); filters.push(`district_id=$${params.length}`) }
  if (req.query.status) { params.push(req.query.status); filters.push(`status=$${params.length}`) }
  if (req.query.search) { params.push(`%${req.query.search}%`); filters.push(`(name ILIKE $${params.length} OR code ILIKE $${params.length})`) }
  const where = filters.length ? `WHERE ${filters.join(' AND ')}` : ''
  const count = await pool.query(`SELECT count(*) FROM congregations ${where}`, params)
  const result = await pool.query(`SELECT * FROM congregations ${where} ORDER BY name LIMIT $${params.length + 1} OFFSET $${params.length + 2}`, [...params, pageSize, offset])
  res.json({ data: result.rows, meta: listMeta(req, Number(count.rows[0].count)) })
}))

directoryRouter.get('/congregations/:churchId', asyncHandler(async (req, res) => {
  if (req.assignment?.church_id && req.assignment.church_id !== req.params.churchId) throw new ApiError(403, 'FORBIDDEN', 'Congregation is outside the active assignment.')
  const result = await pool.query('SELECT * FROM congregations WHERE id=$1', [req.params.churchId])
  if (!result.rowCount) throw new ApiError(404, 'NOT_FOUND', 'Congregation not found.')
  setRevision(res, result.rows[0].revision)
  res.json({ data: result.rows[0] })
}))

directoryRouter.post('/congregations', requireRole('system-admin'), asyncHandler(async (req, res) => {
  const body = z.object({ name:z.string().min(1), code:z.string().optional(), districtId:z.string(), location:z.string().optional(), address:z.string().optional(), email:z.union([z.string().email(),z.literal('')]).optional(), meetingTimes:z.array(z.string()).default([]), status:z.enum(['Active','Inactive']).default('Active'), notes:z.string().optional() }).parse(req.body)
  const result = await pool.query(`INSERT INTO congregations (id,district_id,name,code,location,address,email,meeting_times,status,notes) VALUES (gen_random_uuid()::text,$1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9) RETURNING *`, [body.districtId,body.name,body.code||null,body.location||null,body.address||null,body.email||null,JSON.stringify(body.meetingTimes),body.status,body.notes||null])
  res.status(201).set('Location', `/api/v1/congregations/${result.rows[0].id}`).json({ data: result.rows[0] })
}))

directoryRouter.patch('/congregations/:churchId', requireRole('system-admin'), asyncHandler(async (req, res) => {
  const result = await pool.query('SELECT * FROM congregations WHERE id=$1', [req.params.churchId])
  if (!result.rowCount) throw new ApiError(404, 'NOT_FOUND', 'Congregation not found.')
  requireIfMatch(req, result.rows[0].revision)
  const body = z.object({ name:z.string().min(1).optional(), code:z.string().optional(), location:z.string().optional(), address:z.string().optional(), email:z.union([z.string().email(),z.literal('')]).optional(), meetingTimes:z.array(z.string()).optional(), status:z.enum(['Active','Inactive']).optional(), notes:z.string().optional() }).parse(req.body)
  const current = result.rows[0]
  const optional=key=>body[key]===undefined?current[key]:body[key] || null
  const next = { name:body.name??current.name, code:optional('code'), location:optional('location'), address:optional('address'), email:optional('email'), meeting_times:body.meetingTimes===undefined?current.meeting_times:JSON.stringify(body.meetingTimes), status:body.status??current.status, notes:optional('notes') }
  const updated = await pool.query(`UPDATE congregations SET name=$1,code=$2,location=$3,address=$4,email=$5,meeting_times=$6::jsonb,status=$7,notes=$8,revision=revision+1 WHERE id=$9 RETURNING *`, [next.name,next.code,next.location,next.address,next.email,next.meeting_times,next.status,next.notes,req.params.churchId])
  setRevision(res, updated.rows[0].revision)
  res.json({ data: updated.rows[0] })
}))

directoryRouter.get('/departments', asyncHandler(async (req, res) => {
  const result = await pool.query('SELECT * FROM departments WHERE status=$1 ORDER BY name', [req.query.status || 'Active'])
  res.json({ data: result.rows })
}))

const departmentFields = z.object({ name: z.string().trim().min(1).max(120), fullName: z.string().trim().min(1).max(200), notes: z.string().trim().max(2000), color: z.enum(['#2563eb', '#047857', '#7c3aed', '#be185d', '#b45309', '#0f766e', '#4338ca', '#475569']) })

directoryRouter.post('/departments', requireRole('system-admin'), asyncHandler(async (req, res) => {
  const body = departmentFields.extend({ notes: departmentFields.shape.notes.default(''), color: departmentFields.shape.color.default('#2563eb') }).parse(req.body)
  const department = await withTransaction(async client => {
    await client.query("SELECT pg_advisory_xact_lock(hashtext('department-create'))")
    const duplicate = await client.query('SELECT id FROM departments WHERE lower(trim(name))=lower($1) OR lower(trim(full_name))=lower($2)', [body.name, body.fullName])
    if (duplicate.rowCount) throw new ApiError(409, 'CONFLICT', 'A department with this name or full name already exists.')
    const result = await client.query("INSERT INTO departments (id,name,full_name,notes,color,status) VALUES (gen_random_uuid()::text,$1,$2,$3,$4,'Active') RETURNING *", [body.name, body.fullName, body.notes || null, body.color])
    const created = result.rows[0]
    await client.query('INSERT INTO audit_events (actor_id,action,entity_type,entity_id,after_values,request_id) VALUES ($1,$2,$3,$4,$5::jsonb,$6)', [req.auth.officerId, 'Department created', 'Department', created.id, JSON.stringify(created), req.requestId])
    return created
  })
  setRevision(res, department.revision)
  res.status(201).set('Location', `/api/v1/departments/${department.id}`).json({ data: department })
}))

directoryRouter.patch('/departments/:departmentId', requireRole('system-admin'), asyncHandler(async (req, res) => {
  const body = departmentFields.partial().refine(value => Object.keys(value).length > 0, 'Provide at least one department field.').parse(req.body)
  const updated = await withTransaction(async client => {
    await client.query("SELECT pg_advisory_xact_lock(hashtext('department-create'))")
    const found = await client.query('SELECT * FROM departments WHERE id=$1 FOR UPDATE', [req.params.departmentId])
    if (!found.rowCount) throw new ApiError(404, 'NOT_FOUND', 'Department not found.')
    const current = found.rows[0]
    requireIfMatch(req, current.revision)
    const next = { name: body.name ?? current.name, fullName: body.fullName ?? current.full_name, notes: body.notes === undefined ? current.notes : body.notes || null, color: body.color ?? current.color }
    const duplicate = await client.query('SELECT id FROM departments WHERE id<>$3 AND (lower(trim(name))=lower($1) OR lower(trim(full_name))=lower($2))', [next.name, next.fullName, current.id])
    if (duplicate.rowCount) throw new ApiError(409, 'CONFLICT', 'A department with this name or full name already exists.')
    const result = await client.query('UPDATE departments SET name=$1,full_name=$2,notes=$3,color=$4,revision=revision+1 WHERE id=$5 RETURNING *', [next.name, next.fullName, next.notes, next.color, current.id])
    await client.query('INSERT INTO audit_events (actor_id,action,entity_type,entity_id,before_values,after_values,request_id) VALUES ($1,$2,$3,$4,$5::jsonb,$6::jsonb,$7)', [req.auth.officerId, 'Department updated', 'Department', current.id, JSON.stringify(current), JSON.stringify(result.rows[0]), req.requestId])
    return result.rows[0]
  })
  setRevision(res, updated.revision)
  res.json({ data: updated })
}))

directoryRouter.get('/departments/:departmentId', asyncHandler(async (req, res) => {
  const department = await pool.query('SELECT * FROM departments WHERE id=$1', [req.params.departmentId])
  if (!department.rowCount) throw new ApiError(404, 'NOT_FOUND', 'Department not found.')
  const assignments = await pool.query("SELECT ra.*,o.name AS officer_name,o.email FROM role_assignments ra JOIN officers o ON o.id=ra.officer_id WHERE ra.department_id=$1 AND ra.status='Active'", [req.params.departmentId])
  res.json({ data: { ...department.rows[0], assignments: assignments.rows } })
}))

directoryRouter.get('/reporting-periods', asyncHandler(async (req, res) => {
  const result = await pool.query('SELECT * FROM reporting_periods ORDER BY starts_on')
  res.json({ data: result.rows })
}))

directoryRouter.post('/reporting-periods', requireRole('system-admin'), asyncHandler(async (req, res) => {
  const body = z.object({ id: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/), status: z.enum(['Open', 'Upcoming']).default('Upcoming') }).parse(req.body)
  const [year, month] = body.id.split('-').map(Number)
  if (year < 2000 || year > 2100) throw new ApiError(422, 'VALIDATION_ERROR', 'Choose a year between 2000 and 2100.')
  const start = new Date(Date.UTC(year, month - 1, 1)), end = new Date(Date.UTC(year, month, 0))
  const label = start.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })
  const quarter = Math.ceil(month / 3), quarterId = `${year}-Q${quarter}`
  const quarterStart = new Date(Date.UTC(year, (quarter - 1) * 3, 1)).toISOString().slice(0, 10)
  const quarterEnd = new Date(Date.UTC(year, quarter * 3, 0)).toISOString().slice(0, 10)
  const created = await withTransaction(async client => {
    await client.query("SELECT pg_advisory_xact_lock(hashtext('reporting-periods'))")
    const exists = await client.query('SELECT id FROM reporting_periods WHERE id=$1', [body.id])
    if (exists.rowCount) throw new ApiError(409, 'CONFLICT', 'This reporting month already exists.')
    const result = await client.query('INSERT INTO reporting_periods (id,label,starts_on,ends_on,status) VALUES ($1,$2,$3,$4,$5) RETURNING *', [body.id, label, start.toISOString().slice(0, 10), end.toISOString().slice(0, 10), body.status])
    await client.query('INSERT INTO reporting_quarters (id,label,starts_on,ends_on,period_ids) VALUES ($1,$2,$3,$4,ARRAY[$5]::text[]) ON CONFLICT (id) DO UPDATE SET period_ids=(SELECT array_agg(id ORDER BY id) FROM reporting_periods WHERE starts_on >= $3::date AND ends_on <= $4::date)', [quarterId, `Q${quarter} ${year}`, quarterStart, quarterEnd, body.id])
    await client.query('INSERT INTO audit_events (actor_id,action,entity_type,entity_id,after_values,request_id) VALUES ($1,$2,$3,$4,$5::jsonb,$6)', [req.auth.officerId, 'Reporting period created', 'Reporting period', body.id, JSON.stringify(result.rows[0]), req.requestId])
    return result.rows[0]
  })
  res.status(201).json({ data: created })
}))

directoryRouter.patch('/reporting-periods/:periodId', requireRole('system-admin'), asyncHandler(async (req, res) => {
  const body = z.object({ status: z.enum(['Open', 'Upcoming', 'Closed']) }).parse(req.body)
  const updated = await withTransaction(async client => {
    const current = await client.query('SELECT * FROM reporting_periods WHERE id=$1 FOR UPDATE', [req.params.periodId])
    if (!current.rowCount) throw new ApiError(404, 'NOT_FOUND', 'Reporting period not found.')
    const result = await client.query('UPDATE reporting_periods SET status=$1 WHERE id=$2 RETURNING *', [body.status, req.params.periodId])
    await client.query('INSERT INTO audit_events (actor_id,action,entity_type,entity_id,before_values,after_values,request_id) VALUES ($1,$2,$3,$4,$5::jsonb,$6::jsonb,$7)', [req.auth.officerId, 'Reporting period updated', 'Reporting period', req.params.periodId, JSON.stringify(current.rows[0]), JSON.stringify(result.rows[0]), req.requestId])
    return result.rows[0]
  })
  res.json({ data: updated })
}))

directoryRouter.get('/reporting-quarters', asyncHandler(async (req, res) => {
  const result = await pool.query('SELECT * FROM reporting_quarters ORDER BY starts_on')
  res.json({ data: result.rows })
}))

directoryRouter.get('/settings', requireRole('system-admin'), asyncHandler(async (req, res) => {
  const result = await pool.query('SELECT * FROM settings WHERE id=1')
  res.json({ data: result.rows[0] })
}))

directoryRouter.patch('/settings', requireRole('system-admin'), asyncHandler(async (req, res) => {
  const body = z.object({ districtLabel:z.string().trim().min(1).max(200).optional(), supportEmail:z.string().trim().email().optional(), showReminders:z.boolean().optional() }).parse(req.body)
  const next = await withTransaction(async client => {
    const current = await client.query('SELECT * FROM settings WHERE id=1 FOR UPDATE')
    if (!current.rowCount) throw new ApiError(404, 'NOT_FOUND', 'Workspace settings are not configured.')
    const values = { districtLabel:body.districtLabel??current.rows[0].district_label, supportEmail:body.supportEmail??current.rows[0].support_email, showReminders:body.showReminders??current.rows[0].show_reminders }
    await client.query('UPDATE settings SET district_label=$1,support_email=$2,show_reminders=$3 WHERE id=1', [values.districtLabel,values.supportEmail,values.showReminders])
    await client.query('INSERT INTO audit_events (actor_id,action,entity_type,entity_id,before_values,after_values,request_id) VALUES ($1,$2,$3,$4,$5::jsonb,$6::jsonb,$7)', [req.auth.officerId, 'Workspace settings updated', 'Settings', 'settings', JSON.stringify(current.rows[0]), JSON.stringify(values), req.requestId])
    return values
  })
  res.json({ data: next })
}))
