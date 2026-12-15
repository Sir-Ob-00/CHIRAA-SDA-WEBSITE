import test from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { pool } from '../src/config/db.js'
import { env } from '../src/config/env.js'

test('workspace and reporting settings validate input, enforce admin writes and record changes', async () => {
  const originalQuery = pool.query, originalConnect = pool.connect
  let settings = { id: 1, district_label: 'Chiraa District', support_email: 'support@example.com', show_reminders: true }
  const periods = [], audit = [], quarters = []
  const result = rows => ({ rows, rowCount: rows.length })
  const query = async (sql, params = []) => {
    if (/FROM sessions s/.test(sql)) return result([{ id: 'session', officer_id: params[0], assignment_id: params[0], officer_status: 'Active' }])
    if (/FROM role_assignments/.test(sql)) return result([{ id: params[1], role: params[1] === 'admin' ? 'system-admin' : 'local-church-clerk' }])
    if (/^(BEGIN|COMMIT|ROLLBACK)$/.test(sql) || /pg_advisory_xact_lock/.test(sql)) return result([])
    if (/SELECT .*FROM settings/.test(sql)) return result([{ ...settings }])
    if (/UPDATE settings/.test(sql)) { settings = { ...settings, district_label: params[0], support_email: params[1], show_reminders: params[2] }; return result([]) }
    if (/SELECT .*FROM reporting_periods WHERE id/.test(sql)) return result(periods.filter(row => row.id === params[0]).map(row => ({ ...row })))
    if (/INSERT INTO reporting_periods/.test(sql)) { const row = { id: params[0], label: params[1], starts_on: params[2], ends_on: params[3], status: params[4] }; periods.push(row); return result([row]) }
    if (/INSERT INTO reporting_quarters/.test(sql)) { quarters.push(params); return result([]) }
    if (/UPDATE reporting_periods/.test(sql)) { const row = periods.find(row => row.id === params[1]); row.status = params[0]; return result([row]) }
    if (/INSERT INTO audit_events/.test(sql)) { audit.push(params); return result([]) }
    throw new Error(`Unexpected SQL: ${sql}`)
  }
  pool.query = query
  pool.connect = async () => ({ query, release() {} })
  const app = createApp()
  const as = (method, path, actor = 'admin') => request(app)[method](`/api/v1${path}`).set('Cookie', `${env.sessionCookieName}=${actor}`)
  try {
    assert.equal((await request(app).get('/api/v1/me/workspace-settings')).status, 401)
    assert.equal((await as('get', '/me/workspace-settings', 'clerk')).body.data.support_email, 'support@example.com')
    assert.equal((await as('patch', '/settings', 'clerk').send({ districtLabel: 'Changed' })).status, 403)
    assert.equal((await as('patch', '/settings').send({ districtLabel: ' ' })).status, 422)
    assert.equal((await as('patch', '/settings').send({ supportEmail: 'invalid' })).status, 422)
    const saved = await as('patch', '/settings').send({ districtLabel: ' Chiraa Administration ', supportEmail: 'office@example.com', showReminders: false })
    assert.equal(saved.status, 200)
    assert.equal(saved.body.data.districtLabel, 'Chiraa Administration')
    assert.equal(settings.show_reminders, false)
    assert.equal((await as('get', '/me/workspace-settings', 'clerk')).body.data.support_email, 'office@example.com')
    assert.equal(audit[0][1], 'Workspace settings updated')
    assert.equal((await as('post', '/reporting-periods', 'clerk').send({ id: '2028-02' })).status, 403)
    for (const id of ['2028-13', '2028-00', 'not-a-month', '1999-01']) assert.equal((await as('post', '/reporting-periods').send({ id })).status, 422)
    const created = await as('post', '/reporting-periods').send({ id: '2028-02', status: 'Upcoming' })
    assert.equal(created.status, 201)
    assert.equal(created.body.data.ends_on, '2028-02-29')
    assert.equal(created.body.data.label, 'February 2028')
    assert.deepEqual(quarters[0], ['2028-Q1', 'Q1 2028', '2028-01-01', '2028-03-31', '2028-02'])
    assert.equal((await as('post', '/reporting-periods').send({ id: '2028-02' })).status, 409)
    assert.equal((await as('patch', '/reporting-periods/2028-02', 'clerk').send({ status: 'Open' })).status, 403)
    assert.equal((await as('patch', '/reporting-periods/2028-02').send({ status: 'invalid' })).status, 422)
    assert.equal((await as('patch', '/reporting-periods/missing').send({ status: 'Open' })).status, 404)
    const opened = await as('patch', '/reporting-periods/2028-02').send({ status: 'Open' })
    assert.equal(opened.status, 200)
    assert.equal(opened.body.data.status, 'Open')
    assert.equal(audit.length, 3)
    assert.equal(JSON.parse(audit[2][4]).status, 'Upcoming')
    assert.equal(JSON.parse(audit[2][5]).status, 'Open')
  } finally { pool.query = originalQuery; pool.connect = originalConnect }
})
