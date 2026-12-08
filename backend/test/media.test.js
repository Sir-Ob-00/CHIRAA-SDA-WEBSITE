import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import { getWcmAssetIds } from '../src/utils/wcm-media.js'
import { validateImageBuffer } from '../src/utils/image-validation.js'
import { createMediaDeliveryToken, verifyMediaDeliveryToken } from '../src/utils/media-delivery-token.js'

const assetId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'

test('WCM asset references are collected once from nested content', () => {
  assert.deepEqual(getWcmAssetIds({
    image: `asset:${assetId}`,
    sections: [{ image: `asset:${assetId}` }, { image: '/images/legacy.jpg' }],
  }), [assetId])
})

test('malformed asset references are rejected', () => {
  assert.throws(() => getWcmAssetIds({ image: 'asset:not-a-uuid' }), { status: 422 })
})

test('image validation checks file signature, declared MIME and byte limit', async () => {
  const image = await fs.readFile(new URL('../../frontend/public/images/1.jpg', import.meta.url))
  assert.equal((await validateImageBuffer(image, 'image/jpeg')).ext, 'jpg')
  await assert.rejects(validateImageBuffer(image, 'image/png'), { status: 422 })
  await assert.rejects(validateImageBuffer(Buffer.alloc(8 * 1024 * 1024 + 1), 'image/png'), { status: 413 })
})

test('private preview delivery tokens are scoped and expire after five minutes', () => {
  const now = 1_700_000_000_000
  const { expires, token } = createMediaDeliveryToken(assetId, now)
  assert.equal(expires - Math.floor(now / 1000), 300)
  assert.equal(verifyMediaDeliveryToken(assetId, String(expires), token, now), true)
  assert.equal(verifyMediaDeliveryToken(`${assetId}b`, String(expires), token, now), false)
  assert.equal(verifyMediaDeliveryToken(assetId, String(expires), token, now + 300_000), false)
})
