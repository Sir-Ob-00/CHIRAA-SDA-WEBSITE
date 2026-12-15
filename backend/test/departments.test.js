import test from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { pool } from '../src/config/db.js'
import { env } from '../src/config/env.js'

test('department creation validates fields, restricts roles, persists details and records an audit event', async () => {
  const originalQuery = pool.query, originalConnect = pool.connect
  const departments = [], audit = []
  const result = rows => ({ rows, rowCount: rows.length })
  const query = async (sql, params = []) => {
    if (/FROM sessions s/.test(sql)) return result([{ id: 'session', officer_id: params[0], assignment_id: params[0], officer_status: 'Active' }])
    if (/FROM role_assignments/.test(sql)) return result([{ id: params[1], role: params[1] }])
    if (/^(BEGIN|COMMIT|ROLLBACK)$/.test(sql) || /pg_advisory_xact_lock/.test(sql)) return result([])
    if (/SELECT id FROM departments/.test(sql)) return result(departments.filter(row => row.id !== params[2] && (row.name.toLowerCase() === params[0].toLowerCase() || row.full_name.toLowerCase() === params[1].toLowerCase())))
    if (/SELECT \* FROM departments WHERE id=.*FOR UPDATE/.test(sql)) return result(departments.filter(row => row.id === params[0]).map(row => ({ ...row })))
    if (/UPDATE departments/.test(sql)) {
      const index = departments.findIndex(row => row.id === params[4])
      departments[index] = { ...departments[index], name: params[0], full_name: params[1], notes: params[2], color: params[3], revision: departments[index].revision + 1 }
      return result([departments[index]])
    }
    if (/INSERT INTO departments/.test(sql)) {
      const row = { id: `department-${departments.length + 1}`, name: params[0], full_name: params[1], notes: params[2], color: params[3], status: 'Active', revision: 1 }
      departments.push(row)
      return result([row])
    }
    if (/INSERT INTO audit_events/.test(sql)) { audit.push(params); return result([]) }
    if (/SELECT \* FROM departments WHERE status/.test(sql)) return result(departments.filter(row => row.status === params[0]))
    throw new Error(`Unexpected SQL: ${sql}`)
  }
  pool.query = query
  pool.connect = async () => ({ query, release() {} })
  const app = createApp()
  const create = (body, role = 'system-admin') => request(app).post('/api/v1/departments').set('Cookie', `${env.sessionCookieName}=${role}`).send(body)
  const valid = { name: ' Health ', fullName: ' Health Ministries ', notes: ' Community health outreach. ', color: '#7c3aed' }
  try {
    assert.equal((await request(app).post('/api/v1/departments').send(valid)).status, 401)
    for (const role of ['district-pastor', 'district-clerk', 'local-church-clerk', 'district-treasury', 'local-treasurer', 'district-department-leader', 'local-department-leader']) {
      assert.equal((await create(valid, role)).status, 403, role)
    }
    for (const body of [{}, { name: ' ', fullName: 'Health Ministries' }, { name: 'Health', fullName: '' }, { name: 'x'.repeat(121), fullName: 'Health Ministries' }]) {
      assert.equal((await create(body)).status, 422)
    }
    assert.equal(departments.length, 0, 'Invalid and unauthorized requests do not create departments')
    assert.equal((await create({ ...valid, color: 'invalid' })).status, 422)
    const response = await create(valid)
    assert.equal(response.status, 201)
    assert.deepEqual(response.body.data, { id: 'department-1', name: 'Health', full_name: 'Health Ministries', notes: 'Community health outreach.', color: '#7c3aed', status: 'Active', revision: 1 })
    assert.equal(response.headers.location, '/api/v1/departments/department-1')
    assert.equal(response.headers.etag, '"rev-1"')
    assert.equal(audit.length, 1)
    assert.equal(audit[0][1], 'Department created')
    assert.equal((await create({ name: 'health', fullName: 'Another ministry' })).status, 409)
    assert.equal((await create({ name: 'Another name', fullName: 'health ministries' })).status, 409)
    assert.equal(departments.length, 1)
    assert.equal(audit.length, 1)
    const listed = await request(app).get('/api/v1/departments').set('Cookie', `${env.sessionCookieName}=system-admin`)
    assert.equal(listed.body.data[0].name, 'Health')
    assert.equal(listed.body.data[0].color, '#7c3aed')
    const patch = (body, actor = 'system-admin', revision = 1, id = 'department-1') => request(app).patch(`/api/v1/departments/${id}`).set('Cookie', `${env.sessionCookieName}=${actor}`).set('If-Match', `"rev-${revision}"`).send(body)
    assert.equal((await request(app).patch('/api/v1/departments/department-1').send({ name: 'Health' })).status, 401)
    assert.equal((await patch({ name: 'Health' }, 'district-clerk')).status, 403)
    assert.equal((await patch({ color: 'invalid' })).status, 422)
    assert.equal((await patch({ name: ' ' })).status, 422)
    assert.equal((await patch({})).status, 422)
    assert.equal((await patch({ name: 'Health' }, 'system-admin', 0)).status, 412)
    assert.equal((await patch({ name: 'Health' }, 'system-admin', 1, 'missing')).status, 404)
    departments.push({ id: 'other', name: 'Music', full_name: 'Music Ministry', color: '#2563eb', status: 'Active', revision: 1 })
    assert.equal((await patch({ name: 'music' })).status, 409)
    assert.equal((await patch({ fullName: 'music ministry' })).status, 409)
    const edited = await patch({ name: 'Health & Wellness', fullName: 'Health and Wellness Ministry', notes: '', color: '#047857' })
    assert.equal(edited.status, 200)
    assert.equal(edited.body.data.id, 'department-1')
    assert.equal(edited.body.data.notes, null, 'Descriptions can be cleared')
    assert.equal(edited.body.data.color, '#047857')
    assert.equal(edited.body.data.status, 'Active')
    assert.equal(edited.headers.etag, '"rev-2"')
    assert.equal(audit.length, 2)
    assert.equal(audit[1][1], 'Department updated')
    assert.equal(JSON.parse(audit[1][4]).name, 'Health')
    assert.equal(JSON.parse(audit[1][5]).name, 'Health & Wellness')
    const partial = await patch({ notes: 'Updated description' }, 'system-admin', 2)
    assert.equal(partial.status, 200)
    assert.equal(partial.body.data.color, '#047857', 'Partial edits retain the chosen color')
    assert.equal(partial.body.data.full_name, 'Health and Wellness Ministry')
  } finally { pool.query = originalQuery; pool.connect = originalConnect }
})
