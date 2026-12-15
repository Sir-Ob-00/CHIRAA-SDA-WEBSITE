import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import morgan from 'morgan'
import { env } from './config/env.js'
import { requestId } from './middleware/requestId.js'
import { errorHandler } from './middleware/errors.js'
import { authRouter } from './routes/auth.routes.js'
import { meRouter } from './routes/me.routes.js'
import { publicRouter } from './routes/public.routes.js'
import { directoryRouter } from './routes/directory.routes.js'
import { membershipRouter } from './routes/membership.routes.js'
import { clerkRouter } from './routes/clerk.routes.js'
import { treasuryRouter } from './routes/treasury.routes.js'
import { programmesRouter } from './routes/programmes.routes.js'
import { wcmRouter } from './routes/wcm.routes.js'
import { adminRouter } from './routes/admin.routes.js'
import { dashboardRouter } from './routes/dashboard.routes.js'
import { mediaRouter } from './routes/media.routes.js'

export function createApp() {
  const app = express()
  app.disable('x-powered-by')
  app.use(helmet())
  app.use(cors({ origin: env.corsOrigin === '*' ? true : env.corsOrigin.split(','), credentials: true }))
  app.use(cookieParser())
  app.use(express.json({ limit: '1mb' }))
  app.use(express.urlencoded({ extended: false }))
  app.use(requestId)
  if (env.nodeEnv !== 'test') {
    morgan.token('safe-url', req => req.originalUrl.startsWith('/api/v1/members') ? req.path : req.originalUrl.replace(/([?&]token=)[^&]*/gi, '$1[redacted]'))
    app.use(morgan(':remote-addr - :remote-user [:date[clf]] ":method :safe-url HTTP/:http-version" :status :res[content-length] ":referrer" ":user-agent"'))
  }

  app.use('/api/v1', (req, res, next) => {
    const known = /^\/api\/v1\/(?:health|ready|auth|public|me|media|notifications|roles|districts|congregations|departments|officers|role-assignments|content-assignments|audit-events|settings|reporting-periods|reporting-quarters|dashboard|members|baptisms|attendance-records|membership-transfers|membership-statistics|clerk-reports|programmes|programme-reports|calendar|treasury|district|finance|wcm)(?:\/|$|\?)/
    if (!known.test(req.originalUrl)) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Endpoint not found.', requestId: req.requestId } })
    }
    next()
  })

  app.get('/api/v1/health', (req, res) => res.json({ status: 'ok' }))
  app.get('/api/v1/ready', async (req, res) => {
    try {
      const { pool } = await import('./config/db.js')
      await pool.query('SELECT 1')
      res.json({ status: 'ready', database: 'connected' })
    } catch {
      res.status(503).json({ status: 'not-ready', database: 'unavailable', requestId: req.requestId })
    }
  })

  app.use('/api/v1/auth', authRouter)
  app.use('/api/v1/me', meRouter)
  app.use('/api/v1/public', publicRouter)
  app.use('/api/v1/media', mediaRouter)
  app.use('/api/v1', directoryRouter)
  app.use('/api/v1', adminRouter)
  app.use('/api/v1', membershipRouter)
  app.use('/api/v1', clerkRouter)
  app.use('/api/v1', treasuryRouter)
  app.use('/api/v1', programmesRouter)
  app.use('/api/v1/wcm', wcmRouter)
  app.use('/api/v1', dashboardRouter)

  app.use('/api/v1', (req, res) => res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Endpoint not found.', requestId: req.requestId } }))
  app.use(errorHandler)
  return app
}
