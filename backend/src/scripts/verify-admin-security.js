import assert from 'node:assert/strict'
import bcrypt from 'bcryptjs'
import { pool } from '../config/db.js'
import { protectLastAdministrator } from '../utils/admin-safety.js'
import { issuePasswordReset,passwordTokenHash,replacePassword } from '../utils/passwords.js'

const client=await pool.connect()
try {
  await client.query('BEGIN')
  assert.ok((await client.query("SELECT to_regclass('public.password_reset_tokens') AS table_name")).rows[0].table_name)
  // Temporary tables shadow real data only on this connection. No existing account is changed.
  for(const table of ['officers','role_assignments','password_reset_tokens','sessions','audit_events'])await client.query(`CREATE TEMP TABLE ${table} (LIKE public.${table} INCLUDING DEFAULTS) ON COMMIT DROP`)
  const old='Synthetic-password-12345',next='Changed-synthetic-67890',hash=await bcrypt.hash(old,4)
  for(const id of ['admin','other'])await client.query('INSERT INTO officers(id,name,email,password_hash,status) VALUES($1,$1,$2,$3,$4)',[id,`${id}@example.test`,hash,'Active'])
  await client.query("INSERT INTO role_assignments(id,officer_id,role,status) VALUES('admin-role','admin','system-admin','Active')")
  for(const change of [{officerId:'admin'},{assignmentId:'admin-role'}])await assert.rejects(protectLastAdministrator(client,change),error=>error.code==='LAST_ADMINISTRATOR')
  await client.query("INSERT INTO role_assignments(id,officer_id,role,status) VALUES('other-role','other','system-admin','Active')")
  await protectLastAdministrator(client,{officerId:'admin'})
  const req={auth:{officerId:'admin'}}
  const reset=await issuePasswordReset(client,req,'other',old)
  const stored=(await client.query("SELECT token_hash FROM password_reset_tokens WHERE officer_id='other'")).rows[0]
  assert.equal(stored.token_hash,passwordTokenHash(reset.code));assert.notEqual(stored.token_hash,reset.code)
  await client.query("INSERT INTO sessions(token,officer_id,expires_at) VALUES('synthetic-session','other',NOW()+INTERVAL '1 day')")
  await replacePassword(client,'other',next,'other')
  assert.equal(Number((await client.query("SELECT count(*) FROM sessions WHERE officer_id='other'")).rows[0].count),0)
  assert.equal(Number((await client.query("SELECT count(*) FROM password_reset_tokens WHERE officer_id='other' AND used_at IS NULL")).rows[0].count),0)
  assert.equal(await bcrypt.compare(next,(await client.query("SELECT password_hash FROM officers WHERE id='other'")).rows[0].password_hash),true)
  const audits=JSON.stringify((await client.query('SELECT before_values,after_values FROM audit_events')).rows)
  for(const secret of [old,next,reset.code,hash])assert.ok(!audits.includes(secret))
  await client.query('ROLLBACK')
  console.log(JSON.stringify({result:'passed',checks:['recovery migration exists','last administrator suspension blocked','last administrator role removal blocked','another active admin permits changes','hashed recovery code','password replacement','sessions revoked','codes invalidated','credential-free audits'],realAccountsChanged:0}))
}finally{await client.query('ROLLBACK').catch(()=>{});client.release();await pool.end()}
