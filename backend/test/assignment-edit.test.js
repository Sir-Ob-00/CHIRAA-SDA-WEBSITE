import test from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { pool } from '../src/config/db.js'
import { env } from '../src/config/env.js'

test('admins can edit one active role and scope with validation, revisions and audit history', async () => {
  const originalQuery = pool.query, originalConnect = pool.connect
  let current = { id: 'target', officer_id: 'leader', role: 'district-department-leader', district_id: 'chiraa', church_id: null, department_id: 'ay', status: 'Active', revision: 1 }
  const other = { id: 'other', officer_id: 'leader', role: 'district-clerk', district_id: 'chiraa', status: 'Active' }
  const otherBefore = { ...other }
  const audit = []
  let duplicate = false, writes = 0
  const result = rows => ({ rows, rowCount: rows.length })
  const query = async (sql, params = []) => {
    if(/pg_advisory_xact_lock/.test(sql))return result([])
    if(/AS affects_admin/.test(sql))return result([{affects_admin:false,has_other:true}])
    if (/FROM sessions s/.test(sql)) return result([{ id: 'session', officer_id: params[0], assignment_id: params[0], officer_status: 'Active' }])
    if (/FROM role_assignments WHERE officer_id=\$1 AND status/.test(sql)) return result([{ id: params[1], role: params[1] === 'admin' ? 'system-admin' : 'district-department-leader' }])
    if (/FOR UPDATE/.test(sql)) return result(params[0] === 'target' ? [{ ...current }] : [])
    if (/^(BEGIN|COMMIT|ROLLBACK)$/.test(sql)) return result([])
    if (/FROM districts/.test(sql)) return result(params[0] === 'chiraa' ? [{ id: 'chiraa' }] : [])
    if (/FROM congregations/.test(sql)) return result(params[0] === 'central' && params[1] === 'chiraa' ? [{ id: 'central' }] : [])
    if (/FROM departments/.test(sql)) return result(['ay', 'music'].includes(params[0]) ? [{ id: params[0] }] : [])
    if (/SELECT id FROM role_assignments/.test(sql)) return result(duplicate ? [other] : [])
    if (/UPDATE role_assignments/.test(sql)) {
      writes++
      current = { ...current, role: params[0], district_id: params[1], church_id: params[2], department_id: params[3], revision: current.revision + 1 }
      return result([current])
    }
    if (/INSERT INTO audit_events/.test(sql)) { audit.push(params); return result([]) }
    throw new Error(`Unexpected SQL: ${sql}`)
  }
  pool.query = query
  pool.connect = async () => ({ query, release() {} })
  const app = createApp()
  const edit = (body, actor = 'admin', revision = current.revision) => request(app).patch('/api/v1/role-assignments/target').set('Cookie', `${env.sessionCookieName}=${actor}`).set('If-Match', `"rev-${revision}"`).send(body)
  const valid = { role: 'local-department-leader', districtId: 'chiraa', churchId: 'central', departmentId: 'music' }
  try {
    assert.equal((await request(app).patch('/api/v1/role-assignments/target').send(valid)).status, 401)
    assert.equal((await edit(valid, 'leader')).status, 403)
    assert.equal((await edit(valid, 'admin', 0)).status, 412)
    assert.equal((await edit({ ...valid, role: 'invalid' })).status, 422)
    for (const value of [{ ...valid, churchId: '' }, { ...valid, churchId: 'outside' }, { ...valid, departmentId: '' }, { ...valid, departmentId: 'missing' }, { ...valid, districtId: 'missing' }]) {
      assert.equal((await edit(value)).status, 422)
    }
    duplicate = true
    assert.equal((await edit(valid)).status, 409)
    duplicate = false
    current.status = 'Revoked'
    assert.equal((await edit(valid)).status, 409)
    current.status = 'Active'
    assert.equal(writes, 0)
    const saved = await edit(valid)
    assert.equal(saved.status, 200)
    assert.equal(saved.body.data.id, 'target')
    assert.equal(saved.body.data.officer_id, 'leader')
    assert.equal(saved.body.data.church_id, 'central')
    assert.equal(saved.body.data.department_id, 'music')
    assert.equal(saved.headers.etag, '"rev-2"')
    assert.deepEqual(other, otherBefore)
    assert.equal(JSON.parse(audit[0][4]).role, 'district-department-leader')
    assert.equal(JSON.parse(audit[0][5]).role, 'local-department-leader')
    assert.equal((await edit({ ...valid, role: 'district-clerk' })).status, 200)
    assert.equal(current.church_id, null)
    assert.equal(current.department_id, null)
    assert.equal((await edit({ ...valid, role: 'system-admin' })).status, 200)
    assert.equal(current.district_id, null)
    assert.equal(audit.length, 3)
  } finally { pool.query = originalQuery; pool.connect = originalConnect }
})
