import { randomUUID } from 'node:crypto'
import { pool } from '../config/db.js'
import { readDocument } from './storage.js'
import { extractMembershipDocument } from './extraction.js'

let running=false
async function workerAudit(job,action,metadata={}) {
  await pool.query('INSERT INTO audit_events (actor_id,action,entity_type,entity_id,after_values) VALUES ($1,$2,$3,$4,$5::jsonb)',[job.uploaded_by,action,'Membership import',job.id,JSON.stringify({churchId:job.church_id,...metadata})])
}
export async function processNextMembershipImport() {
  if(running)return false
  running=true
  let job,heartbeat
  try {
    await pool.query("UPDATE membership_import_jobs SET status='Failed',processing_message='Processing was interrupted repeatedly. Retry extraction or review the original manually.',locked_until=NULL,lease_token=NULL WHERE status='Processing' AND locked_until<NOW() AND attempts>=3")
    const token=randomUUID()
    const claimed=await pool.query(`UPDATE membership_import_jobs SET status='Processing',processing_message='Preparing document',attempts=attempts+1,locked_until=NOW()+INTERVAL '5 minutes',lease_token=$1,updated_at=NOW()
      WHERE id=(SELECT id FROM membership_import_jobs WHERE (status='Uploaded' OR (status='Processing' AND locked_until<NOW())) AND attempts<3 ORDER BY created_at FOR UPDATE SKIP LOCKED LIMIT 1) RETURNING *`,[token])
    if(!claimed.rowCount)return false
    job=claimed.rows[0]
    const progress=async message=>pool.query("UPDATE membership_import_jobs SET processing_message=$1,locked_until=NOW()+INTERVAL '5 minutes' WHERE id=$2 AND lease_token=$3 AND status='Processing'",[message,job.id,token])
    heartbeat=setInterval(()=>progress('Recognising document').catch(()=>{}),30000)
    heartbeat.unref?.()
    const document=await pool.query('SELECT * FROM membership_documents WHERE id=$1 AND deleted_at IS NULL',[job.document_id])
    if(!document.rowCount)throw new Error('DOCUMENT_MISSING')
    const bytes=await readDocument(document.rows[0])
    const extracted=await extractMembershipDocument(bytes,document.rows[0].mime_type,{rotation:job.rotation,onProgress:progress})
    const updated=await pool.query("UPDATE membership_import_jobs SET status='Pending Review',extraction_method=$1,raw_extraction=$2::jsonb,extracted_information=$3::jsonb,field_confidence=$4::jsonb,field_regions=$5::jsonb,validation_errors=$6::jsonb,processing_message='Ready for review',locked_until=NULL,lease_token=NULL,revision=revision+1,updated_at=NOW() WHERE id=$7 AND lease_token=$8 AND status='Processing' RETURNING id",[extracted.method,JSON.stringify(extracted.raw),JSON.stringify(extracted.information),JSON.stringify(extracted.confidence),JSON.stringify(extracted.regions),JSON.stringify(extracted.errors),job.id,token])
    if(updated.rowCount) {
      await pool.query("UPDATE membership_documents SET processing_status='Pending Review' WHERE id=$1",[job.document_id])
      await workerAudit(job,'Document extraction completed',{method:extracted.method,reviewRequired:true})
    }
    return true
  } catch(error) {
    if(job) {
      const message=error.status?error.message:'Automatic extraction could not finish. Retry or use manual review; the original document is preserved.'
      const updated=await pool.query("UPDATE membership_import_jobs SET status='Failed',processing_message=$1,locked_until=NULL,lease_token=NULL,updated_at=NOW(),revision=revision+1 WHERE id=$2 AND lease_token=$3 AND status='Processing' RETURNING id",[message,job.id,job.lease_token])
      if(updated.rowCount) {
        await pool.query("UPDATE membership_documents SET processing_status='Failed' WHERE id=$1",[job.document_id])
        await workerAudit(job,'Document extraction failed',{code:error.code || 'EXTRACTION_FAILED'})
      }
    } else if(error.code!=='42P01')throw error
    return false
  } finally {if(heartbeat)clearInterval(heartbeat);running=false}
}

export function startMembershipWorker({keepAlive=false}={}) {
  const timer=setInterval(()=>processNextMembershipImport().catch(()=>console.error('Membership worker could not access its queue.')),Math.max(1000,Number(process.env.MEMBER_WORKER_POLL_MS || 3000)))
  if(!keepAlive)timer.unref?.()
  return ()=>clearInterval(timer)
}
