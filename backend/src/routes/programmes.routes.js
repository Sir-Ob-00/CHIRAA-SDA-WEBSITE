import { notifyReport } from '../utils/notifications.js'
import { pastorDistrict,pastorResourceGuard } from '../utils/pastor-scope.js'
import { currentPeriod, currentQuarter } from '../utils/reporting-period.js'
import express from 'express'
import { z } from 'zod'
import { pool,withTransaction } from '../config/db.js'
import { authOptional,loadAssignment,requireAuth, requireAssignment, registerScopeParameters } from '../middleware/auth.js'
import { ApiError,asyncHandler } from '../middleware/errors.js'
import { setRevision,requireIfMatch } from '../utils/etag.js'
import { requireIdempotency,completeIdempotent,guardIdempotency } from '../middleware/idempotency.js'

export const programmesRouter=express.Router()
programmesRouter.use(authOptional,requireAuth,loadAssignment,requireAssignment)
registerScopeParameters(programmesRouter)
programmesRouter.use(pastorResourceGuard(['programme','programmeReport']))

programmesRouter.get('/programmes',asyncHandler(async(req,res)=>{
  const params=[];const filters=[];const role=req.assignment?.role
  if(pastorDistrict(req)){params.push(pastorDistrict(req));filters.push(`district_id=$${params.length}`)}
  if(req.query.districtId){params.push(req.query.districtId);filters.push(`district_id=$${params.length}`)}
  if(req.query.churchId){params.push(req.query.churchId);filters.push(`church_id=$${params.length}`)}
  if(req.query.departmentId){params.push(req.query.departmentId);filters.push(`department_id=$${params.length}`)}
  if(req.query.periodId){params.push(req.query.periodId.slice(0,7));filters.push(`to_char(date,$$YYYY-MM$$)=$${params.length}`)}
  if(req.query.status){params.push(req.query.status);filters.push(`status=$${params.length}`)}
  if(req.query.scope){params.push(req.query.scope);filters.push(`scope=$${params.length}`)}
  if(req.query.search){params.push(`%${req.query.search}%`);filters.push(`title ILIKE $${params.length}`)}
  if(req.assignment?.church_id&&['local-church-clerk','local-treasurer','local-department-leader'].includes(role)){params.push(req.assignment.church_id);filters.push(`church_id=$${params.length}`)}
  if(req.assignment?.department_id&&role.includes('department-leader')){params.push(req.assignment.department_id);filters.push(`department_id=$${params.length}`)}
  const where=filters.length?`WHERE ${filters.join(' AND ')}`:''
  const result=await pool.query(`SELECT * FROM programmes ${where} ORDER BY date DESC`,params)
  res.json({data:result.rows,meta:{periodId:req.query.periodId||null,scope:role}})
}))

