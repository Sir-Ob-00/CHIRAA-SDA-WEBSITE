import { currentPeriod, currentQuarter } from '../utils/reporting-period.js'
import express from 'express'
import { z } from 'zod'
import { pool } from '../config/db.js'
import { authOptional, loadAssignment, requireAuth, requireRole, requireAssignment, registerScopeParameters } from '../middleware/auth.js'
import { ApiError, asyncHandler } from '../middleware/errors.js'
import { pagination, listMeta } from '../utils/pagination.js'
import { setRevision, requireIfMatch } from '../utils/etag.js'

export const membershipRouter = express.Router()
membershipRouter.use(authOptional, requireAuth, loadAssignment, requireAssignment)
registerScopeParameters(membershipRouter)

function ownChurch(req, churchId) {
  if (req.assignment?.role === 'local-church-clerk' && req.assignment.church_id !== churchId) throw new ApiError(403,'FORBIDDEN','Congregation is outside the active assignment.')
}

membershipRouter.get('/members', asyncHandler(async (req, res) => {
  if (!['system-admin','local-church-clerk'].includes(req.assignment?.role)) throw new ApiError(403,'FORBIDDEN','Members require an authorized membership scope.')
  const { page,pageSize,offset } = pagination(req)
  const params=[]; const filters=[]
  if (req.assignment.role === 'local-church-clerk') { params.push(req.assignment.church_id); filters.push(`church_id=$${params.length}`) }
  if (req.query.churchId) { ownChurch(req,req.query.churchId); params.push(req.query.churchId); filters.push(`church_id=$${params.length}`) }
  if (req.query.departmentId) { params.push(req.query.departmentId); filters.push(`department_id=$${params.length}`) }
  if (req.query.status) { params.push(req.query.status); filters.push(`status=$${params.length}`) }
  if (req.query.search) { params.push(`%${req.query.search}%`); filters.push(`name ILIKE $${params.length}`) }
  const where=filters.length?`WHERE ${filters.join(' AND ')}`:''
  const count=await pool.query(`SELECT count(*) FROM members ${where}`,params)
  const result=await pool.query(`SELECT * FROM members ${where} ORDER BY name LIMIT $${params.length+1} OFFSET $${params.length+2}`,[...params,pageSize,offset])
  res.json({data:result.rows,meta:listMeta(req,Number(count.rows[0].count),{churchId:req.query.churchId||req.assignment?.church_id||null})})
}))

membershipRouter.get('/members/:memberId', asyncHandler(async (req, res) => {
  if (!['system-admin','local-church-clerk'].includes(req.assignment?.role)) throw new ApiError(403,'FORBIDDEN','Member details are restricted.')
  const result=await pool.query('SELECT * FROM members WHERE id=$1',[req.params.memberId])
  if (!result.rowCount) throw new ApiError(404,'NOT_FOUND','Member not found.')
  if (req.assignment?.role==='local-church-clerk') ownChurch(req,result.rows[0].church_id)
  setRevision(res,result.rows[0].revision)
  res.json({data:result.rows[0]})
}))

