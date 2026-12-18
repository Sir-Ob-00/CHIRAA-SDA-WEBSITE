import express from 'express'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { pool, withTransaction } from '../config/db.js'
import { authOptional, loadAssignment, requireAuth, requireRole } from '../middleware/auth.js'
import { ApiError, asyncHandler } from '../middleware/errors.js'
import { pagination, listMeta } from '../utils/pagination.js'
import { setRevision, requireIfMatch } from '../utils/etag.js'
import { adminAudit, officerAuditValue, protectLastAdministrator } from '../utils/admin-safety.js'
import { issuePasswordReset,newPasswordSchema } from '../utils/passwords.js'

export const adminRouter=express.Router()
adminRouter.use(authOptional,requireAuth,loadAssignment)
adminRouter.post('/officers/:officerId/password-reset',requireRole('system-admin'),asyncHandler(async(req,res)=>{
  const {currentPassword}=z.object({currentPassword:z.string().min(1).max(200)}).parse(req.body)
  const result=await withTransaction(client=>issuePasswordReset(client,req,req.params.officerId,currentPassword))
  res.set('Cache-Control','no-store').json({data:result})
}))

adminRouter.get('/content-assignments', requireRole('system-admin'), asyncHandler(async (req, res) => {
  const result = await pool.query('SELECT * FROM content_assignments ORDER BY granted_at DESC');
  res.json({ data: result.rows });
}));

adminRouter.post('/content-assignments', requireRole('system-admin'), asyncHandler(async (req, res) => {
  const body = z.object({ officerId: z.string().min(1), permission: z.enum(['district-editor', 'local-contributor']) }).parse(req.body);
  const grant = await withTransaction(async client => {
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`wcm-access:${body.officerId}`]);
    const officer = await client.query('SELECT id,status FROM officers WHERE id=$1', [body.officerId]);
    if (!officer.rowCount) throw new ApiError(404, 'NOT_FOUND', 'Officer not found.');
    if (officer.rows[0].status !== 'Active') throw new ApiError(409, 'CONFLICT', 'Activate this account before granting website access.');
    await client.query("UPDATE content_assignments SET status='Revoked' WHERE officer_id=$1 AND status='Active'", [body.officerId]);
    const result = await client.query("INSERT INTO content_assignments (officer_id,permission,status) VALUES ($1,$2,'Active') RETURNING *", [body.officerId, body.permission]);
    await client.query('INSERT INTO audit_events (actor_id,action,entity_type,entity_id,after_values,request_id) VALUES ($1,$2,$3,$4,$5::jsonb,$6)', [req.auth.officerId, 'WCM access granted', 'content-assignment', result.rows[0].id, JSON.stringify(body), req.requestId]);
    return result.rows[0];
  });
  res.status(201).json({ data: grant });
}));

adminRouter.post('/content-assignments/:grantId/revoke', requireRole('system-admin'), asyncHandler(async (req, res) => {
  const { reason } = z.object({ reason: z.string().trim().min(1) }).parse(req.body);
  const grant = await withTransaction(async client => {
    const result = await client.query("UPDATE content_assignments SET status='Revoked' WHERE id=$1 AND status='Active' RETURNING *", [req.params.grantId]);
    if (!result.rowCount) throw new ApiError(404, 'NOT_FOUND', 'Active website permission not found.');
    await client.query('INSERT INTO audit_events (actor_id,action,entity_type,entity_id,after_values,request_id) VALUES ($1,$2,$3,$4,$5::jsonb,$6)', [req.auth.officerId, 'WCM access revoked', 'content-assignment', req.params.grantId, JSON.stringify({ reason }), req.requestId]);
    return result.rows[0];
  });
  res.json({ data: grant });
}));

adminRouter.get('/officers',requireRole('system-admin'),asyncHandler(async(req,res)=>{
  const {page,pageSize,offset}=pagination(req);const params=[];const filters=[]
  if(req.query.status){params.push(req.query.status);filters.push(`status=$${params.length}`)}
  if(req.query.search){params.push(`%${req.query.search}%`);filters.push(`(name ILIKE $${params.length} OR email ILIKE $${params.length})`)}
  if(req.query.churchId){params.push(req.query.churchId);filters.push(`congregation_id=$${params.length}`)}
  const where=filters.length?`WHERE ${filters.join(' AND ')}`:''
  const count=await pool.query(`SELECT count(*) FROM officers ${where}`,params)
  const result=await pool.query(`SELECT * FROM officers ${where} ORDER BY name LIMIT $${params.length+1} OFFSET $${params.length+2}`,[...params,pageSize,offset])
  res.json({data:result.rows.map(row=>({...row,password_hash:undefined})),meta:listMeta(req,Number(count.rows[0].count))})
}))