const programmeSchema=z.object({scope:z.enum(['district','congregation']),districtId:z.string().optional(),churchId:z.string().nullable().optional(),departmentId:z.string(),title:z.string().min(1),date:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),status:z.enum(['Planned','Completed']),description:z.string().optional(),expectedAttendance:z.number().int().nonnegative()})
function canWriteProgramme(req,body){
  const role=req.assignment?.role
  if(!['system-admin','district-clerk','local-church-clerk','district-department-leader','local-department-leader'].includes(role)) throw new ApiError(403,'FORBIDDEN','This assignment cannot manage programmes.')
  if(role==='local-church-clerk'&&body.churchId!==req.assignment.church_id) throw new ApiError(403,'FORBIDDEN','Congregation is outside the active assignment.')
  if(role==='local-department-leader'&&(body.churchId!==req.assignment.church_id||body.departmentId!==req.assignment.department_id)) throw new ApiError(403,'FORBIDDEN','Programme is outside the active department assignment.')
  if(role==='district-department-leader'&&(body.scope!=='district'||body.departmentId!==req.assignment.department_id)) throw new ApiError(403,'FORBIDDEN','District department leaders can only manage district programmes in their department.')
}
programmesRouter.post('/programmes',asyncHandler(async(req,res)=>{
  const body=programmeSchema.parse(req.body);canWriteProgramme(req,body)
  const id=req.body.id||`p-${Date.now()}`
  const result=await pool.query(`INSERT INTO programmes (id,scope,district_id,church_id,department_id,title,date,status,description,expected_attendance) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,[id,body.scope,body.districtId||'chiraa',body.scope==='congregation'?body.churchId:null,body.departmentId,body.title,body.date,body.status,body.description||null,body.expectedAttendance])
  res.status(201).set('Location',`/api/v1/programmes/${id}`).json({data:result.rows[0]})
}))

programmesRouter.get('/programmes/:programmeId',asyncHandler(async(req,res)=>{
  const result=await pool.query('SELECT * FROM programmes WHERE id=$1',[req.params.programmeId])
  if(!result.rowCount) throw new ApiError(404,'NOT_FOUND','Programme not found.')
  const row=result.rows[0]
  if(req.assignment.church_id && row.church_id!==req.assignment.church_id) throw new ApiError(403,'FORBIDDEN','Programme is outside your congregation.')
  if(req.assignment.department_id && row.department_id!==req.assignment.department_id) throw new ApiError(403,'FORBIDDEN','Programme is outside your department.')
  setRevision(res,row.revision)
  res.json({data:row})
}))

programmesRouter.patch('/programmes/:programmeId',asyncHandler(async(req,res)=>{
  const body=programmeSchema.partial().parse(req.body)
  const current=await pool.query('SELECT * FROM programmes WHERE id=$1',[req.params.programmeId])
  if(!current.rowCount) throw new ApiError(404,'NOT_FOUND','Programme not found.')
  canWriteProgramme(req,{scope:current.rows[0].scope,churchId:current.rows[0].church_id,departmentId:current.rows[0].department_id})
  canWriteProgramme(req,{scope:body.scope||current.rows[0].scope,churchId:body.churchId??current.rows[0].church_id,departmentId:body.departmentId||current.rows[0].department_id})
  requireIfMatch(req,current.rows[0].revision)
  const row=current.rows[0]
  const next={scope:body.scope||row.scope,district_id:body.districtId||row.district_id,church_id:body.churchId??row.church_id,department_id:body.departmentId||row.department_id,title:body.title||row.title,date:body.date||row.date,status:body.status||row.status,description:body.description||row.description,expected_attendance:body.expectedAttendance??row.expected_attendance}
  const result=await pool.query(`UPDATE programmes SET scope=$1,district_id=$2,church_id=$3,department_id=$4,title=$5,date=$6,status=$7,description=$8,expected_attendance=$9,revision=revision+1 WHERE id=$10 RETURNING *`,[next.scope,next.district_id,next.church_id,next.department_id,next.title,next.date,next.status,next.description,next.expected_attendance,req.params.programmeId])
  setRevision(res,result.rows[0].revision)
  res.json({data:result.rows[0]})
}))

programmesRouter.get('/programme-reports',asyncHandler(async(req,res)=>{
  const role=req.assignment?.role;const params=[];const filters=[]
  if(!['system-admin','district-pastor','district-clerk','local-church-clerk','district-department-leader','local-department-leader'].includes(role)) throw new ApiError(403,'FORBIDDEN','No programme report scope.')
  if(['district-pastor','district-clerk'].includes(role)) filters.push("status<> 'Draft'")
  if(pastorDistrict(req)){params.push(pastorDistrict(req));filters.push(`programme_id IN (SELECT id FROM programmes WHERE district_id=$${params.length})`)}
  if(req.query.churchId){params.push(req.query.churchId);filters.push(`church_id=$${params.length}`)}
  if(req.query.departmentId){params.push(req.query.departmentId);filters.push(`department_id=$${params.length}`)}
  if(req.query.periodId){params.push(req.query.periodId);filters.push(`month=$${params.length}`)}
  if(req.query.status){params.push(req.query.status);filters.push(`status=$${params.length}`)}
  if(['local-church-clerk','local-department-leader'].includes(role)){params.push(req.assignment.church_id);filters.push(`church_id=$${params.length}`)}
  if(role==='local-department-leader'){params.push(req.assignment.department_id);filters.push(`department_id=$${params.length}`)}
  if(role==='district-department-leader'){params.push(req.assignment.department_id);filters.push(`department_id=$${params.length}`);filters.push(`status<> 'Draft'`)}
  const where=filters.length?`WHERE ${filters.join(' AND ')}`:''
  const result=await pool.query(`SELECT * FROM programme_reports ${where} ORDER BY month DESC,church_id`,params)
  res.json({data:result.rows})
}))


function reportScope(req, row, write = false) {
  const role = req.assignment.role;
  const writers = ['local-church-clerk', 'local-department-leader', 'district-department-leader'];
  if (write && !writers.includes(role)) throw new ApiError(403, 'FORBIDDEN', 'This assignment cannot edit or submit programme reports.');
  if (!write && ![...writers, 'system-admin', 'district-pastor', 'district-clerk'].includes(role)) throw new ApiError(403, 'FORBIDDEN', 'No programme report scope.');
  if (req.assignment.church_id && row.church_id !== req.assignment.church_id) throw new ApiError(403, 'FORBIDDEN', 'Report is outside your congregation.');
  if (req.assignment.department_id && row.department_id !== req.assignment.department_id) throw new ApiError(403, 'FORBIDDEN', 'Report is outside your department.');
  if (write && role === 'district-department-leader' && row.church_id) throw new ApiError(403, 'FORBIDDEN', 'Only district programme reports can be edited by this assignment.');
  if (!write && ['district-pastor', 'district-clerk'].includes(role) && row.status === 'Draft') throw new ApiError(403, 'FORBIDDEN', 'Draft reports are private.');
}
const reportSchema=z.object({programmeId:z.string(),month:z.string().regex(/^\d{4}-\d{2}$/),attendance:z.number().int().nonnegative(),summary:z.string(),outcomes:z.string(),challenges:z.string().optional(),nextSteps:z.string()})
programmesRouter.post('/programme-reports',requireIdempotency,asyncHandler(async(req,res)=>{
  const role=req.assignment?.role
  if(!['local-church-clerk','local-department-leader','district-department-leader'].includes(role)) throw new ApiError(403,'FORBIDDEN','This assignment cannot create programme reports.')
  const body=reportSchema.parse(req.body)
  const programme=await pool.query('SELECT * FROM programmes WHERE id=$1',[body.programmeId])
  if(!programme.rowCount) throw new ApiError(404,'NOT_FOUND','Programme not found.')
  const p=programme.rows[0]
  if(role==='local-church-clerk'&&p.church_id!==req.assignment.church_id) throw new ApiError(403,'FORBIDDEN','Programme is outside your congregation.')
  if(role==='local-department-leader'&&(p.church_id!==req.assignment.church_id||p.department_id!==req.assignment.department_id)) throw new ApiError(403,'FORBIDDEN','Programme is outside the active local department.')
  if(role==='district-department-leader'&&(p.scope!=='district'||p.department_id!==req.assignment.department_id)) throw new ApiError(403,'FORBIDDEN','District department leader scope required.')
  const duplicate=await pool.query('SELECT id FROM programme_reports WHERE programme_id=$1',[body.programmeId])
  if(duplicate.rowCount) throw new ApiError(409,'CONFLICT','That programme already has a report.')
  const id=body.programmeId
  const result=await withTransaction(async client=>{
    await guardIdempotency(client,req)
    const row=await client.query(`INSERT INTO programme_reports (id,programme_id,church_id,department_id,month,attendance,summary,outcomes,challenges,next_steps,status) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'Draft') RETURNING *`,[id,p.id,p.church_id,p.department_id,body.month,body.attendance,body.summary,body.outcomes,body.challenges||null,body.nextSteps])
    await client.query(`INSERT INTO programme_report_history (report_id,action,actor_id,note) VALUES ($1,'Draft created',$2,'')`,[id,req.auth.officerId])
    await completeIdempotent(client,req.auth.officerId,'programme-report-create',req.idempotencyKey,'programme-report',id,201)
    return row.rows[0]
  })
  res.status(201).set('Location',`/api/v1/programme-reports/${id}`).json({data:result})
}))

programmesRouter.get('/programme-reports/:reportId',asyncHandler(async(req,res)=>{
  const result=await pool.query('SELECT * FROM programme_reports WHERE id=$1',[req.params.reportId])
  if(!result.rowCount) throw new ApiError(404,'NOT_FOUND','Programme report not found.')
  const row=result.rows[0]
  reportScope(req,row)
  if(req.assignment.church_id && row.church_id!==req.assignment.church_id) throw new ApiError(403,'FORBIDDEN','Programme is outside your congregation.')
  if(req.assignment.department_id && row.department_id!==req.assignment.department_id) throw new ApiError(403,'FORBIDDEN','Programme is outside your department.')
  setRevision(res,row.revision)
  res.json({data:row})
}))

programmesRouter.patch('/programme-reports/:reportId',asyncHandler(async(req,res)=>{
  const body=reportSchema.partial().parse(req.body)
  const current=await pool.query('SELECT * FROM programme_reports WHERE id=$1',[req.params.reportId])
  if(!current.rowCount) throw new ApiError(404,'NOT_FOUND','Programme report not found.')
  reportScope(req,current.rows[0],true)
  if(!['Draft','Returned'].includes(current.rows[0].status)) throw new ApiError(409,'CONFLICT','Only drafts and returned reports can be edited.')
  requireIfMatch(req,current.rows[0].revision)
  const row=current.rows[0]
  const result=await pool.query(`UPDATE programme_reports SET month=$1,attendance=$2,summary=$3,outcomes=$4,challenges=$5,next_steps=$6,revision=revision+1,updated_at=NOW() WHERE id=$7 RETURNING *`,[body.month||row.month,body.attendance??row.attendance,body.summary||row.summary,body.outcomes||row.outcomes,body.challenges||row.challenges,body.nextSteps||row.next_steps,req.params.reportId])
  res.json({data:result.rows[0]})
}))

programmesRouter.post('/programme-reports/:reportId/submit',requireIdempotency,asyncHandler(async(req,res)=>{
  await withTransaction(async client=>{
    await guardIdempotency(client,req)
    const report=await client.query('SELECT * FROM programme_reports WHERE id=$1 FOR UPDATE',[req.params.reportId])
    if(!report.rowCount) throw new ApiError(404,'NOT_FOUND','Programme report not found.')
    reportScope(req,report.rows[0],true)
    if(!['Draft','Returned'].includes(report.rows[0].status)) throw new ApiError(409,'CONFLICT','Only drafts and returned reports can be submitted.')
    const programme=await client.query('SELECT * FROM programmes WHERE id=$1',[report.rows[0].programme_id])
    if(programme.rows[0].status!=='Completed') throw new ApiError(409,'CONFLICT','The programme must be completed before submission.')
    if(!report.rows[0].summary?.trim()||!report.rows[0].outcomes?.trim()||!report.rows[0].next_steps?.trim()) throw new ApiError(422,'VALIDATION_ERROR','Summary, outcomes and next steps are required.')
    await client.query(`UPDATE programme_reports SET status='Submitted',revision=revision+1,updated_at=NOW() WHERE id=$1`,[req.params.reportId])
    await client.query(`INSERT INTO programme_report_history (report_id,action,actor_id,note) VALUES ($1,'Submitted',$2,'')`,[req.params.reportId,req.auth.officerId])
    await notifyReport(client,req,{kind:'programme',report:{...report.rows[0],district_id:programme.rows[0].district_id},submitted:true})
    await completeIdempotent(client,req.auth.officerId,'programme-report-submit',req.idempotencyKey,'programme-report',req.params.reportId,200)
  })
  const result=await pool.query('SELECT * FROM programme_reports WHERE id=$1',[req.params.reportId])
  res.json({data:result.rows[0]})
}))

programmesRouter.post('/programme-reports/:reportId/review',requireIdempotency,asyncHandler(async(req,res)=>{
  const role=req.assignment?.role
  if(!['system-admin','district-pastor','district-clerk','district-department-leader'].includes(role)) throw new ApiError(403,'FORBIDDEN','This assignment cannot review programme reports.')
  const body=z.object({outcome:z.enum(['approve','return']),note:z.string().optional()}).parse(req.body)
  if(body.outcome==='return'&&!body.note?.trim()) throw new ApiError(422,'VALIDATION_ERROR','A review note is required.')
  await withTransaction(async client=>{
    await guardIdempotency(client,req)
    const report=await client.query('SELECT * FROM programme_reports WHERE id=$1 FOR UPDATE',[req.params.reportId])
    if(!report.rowCount) throw new ApiError(404,'NOT_FOUND','Programme report not found.')
    reportScope(req,report.rows[0])
    if(role==='district-department-leader' && !report.rows[0].church_id) throw new ApiError(403,'FORBIDDEN','You cannot review your own district report.')
    if(report.rows[0].status!=='Submitted') throw new ApiError(409,'CONFLICT','Only submitted reports can be reviewed.')
    const status=body.outcome==='approve'?'Approved':'Returned'
    await client.query(`UPDATE programme_reports SET status=$1,review_note=$2,revision=revision+1,updated_at=NOW() WHERE id=$3`,[status,body.note?.trim()||null,req.params.reportId])
    await client.query(`INSERT INTO programme_report_history (report_id,action,actor_id,note) VALUES ($1,$2,$3,$4)`,[req.params.reportId,status,req.auth.officerId,body.note?.trim()||''])
    await notifyReport(client,req,{kind:'programme',report:report.rows[0],status})
    await completeIdempotent(client,req.auth.officerId,'programme-report-review',req.idempotencyKey,'programme-report',req.params.reportId,200)
  })
  const result=await pool.query('SELECT * FROM programme_reports WHERE id=$1',[req.params.reportId])
  res.json({data:result.rows[0]})
}))

programmesRouter.get('/departments/:departmentId/overview',asyncHandler(async(req,res)=>{
  const role=req.assignment?.role
  if(!role.includes('department-leader')&&!['district-pastor','system-admin'].includes(role)) throw new ApiError(403,'FORBIDDEN','Department scope required.')
  const period=req.query.periodId
  const params=[req.params.departmentId]
  let churchFilter=''
  if(role==='local-department-leader'){params.push(req.assignment.church_id);churchFilter=` AND church_id=$${params.length}`}
  if(req.query.churchId){params.push(req.query.churchId);churchFilter+=` AND church_id=$${params.length}`}
  if(pastorDistrict(req)){params.push(pastorDistrict(req));churchFilter+=` AND district_id=$${params.length}`}
  const programmes=await pool.query(`SELECT count(*) total,count(*) FILTER (WHERE status='Completed') completed FROM programmes WHERE department_id=$1${churchFilter}`,[...params])
  const reportParams=[req.params.departmentId];let reportChurch=''
  if(role==='local-department-leader'){reportParams.push(req.assignment.church_id);reportChurch=` AND church_id=$${reportParams.length}`}
  if(req.query.churchId){reportParams.push(req.query.churchId);reportChurch+=` AND church_id=$${reportParams.length}`}
  if(pastorDistrict(req)){reportParams.push(pastorDistrict(req));reportChurch+=` AND status<>'Draft' AND programme_id IN (SELECT id FROM programmes WHERE district_id=$${reportParams.length})`}
  reportParams.push(period||currentPeriod())
  const reports=await pool.query(`SELECT count(*) total,count(*) FILTER (WHERE status='Submitted') submitted,count(*) FILTER (WHERE status='Returned') returned,count(*) FILTER (WHERE status='Approved') approved FROM programme_reports WHERE department_id=$1${reportChurch} AND month=$${reportParams.length}`,reportParams)
  res.json({data:{departmentId:req.params.departmentId,periodId:period||null,programmes:programmes.rows[0],reports:reports.rows[0]}})
}))

programmesRouter.get('/departments/:departmentId/report-inbox',asyncHandler(async(req,res)=>{
  if(req.assignment?.role!=='district-department-leader'||req.assignment.department_id!==req.params.departmentId) throw new ApiError(403,'FORBIDDEN','District department assignment required.')
  const params=[req.params.departmentId];const filters=[`department_id=$1`,`status<> 'Draft'`]
  if(req.query.churchId){params.push(req.query.churchId);filters.push(`church_id=$${params.length}`)}
  if(req.query.periodId){params.push(req.query.periodId);filters.push(`month=$${params.length}`)}
  if(req.query.status){params.push(req.query.status);filters.push(`status=$${params.length}`)}
  const result=await pool.query(`SELECT * FROM programme_reports WHERE ${filters.join(' AND ')} ORDER BY month DESC,church_id`,params)
  res.json({data:result.rows})
}))

programmesRouter.get('/departments/:departmentId/attendance-summary',asyncHandler(async(req,res)=>{
  const role=req.assignment?.role
  if(!['district-department-leader','local-department-leader','district-pastor'].includes(role)) throw new ApiError(403,'FORBIDDEN','Department attendance scope required.')
  if(role==='district-department-leader'&&req.assignment.department_id!==req.params.departmentId) throw new ApiError(403,'FORBIDDEN','Department assignment required.')
  if(role==='local-department-leader'&&(req.assignment.department_id!==req.params.departmentId)) throw new ApiError(403,'FORBIDDEN','Department assignment required.')
  const period=req.query.periodId||currentPeriod()
  const params=[req.params.departmentId,period];let churchFilter=''
  if(pastorDistrict(req)){params.push(pastorDistrict(req));churchFilter+=` AND status<>'Draft' AND programme_id IN (SELECT id FROM programmes WHERE district_id=$${params.length})`}
  if(role==='local-department-leader'){params.push(req.assignment.church_id);churchFilter=` AND church_id=$${params.length}`}
  if(req.query.churchId){params.push(req.query.churchId);churchFilter+=` AND church_id=$${params.length}`}
  const result=await pool.query(`SELECT coalesce(sum(attendance),0) visits,count(*) reports FROM programme_reports WHERE department_id=$1 AND month=$2${churchFilter}`,params)
  res.json({data:{departmentId:req.params.departmentId,periodId:period,visits:Number(result.rows[0].visits),reports:Number(result.rows[0].reports),source:'submitted programme reports'}})
}))

programmesRouter.get('/programme-reports/:reportId/history',asyncHandler(async(req,res)=>{
  const report=await pool.query('SELECT * FROM programme_reports WHERE id=$1',[req.params.reportId])
  if(!report.rowCount) throw new ApiError(404,'NOT_FOUND','Programme report not found.')
  reportScope(req,report.rows[0])
  const result=await pool.query(`SELECT h.*,o.name actor_name FROM programme_report_history h LEFT JOIN officers o ON o.id=h.actor_id WHERE h.report_id=$1 ORDER BY h.created_at`,[req.params.reportId])
  res.json({data:result.rows})
}))