const memberSchema=z.object({churchId:z.string(),departmentId:z.string(),name:z.string().min(1),email:z.string().email().optional().or(z.literal('')),status:z.enum(['Active','Inactive']),joinedOn:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),notes:z.string().optional()})
membershipRouter.post('/members', asyncHandler(async (req,res)=>{
  if (!['system-admin','local-church-clerk'].includes(req.assignment?.role)) throw new ApiError(403,'FORBIDDEN','Cannot create member records.')
  const body=memberSchema.parse(req.body); ownChurch(req,body.churchId)
  const result=await pool.query(`INSERT INTO members (church_id,department_id,name,email,status,joined_on,notes) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,[body.churchId,body.departmentId,body.name,body.email||null,body.status,body.joinedOn||null,body.notes||null])
  setRevision(res,result.rows[0].revision)
  res.status(201).set('Location',`/api/v1/members/${result.rows[0].id}`).json({data:result.rows[0]})
}))

membershipRouter.patch('/members/:memberId', asyncHandler(async (req,res)=>{
  if (!['system-admin','local-church-clerk'].includes(req.assignment?.role)) throw new ApiError(403,'FORBIDDEN','Cannot edit member records.')
  const current=await pool.query('SELECT * FROM members WHERE id=$1',[req.params.memberId])
  if(!current.rowCount) throw new ApiError(404,'NOT_FOUND','Member not found.')
  if(req.assignment?.role==='local-church-clerk') ownChurch(req,current.rows[0].church_id)
  requireIfMatch(req,current.rows[0].revision)
  const body=memberSchema.partial().parse(req.body)
  if(body.churchId) ownChurch(req,body.churchId)
  const row=current.rows[0]
  const next={church_id:body.churchId||row.church_id,department_id:body.departmentId||row.department_id,name:body.name||row.name,email:body.email||row.email,status:body.status||row.status,joined_on:body.joinedOn||row.joined_on,notes:body.notes||row.notes}
  const result=await pool.query(`UPDATE members SET church_id=$1,department_id=$2,name=$3,email=$4,status=$5,joined_on=$6,notes=$7,revision=revision+1 WHERE id=$8 RETURNING *`,[next.church_id,next.department_id,next.name,next.email,next.status,next.joined_on,next.notes,req.params.memberId])
  setRevision(res,result.rows[0].revision)
  res.json({data:result.rows[0]})
}))

membershipRouter.get('/baptisms', asyncHandler(async(req,res)=>{
  requireRole('local-church-clerk')(req,res,()=>{})
  const church=req.assignment.church_id
  const quarter=req.query.quarter
  let from=req.query.from,till=req.query.to
  if(quarter){const q=await pool.query('SELECT starts_on,ends_on FROM reporting_quarters WHERE id=$1',[quarter]);if(q.rowCount){from=q.rows[0].starts_on.toISOString().slice(0,10);till=q.rows[0].ends_on.toISOString().slice(0,10)}}
  const params=[church];let where='church_id=$1'
  if(from&&!req.query.allHistory){params.push(from);where+=` AND date>= $${params.length}`}
  if(till&&!req.query.allHistory){params.push(till);where+=` AND date<= $${params.length}`}
  const result=await pool.query(`SELECT b.*,m.name member_name FROM baptisms b JOIN members m ON m.id=b.member_id WHERE b.${where} ORDER BY b.date DESC`,params)
  res.json({data:result.rows,meta:{churchId:church,quarter:quarter||null}})
}))

membershipRouter.post('/baptisms', asyncHandler(async(req,res)=>{
  if(req.assignment?.role!=='local-church-clerk') throw new ApiError(403,'FORBIDDEN','Only a local clerk can record baptisms.')
  const body=z.object({churchId:z.string(),memberId:z.string(),date:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),notes:z.string().optional()}).parse(req.body)
  ownChurch(req,body.churchId)
  const member=await pool.query('SELECT church_id FROM members WHERE id=$1',[body.memberId])
  if(!member.rowCount||member.rows[0].church_id!==body.churchId) throw new ApiError(422,'VALIDATION_ERROR','Member must belong to the selected congregation.')
  const result=await pool.query('INSERT INTO baptisms (church_id,member_id,date,notes) VALUES ($1,$2,$3,$4) RETURNING *',[body.churchId,body.memberId,body.date,body.notes||null])
  res.status(201).set('Location',`/api/v1/baptisms/${result.rows[0].id}`).json({data:result.rows[0]})
}))

membershipRouter.get('/attendance-records', asyncHandler(async(req,res)=>{
  if(req.assignment?.role!=='local-church-clerk') throw new ApiError(403,'FORBIDDEN','Attendance records are local-clerk only.')
  const church=req.assignment.church_id;const params=[church];let where='church_id=$1'
  if(req.query.quarter){const q=await pool.query('SELECT starts_on,ends_on FROM reporting_quarters WHERE id=$1',[req.query.quarter]);if(q.rowCount){params.push(q.rows[0].starts_on.toISOString().slice(0,10),q.rows[0].ends_on.toISOString().slice(0,10));where+=` AND date>= $${params.length-1} AND date<= $${params.length}`}}
  if(req.query.service){params.push(req.query.service);where+=` AND service=$${params.length}`}
  const result=await pool.query(`SELECT * FROM attendance_records WHERE ${where} ORDER BY date DESC`,params)
  res.json({data:result.rows,meta:{churchId:church,quarter:req.query.quarter||null}})
}))

membershipRouter.post('/attendance-records', asyncHandler(async(req,res)=>{
  if(req.assignment?.role!=='local-church-clerk') throw new ApiError(403,'FORBIDDEN','Only a local clerk can record attendance.')
  const body=z.object({churchId:z.string(),date:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),service:z.enum(['Sabbath School','Divine Service','Midweek']),adults:z.number().int().nonnegative(),children:z.number().int().nonnegative(),visitors:z.number().int().nonnegative(),notes:z.string().optional()}).parse(req.body)
  ownChurch(req,body.churchId)
  const result=await pool.query('INSERT INTO attendance_records (church_id,date,service,adults,children,visitors,notes) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *',[body.churchId,body.date,body.service,body.adults,body.children,body.visitors,body.notes||null])
  res.status(201).set('Location',`/api/v1/attendance-records/${result.rows[0].id}`).json({data:result.rows[0]})
}))

membershipRouter.get('/membership-transfers', asyncHandler(async(req,res)=>{
  if(!['local-church-clerk','district-clerk'].includes(req.assignment?.role)) throw new ApiError(403,'FORBIDDEN','Transfer records are unavailable for this assignment.')
  const params=[];let where='TRUE'
  if(req.assignment.role==='local-church-clerk'){params.push(req.assignment.church_id);where=`(from_church_id=$${params.length} OR to_church_id=$${params.length})`}
  if(req.query.status){params.push(req.query.status);where+=` AND status=$${params.length}`}
  if(req.query.direction==='Incoming'&&req.assignment.role==='local-church-clerk'){params.push(req.assignment.church_id);where+=` AND to_church_id=$${params.length}`}
  if(req.query.direction==='Outgoing'&&req.assignment.role==='local-church-clerk'){params.push(req.assignment.church_id);where+=` AND from_church_id=$${params.length}`}
  const result=await pool.query(`SELECT * FROM membership_transfers WHERE ${where} ORDER BY date DESC`,params)
  const data=result.rows.map(row=>req.assignment.role==='district-clerk'?{id:row.id,from_church_id:row.from_church_id,to_church_id:row.to_church_id,from_label:row.from_label,to_label:row.to_label,date:row.date,status:row.status,notes:row.notes}:row)
  res.json({data,meta:{churchId:req.assignment.role==='local-church-clerk'?req.assignment.church_id:null,districtProjection:req.assignment.role==='district-clerk'}})
}))

membershipRouter.get('/membership-statistics', asyncHandler(async(req,res)=>{
  if(req.assignment?.role!=='district-clerk') throw new ApiError(403,'FORBIDDEN','District Clerk scope required.')
  const quarter=req.query.quarter||currentQuarter()
  const q=await pool.query('SELECT starts_on,ends_on FROM reporting_quarters WHERE id=$1',[quarter])
  if(!q.rowCount) throw new ApiError(422,'VALIDATION_ERROR','Invalid quarter.')
  const congregations=await pool.query("SELECT id,name FROM congregations WHERE district_id=$1 AND status='Active'",[req.assignment.district_id])
  const data=[]
  for(const church of congregations.rows){
    const registered=await pool.query('SELECT count(*) FROM members WHERE church_id=$1 AND (joined_on IS NULL OR joined_on<= $2)',[church.id,q.rows[0].ends_on])
    const active=await pool.query("SELECT count(*) FROM members WHERE church_id=$1 AND status='Active' AND (joined_on IS NULL OR joined_on<= $2)",[church.id,q.rows[0].ends_on])
    const baptisms=await pool.query('SELECT count(*) FROM baptisms WHERE church_id=$1 AND date BETWEEN $2 AND $3',[church.id,q.rows[0].starts_on,q.rows[0].ends_on])
    data.push({churchId:church.id,churchName:church.name,registeredMembers:Number(registered.rows[0].count),activeMembers:Number(active.rows[0].count),inactiveMembers:Number(registered.rows[0].count)-Number(active.rows[0].count),baptisms:Number(baptisms.rows[0].count)})
  }
  res.json({data,meta:{quarter}})
}))
