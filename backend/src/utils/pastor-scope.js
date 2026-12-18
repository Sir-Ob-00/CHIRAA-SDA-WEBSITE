import { pool } from '../config/db.js'
import { ApiError,asyncHandler } from '../middleware/errors.js'

export function pastorDistrict(req) {
  if(req.assignment?.role!=='district-pastor')return null
  const id=req.assignment.district_id
  if(!id)throw new ApiError(403,'FORBIDDEN','An assigned district is required.')
  if(req.query.districtId && req.query.districtId!==id)throw new ApiError(403,'FORBIDDEN','This district is outside your assignment.')
  return id
}
export function pastorResourceGuard(kind) {
  const paths={programme:/^\/programmes\/([^/]+)/,programmeReport:/^\/programme-reports\/([^/]+)/,clerk:/^\/clerk-reports\/([^/]+)/,treasury:/^\/treasury\/reports\/([^/]+)/}
  return asyncHandler(async(req,res,next)=>{
    const district=pastorDistrict(req)
    if(!district)return next()
    if(req.query.churchId){
      const church=await pool.query('SELECT district_id FROM congregations WHERE id=$1',[req.query.churchId])
      if(church.rows[0]?.district_id!==district)throw new ApiError(403,'FORBIDDEN','This congregation is outside your district.')
    }
    for(const type of kind){
      const match=paths[type].exec(req.path)
      if(!match)continue
      const sql=type==='programme'?'SELECT district_id,status FROM programmes WHERE id=$1':type==='programmeReport'?'SELECT p.district_id,r.status FROM programme_reports r JOIN programmes p ON p.id=r.programme_id WHERE r.id=$1':`SELECT c.district_id,r.status FROM ${type==='clerk'?'clerk_reports':'treasury_reports'} r JOIN congregations c ON c.id=r.church_id WHERE r.id=$1`
      const result=await pool.query(sql,[decodeURIComponent(match[1])])
      if(!result.rowCount)throw new ApiError(404,'NOT_FOUND','Record not found.')
      if(result.rows[0].district_id!==district)throw new ApiError(403,'FORBIDDEN','This record is outside your district.')
      if(type!=='programme' && result.rows[0].status==='Draft')throw new ApiError(404,'NOT_FOUND','This report has not been submitted.')
    }
    next()
  })
}
