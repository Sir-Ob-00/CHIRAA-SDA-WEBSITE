import { notifyReport } from '../utils/notifications.js'
import { pastorDistrict,pastorResourceGuard } from '../utils/pastor-scope.js'
import { currentPeriod, currentQuarter } from '../utils/reporting-period.js'
import express from 'express'
import { z } from 'zod'
import { pool, withTransaction } from '../config/db.js'
import { authOptional, loadAssignment, requireAuth, requireAssignment, registerScopeParameters } from '../middleware/auth.js'
import { ApiError, asyncHandler } from '../middleware/errors.js'
import { pagination, listMeta } from '../utils/pagination.js'
import { setRevision, requireIfMatch } from '../utils/etag.js'
import { requireIdempotency, completeIdempotent, guardIdempotency } from '../middleware/idempotency.js'

export const clerkRouter=express.Router()
clerkRouter.use(authOptional,requireAuth,loadAssignment,requireAssignment)
registerScopeParameters(clerkRouter)
clerkRouter.use(pastorResourceGuard(['clerk']))

function figuresSchema(){return z.object({openingMembers:z.number().int().nonnegative(),registeredMembers:z.number().int().nonnegative(),activeMembers:z.number().int().nonnegative(),inactiveMembers:z.number().int().nonnegative(),baptisms:z.number().int().nonnegative(),transfersIn:z.number().int().nonnegative(),transfersOut:z.number().int().nonnegative(),attendanceSessions:z.number().int().nonnegative(),attendanceTotal:z.number().int().nonnegative()}).refine(v=>v.activeMembers+v.inactiveMembers===v.registeredMembers).refine(v=>v.attendanceSessions!==0||v.attendanceTotal===0)}

clerkRouter.get('/clerk-reports',asyncHandler(async(req,res)=>{
  const role=req.assignment?.role
  if(!['local-church-clerk','district-clerk','district-pastor'].includes(role)) throw new ApiError(403,'FORBIDDEN','No clerk-report scope.')
  const {page,pageSize,offset}=pagination(req);const params=[];const filters=[]
  if(pastorDistrict(req)){params.push(pastorDistrict(req));filters.push(`church_id IN (SELECT id FROM congregations WHERE district_id=$${params.length})`)}
  if(role==='local-church-clerk'){params.push(req.assignment.church_id);filters.push(`church_id=$${params.length}`)}
  if(role==='district-pastor'||role==='district-clerk'){filters.push(`status<> 'Draft'`)}
  if(req.query.churchId){params.push(req.query.churchId);filters.push(`church_id=$${params.length}`)}
  if(req.query.quarter){params.push(req.query.quarter);filters.push(`quarter=$${params.length}`)}
  if(req.query.status){params.push(req.query.status);filters.push(`status=$${params.length}`)}
  const where=filters.length?`WHERE ${filters.join(' AND ')}`:''
  const count=await pool.query(`SELECT count(*) FROM clerk_reports ${where}`,params)
  const result=await pool.query(`SELECT * FROM clerk_reports ${where} ORDER BY quarter DESC,church_id LIMIT $${params.length+1} OFFSET $${params.length+2}`,[...params,pageSize,offset])
  const data=result.rows.map(row=>role==='district-clerk'||role==='district-pastor'?{...row,figures:row.submitted_snapshot?.figures||row.figures,narrative:row.submitted_snapshot?.narrative||row.narrative}:row)
  res.json({data,meta:listMeta(req,Number(count.rows[0].count),{quarter:req.query.quarter||null})})
}))

