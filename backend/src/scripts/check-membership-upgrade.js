import fs from 'node:fs/promises'
import { pool } from '../config/db.js'
try {
  const migrations=await pool.query('SELECT name FROM schema_migrations ORDER BY name')
  const applied=new Set(migrations.rows.map(row=>row.name))
  const files=(await fs.readdir(new URL('../db/migrations/',import.meta.url))).filter(name=>name.endsWith('.sql')).sort()
  const count=await pool.query('SELECT count(*) FROM members')
  const tables=await pool.query("SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_name IN ('members','member_office_history','membership_history','membership_import_jobs','membership_documents') ORDER BY table_name")
  console.log(JSON.stringify({pending:files.filter(name=>!applied.has(name)),memberCount:Number(count.rows[0].count),membershipTables:tables.rows.map(row=>row.table_name)}))
} finally {await pool.end()}
