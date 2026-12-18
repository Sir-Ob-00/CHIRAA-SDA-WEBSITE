import test from 'node:test'
import assert from 'node:assert/strict'
import { deleteMember } from '../src/membership/deletion.js'

const request=()=>({assignment:{role:'system-admin'},auth:{officerId:'actor'},body:{confirmation:'DELETE',reason:'Synthetic test'},get:()=> '"rev-1"'})
function database(linked=false){const calls=[];return {calls,query:async(sql,params)=>{calls.push({sql,params});if(sql.startsWith('SELECT * FROM members'))return {rowCount:1,rows:[{id:'synthetic',church_id:'church',revision:1}]};if(sql.startsWith('SELECT EXISTS'))return {rows:[{linked}]};return {rowCount:1,rows:[]}}}}
test('permanent deletion is administrator-only and requires explicit confirmation',async()=>{
  const db=database(),req=request();req.assignment.role='local-church-clerk'
  await assert.rejects(deleteMember(db,req,'synthetic'),e=>e.status===403)
  assert.equal(db.calls.length,0)
  req.assignment.role='system-admin';req.body.confirmation=''
  await assert.rejects(deleteMember(db,req,'synthetic'))
  assert.equal(db.calls.length,0)
})
test('linked operational records and stale revisions prevent deletion',async()=>{
  const db=database(true)
  await assert.rejects(deleteMember(db,request(),'synthetic'),e=>e.code==='MEMBER_HAS_RECORDS')
  assert.ok(!db.calls.some(call=>call.sql.startsWith('DELETE')))
  const req=request();req.get=()=> '"rev-2"'
  await assert.rejects(deleteMember(database(),req,'synthetic'),e=>e.code==='STALE_REVISION')
})
test('permanent deletion removes member history, retains independent source forms, and audits the action',async()=>{
  const db=database();await deleteMember(db,request(),'synthetic')
  for(const table of ['members','membership_history','member_office_history'])assert.ok(db.calls.some(call=>call.sql.startsWith(`DELETE FROM ${table} WHERE`)))
  assert.ok(db.calls.some(call=>call.sql.startsWith('UPDATE membership_documents SET member_id=NULL')))
  assert.ok(db.calls.some(call=>call.sql.startsWith('INSERT INTO audit_events')))
})
