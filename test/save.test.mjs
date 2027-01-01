import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { deviceStore } from '../js/save.js'
import { record } from '../js/learning.js'
import { adopt } from '../js/game.js'
import { KEEP } from '../js/config.js'

const first = readFileSync(new URL('./fixtures/save-first-version.json', import.meta.url), 'utf8').trim()
const box = text => { const m = new Map(text ? [['miaowtiply', text]] : []); return { m, getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) } }

test('a game saved by the first live version keeps everything and invents nothing', async () => {
  const before = JSON.parse(first), state = await deviceStore(box(first)).load()
  for (const key of Object.keys(before).filter(k => k !== 'facts')) assert.deepEqual(state[key], before[key], key)
  for (const [id, fact] of Object.entries(before.facts)) {
    for (const key of Object.keys(fact)) assert.deepEqual(state.facts[id][key], fact[key])
    assert.deepEqual([state.facts[id].scored, state.facts[id].right, state.facts[id].times], [0, 0, []])
  }
  assert.deepEqual(state.daily, {})
  record(state, '2x3', { right: true, ms: 2100.4, today: '2027-01-02' })
  const f = state.facts['2x3']
  assert.deepEqual([f.seen, f.scored, f.right, f.times, f.days.length], [3, 1, 1, [2100], 2])
  assert.deepEqual(state.daily, { '2027-01-02': [1, 1] })
})

test('a first-version game with a cat keeps the cat', async () => {
  const before = JSON.parse(first)
  before.stage = 'choose'
  adopt(before, 'grey', 'Moon', '2027-01-01')
  const state = await deviceStore(box(JSON.stringify(before))).load()
  assert.deepEqual(state.cat, before.cat)
})

test('history is capped', () => {
  const s = JSON.parse(first); s.daily = {}
  for (let i = 0; i < KEEP.days + 50; i++) record(s, '7x8', { right: i % 2 === 0, ms: 999999, today: new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10) })
  assert.equal(Object.keys(s.daily).length, KEEP.days)
  assert.deepEqual(s.facts['7x8'].times, Array(KEEP.times).fill(KEEP.slowestMs))
  assert.equal(s.facts['7x8'].right, (KEEP.days + 50) / 2)
  assert.ok(!s.daily['2027-01-01'])
})
