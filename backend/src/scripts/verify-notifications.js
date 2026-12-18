import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { pool } from '../config/db.js'
import { notifyReport } from '../utils/notifications.js'

const client=await pool.connect(),prefix=`notification-test-${randomUUID()}`
const id=name=>`${prefix}-${name}`
try {
  await client.query('BEGIN')
  for(const district of ['district','other-district'])await client.query('INSERT INTO districts(id,name) VALUES($1,$2)',[id(district),'Synthetic notification verification'])
  for(const [church,district]of [['church','district'],['other-church','district'],['foreign-church','other-district']])await client.query('INSERT INTO congregations(id,district_id,name) VALUES($1,$2,$3)',[id(church),id(district),'Synthetic congregation '+church])
  const department=(await client.query('SELECT id FROM departments LIMIT 1')).rows[0]?.id
  assert.ok(department,'A department is required for verification.')
  const accounts=[['actor','local-church-clerk','district','church'],['reviewer','district-clerk','district',null],['foreign-reviewer','district-clerk','other-district',null],['local','local-church-clerk','district','church'],['other-local','local-church-clerk','district','other-church'],['treasury','district-treasury','district',null],['local-treasury','local-treasurer','district','church'],['department','district-department-leader','district',null],['inactive','district-clerk','district',null]]
  for(const [name,role,district,church]of accounts){
    await client.query('INSERT INTO officers(id,name,email,password_hash,status) VALUES($1,$2,$3,$4,$5)',[id(name),'Synthetic test',`${id(name)}@example.test`,'not-a-login-hash',name==='inactive'?'Suspended':'Active'])
    await client.query('INSERT INTO role_assignments(officer_id,role,district_id,church_id,department_id) VALUES($1,$2,$3,$4,$5)',[id(name),role,id(district),church?id(church):null,role.includes('department')?department:null])
  }
  const req={auth:{officerId:id('actor')},assignment:{district_id:id('district')}}
  const report={id:id('report'),church_id:id('church'),department_id:department,quarter:'2026-Q4',period_id:'2026-12'}
  let checks=0
  async function check(options,expected){
    await client.query('SAVEPOINT notification_case')
    await notifyReport(client,req,{report,...options})
    const rows=(await client.query('SELECT officer_id,path,message FROM notifications WHERE officer_id=ANY($1::text[])',[accounts.map(([name])=>id(name))])).rows
    assert.deepEqual(rows.map(row=>row.officer_id).sort(),expected.map(id).sort())
    assert.ok(rows.every(row=>row.path.startsWith('/cdsdac/') && !row.message.includes('not-a-login')))
    await client.query('ROLLBACK TO SAVEPOINT notification_case')
    checks++
  }
  await check({kind:'clerk',submitted:true},['reviewer'])
  await check({kind:'clerk',status:'Correction requested'},['local'])
  await check({kind:'treasury',submitted:true},['treasury'])
  await check({kind:'treasury',status:'Received'},['local-treasury'])
  await check({kind:'programme',submitted:true},['reviewer','department'])
  await check({kind:'programme',status:'Returned'},['local'])
  // Multiple assignments must not duplicate a recipient's notification.
  await client.query('INSERT INTO role_assignments(officer_id,role,district_id) VALUES($1,$2,$3)',[id('reviewer'),'district-clerk',id('district')])
  await check({kind:'clerk',submitted:true},['reviewer'])
  await client.query('ROLLBACK')
  console.log(JSON.stringify({passed:checks,checks:['role routing','district isolation','church isolation','inactive accounts excluded','actor excluded','duplicate assignments deduplicated','review links'],syntheticWrites:'rolled back'}))
} finally {await client.query('ROLLBACK').catch(()=>{});client.release();await pool.end()}