adminRouter.get('/officers/:officerId',requireRole('system-admin'),asyncHandler(async(req,res)=>{
  const officer=await pool.query('SELECT id,name,email,status,notes,revision,congregation_id,created_at FROM officers WHERE id=$1',[req.params.officerId])
  if(!officer.rowCount) throw new ApiError(404,'NOT_FOUND','Officer not found.')
  const assignments=await pool.query('SELECT * FROM role_assignments WHERE officer_id=$1 ORDER BY assigned_at',[req.params.officerId])
  const content=await pool.query("SELECT * FROM content_assignments WHERE officer_id=$1 AND status='Active'",[req.params.officerId])
  setRevision(res,officer.rows[0].revision)
  res.json({data:{...officer.rows[0],assignments:assignments.rows,contentAssignments:content.rows}})
}))

adminRouter.post('/officers',requireRole('system-admin'),asyncHandler(async(req,res)=>{
  const body=z.object({name:z.string().min(1),email:z.string().email(),congregationId:z.string().optional(),status:z.enum(['Active','Suspended']).default('Active'),notes:z.string().optional(),password:newPasswordSchema}).parse(req.body)
  const password=await bcrypt.hash(body.password,12)
  const result=await withTransaction(async client=>{
    const saved=await client.query(`INSERT INTO officers (name,email,password_hash,congregation_id,status,notes) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id,name,email,status,notes,revision,congregation_id`,[body.name,body.email,password,body.congregationId||null,body.status,body.notes||null])
    await adminAudit(client,req,'Account created','Officer',saved.rows[0].id,null,officerAuditValue(saved.rows[0]))
    return saved
  })
  res.status(201).set('Location',`/api/v1/officers/${result.rows[0].id}`).json({data:result.rows[0]})
}))

adminRouter.patch('/officers/:officerId',requireRole('system-admin'),asyncHandler(async(req,res)=>{
  const body=z.object({name:z.string().min(1).optional(),email:z.string().email().optional(),congregationId:z.string().optional(),status:z.enum(['Active','Suspended']).optional(),notes:z.string().optional()}).parse(req.body)
  const result=await withTransaction(async client=>{
  if(body.status==='Suspended')await protectLastAdministrator(client,{officerId:req.params.officerId})
  const current=await client.query('SELECT * FROM officers WHERE id=$1 FOR UPDATE',[req.params.officerId])
  if(!current.rowCount) throw new ApiError(404,'NOT_FOUND','Officer not found.')
  requireIfMatch(req,current.rows[0].revision)
  const row=current.rows[0]
  const saved=await client.query(`UPDATE officers SET name=$1,congregation_id=$2,status=$3,notes=$4,email=$6,revision=revision+1 WHERE id=$5 RETURNING id,name,email,status,notes,revision,congregation_id`,[body.name??row.name,body.congregationId===undefined?row.congregation_id:body.congregationId||null,body.status??row.status,body.notes??row.notes,req.params.officerId,body.email??row.email])
  if(body.status==='Suspended')await client.query('DELETE FROM sessions WHERE officer_id=$1',[row.id])
  await adminAudit(client,req,'Account updated','Officer',row.id,officerAuditValue(row),officerAuditValue(saved.rows[0]))
  return saved
  })
  setRevision(res,result.rows[0].revision)
  res.json({data:result.rows[0]})
}))

adminRouter.get('/role-assignments',requireRole('system-admin'),asyncHandler(async(req,res)=>{
  const params=[];const filters=[]
  for(const [key,column] of [['officerId','officer_id'],['role','role'],['districtId','district_id'],['churchId','church_id'],['departmentId','department_id'],['status','status']]){if(req.query[key]){params.push(req.query[key]);filters.push(`${column}=$${params.length}`)}}
  const where=filters.length?`WHERE ${filters.join(' AND ')}`:''
  const result=await pool.query(`SELECT * FROM role_assignments ${where} ORDER BY assigned_at DESC`,params)
  res.json({data:result.rows})
}))