clerkRouter.post('/clerk-reports',requireIdempotency,asyncHandler(async(req,res)=>{
  if(req.assignment?.role!=='local-church-clerk') throw new ApiError(403,'FORBIDDEN','Only a local church clerk can create a report.')
  const body=z.object({churchId:z.string(),quarter:z.string(),figures:figuresSchema(),narrative:z.string().optional()}).parse(req.body)
  if(body.churchId!==req.assignment.church_id) throw new ApiError(403,'FORBIDDEN','Congregation is outside the active assignment.')
  const existing=await pool.query('SELECT id FROM clerk_reports WHERE church_id=$1 AND quarter=$2',[body.churchId,body.quarter])
  if(existing.rowCount) throw new ApiError(409,'CONFLICT','A report already exists for this congregation and quarter.')
  const id=`clerk-${body.churchId}-${body.quarter.toLowerCase()}`
  const result=await withTransaction(async client=>{
    await guardIdempotency(client,req)
    const row=await client.query(`INSERT INTO clerk_reports (id,church_id,quarter,status,figures,narrative) VALUES ($1,$2,$3,'Draft',$4::jsonb,$5) RETURNING *`,[id,body.churchId,body.quarter,JSON.stringify(body.figures),body.narrative||null])
    await client.query(`INSERT INTO clerk_report_history (report_id,action,actor_id,note) VALUES ($1,'Draft prepared',$2,'')`,[id,req.auth.officerId])
    await completeIdempotent(client,req.auth.officerId,'clerk-report-create',req.idempotencyKey,'clerk-report',id,201)
    return row.rows[0]
  })
  setRevision(res,result.revision)
  res.status(201).set('Location',`/api/v1/clerk-reports/${result.id}`).json({data:result})
}))

clerkRouter.get('/clerk-reports/:reportId',asyncHandler(async(req,res)=>{
  const role=req.assignment?.role
  const result=await pool.query('SELECT * FROM clerk_reports WHERE id=$1',[req.params.reportId])
  if(!result.rowCount) throw new ApiError(404,'NOT_FOUND','Clerk report not found.')
  const row=result.rows[0]
  if(role==='local-church-clerk'&&row.church_id!==req.assignment.church_id) throw new ApiError(403,'FORBIDDEN','Report is outside the active congregation.')
  if(!['local-church-clerk','district-clerk','district-pastor'].includes(role)) throw new ApiError(403,'FORBIDDEN','No clerk-report scope.')
  if(role==='district-clerk'||role==='district-pastor') {
    if(row.status==='Draft') throw new ApiError(404,'NOT_FOUND','Report has not been submitted.')
    row.figures=row.submitted_snapshot?.figures||row.figures;row.narrative=row.submitted_snapshot?.narrative||row.narrative
  }
  setRevision(res,row.revision)
  res.json({data:row})
}))

clerkRouter.patch('/clerk-reports/:reportId',asyncHandler(async(req,res)=>{
  if(req.assignment?.role!=='local-church-clerk') throw new ApiError(403,'FORBIDDEN','Only a local clerk can edit a clerk report.')
  const body=z.object({figures:figuresSchema(),narrative:z.string(),responseNote:z.string().optional()}).parse(req.body)
  const row=await pool.query('SELECT * FROM clerk_reports WHERE id=$1',[req.params.reportId])
  if(!row.rowCount) throw new ApiError(404,'NOT_FOUND','Clerk report not found.')
  if(row.rows[0].church_id!==req.assignment.church_id) throw new ApiError(403,'FORBIDDEN','Report is outside the active congregation.')
  if(!['Draft','Correction requested'].includes(row.rows[0].status)) throw new ApiError(409,'CONFLICT','Only drafts and correction-requested reports can be edited.')
  if (!req.get('If-Match')) throw new ApiError(412,'STALE_REVISION','If-Match revision is required.')
  requireIfMatch(req,row.rows[0].revision)
  const updated=await pool.query(`UPDATE clerk_reports SET figures=$1::jsonb,narrative=$2,response_note=$3,revision=revision+1,updated_at=NOW() WHERE id=$4 RETURNING *`,[JSON.stringify(body.figures),body.narrative,body.responseNote||null,req.params.reportId])
  await pool.query(`INSERT INTO clerk_report_history (report_id,action,actor_id,note) VALUES ($1,'Draft saved',$2,'')`,[req.params.reportId,req.auth.officerId])
  setRevision(res,updated.rows[0].revision)
  res.json({data:updated.rows[0]})
}))

