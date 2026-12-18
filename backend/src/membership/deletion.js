import { z } from 'zod'
import { ApiError } from '../middleware/errors.js'
import { requireIfMatch } from '../utils/etag.js'
import { getMember } from './members.js'
import { membershipAudit } from './access.js'

export async function deleteMember(client,req,id) {
  if(req.assignment.role!=='system-admin')throw new ApiError(403,'FORBIDDEN','Only a system administrator can permanently delete a member. Use archive to remove a member from the register.')
  const {reason}=z.object({confirmation:z.literal('DELETE'),reason:z.string().trim().min(1,'Enter a reason for permanent deletion.').max(2000)}).parse(req.body)
  const row=await getMember(client,req,id,{lock:true})
  if(!req.get('If-Match'))throw new ApiError(428,'REVISION_REQUIRED','Refresh the member record before deleting it.')
  requireIfMatch(req,row.revision)
  const linked=await client.query('SELECT EXISTS(SELECT 1 FROM baptisms WHERE member_id=$1) OR EXISTS(SELECT 1 FROM membership_transfers WHERE member_id=$1) AS linked',[id])
  if(linked.rows[0].linked)throw new ApiError(409,'MEMBER_HAS_RECORDS','This member has baptism or transfer records. Archive the member to preserve those records.')
  await client.query("UPDATE membership_import_jobs SET member_id=NULL,status='Cancelled',processing_message='Linked member permanently deleted',revision=revision+1,updated_at=NOW() WHERE member_id=$1",[id])
  await client.query('UPDATE membership_documents SET member_id=NULL WHERE member_id=$1',[id])
  await client.query('DELETE FROM member_office_history WHERE member_id=$1',[id])
  await client.query('DELETE FROM membership_history WHERE member_id=$1',[id])
  await client.query('DELETE FROM members WHERE id=$1',[id])
  await membershipAudit(client,req,'Member permanently deleted','Member',id,row.church_id,{reason,sourceDocumentsRetained:true})
}