adminRouter.post('/role-assignments',requireRole('system-admin'),asyncHandler(async(req,res)=>{
  const body=z.object({officerId:z.string(),role:z.enum(['system-admin','district-pastor','district-clerk','local-church-clerk','district-treasury','local-treasurer','district-department-leader','local-department-leader']),districtId:z.string().optional(),churchId:z.string().optional(),departmentId:z.string().optional()}).parse(req.body)
  const local=['local-church-clerk','local-treasurer','local-department-leader'].includes(body.role)
  const department=['district-department-leader','local-department-leader'].includes(body.role)
  if(!local) body.churchId=undefined
  if(!department) body.departmentId=undefined
  if(local&&!body.churchId) throw new ApiError(422,'VALIDATION_ERROR','Local role requires churchId.')
  if(department&&!body.departmentId) throw new ApiError(422,'VALIDATION_ERROR','Department role requires departmentId.')
  const district=body.districtId||'chiraa'
  const result=await withTransaction(async client=>{
  await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',[`role-create:${body.officerId}`])
  const duplicate=await client.query(`SELECT id FROM role_assignments WHERE officer_id=$1 AND role=$2 AND district_id=$3 AND coalesce(church_id,'')=coalesce($4,'') AND coalesce(department_id,'')=coalesce($5,'') AND status='Active'`,[body.officerId,body.role,district,body.churchId||null,body.departmentId||null])
  if(duplicate.rowCount) throw new ApiError(409,'CONFLICT','Duplicate active role assignment.')
  const saved=await client.query(`INSERT INTO role_assignments (officer_id,role,district_id,church_id,department_id,status) VALUES ($1,$2,$3,$4,$5,'Active') RETURNING *`,[body.officerId,body.role,district,body.churchId||null,body.departmentId||null])
  await adminAudit(client,req,'Role assignment created','Role assignment',saved.rows[0].id,null,saved.rows[0])
  return saved
  })
  res.status(201).set('Location',`/api/v1/role-assignments/${result.rows[0].id}`).json({data:result.rows[0]})
}))

adminRouter.patch('/role-assignments/:assignmentId', requireRole('system-admin'), asyncHandler(async (req, res) => {
  const body = z.object({ role: z.enum(['system-admin','district-pastor','district-clerk','local-church-clerk','district-treasury','local-treasurer','district-department-leader','local-department-leader']), districtId: z.string().optional(), churchId: z.string().optional(), departmentId: z.string().optional() }).parse(req.body)
  const updated = await withTransaction(async client => {
    if(body.role!=='system-admin')await protectLastAdministrator(client,{assignmentId:req.params.assignmentId})
    const found = await client.query('SELECT * FROM role_assignments WHERE id=$1 FOR UPDATE', [req.params.assignmentId])
    if (!found.rowCount) throw new ApiError(404, 'NOT_FOUND', 'Role assignment not found.')
    const current = found.rows[0]
    if (current.status !== 'Active') throw new ApiError(409, 'CONFLICT', 'Only active role assignments can be edited.')
    requireIfMatch(req, current.revision)
    const local = ['local-church-clerk','local-treasurer','local-department-leader'].includes(body.role)
    const department = body.role.endsWith('department-leader')
    const districtId = body.role === 'system-admin' ? null : body.districtId || current.district_id
    const churchId = local ? body.churchId : null
    const departmentId = department ? body.departmentId : null
    if (body.role !== 'system-admin') {
      if (!districtId) throw new ApiError(422, 'VALIDATION_ERROR', 'Choose a district scope.')
      const district = await client.query('SELECT id FROM districts WHERE id=$1', [districtId])
      if (!district.rowCount) throw new ApiError(422, 'VALIDATION_ERROR', 'Choose a valid district.')
    }
    if (local) {
      if (!churchId) throw new ApiError(422, 'VALIDATION_ERROR', 'Choose a congregation scope.')
      const church = await client.query("SELECT id FROM congregations WHERE id=$1 AND district_id=$2 AND status='Active'", [churchId, districtId])
      if (!church.rowCount) throw new ApiError(422, 'VALIDATION_ERROR', 'Choose an active congregation in the selected district.')
    }
    if (department) {
      if (!departmentId) throw new ApiError(422, 'VALIDATION_ERROR', 'Choose a department scope.')
      const record = await client.query("SELECT id FROM departments WHERE id=$1 AND status='Active'", [departmentId])
      if (!record.rowCount) throw new ApiError(422, 'VALIDATION_ERROR', 'Choose an active department.')
    }
    const duplicate = await client.query("SELECT id FROM role_assignments WHERE officer_id=$1 AND role=$2 AND district_id IS NOT DISTINCT FROM $3 AND church_id IS NOT DISTINCT FROM $4 AND department_id IS NOT DISTINCT FROM $5 AND id<>$6 AND status='Active'", [current.officer_id, body.role, districtId, churchId || null, departmentId || null, current.id])
    if (duplicate.rowCount) throw new ApiError(409, 'CONFLICT', 'This officer already has that role and scope.')
    const result = await client.query('UPDATE role_assignments SET role=$1,district_id=$2,church_id=$3,department_id=$4,revision=revision+1 WHERE id=$5 RETURNING *', [body.role, districtId, churchId || null, departmentId || null, current.id])
    await client.query('INSERT INTO audit_events (actor_id,action,entity_type,entity_id,before_values,after_values,request_id) VALUES ($1,$2,$3,$4,$5::jsonb,$6::jsonb,$7)', [req.auth.officerId, 'Role assignment updated', 'Role assignment', current.id, JSON.stringify(current), JSON.stringify(result.rows[0]), req.requestId])
    return result.rows[0]
  })
  setRevision(res, updated.revision)
  res.json({ data: updated })
}))

