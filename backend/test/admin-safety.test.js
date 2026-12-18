import test from 'node:test'
import assert from 'node:assert/strict'
import { protectLastAdministrator,officerAuditValue } from '../src/utils/admin-safety.js'
import { newPasswordSchema,passwordTokenHash } from '../src/utils/passwords.js'

test('removing the final active administrator is blocked for account and assignment changes',async()=>{
  for(const change of [{officerId:'admin'},{assignmentId:'assignment'}]){
    const queries=[]
    const client={query:async(sql)=>{queries.push(sql);return {rows:[{affects_admin:true,has_other:false}]}}}
    await assert.rejects(protectLastAdministrator(client,change),e=>e.code==='LAST_ADMINISTRATOR')
    assert.match(queries[0],/pg_advisory_xact_lock/)
  }
  await assert.doesNotReject(protectLastAdministrator({query:async()=>({rows:[{affects_admin:true,has_other:true}]})},{assignmentId:'assignment'}))
})
test('account audits omit password hashes and recovery secrets',()=>{
  assert.deepEqual(officerAuditValue({id:'a',name:'Synthetic',password_hash:'SECRET',token:'SECRET'}),{id:'a',name:'Synthetic'})
})
test('password validation avoids short and bcrypt-truncated passwords; reset tokens are hashed',()=>{
  assert.equal(newPasswordSchema.safeParse('short').success,false)
  assert.equal(newPasswordSchema.safeParse('😀'.repeat(30)).success,false)
  assert.equal(newPasswordSchema.safeParse('Synthetic-pass-12345').success,true)
  assert.equal(passwordTokenHash('synthetic').length,64)
  assert.notEqual(passwordTokenHash('synthetic'),'synthetic')
})
