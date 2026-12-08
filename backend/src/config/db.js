import pg from 'pg'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { env } from './env.js'

const { Pool } = pg
const packageDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

function connectionStringWithoutSslOverrides(connectionString) {
  try {
    const url = new URL(connectionString)
    for (const key of ['sslmode', 'ssl', 'sslcert', 'sslkey', 'sslrootcert']) {
      url.searchParams.delete(key)
    }
    return url.toString()
  } catch {
    return connectionString
  }
}

const caPath = process.env.DB_CA_PATH
  ? path.resolve(packageDirectory, process.env.DB_CA_PATH)
  : null

const ssl = caPath
  ? {
      ca: fs.readFileSync(caPath, 'utf8'),
      rejectUnauthorized: true,
    }
  : undefined

if (caPath && !fs.existsSync(caPath)) {
  throw new Error(`Aiven CA certificate not found at DB_CA_PATH: ${process.env.DB_CA_PATH}`)
}

export const pool = new Pool({
  connectionString: connectionStringWithoutSslOverrides(env.databaseUrl),
  ...(ssl ? { ssl } : {}),
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
})

export async function withTransaction(work) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const result = await work(client)
    await client.query('COMMIT')
    return result
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}
