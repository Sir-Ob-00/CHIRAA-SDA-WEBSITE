import { pool } from '../config/db.js'
import { removeStoredDocument } from '../membership/storage.js'

const days=Number(process.env.MEMBER_CANCELLED_IMPORT_RETENTION_DAYS || 0)
if(!Number.isInteger(days) || days<1)throw new Error('Set MEMBER_CANCELLED_IMPORT_RETENTION_DAYS to an explicitly approved positive retention period.')
const apply=process.argv.includes('--apply')
try {
  const records=await pool.query("SELECT d.id,d.storage_provider,d.storage_identifier,j.id import_id FROM membership_documents d JOIN membership_import_jobs j ON j.id=d.import_job_id WHERE j.status='Cancelled' AND j.member_id IS NULL AND d.member_id IS NULL AND d.deleted_at IS NULL AND j.updated_at<NOW()-($1::integer*INTERVAL '1 day')",[days])
  if(apply)for(const document of records.rows){
    await removeStoredDocument(document.storage_provider,document.storage_identifier)
    await pool.query('UPDATE membership_documents SET deleted_at=NOW() WHERE id=$1',[document.id])
    await pool.query("UPDATE membership_import_jobs SET raw_extraction='{}',extracted_information='{}',corrected_information=NULL,field_confidence='{}',field_regions='{}',validation_errors='[]',processing_message='Cancelled import removed under retention policy' WHERE id=$1",[document.import_id])
    await pool.query("INSERT INTO audit_events (action,entity_type,entity_id,after_values) VALUES ('Cancelled document retention applied','Membership import',$1,$2::jsonb)",[document.import_id,JSON.stringify({documentId:document.id,retentionDays:days})])
  }
  console.log(JSON.stringify({mode:apply?'applied':'dry-run',eligibleDocuments:records.rowCount,retentionDays:days}))
} finally {await pool.end()}
