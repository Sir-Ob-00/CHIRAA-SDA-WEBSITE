import { ApiError } from '../middleware/errors.js'

export async function protectLastAdministrator(client,{officerId=null,assignmentId=null}) {
  await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',['active-system-administrators'])
  const result=await client.query(`SELECT
    EXISTS(SELECT 1 FROM role_assignments a JOIN officers o ON o.id=a.officer_id WHERE a.role='system-admin' AND a.status='Active' AND o.status='Active' AND (a.officer_id=$1 OR a.id=$2)) AS affects_admin,
    EXISTS(SELECT 1 FROM role_assignments a JOIN officers o ON o.id=a.officer_id WHERE a.role='system-admin' AND a.status='Active' AND o.status='Active' AND ($1::text IS NULL OR a.officer_id<>$1) AND ($2::text IS NULL OR a.id<>$2)) AS has_other`,[officerId,assignmentId])
  if(result.rows[0].affects_admin && !result.rows[0].has_other)throw new ApiError(409,'LAST_ADMINISTRATOR','Keep at least one active system administrator. Activate another administrator before making this change.')
}

export function officerAuditValue(row) {
  return Object.fromEntries(['id','name','email','congregation_id','status','notes','revision'].filter(key=>Object.hasOwn(row,key)).map(key=>[key,row[key]]))
}

export async function adminAudit(client,req,action,type,id,before=null,after=null) {
  await client.query('INSERT INTO audit_events (actor_id,action,entity_type,entity_id,before_values,after_values,request_id) VALUES ($1,$2,$3,$4,$5::jsonb,$6::jsonb,$7)',[req.auth.officerId,action,type,id,before?JSON.stringify(before):null,after?JSON.stringify(after):null,req.requestId])
}
