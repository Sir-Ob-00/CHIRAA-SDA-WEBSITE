import { createApp } from './app.js'
import { env } from './config/env.js'
import { pool } from './config/db.js'

const app = createApp()
const server = app.listen(env.port, () => console.log(`Chiraa SDA API listening on http://localhost:${env.port}/api/v1`))

async function shutdown() {
  server.close(async () => {
    await pool.end()
    process.exit(0)
  })
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
