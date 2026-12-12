import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { pool } from '../src/config/db.js';
import { env } from '../src/config/env.js';

test('dashboard permissions reject missing assignments, suspended accounts and cross-scope writes', async () => {
  const originalQuery = pool.query;
  const originalConnect = pool.connect;
  let identity = 'local-department-leader';
  let writes = 0;
  const query = async (sql, params = []) => {
    const result = rows => ({ rows, rowCount: rows.length });
    if (/FROM sessions s/.test(sql)) return result([{ id: 'session', officer_id: 'officer', assignment_id: 'assignment', officer_status: identity === 'suspended' ? 'Suspended' : 'Active' }]);
    if (/FROM role_assignments/.test(sql)) return result(identity === 'unassigned' ? [] : [{ id: 'assignment', role: identity, church_id: identity.startsWith('local-') ? 'central' : null, department_id: identity.includes('department-leader') ? 'ay' : null }]);
    if (/FROM programmes WHERE id/.test(sql)) return result([{ id: 'programme', church_id: 'other', department_id: 'women', scope: 'congregation', status: 'Completed', revision: 1 }]);
    if (/FROM programme_reports WHERE id/.test(sql)) return result([{ id: 'report', church_id: 'other', department_id: 'women', status: 'Draft', revision: 1 }]);
    if (/pg_advisory_xact_lock|FROM idempotency_keys/.test(sql)) return result([]);
    if (/^(BEGIN|COMMIT|ROLLBACK)$/.test(sql)) return result([]);
    if (/^(INSERT|UPDATE|DELETE)/.test(sql.trim())) writes++;
    throw new Error(`Unexpected SQL: ${sql}`);
  };
  pool.query = query;
  pool.connect = async () => ({ query, release() {} });
  const app = createApp();
  const cookie = `${env.sessionCookieName}=test`;
  try {
    const paths = ['/dashboard/overview', '/members', '/programmes', '/clerk-reports', '/treasury/reports'];
    for (const path of paths) assert.equal((await request(app).get(`/api/v1${path}`)).status, 401, path);
    identity = 'unassigned';
    for (const path of paths) assert.equal((await request(app).get(`/api/v1${path}`).set('Cookie', cookie)).status, 403, path);
    identity = 'suspended';
    assert.equal((await request(app).get('/api/v1/dashboard/overview').set('Cookie', cookie)).status, 403);
    identity = 'local-department-leader';
    assert.equal((await request(app).get('/api/v1/programmes/programme').set('Cookie', cookie)).status, 403);
    assert.equal((await request(app).patch('/api/v1/programmes/programme').set('Cookie', cookie).send({ churchId: 'central', departmentId: 'ay', title: 'Reassigned' })).status, 403);
    assert.equal((await request(app).patch('/api/v1/programme-reports/report').set('Cookie', cookie).send({ summary: 'Changed' })).status, 403);
    assert.equal((await request(app).post('/api/v1/programme-reports/report/submit').set('Cookie', cookie).set('Idempotency-Key', 'submission').send({})).status, 403);
    identity = 'district-department-leader';
    assert.equal((await request(app).post('/api/v1/programme-reports/report/review').set('Cookie', cookie).set('Idempotency-Key', 'review').send({ outcome: 'approve' })).status, 403);
    identity = 'local-treasurer';
    assert.equal((await request(app).get('/api/v1/members').set('Cookie', cookie)).status, 403);
    assert.equal((await request(app).get('/api/v1/programme-reports').set('Cookie', cookie)).status, 403);
    assert.equal(writes, 0, 'Denied operations must not write business records');
  } finally { pool.query = originalQuery; pool.connect = originalConnect; }
});
