import express from 'express'
import bcrypt from 'bcryptjs'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { pool, withTransaction } from '../config/db.js'
import { env } from '../config/env.js'
import { ApiError, asyncHandler } from '../middleware/errors.js'
import { authOptional, requireAuth } from '../middleware/auth.js'
import { newPasswordSchema,passwordTokenHash,replacePassword } from '../utils/passwords.js'

export const authRouter = express.Router()
authRouter.use((req,res,next)=>{res.set('Cache-Control','no-store');next()})

// Bound failed credential checks per process; token expiry and one-time use live in PostgreSQL.
const attempts=new Map()
function credentialLimit(req,res,next) {
  const now=Date.now(),key=req.ip
  for(const [ip,entry]of attempts)if(entry.until<now)attempts.delete(ip)
  const entry=attempts.get(key) || {count:0,until:now+15*60*1000}
  if(entry.count>=30)throw new ApiError(429,'TOO_MANY_ATTEMPTS','Too many attempts. Please try again in 15 minutes.')
  entry.count++;attempts.set(key,entry);next()
}

authRouter.post('/change-password',authOptional,requireAuth,credentialLimit,asyncHandler(async(req,res)=>{
  const body=z.object({currentPassword:z.string().min(1),newPassword:newPasswordSchema}).parse(req.body)
  await withTransaction(async client=>{
    const result=await client.query('SELECT password_hash FROM officers WHERE id=$1 FOR UPDATE',[req.auth.officerId])
    if(!result.rowCount || !await bcrypt.compare(body.currentPassword,result.rows[0].password_hash))throw new ApiError(422,'PASSWORD_INCORRECT','Your current password is incorrect.')
    if(await bcrypt.compare(body.newPassword,result.rows[0].password_hash))throw new ApiError(422,'PASSWORD_UNCHANGED','Choose a different new password.')
    await replacePassword(client,req.auth.officerId,body.newPassword,req.auth.officerId,req.requestId)
  })
  res.clearCookie(env.sessionCookieName)
  res.json({data:{message:'Password changed successfully. Sign in again with your new password.'}})
}))

authRouter.post('/reset-password',credentialLimit,asyncHandler(async(req,res)=>{
  const body=z.object({email:z.string().trim().email(),code:z.string().regex(/^[a-f0-9]{64}$/,'Enter the complete reset code provided by your administrator.'),newPassword:newPasswordSchema}).parse(req.body)
  await withTransaction(async client=>{
    // Lock the account before its tokens, consistently with issue/change operations.
    const account=await client.query("SELECT id,password_hash FROM officers WHERE lower(email)=lower($1) AND status='Active' FOR UPDATE",[body.email])
    if(!account.rowCount)throw new ApiError(422,'RESET_INVALID','The reset code is invalid or expired. Ask your administrator for a new code.')
    const token=await client.query('SELECT token_hash FROM password_reset_tokens WHERE token_hash=$1 AND officer_id=$2 AND used_at IS NULL AND expires_at>NOW() FOR UPDATE',[passwordTokenHash(body.code),account.rows[0].id])
    if(!token.rowCount)throw new ApiError(422,'RESET_INVALID','The reset code is invalid or expired. Ask your administrator for a new code.')
    if(await bcrypt.compare(body.newPassword,account.rows[0].password_hash))throw new ApiError(422,'PASSWORD_UNCHANGED','Choose a different new password.')
    await replacePassword(client,account.rows[0].id,body.newPassword,account.rows[0].id,req.requestId)
  })
  res.clearCookie(env.sessionCookieName)
  res.json({data:{message:'Password reset successfully. Sign in with your new password.'}})
}))

authRouter.post('/login', asyncHandler(async (req, res) => {
  const body = z.object({ email: z.string().email(), password: z.string().min(8) }).parse(req.body)
  const result = await pool.query('SELECT * FROM officers WHERE lower(email)=lower($1)', [body.email])
  if (!result.rowCount || result.rows[0].status !== 'Active') throw new ApiError(401, 'UNAUTHENTICATED', 'Invalid email or password.')
  if (!(await bcrypt.compare(body.password, result.rows[0].password_hash))) throw new ApiError(401, 'UNAUTHENTICATED', 'Invalid email or password.')
  const officer = result.rows[0]
  const assignments = await pool.query("SELECT * FROM role_assignments WHERE officer_id=$1 AND status='Active' ORDER BY assigned_at", [officer.id])
  const token = randomUUID()
  await pool.query(
    'INSERT INTO sessions (token,officer_id,assignment_id,expires_at) VALUES ($1,$2,$3,NOW()+($4 || $$ days$$)::interval)',
    [token, officer.id, assignments.rows[0]?.id || null, env.sessionDays],
  )
  res.cookie(env.sessionCookieName, token, { httpOnly: true, secure: env.nodeEnv === 'production', sameSite: 'lax', maxAge: env.sessionDays * 86400000 })
  res.json({ data: { officer: { id: officer.id, name: officer.name, email: officer.email, status: officer.status }, assignmentIds: assignments.rows.map(row => row.id) } })
}))

authRouter.get('/session', authOptional, requireAuth, asyncHandler(async (req, res) => {
  const result = await pool.query("SELECT id,name,email,status FROM officers WHERE id=$1", [req.auth.officerId])
  res.json({ data: { officer: result.rows[0], assignmentId: req.auth.assignmentId } })
}))

authRouter.post('/logout', authOptional, requireAuth, asyncHandler(async (req, res) => {
  await pool.query('DELETE FROM sessions WHERE id=$1', [req.auth.sessionId])
  res.clearCookie(env.sessionCookieName)
  res.status(204).send()
}))
