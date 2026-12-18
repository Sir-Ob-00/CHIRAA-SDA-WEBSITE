import test from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import bcrypt from 'bcryptjs'
import { createApp } from '../src/app.js'
import { pool } from '../src/config/db.js'
import { env } from '../src/config/env.js'

test('password recovery codes are single-use; password changes revoke sessions and never audit credentials',async()=>{
  const originalQuery=pool.query,originalConnect=pool.connect
  const password='Synthetic-old-password-123',updated='Synthetic-new-password-456'
  const hashes={admin:await bcrypt.hash(password,4),target:await bcrypt.hash(password,4)}
  let token=null,expired=false,sessionDeletes=0
  const audits=[]
  const result=rows=>({rows,rowCount:rows.length})
  const query=async(sql,p=[])=>{
    if(sql.includes('FROM sessions s'))return result([{id:'session',officer_id:'admin',assignment_id:'assignment',officer_status:'Active'}])
    if(sql.includes("FROM role_assignments WHERE officer_id=$1 AND status"))return result([{id:'assignment',role:'system-admin'}])
    if(/^(BEGIN|COMMIT|ROLLBACK)$/.test(sql))return result([])
    if(sql.startsWith('SELECT password_hash FROM officers'))return result([{password_hash:hashes[p[0]]}])
    if(sql.startsWith('SELECT id,status FROM officers'))return result([{id:p[0],status:'Active'}])
    if(sql.startsWith('SELECT id,password_hash FROM officers'))return result(p[0]==='target@example.test'?[{id:'target',password_hash:hashes.target}]:[])
    if(sql.startsWith('UPDATE password_reset_tokens')){if(token)token.used=true;return result([])}
    if(sql.startsWith('INSERT INTO password_reset_tokens')){token={hash:p[0],officer:p[1],used:false};return result([{expires_at:'2099-01-01T00:00:00Z'}])}
    if(sql.startsWith('SELECT token_hash FROM password_reset_tokens'))return result(token && token.hash===p[0] && token.officer===p[1] && !token.used && !expired?[{token_hash:token.hash}]:[])
    if(sql.startsWith('UPDATE officers SET password_hash')){hashes[p[1]]=p[0];return result([])}
    if(sql.startsWith('DELETE FROM sessions')){sessionDeletes++;return result([])}
    if(sql.startsWith('INSERT INTO audit_events')){audits.push(p);return result([])}
    throw new Error(`Unexpected SQL ${sql}`)
  }
  pool.query=query;pool.connect=async()=>({query,release(){}})
  const app=createApp(),cookie=`${env.sessionCookieName}=synthetic`
  try {
    assert.equal((await request(app).post('/api/v1/officers/target/password-reset').send({currentPassword:password})).status,401)
    const issued=await request(app).post('/api/v1/officers/target/password-reset').set('Cookie',cookie).send({currentPassword:password})
    assert.equal(issued.status,200)
    const code=issued.body.data.code
    assert.equal(code.length,64);assert.notEqual(token.hash,code)
    const reset=()=>request(app).post('/api/v1/auth/reset-password').send({email:'target@example.test',code,newPassword:updated})
    expired=true;assert.equal((await reset()).status,422);expired=false
    assert.equal((await reset()).status,200)
    assert.equal(await bcrypt.compare(updated,hashes.target),true)
    assert.equal((await reset()).status,422)
    assert.equal((await request(app).post('/api/v1/auth/change-password').set('Cookie',cookie).send({currentPassword:'incorrect',newPassword:updated})).status,422)
    assert.equal((await request(app).post('/api/v1/auth/change-password').set('Cookie',cookie).send({currentPassword:password,newPassword:updated})).status,200)
    assert.equal(sessionDeletes,2)
    const logged=JSON.stringify(audits)
    for(const secret of [code,password,updated,hashes.target])assert.ok(!logged.includes(secret))
  }finally{pool.query=originalQuery;pool.connect=originalConnect}
})