clerkRouter.post('/clerk-reports/:reportId/submit',requireIdempotency,asyncHandler(async(req,res)=>{
  if(req.assignment?.role!=='local-church-clerk') throw new ApiError(403,'FORBIDDEN','Only a local clerk can submit.')
  const body=z.object({responseNote:z.string().optional()}).parse(req.body||{})
  await withTransaction(async client=>{
    await guardIdempotency(client,req)
    const result=await client.query('SELECT * FROM clerk_reports WHERE id=$1 FOR UPDATE',[req.params.reportId])
    if(!result.rowCount) throw new ApiError(404,'NOT_FOUND','Clerk report not found.')
    const row=result.rows[0];if(row.church_id!==req.assignment.church_id) throw new ApiError(403,'FORBIDDEN','Report is outside the active congregation.')
    if(!['Draft','Correction requested'].includes(row.status)) throw new ApiError(409,'CONFLICT','Only drafts and correction-requested reports can be submitted.')
    if(!row.narrative?.trim()) throw new ApiError(422,'VALIDATION_ERROR','Narrative is required before submission.')
    if(row.status==='Correction requested'&&!body.responseNote?.trim()) throw new ApiError(422,'VALIDATION_ERROR','A correction response is required.')
    const status=row.status==='Correction requested'?'Resubmitted':'Submitted'
    const snapshot={figures:row.figures,narrative:row.narrative,responseNote:body.responseNote||row.response_note||''}
    await client.query(`UPDATE clerk_reports SET status=$1,submitted_snapshot=$2::jsonb,response_note=$3,submission_count=submission_count+1,revision=revision+1,updated_at=NOW() WHERE id=$4`,[status,JSON.stringify(snapshot),body.responseNote||row.response_note||'',req.params.reportId])
    await client.query(`INSERT INTO clerk_report_history (report_id,action,actor_id,note,figures) VALUES ($1,$2,$3,$4,$5::jsonb)`,[req.params.reportId,status==='Resubmitted'?'Quarterly report resubmitted':'Quarterly report submitted',req.auth.officerId,body.responseNote||'',JSON.stringify(row.figures)])
    await notifyReport(client,req,{kind:'clerk',report:row,submitted:true,status})
    await completeIdempotent(client,req.auth.officerId,'clerk-report-submit',req.idempotencyKey,'clerk-report',req.params.reportId,200)
  })
  const updated=await pool.query('SELECT * FROM clerk_reports WHERE id=$1',[req.params.reportId])
  setRevision(res,updated.rows[0].revision)
  res.json({data:updated.rows[0]})
}))

clerkRouter.post('/clerk-reports/:reportId/review',requireIdempotency,asyncHandler(async(req,res)=>{
  if(req.assignment?.role!=='district-clerk') throw new ApiError(403,'FORBIDDEN','Only a District Clerk can review this report.')
  const body=z.object({outcome:z.enum(['correction','received']),note:z.string().optional()}).parse(req.body)
  if(body.outcome==='correction'&&!body.note?.trim()) throw new ApiError(422,'VALIDATION_ERROR','A correction note is required.',{note:'Required when requesting correction.'})
  await withTransaction(async client=>{
    await guardIdempotency(client,req)
    const result=await client.query('SELECT * FROM clerk_reports WHERE id=$1 FOR UPDATE',[req.params.reportId])
    if(!result.rowCount) throw new ApiError(404,'NOT_FOUND','Clerk report not found.')
    const row=result.rows[0];if(!['Submitted','Resubmitted'].includes(row.status)) throw new ApiError(409,'CONFLICT','Only submitted or resubmitted reports can be reviewed.')
    const status=body.outcome==='correction'?'Correction requested':'Received'
    await client.query(`UPDATE clerk_reports SET status=$1,correction_note=$2,response_note='',revision=revision+1,updated_at=NOW() WHERE id=$3`,[status,body.outcome==='correction'?body.note.trim():row.correction_note||'',req.params.reportId])
    await client.query(`INSERT INTO clerk_report_history (report_id,action,actor_id,note) VALUES ($1,$2,$3,$4)`,[req.params.reportId,body.outcome==='correction'?'Correction requested':'Report received',req.auth.officerId,body.note||''])
    await notifyReport(client,req,{kind:'clerk',report:row,status})
    await completeIdempotent(client,req.auth.officerId,'clerk-report-review',req.idempotencyKey,'clerk-report',req.params.reportId,200)
  })
  const updated=await pool.query('SELECT * FROM clerk_reports WHERE id=$1',[req.params.reportId])
  res.json({data:updated.rows[0]})
}))

