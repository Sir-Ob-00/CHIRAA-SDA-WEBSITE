import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isStarterSection } from '../src/utils/website-defaults.js'
test('only exact untouched starter content is eligible for completion', () => {
  const starter = { revision: 1, value: { title: 'About Chiraa District SDA', sections: [] } }
  assert.ok(isStarterSection('about', starter))
  assert.ok(!isStarterSection('about', { ...starter, revision: 2 }))
  assert.ok(!isStarterSection('about', { ...starter, value: { ...starter.value, intro: 'Our edited introduction' } }))
  assert.ok(!isStarterSection('about', { ...starter, value: { ...starter.value, title: 'Our church' } }))
  assert.ok(!isStarterSection('gallery', starter))
})
