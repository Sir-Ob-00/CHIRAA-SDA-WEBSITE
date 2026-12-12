import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { pool } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { wcmSections } from '../../frontend/src/content/defaults.js';

test('WCM HTTP authentication, publication, revisions, validation and public retrieval', async () => {
  // Exercise the real routers, middleware and transactions with an isolated DB adapter.
  const originalQuery = pool.query;
  const originalConnect = pool.connect;
  const rows = new Map();
  const query = async (sql, params = []) => {
    const result = values => ({ rows: values, rowCount: values.length });
    if (/FROM sessions s/.test(sql)) return result([{ id: 'session', officer_id: params[0], assignment_id: 'assignment' }]);
    if (/FROM role_assignments/.test(sql)) return result([{ id: 'assignment', role: params[0] === 'editor' ? 'system-admin' : 'member' }]);
    if (/FROM content_assignments/.test(sql)) return result([]);
    if (/^(BEGIN|COMMIT|ROLLBACK)$/.test(sql)) return result([]);
    if (/INSERT INTO wcm_sections/.test(sql)) {
      const row = { value: JSON.parse(params[1]), revision: params[2] };
      rows.set(params[0], row);
      return result([row]);
    }
    if (/FROM wcm_sections WHERE/.test(sql)) return result(rows.has(params[0]) ? [rows.get(params[0])] : []);
    if (/FROM wcm_sections/.test(sql)) return result([...rows].map(([section_id, row]) => ({ section_id, ...row })));
    if (/FROM wcm_pages|media_asset_references|DELETE FROM media_asset_references/.test(sql)) return result([]);
    throw new Error(`Unexpected test SQL: ${sql}`);
  };
  pool.query = query;
  pool.connect = async () => ({ query, release() {} });
  const app = createApp();
  const editor = () => request(app).put('/api/v1/wcm/sections/sabbath-school').set('Cookie', `${env.sessionCookieName}=editor`);
  try {
    assert.equal((await request(app).get('/api/v1/wcm/sections')).status, 401);
    const list = await request(app).get('/api/v1/wcm/sections').set('Cookie', `${env.sessionCookieName}=editor`);
    assert.equal(list.status, 200);
    assert.equal(list.body.data.length, wcmSections.length);
    assert.equal(list.body.data.find(row => row.id === 'sabbath-school').publicPath, '/departments/sabbath-school');
    assert.equal((await request(app).get('/api/v1/public/content/sabbath-school')).status, 404);
    const value = { title: 'Published Sabbath School', sections: [{ title: 'Mission', description: 'Published text' }] };
    const denied = await request(app).put('/api/v1/wcm/sections/sabbath-school').set('Cookie', `${env.sessionCookieName}=viewer`).send(value);
    assert.equal(denied.status, 403);
    assert.equal((await editor().send({ linkUrl: 'javascript:alert(1)' })).status, 422);
    assert.equal((await editor().send({ linkUrl: '//untrusted.example' })).status, 422);
    const saved = await editor().set('If-Match', '"rev-0"').send(value);
    assert.equal(saved.status, 200);
    assert.equal(saved.headers.etag, '"rev-1"');
    const loaded = await request(app).get('/api/v1/wcm/sections/sabbath-school').set('Cookie', `${env.sessionCookieName}=editor`);
    assert.deepEqual(loaded.body.data, value);
    assert.equal((await editor().set('If-Match', '"rev-0"').send({ title: 'Stale' })).status, 412);
    const publicPage = await request(app).get('/api/v1/public/content/sabbath-school');
    assert.equal(publicPage.status, 200);
    assert.deepEqual(publicPage.body.data, value);
    const all = await request(app).get('/api/v1/public/website-content');
    assert.equal(all.status, 200);
    assert.deepEqual(all.body.data.sections['sabbath-school'], value);
    assert.equal((await request(app).get('/api/v1/public/content/unknown')).status, 404);
    assert.equal((await request(app).put('/api/v1/wcm/sections/unknown').set('Cookie', `${env.sessionCookieName}=editor`).send({})).status, 404);
  } finally {
    pool.query = originalQuery;
    pool.connect = originalConnect;
  }
});
