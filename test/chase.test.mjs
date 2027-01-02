import test from 'node:test'
import assert from 'node:assert/strict'
import { CHASES, nextChase } from '../js/chase.js'

test('the bar is never the same twice running, every one turns up, and the paw is still among them', () => {
  const seen = {}
  let last, seed = 7
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  for (let i = 0; i < 2000; i++) { const now = nextChase(last, random); assert.ok(CHASES.includes(now)); assert.notEqual(now, last); seen[last = now] = (seen[now] ?? 0) + 1 }
  assert.deepEqual(Object.keys(seen).sort(), [...CHASES].sort())
  assert.ok(seen.paw > 200 && seen.turned < seen.paw / 2)
  for (const end of [0, .999999]) assert.ok(CHASES.includes(nextChase('wool', () => end)))
})
