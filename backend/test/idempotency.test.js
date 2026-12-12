import test from 'node:test';
import assert from 'node:assert/strict';
import { guardIdempotency } from '../src/middleware/idempotency.js';

test('write guard locks before checking retries and rejects saved requests', async () => {
  const calls = [];
  let saved = false;
  const client = { query: async (sql, params) => {
    calls.push({ sql, params });
    return { rowCount: sql.includes('FROM idempotency_keys') && saved ? 1 : 0 };
  } };
  const req = { auth: { officerId: 'officer' }, idempotencyKey: 'request' };
  await guardIdempotency(client, req);
  assert.match(calls[0].sql, /pg_advisory_xact_lock/);
  assert.deepEqual(calls[1].params, ['officer', 'request']);
  saved = true;
  await assert.rejects(guardIdempotency(client, req), { status: 409, code: 'DUPLICATE_REQUEST' });
});
