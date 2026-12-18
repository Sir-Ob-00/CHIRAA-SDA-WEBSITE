import assert from 'node:assert/strict'
import { pool } from '../config/db.js'
import { saveMember } from '../membership/members.js'
import { deleteMember } from '../membership/deletion.js'

// All synthetic writes, including audit and history records, are rolled back.
const client=await pool.connect()
try {
  await client.query('BEGIN')
  const before=Number((await client.query('SELECT count(*) FROM members')).rows[0].count)
  const church=(await client.query('SELECT id FROM congregations ORDER BY id LIMIT 1')).rows[0]
  const actor=(await client.query('SELECT id FROM officers ORDER BY id LIMIT 1')).rows[0]
  assert.ok(church && actor,'Verification needs an existing congregation and audit actor.')
  let revision
  const req={auth:{officerId:actor.id},assignment:{role:'system-admin'},get:name=>name.toLowerCase()==='if-match'?`"rev-${revision}"`:undefined}
  const created=await saveMember(client,req,{churchId:church.id,surname:'ZZSyntheticVerification',givenNames:'FF03 Test',allowDuplicate:true,dateOfBirth:'1990-04-21',dateOfBaptism:'2005-06-12',dateOfAcceptance:'2005-07-01',dateAcceptedInLocalChurch:'2010-01-02',commentsObservations:'Synthetic rollback verification',churchOfficesHeld:Array.from({length:12},(_,i)=>({office:`Synthetic office ${i+1}`,place:'Test congregation',dateFrom:'2020-01-01',dateTo:'2021-01-01'}))},{fromImport:true})
  assert.equal(created.churchOfficesHeld.length,12)
  assert.equal(created.dateOfAcceptance,'2005-07-01')
  assert.equal(created.dateAcceptedInLocalChurch,'2010-01-02')
  assert.equal(created.commentsObservations,'Synthetic rollback verification')
  revision=created.revision
  const updated=await saveMember(client,req,{phone:null,churchOfficesHeld:created.churchOfficesHeld.slice(0,10)},{id:created.id,fromImport:true})
  assert.equal(updated.surname,created.surname)
  assert.equal(updated.churchOfficesHeld.length,10)
  assert.equal(Number((await client.query('SELECT count(*) FROM member_office_history WHERE member_id=$1 AND removed_at IS NOT NULL',[created.id])).rows[0].count),2)
  const draft=await saveMember(client,req,{churchId:church.id},{draft:true,fromImport:true})
  assert.equal(draft.registrationState,'Draft')
  revision=updated.revision
  await deleteMember(client,{...req,body:{confirmation:'DELETE',reason:'Synthetic rollback verification'}},created.id)
  assert.equal((await client.query('SELECT id FROM members WHERE id=$1',[created.id])).rowCount,0)
  await client.query('ROLLBACK')
  assert.equal(Number((await client.query('SELECT count(*) FROM members')).rows[0].count),before)
  console.log(JSON.stringify({result:'passed',checks:['create','separate acceptance dates','12 offices','partial update','soft removal','draft','permanent deletion of synthetic member','rollback preserves member count'],memberCount:before}))
} finally {
  await client.query('ROLLBACK').catch(()=>{})
  client.release()
  await pool.end()
}
