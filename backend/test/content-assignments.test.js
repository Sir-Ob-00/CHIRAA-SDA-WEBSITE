import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { pool } from '../src/config/db.js';
import { env } from '../src/config/env.js';

test('admin can grant, replace and revoke WCM access; contributors cannot publish', async () => {
  const originalQuery = pool.query, originalConnect = pool.connect;
  const grants = [], audit = [];
  let officerStatus = 'Active';
  const query = async (sql, params = []) => {
    const result = rows => ({ rows, rowCount: rows.length });
    if (/FROM sessions s/.test(sql)) return result([{ id: 'session', officer_id: params[0], assignment_id: params[0], officer_status: 'Active' }]);
    if (/FROM role_assignments/.test(sql)) return result([{ id: params[1], role: params[1] === 'admin' ? 'system-admin' : 'local-church-clerk' }]);
    if (/^(BEGIN|COMMIT|ROLLBACK)$/.test(sql) || /pg_advisory_xact_lock/.test(sql)) return result([]);
    if (/SELECT id,status FROM officers/.test(sql)) return result(params[0] === 'missing' ? [] : [{ id: params[0], status: officerStatus }]);
    if (/UPDATE content_assignments/.test(sql)) {
      const matches = grants.filter(row => row.status === 'Active' && (sql.includes('officer_id=$1') ? row.officer_id === params[0] : row.id === params[0]));
      matches.forEach(row => { row.status = 'Revoked'; });
      return result(matches);
    }
    if (/INSERT INTO content_assignments/.test(sql)) {
      const row = { id: `grant-${grants.length}`, officer_id: params[0], permission: params[1], status: 'Active' };
      grants.push(row); return result([row]);
    }
    if (/INSERT INTO audit_events/.test(sql)) { audit.push(params); return result([]); }
    if (/FROM content_assignments/.test(sql)) {
      let rows = grants.filter(row => !sql.includes('WHERE') || (row.officer_id === params[0] && row.status === 'Active'));
      if (sql.includes("permission='district-editor'")) rows = rows.filter(row => row.permission === 'district-editor');
      return result(rows);
    }
    if (/FROM wcm_sections/.test(sql)) return result([]);
    throw new Error(`Unexpected test SQL: ${sql}`);
  };
  pool.query = query; pool.connect = async () => ({ query, release() {} });
  const app = createApp();
  const as = (method, path, actor = 'admin') => request(app)[method](`/api/v1${path}`).set('Cookie', `${env.sessionCookieName}=${actor}`);
  try {
    assert.equal((await request(app).get('/api/v1/content-assignments')).status, 401);
    assert.equal((await as('post', '/content-assignments', 'user').send({ officerId: 'user', permission: 'district-editor' })).status, 403);
    assert.equal((await as('post', '/content-assignments').send({ officerId: 'user', permission: 'invalid' })).status, 422);
    assert.equal((await as('post', '/content-assignments').send({ officerId: 'missing', permission: 'district-editor' })).status, 404);
    officerStatus = 'Suspended';
    assert.equal((await as('post', '/content-assignments').send({ officerId: 'user', permission: 'district-editor' })).status, 409);
    officerStatus = 'Active';
    const granted = await as('post', '/content-assignments').send({ officerId: 'user', permission: 'district-editor' });
    assert.equal(granted.status, 201);
    assert.equal((await as('get', '/wcm/sections', 'user')).status, 200);
    const replacement = await as('post', '/content-assignments').send({ officerId: 'user', permission: 'local-contributor' });
    assert.equal(replacement.status, 201);
    assert.equal(grants.filter(row => row.status === 'Active').length, 1);
    assert.equal((await as('get', '/wcm/sections', 'user')).status, 200);
    assert.equal((await as('put', '/wcm/sections/about', 'user').send({ title: 'Forbidden' })).status, 403);
    assert.equal((await as('post', `/content-assignments/${replacement.body.data.id}/revoke`).send({ reason: '' })).status, 422);
    assert.equal((await as('post', `/content-assignments/${replacement.body.data.id}/revoke`).send({ reason: 'Access no longer needed' })).status, 200);
    assert.equal((await as('get', '/wcm/sections', 'user')).status, 403);
    assert.equal(audit.length, 3);
    assert.equal((await as('get', '/content-assignments')).body.data.length, 2);
  } finally { pool.query = originalQuery; pool.connect = originalConnect; }
});