clerkRouter.get('/clerk-reports/:reportId/history',asyncHandler(async(req,res)=>{
  const report=await pool.query('SELECT * FROM clerk_reports WHERE id=$1',[req.params.reportId])
  if(!report.rowCount) throw new ApiError(404,'NOT_FOUND','Clerk report not found.')
  if(req.assignment?.role==='local-church-clerk'&&report.rows[0].church_id!==req.assignment.church_id) throw new ApiError(403,'FORBIDDEN','Report is outside the active congregation.')
  const result=await pool.query(`SELECT h.*,o.name actor_name FROM clerk_report_history h LEFT JOIN officers o ON o.id=h.actor_id WHERE h.report_id=$1 ORDER BY h.created_at`,[req.params.reportId])
  const district=['district-clerk','district-pastor'].includes(req.assignment?.role)
  res.json({data:district?result.rows.filter(row=>row.action!=='Draft saved'):result.rows})
}))

clerkRouter.get('/districts/:districtId/clerk-inbox', asyncHandler(async (req, res) => {
  if (req.assignment?.role !== 'district-clerk') throw new ApiError(403, 'FORBIDDEN', 'District Clerk scope required.')
  const { page, pageSize, offset } = pagination(req)
  const params = [`${req.params.districtId}`]
  let where = `church_id IN (SELECT id FROM congregations WHERE district_id=$1) AND status<> 'Draft'`
  if (req.query.quarter) { params.push(req.query.quarter); where += ` AND quarter=$${params.length}` }
  if (req.query.churchId) { params.push(req.query.churchId); where += ` AND church_id=$${params.length}` }
  if (req.query.status) { params.push(req.query.status); where += ` AND status=$${params.length}` }
  const count = await pool.query(`SELECT count(*) FROM clerk_reports WHERE ${where}`, params)
  const result = await pool.query(`SELECT * FROM clerk_reports WHERE ${where} ORDER BY updated_at DESC LIMIT $${params.length+1} OFFSET $${params.length+2}`, [...params,pageSize,offset])
  const data = result.rows.map(row => ({ ...row, figures: row.submitted_snapshot?.figures || row.figures, narrative: row.submitted_snapshot?.narrative || row.narrative }))
  res.json({ data, meta: listMeta(req, Number(count.rows[0].count), { districtId:req.params.districtId, quarter:req.query.quarter||null }) })
}))

