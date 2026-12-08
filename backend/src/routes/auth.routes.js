import express from 'express'
import bcrypt from 'bcryptjs'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { pool, withTransaction } from '../config/db.js'
import { env } from '../config/env.js'
import { ApiError, asyncHandler } from '../middleware/errors.js'
import { authOptional, requireAuth } from '../middleware/auth.js'

export const authRouter = express.Router()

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