adminRouter.post('/role-assignments/:assignmentId/revoke',requireRole('system-admin'),asyncHandler(async(req,res)=>{
  const body=z.object({reason:z.string().min(1)}).parse(req.body)
  const result=await withTransaction(async client=>{
  await protectLastAdministrator(client,{assignmentId:req.params.assignmentId})
  const before=await client.query('SELECT * FROM role_assignments WHERE id=$1 FOR UPDATE',[req.params.assignmentId])
  if(!before.rowCount)throw new ApiError(404,'NOT_FOUND','Role assignment not found.')
  requireIfMatch(req,before.rows[0].revision)
  const saved=await client.query(`UPDATE role_assignments SET status='Revoked',revoked_at=NOW(),revoke_reason=$1,revision=revision+1 WHERE id=$2 AND status='Active' RETURNING *`,[body.reason,req.params.assignmentId])
  if(!saved.rowCount)throw new ApiError(404,'NOT_FOUND','Active role assignment not found.')
  await adminAudit(client,req,'Role assignment revoked','Role assignment',req.params.assignmentId,before.rows[0],saved.rows[0])
  return saved
  })
  if(!result.rowCount) throw new ApiError(404,'NOT_FOUND','Active role assignment not found.')
  res.json({data:result.rows[0]})
}))

adminRouter.get('/audit-events',requireRole('system-admin'),asyncHandler(async(req,res)=>{
  const {page,pageSize,offset}=pagination(req);const params=[];const filters=[]
  for(const [key,column] of [['entityType','entity_type'],['entityId','entity_id'],['actorId','actor_id']]){if(req.query[key]){params.push(req.query[key]);filters.push(`${column}=$${params.length}`)}}
  if(req.query.from){params.push(req.query.from);filters.push(`created_at>= $${params.length}`)}
  if(req.query.to){params.push(req.query.to);filters.push(`created_at<= $${params.length}`)}
  if(req.query.search){params.push(`%${req.query.search}%`);filters.push(`action ILIKE $${params.length}`)}
  const where=filters.length?`WHERE ${filters.join(' AND ')}`:''
  const count=await pool.query(`SELECT count(*) FROM audit_events ${where}`,params)
  const result=await pool.query(`SELECT * FROM audit_events ${where} ORDER BY created_at DESC LIMIT $${params.length+1} OFFSET $${params.length+2}`,[...params,pageSize,offset])
  res.json({data:result.rows,meta:listMeta(req,Number(count.rows[0].count))})
}))

adminRouter.get('/audit-events/:eventId',requireRole('system-admin'),asyncHandler(async(req,res)=>{
  const result=await pool.query('SELECT * FROM audit_events WHERE id=$1',[req.params.eventId])
  if(!result.rowCount) throw new ApiError(404,'NOT_FOUND','Audit event not found.')
  res.json({data:result.rows[0]})
}))
