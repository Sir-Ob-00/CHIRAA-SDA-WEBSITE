import { currentPeriod, currentQuarter } from '../utils/reporting-period.js'
import express from 'express'
import { pool } from '../config/db.js'
import { authOptional, loadAssignment, requireAuth, requireAssignment, registerScopeParameters } from '../middleware/auth.js'
import { ApiError, asyncHandler } from '../middleware/errors.js'

export const dashboardRouter=express.Router()
dashboardRouter.use(authOptional,requireAuth,loadAssignment,requireAssignment)
registerScopeParameters(dashboardRouter)

dashboardRouter.get('/dashboard/overview',asyncHandler(async(req,res)=>{
  const role=req.assignment?.role
  const periodId=req.query.periodId||req.query.periodId
  const quarter=req.query.quarter
  const cards={}
  if(role==='local-church-clerk'){
    const member=await pool.query("SELECT count(*) FROM members WHERE registration_state<>$$Draft$$ AND archived_at IS NULL AND church_id=$1",[req.assignment.church_id])
    cards.members=Number(member.rows[0].count)
  }
  if(role==='district-clerk'){
    const congregations=await pool.query('SELECT count(*) FROM congregations WHERE district_id=$1',[req.assignment.district_id])
    cards.congregations=Number(congregations.rows[0].count)
  }
  if(role==='local-treasurer'||role==='district-treasury'){
    const where=role==='local-treasurer'?`WHERE church_id=$1 AND to_char(date,$$YYYY-MM$$)=$2`:'WHERE to_char(date,$$YYYY-MM$$)=$1'
    const params=role==='local-treasurer'?[req.assignment.church_id,periodId||currentPeriod()]:[periodId||currentPeriod()]
    const result=await pool.query(`SELECT coalesce(sum(amount_minor) FILTER (WHERE kind='Receipt'),0) receipts,coalesce(sum(amount_minor) FILTER (WHERE kind='Expense'),0) expenses FROM treasury_entries ${where}`,params)
    cards.receiptsMinor=Number(result.rows[0].receipts);cards.expensesMinor=Number(result.rows[0].expenses)
  }
  const filters=[];const programmeParams=[];
  if(req.assignment.district_id){programmeParams.push(req.assignment.district_id);filters.push(`district_id=$${programmeParams.length}`)}
  if(req.assignment.church_id){programmeParams.push(req.assignment.church_id);filters.push(`church_id=$${programmeParams.length}`)}
  if(req.assignment.department_id){programmeParams.push(req.assignment.department_id);filters.push(`department_id=$${programmeParams.length}`)}
  const programmes=await pool.query(`SELECT count(*) FROM programmes${filters.length?' WHERE '+filters.join(' AND '):''}`,programmeParams)
  cards.programmes=Number(programmes.rows[0].count)
  res.json({data:{role,scope:req.assignment?.church_id||req.assignment?.department_id||'district',periodId:periodId||null,quarter:quarter||null,cards}})
}))

dashboardRouter.get('/districts/:districtId/reporting-status',asyncHandler(async(req,res)=>{
  if(req.assignment?.role!=='district-pastor') throw new ApiError(403,'FORBIDDEN','District Pastor scope required.')
  const churches=await pool.query("SELECT id,name FROM congregations WHERE district_id=$1",[req.params.districtId])
  const period=req.query.periodId
  const quarter=req.query.quarter
  const data=[]
  for(const church of churches.rows){
    const clerk=await pool.query('SELECT status FROM clerk_reports WHERE church_id=$1 AND quarter=$2',[church.id,quarter])
    const treasury=await pool.query('SELECT status FROM treasury_reports WHERE church_id=$1 AND period_id=$2',[church.id,period])
    data.push({churchId:church.id,churchName:church.name,clerkStatus:clerk.rowCount?clerk.rows[0].status:'Missing',treasuryStatus:treasury.rowCount?treasury.rows[0].status:'Missing'})
  }
  res.json({data,meta:{districtId:req.params.districtId,periodId:period||null,quarter:quarter||null}})
}))

dashboardRouter.get('/congregations/:churchId/summary',asyncHandler(async(req,res)=>{
  if(req.assignment?.church_id&&req.assignment.church_id!==req.params.churchId) throw new ApiError(403,'FORBIDDEN','Congregation is outside the active assignment.')
  const period=req.query.periodId
  const members=await pool.query('SELECT count(*) total,count(*) FILTER (WHERE status=$$Active$$) active FROM members WHERE registration_state<>$$Draft$$ AND archived_at IS NULL AND church_id=$1',[req.params.churchId])
  const attendance=await pool.query("SELECT coalesce(sum(adults+children+visitors),0) visits FROM attendance_records WHERE church_id=$1 AND to_char(date,$$YYYY-MM$$)=$2",[req.params.churchId,period||currentPeriod()])
  res.json({data:{membership:{registered:Number(members.rows[0].total),active:Number(members.rows[0].active),source:'live'},attendance:{visits:Number(attendance.rows[0].visits),source:'live'},periodId:period||null}})
}))

