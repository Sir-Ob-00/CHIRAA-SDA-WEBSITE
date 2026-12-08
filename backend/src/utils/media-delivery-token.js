import { createHmac, timingSafeEqual } from 'node:crypto'
import { env } from '../config/env.js'

const lifetimeSeconds = 5 * 60

export function createMediaDeliveryToken(assetId, now = Date.now()) {
  const expires = Math.floor(now / 1000) + lifetimeSeconds
  const signature = createHmac('sha256', env.sessionSecret)
    .update(`${assetId}:${expires}`)
    .digest('base64url')
  return { expires, token: signature }
}

export function verifyMediaDeliveryToken(assetId, expires, token, now = Date.now()) {
  if (!/^\d+$/.test(expires) || Number(expires) <= Math.floor(now / 1000)) return false
  const expected = createHmac('sha256', env.sessionSecret)
    .update(`${assetId}:${expires}`)
    .digest()
  let actual
  try {
    actual = Buffer.from(token, 'base64url')
  } catch {
    return false
  }
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}
