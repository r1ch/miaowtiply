import test from 'node:test'
import assert from 'node:assert/strict'
import { isOpen, setOpen } from '../js/tracker.js'

const memory = (start = {}) => { const m = new Map(Object.entries(start)); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), keys: () => [...m.keys()] } }

test('the tracker starts open, and stays as it was left', () => {
  const s = memory()
  assert.equal(isOpen(s, 1), true)
  setOpen(s, 1, false)
  assert.equal(isOpen(s, 1), false)
  assert.equal(isOpen(s, 1), false)
  assert.deepEqual(s.keys(), ['miaowtiply-tracker'])
})
test('a new step opens it once, then the choice counts again', () => {
  const s = memory()
  isOpen(s, 1); setOpen(s, 1, false)
  assert.equal(isOpen(s, 2), true)
  setOpen(s, 2, false)
  assert.equal(isOpen(s, 2), false)
})
test('going back a step does not open it', () => {
  const s = memory()
  isOpen(s, 4); setOpen(s, 4, false)
  assert.equal(isOpen(s, 3), false)
  assert.equal(isOpen(s, 4), true)
})
test('damaged or blocked storage leaves it open', () => {
  for (const bad of ['', '{', 'null', '{"step":"1","open":false}']) assert.equal(isOpen(memory({ 'miaowtiply-tracker': bad }), 1), true)
  const blocked = { getItem() { throw Error() }, setItem() { throw Error() } }
  assert.equal(isOpen(blocked, 1), true)
  setOpen(blocked, 1, false)
})