test('congregation edits clear optional fields and preserve omitted values',async()=>{
  const original=pool.query
  const current={id:'church',name:'Synthetic church',code:'CODE',location:'Location',address:'Address',email:'synthetic@example.test',meeting_times:['9 AM'],status:'Active',notes:'Notes',revision:1}
  let values
  const result=rows=>({rows,rowCount:rows.length})
  pool.query=async(sql,p=[])=>{
    if(sql.includes('FROM sessions s'))return result([{id:'session',officer_id:'admin',assignment_id:'assignment',officer_status:'Active'}])
    if(sql.includes("FROM role_assignments WHERE officer_id=$1 AND status"))return result([{id:'assignment',role:'system-admin'}])
    if(sql.startsWith('SELECT * FROM congregations WHERE id'))return result([current])
    if(sql.startsWith('UPDATE congregations')){values=p;return result([{...current,address:p[3],email:p[4],notes:p[7]}])}
    throw new Error(`Unexpected SQL ${sql}`)
  }
  try {
    const response=await request(createApp()).patch('/api/v1/congregations/church').set('Cookie',`${env.sessionCookieName}=synthetic`).send({address:'',email:'',notes:''})
    assert.equal(response.status,200)
    assert.equal(values[3],null);assert.equal(values[4],null);assert.equal(values[7],null)
    assert.equal(values[1],'CODE');assert.equal(values[2],'Location')
  }finally{pool.query=original}
})

test('admin endpoints protect the final administrator and audit account and role mutations',async()=>{
  const originalQuery=pool.query,originalConnect=pool.connect
  const officer={id:'target',name:'Synthetic',email:'target@example.test',status:'Active',revision:1,password_hash:'PRIVATE-HASH'}
  const assignment={id:'target-role',officer_id:'target',role:'district-clerk',status:'Active',revision:1}
  const audits=[]
  let lastAdmin=false,writes=0
  const result=rows=>({rows,rowCount:rows.length})
  const query=async(sql,p=[])=>{
    if(sql.includes('FROM sessions s'))return result([{id:'session',officer_id:'admin',assignment_id:'assignment',officer_status:'Active'}])
    if(sql.includes("FROM role_assignments WHERE officer_id=$1 AND status"))return result([{id:'assignment',role:'system-admin'}])
    if(/^(BEGIN|COMMIT|ROLLBACK)$/.test(sql) || sql.includes('pg_advisory_xact_lock'))return result([])
    if(sql.includes('AS affects_admin'))return result([{affects_admin:lastAdmin,has_other:!lastAdmin}])
    if(sql.startsWith('SELECT * FROM officers'))return result([officer])
    if(sql.startsWith('SELECT * FROM role_assignments'))return result([assignment])
    if(sql.startsWith('SELECT id FROM role_assignments'))return result([])
    if(sql.startsWith('INSERT INTO audit_events')){audits.push(p);return result([])}
    if(sql.startsWith('INSERT INTO officers') || sql.startsWith('UPDATE officers')){writes++;return result([officer])}
    if(sql.startsWith('INSERT INTO role_assignments') || sql.startsWith('UPDATE role_assignments')){writes++;return result([assignment])}
    throw new Error(`Unexpected SQL ${sql}`)
  }
  pool.query=query;pool.connect=async()=>({query,release(){}})
  const app=createApp(),cookie=`${env.sessionCookieName}=synthetic`
  try {
    lastAdmin=true
    for(const [method,path,body]of [['patch','/officers/target',{status:'Suspended'}],['patch','/role-assignments/target-role',{role:'district-clerk',districtId:'chiraa'}],['post','/role-assignments/target-role/revoke',{reason:'Synthetic test'}]]){
      const response=await request(app)[method](`/api/v1${path}`).set('Cookie',cookie).send(body)
      assert.equal(response.status,409);assert.equal(response.body.error.code,'LAST_ADMINISTRATOR')
    }
    assert.equal(writes,0)
    lastAdmin=false
    assert.equal((await request(app).post('/api/v1/officers').set('Cookie',cookie).send({name:'Synthetic',email:'target@example.test',password:'Synthetic-password-123'})).status,201)
    assert.equal((await request(app).patch('/api/v1/officers/target').set('Cookie',cookie).send({name:'Updated synthetic'})).status,200)
    assert.equal((await request(app).post('/api/v1/role-assignments').set('Cookie',cookie).send({officerId:'target',role:'district-clerk',districtId:'chiraa'})).status,201)
    assert.equal((await request(app).post('/api/v1/role-assignments/target-role/revoke').set('Cookie',cookie).send({reason:'Synthetic revocation'})).status,200)
    assert.deepEqual(audits.map(row=>row[1]),['Account created','Account updated','Role assignment created','Role assignment revoked'])
    assert.ok(!JSON.stringify(audits).includes('PRIVATE-HASH'))
  }finally{pool.query=originalQuery;pool.connect=originalConnect}
})