dashboardRouter.get('/calendar',asyncHandler(async(req,res)=>{
  const params=[];const filters=[]
  if(req.query.periodId){params.push(req.query.periodId);filters.push(`to_char(date,$$YYYY-MM$$)=$${params.length}`)}
  if(req.query.churchId){params.push(req.query.churchId);filters.push(`church_id=$${params.length}`)}
  if(req.query.departmentId){params.push(req.query.departmentId);filters.push(`department_id=$${params.length}`)}
  if(req.query.status){params.push(req.query.status);filters.push(`status=$${params.length}`)}
  if(req.query.scope){params.push(req.query.scope);filters.push(`scope=$${params.length}`)}
  if(req.assignment.church_id){params.push(req.assignment.church_id);filters.push(`church_id=$${params.length}`)}
  if(req.assignment.department_id){params.push(req.assignment.department_id);filters.push(`department_id=$${params.length}`)}
  const where=filters.length?`WHERE ${filters.join(' AND ')}`:''
  const result=await pool.query(`SELECT * FROM programmes ${where} ORDER BY date`,params)
  res.json({data:result.rows,meta:{timezone:'Africa/Accra'}})
}))

dashboardRouter.get('/notifications',asyncHandler(async(req,res)=>{
  const result=await pool.query('SELECT * FROM notifications WHERE officer_id=$1 ORDER BY created_at DESC',[req.auth.officerId])
  res.json({data:req.query.unread==='true'?result.rows.filter(row=>!row.read_at):result.rows})
}))

dashboardRouter.patch('/notifications/:notificationId',asyncHandler(async(req,res)=>{
  if(req.body?.read!==true) throw new ApiError(422,'VALIDATION_ERROR','read must be true.')
  const result=await pool.query("UPDATE notifications SET read_at=NOW() WHERE id=$1 AND officer_id=$2 AND read_at IS NULL RETURNING *",[req.params.notificationId,req.auth.officerId])
  if(!result.rowCount) throw new ApiError(404,'NOT_FOUND','Notification does not exist or is not visible.')
  res.json({data:result.rows[0]})
}))

dashboardRouter.post('/notifications/read-all',asyncHandler(async(req,res)=>{
  const params=[req.auth.officerId];let where='officer_id=$1 AND read_at IS NULL'
  if(req.body?.periodId){params.push(req.body.periodId);where+=` AND period_id=$${params.length}`}
  await pool.query(`UPDATE notifications SET read_at=NOW() WHERE ${where}`,params)
  res.status(204).send()
}))

dashboardRouter.get('/districts/:districtId/activity',asyncHandler(async(req,res)=>{
  if(req.assignment?.role!=='district-pastor') throw new ApiError(403,'FORBIDDEN','District Pastor scope required.')
  const limit=Math.min(100,Math.max(1,Number(req.query.limit||25)))
  const clerk=await pool.query("SELECT 'clerk-report' entity_type,id entity_id,status action,updated_at created_at,church_id FROM clerk_reports WHERE status<> 'Draft' AND church_id IN (SELECT id FROM congregations WHERE district_id=$1) ORDER BY updated_at DESC LIMIT $2",[req.params.districtId,limit])
  const treasury=await pool.query("SELECT 'treasury-report' entity_type,id entity_id,status action,updated_at created_at,church_id FROM treasury_reports WHERE status<> 'Draft' AND church_id IN (SELECT id FROM congregations WHERE district_id=$1) ORDER BY updated_at DESC LIMIT $2",[req.params.districtId,limit])
  const programme=await pool.query("SELECT 'programme-report' entity_type,id entity_id,status action,updated_at created_at,church_id FROM programme_reports WHERE status<> 'Draft' AND (church_id IS NULL OR church_id IN (SELECT id FROM congregations WHERE district_id=$1)) ORDER BY updated_at DESC LIMIT $2",[req.params.districtId,limit])
  const data=[...clerk.rows,...treasury.rows,...programme.rows].sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)).slice(0,limit)
  res.json({data,meta:{districtId:req.params.districtId,periodId:req.query.periodId||null,limit}})
}))

dashboardRouter.get('/districts/:districtId/pastor-reports',asyncHandler(async(req,res)=>{
  if(req.assignment?.role!=='district-pastor') throw new ApiError(403,'FORBIDDEN','District Pastor scope required.')
  const params=[req.params.districtId];let clerkWhere=`church_id IN (SELECT id FROM congregations WHERE district_id=$1) AND status<> 'Draft'`
  if(req.query.quarter){params.push(req.query.quarter);clerkWhere+=` AND quarter=$${params.length}`}
  if(req.query.churchId){params.push(req.query.churchId);clerkWhere+=` AND church_id=$${params.length}`}
  const clerk=await pool.query(`SELECT id,church_id,quarter,status,submitted_snapshot,submission_count FROM clerk_reports WHERE ${clerkWhere}`,params)
  const periodParams=[req.params.districtId];let treasuryWhere=`church_id IN (SELECT id FROM congregations WHERE district_id=$1) AND status<> 'Draft'`
  if(req.query.periodId){periodParams.push(req.query.periodId);treasuryWhere+=` AND period_id=$${periodParams.length}`}
  if(req.query.churchId){periodParams.push(req.query.churchId);treasuryWhere+=` AND church_id=$${periodParams.length}`}
  const treasury=await pool.query(`SELECT id,church_id,period_id,status,submitted_snapshot,submission_count FROM treasury_reports WHERE ${treasuryWhere}`,periodParams)
  res.json({data:{clerkReports:clerk.rows,treasuryReports:treasury.rows,calculation:'Submitted snapshots only; individual giving and member details omitted.'}})
}))