clerkRouter.get('/districts/:districtId/clerk-compilation', asyncHandler(async (req, res) => {
  if (req.assignment?.role !== 'district-clerk') throw new ApiError(403, 'FORBIDDEN', 'District Clerk scope required.')
  const quarter = req.query.quarter
  if (!quarter) throw new ApiError(400, 'VALIDATION_ERROR', 'quarter is required.')
  const churches = await pool.query("SELECT id,name FROM congregations WHERE district_id=$1 AND status='Active'", [req.params.districtId])
  const rows = []
  const totals = { openingMembers:0,registeredMembers:0,activeMembers:0,inactiveMembers:0,baptisms:0,transfersIn:0,transfersOut:0,attendanceSessions:0,attendanceTotal:0 }
  for (const church of churches.rows) {
    const report = await pool.query("SELECT * FROM clerk_reports WHERE church_id=$1 AND quarter=$2 AND status='Received'", [church.id,quarter])
    const included = report.rowCount > 0
    const figures = included ? report.rows[0].submitted_snapshot?.figures || report.rows[0].figures : null
    if (figures) for (const key of Object.keys(totals)) totals[key] += Number(figures[key] || 0)
    rows.push({ churchId: church.id, churchName: church.name, status: included ? 'Received' : 'Not received', included, figures })
  }
  const average = totals.attendanceSessions ? Math.round(totals.attendanceTotal / totals.attendanceSessions * 10) / 10 : 0
  res.json({ data: { totals, average, rows, coverage: `${rows.filter(row=>row.included).length}/${rows.length}`, source:'submittedSnapshot', calculation:'district average uses summed attendance divided by summed sessions', period:{quarter} } })
}))

clerkRouter.get('/congregations/:churchId/clerk-figures', asyncHandler(async (req, res) => {
  const role=req.assignment?.role
  if(!['local-church-clerk','district-clerk','district-pastor'].includes(role)) throw new ApiError(403,'FORBIDDEN','No clerk figure scope.')
  if(role==='local-church-clerk'&&req.assignment.church_id!==req.params.churchId) throw new ApiError(403,'FORBIDDEN','Congregation is outside the active assignment.')
  const quarter=req.query.quarter||currentQuarter()
  const q=await pool.query('SELECT starts_on,ends_on FROM reporting_quarters WHERE id=$1',[quarter])
  if(!q.rowCount) throw new ApiError(422,'VALIDATION_ERROR','Invalid quarter.')
  const members=await pool.query("SELECT count(*) total,count(*) FILTER (WHERE status='Active') active,count(*) FILTER (WHERE status='Inactive') inactive FROM members WHERE registration_state<>$$Draft$$ AND archived_at IS NULL AND church_id=$1 AND (joined_on IS NULL OR joined_on<= $2)",[req.params.churchId,q.rows[0].ends_on])
  const opening=await pool.query('SELECT count(*) FROM members WHERE registration_state<>$$Draft$$ AND archived_at IS NULL AND church_id=$1 AND joined_on IS NOT NULL AND joined_on< $2',[req.params.churchId,q.rows[0].starts_on])
  const baptisms=await pool.query('SELECT count(*) FROM baptisms WHERE church_id=$1 AND date BETWEEN $2 AND $3',[req.params.churchId,q.rows[0].starts_on,q.rows[0].ends_on])
  const attendance=await pool.query('SELECT count(*) sessions,coalesce(sum(adults+children+visitors),0) total FROM attendance_records WHERE church_id=$1 AND date BETWEEN $2 AND $3',[req.params.churchId,q.rows[0].starts_on,q.rows[0].ends_on])
  const transfers=await pool.query("SELECT count(*) FILTER (WHERE to_church_id=$1) incoming,count(*) FILTER (WHERE from_church_id=$1) outgoing FROM membership_transfers WHERE status<> 'Withdrawn' AND date BETWEEN $2 AND $3",[req.params.churchId,q.rows[0].starts_on,q.rows[0].ends_on])
  const row=members.rows[0]
  const figures={openingMembers:Number(opening.rows[0].count),registeredMembers:Number(row.total),activeMembers:Number(row.active),inactiveMembers:Number(row.inactive),baptisms:Number(baptisms.rows[0].count),transfersIn:Number(transfers.rows[0].incoming),transfersOut:Number(transfers.rows[0].outgoing),attendanceSessions:Number(attendance.rows[0].sessions),attendanceTotal:Number(attendance.rows[0].total)}
  res.json({data:figures,meta:{source:'live',churchId:req.params.churchId,quarter}})
}))
