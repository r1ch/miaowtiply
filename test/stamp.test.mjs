import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stamped } from '../tools/stamp.mjs'

test('index.html and version.json carry the current version (npm run stamp)', () => {
  const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8')
  const { html, version } = stamped()
  assert.equal(read('index.html'), html)
  assert.equal(read('version.json'), version)
})
