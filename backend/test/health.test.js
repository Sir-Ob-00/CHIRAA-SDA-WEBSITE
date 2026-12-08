import test from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { createApp } from '../src/app.js'

test('health endpoint returns an operational status', async () => {
  const response = await request(createApp()).get('/api/v1/health')
  assert.equal(response.status, 200)
  assert.deepEqual(response.body, { status: 'ok' })
})

test('unknown API endpoints return a structured 404', async () => {
  const response = await request(createApp()).get('/api/v1/not-a-real-endpoint')
  assert.equal(response.status, 404)
  assert.equal(response.body.error.code, 'NOT_FOUND')
})
