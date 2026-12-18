import test from 'node:test'
import assert from 'node:assert/strict'
import { notifyReport } from '../src/utils/notifications.js'

test('report notifications use scoped recipients and omit private report narratives',async()=>{
  const calls=[],client={query:async(sql,values)=>calls.push({sql,values})}
  const req={auth:{officerId:'actor'},assignment:{district_id:'district'}}
  await notifyReport(client,req,{kind:'treasury',report:{id:'report',church_id:'church',period_id:'2026-12',summary:'PRIVATE'},submitted:true})
  assert.deepEqual(calls[0].values[5],['district-treasury'])
  assert.equal(calls[0].values[2],'/cdsdac/treasury-inbox/report')
  assert.ok(!JSON.stringify(calls[0].values).includes('PRIVATE'))
  await notifyReport(client,req,{kind:'programme',report:{id:'report',church_id:'church',department_id:'department'},status:'Returned'})
  assert.deepEqual(calls[1].values[5],['local-church-clerk','local-department-leader'])
  assert.equal(calls[1].values[8],false)
  assert.equal(calls[1].values[9],'department')
})
