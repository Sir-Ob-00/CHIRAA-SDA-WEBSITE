import { randomUUID } from 'node:crypto'
import { ApiError } from '../middleware/errors.js'
import { requireIfMatch } from '../utils/etag.js'
import { withTransaction } from '../config/db.js'
import { assertMembershipScope, membershipAudit, validateCongregation } from './access.js'
import { documentHash, removeStoredDocument, safeFilename, storeDocument, validateDocument } from './storage.js'
import { parseMemberInput } from './validation.js'
import { getMember, hydrateMember, saveMember } from './members.js'
import { toCamel } from './fields.js'

export async function getImport(client,req,id,{lock=false}={}) {
  const result=await client.query(`SELECT j.*,d.original_filename,d.mime_type,d.file_size,c.name church_name,o.name uploaded_by_name FROM membership_import_jobs j LEFT JOIN membership_documents d ON d.id=j.document_id JOIN congregations c ON c.id=j.church_id LEFT JOIN officers o ON o.id=j.uploaded_by WHERE j.id=$1${lock?' FOR UPDATE OF j':''}`,[id])
  if(!result.rowCount)throw new ApiError(404,'NOT_FOUND','Membership import not found.')
  assertMembershipScope(req,result.rows[0].church_id)
  return result.rows[0]
}

export async function uploadMembershipImport(req,file,churchId,rotation=0) {
  if(!file)throw new ApiError(422,'DOCUMENT_REQUIRED','Choose a completed PDF, JPEG or PNG form.')
  let stored
  try {
    return await withTransaction(async client=>{
      const church=await validateCongregation(client,req,churchId)
      const type=await validateDocument(file.buffer,file.mimetype),hash=documentHash(file.buffer)
      await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',[`membership-upload:${churchId}:${hash}`])
      const existing=await client.query('SELECT id FROM membership_import_jobs WHERE church_id=$1 AND file_hash=$2',[churchId,hash])
      if(existing.rowCount)return {...toCamel(await getImport(client,req,existing.rows[0].id)),reused:true}
      const importId=randomUUID(),documentId=randomUUID()
      stored=await storeDocument(documentId,file.buffer)
      await client.query("INSERT INTO membership_import_jobs (id,district_id,church_id,file_hash,uploaded_by,rotation) VALUES ($1,$2,$3,$4,$5,$6)",[importId,church.district_id,churchId,hash,req.auth.officerId,rotation])
      await client.query('INSERT INTO membership_documents (id,import_job_id,church_id,original_filename,storage_provider,storage_identifier,mime_type,file_size,file_hash,uploaded_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)',[documentId,importId,churchId,safeFilename(file.originalname),stored.provider,stored.identifier,type.mime,file.buffer.length,hash,req.auth.officerId])
      await client.query('UPDATE membership_import_jobs SET document_id=$1 WHERE id=$2',[documentId,importId])
      await membershipAudit(client,req,'Membership form uploaded','Membership import',importId,churchId,{documentId,mimeType:type.mime,bytes:file.buffer.length})
      return toCamel(await getImport(client,req,importId))
    })
  } catch(error) {
    if(stored)await removeStoredDocument(stored.provider,stored.identifier).catch(()=>{})
    throw error
  }
}

export async function reviewImport(req,id,body,{draft=false,confirm=false}={}) {
  return withTransaction(async client=>{
    const job=await getImport(client,req,id,{lock:true})
    if(job.status==='Completed')return { ...toCamel(job),alreadyCompleted:true }
    if(job.status==='Cancelled')throw new ApiError(409,'IMPORT_CANCELLED','A cancelled import cannot be registered. Upload a new document or restore it through retention policy review.')
    if(job.status==='Processing')throw new ApiError(409,'IMPORT_PROCESSING','Wait for extraction to finish before saving the review.')
    requireIfMatch(req,job.revision)
    if(confirm && body.confirmed!==true)throw new ApiError(422,'CONFIRMATION_REQUIRED','Confirm that you have checked the form against the original document.')
    const input={...(body.data || job.corrected_information || job.extracted_information),churchId:job.church_id,registrationState:confirm?'Complete':'Draft'}
    const corrected=parseMemberInput(input,{draft:!confirm})
    let member
    if(confirm) {
      if(body.updateMemberId && body.confirmUpdate!==true)throw new ApiError(422,'CONFIRMATION_REQUIRED','Explicitly confirm updating the selected existing member.')
      const merged=body.updateMemberId?Object.fromEntries(Object.entries(corrected).filter(([key,value])=>value!==null && value!=='' && (key!=='churchOfficesHeld' || value.length))):corrected
      if(body.updateMemberId) {
        const existing=await hydrateMember(client,await getMember(client,req,body.updateMemberId,{lock:true}))
        merged.status=existing.status
        const signature=row=>[row.office,row.place,String(row.dateFrom || '').slice(0,10),String(row.dateTo || '').slice(0,10)].map(value=>String(value || '').trim().toLowerCase()).join('|')
        const seen=new Set(existing.churchOfficesHeld.map(signature))
        merged.churchOfficesHeld=[...existing.churchOfficesHeld,...(merged.churchOfficesHeld || []).filter(row=>{const key=signature(row);if(seen.has(key))return false;seen.add(key);return true}).map(({id,...row})=>row)]
      }
      const memberReq={...req,get:name=>name.toLowerCase()==='if-match'?(body.memberRevision?`"rev-${body.memberRevision}"`:undefined):req.get(name)}
      member=await saveMember(client,memberReq,merged,{id:body.updateMemberId || null,fromImport:true})
      await client.query("UPDATE membership_import_jobs SET status='Completed',corrected_information=$1::jsonb,member_id=$2,reviewed_by=$3,reviewed_at=NOW(),updated_at=NOW(),revision=revision+1 WHERE id=$4",[JSON.stringify(corrected),member.id,req.auth.officerId,id])
      await client.query("UPDATE membership_documents SET member_id=$1,processing_status='Completed' WHERE import_job_id=$2",[member.id,id])
      await membershipAudit(client,req,'Import confirmed','Membership import',id,job.church_id,{memberId:member.id,updatedExisting:!!body.updateMemberId})
    } else {
      await client.query("UPDATE membership_import_jobs SET status=$1,corrected_information=$2::jsonb,reviewed_by=$3,reviewed_at=NOW(),updated_at=NOW(),revision=revision+1 WHERE id=$4",[draft?'Draft':'Pending Review',JSON.stringify(corrected),req.auth.officerId,id])
      await membershipAudit(client,req,'Extracted information corrected','Membership import',id,job.church_id,{savedAsDraft:draft})
    }
    return { ...toCamel(await getImport(client,req,id)),...(member?{member}: {}) }
  })
}
