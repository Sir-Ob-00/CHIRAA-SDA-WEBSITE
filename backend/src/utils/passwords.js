import { z } from 'zod'
import { createHash,randomBytes } from 'node:crypto'
import bcrypt from 'bcryptjs'
import { ApiError } from '../middleware/errors.js'
import { adminAudit } from './admin-safety.js'

export const newPasswordSchema=z.string().min(12,'Use at least 12 characters.').max(72,'Use no more than 72 characters.').refine(value=>Buffer.byteLength(value,'utf8')<=72,'Password must be no longer than 72 UTF-8 bytes.')
export const passwordTokenHash=token=>createHash('sha256').update(token).digest('hex')
export async function issuePasswordReset(client,req,officerId,currentPassword) {
  if(officerId===req.auth.officerId)throw new ApiError(422,'SELF_RESET','Use Change password in My Profile for your own account.')
  const actor=await client.query('SELECT password_hash FROM officers WHERE id=$1',[req.auth.officerId])
  if(!actor.rowCount || !await bcrypt.compare(currentPassword,actor.rows[0].password_hash))throw new ApiError(403,'PASSWORD_INCORRECT','Your current password is incorrect.')
  const target=await client.query('SELECT id,status FROM officers WHERE id=$1 FOR UPDATE',[officerId])
  if(!target.rowCount)throw new ApiError(404,'NOT_FOUND','Account not found.')
  if(target.rows[0].status!=='Active')throw new ApiError(409,'ACCOUNT_SUSPENDED','Activate this account before issuing a reset code.')
  const token=randomBytes(32).toString('hex')
  await client.query('UPDATE password_reset_tokens SET used_at=NOW() WHERE officer_id=$1 AND used_at IS NULL',[officerId])
  const result=await client.query("INSERT INTO password_reset_tokens(token_hash,officer_id,created_by,expires_at) VALUES($1,$2,$3,NOW()+INTERVAL '30 minutes') RETURNING expires_at",[passwordTokenHash(token),officerId,req.auth.officerId])
  await adminAudit(client,req,'Password reset code issued','Officer',officerId,null,{expiresAt:result.rows[0].expires_at})
  return {code:token,expiresAt:result.rows[0].expires_at}
}

export async function replacePassword(client,officerId,password,actorId,requestId) {
  const hash=await bcrypt.hash(password,12)
  await client.query('UPDATE officers SET password_hash=$1,revision=revision+1 WHERE id=$2',[hash,officerId])
  await client.query('DELETE FROM sessions WHERE officer_id=$1',[officerId])
  await client.query('UPDATE password_reset_tokens SET used_at=NOW() WHERE officer_id=$1 AND used_at IS NULL',[officerId])
  await adminAudit(client,{auth:{officerId:actorId},requestId},'Password changed','Officer',officerId)
}
