import test from 'node:test'
import assert from 'node:assert/strict'
import { square, VIEWS, learnedOverTime, median } from '../js/progress.js'
import { record } from '../js/learning.js'
import { newGame } from '../js/game.js'
import { qr } from '../js/qr.js'

const D = n => `2027-01-0${n}`

test('squares show what was recorded, and nothing when nothing was', () => {
  const s = newGame()
  assert.deepEqual(Object.values(VIEWS).map(v => [v.shade(square(s, 'x', 7, 8)), v.label(square(s, 'x', 7, 8))]), [[0, ''], [0, ''], [0, '']])
  record(s, '7x8', { right: true, ms: 2000, today: D(1) })
  record(s, '7x8', { right: false, ms: 9000, today: D(1) })
  record(s, '7x8', { right: true, ms: 2960, today: D(2) })
  const q = square(s, 'x', 8, 7)
  assert.deepEqual([q.text, q.known, q.seen, q.right, q.scored, q.speed], ['8 × 7 = 56', 'nearly', 3, 2, 3, 2480])
  assert.deepEqual([VIEWS.accuracy.label(q), VIEWS.accuracy.shade(q), VIEWS.speed.label(q), VIEWS.speed.shade(q)], ['67', 1, '2.4', 3])
  record(s, '56/7', { right: true, ms: 4000, today: D(1) })
  assert.deepEqual([square(s, '/', 7, 8).text, square(s, '/', 7, 8).seen, square(s, '/', 8, 7).seen], ['56 ÷ 7 = 8', 1, 0])
})

test('questions from before right answers were counted show no accuracy', () => {
  const s = newGame()
  s.facts['2x3'] = { days: [D(1)], seen: 4, scored: 0, right: 0, times: [], on: D(1) }
  const q = square(s, 'x', 2, 3)
  assert.deepEqual([q.known, q.accuracy, q.speed, VIEWS.accuracy.label(q)], ['learning', null, null, ''])
})

test('learned over time adds up from the day each was learned', () => {
  const s = newGame()
  for (const [id, days] of [['2x3', [1, 2, 3]], ['2x4', [1, 2, 3]], ['2x5', [2, 3, 5]], ['2x6', [1, 2]]]) for (const d of days) record(s, id, { right: true, ms: 1000, today: D(d) })
  assert.deepEqual(learnedOverTime(s), [[D(3), 2], [D(5), 3]])
  assert.deepEqual([median([]), median([3, 1, 2]), median([4, 1, 2, 3])], [null, 2, 2.5])
})

test('the QR code has not changed since a real reader read it', () => {
  const rows = qr('https://bradi.sh/miaowtiply/#player=12345678-1234-4123-8123-123456789abc')
  let h = 0
  for (const on of rows.flat()) h = (h * 31 + on) >>> 0
  assert.equal(h, 2938377254)
  assert.throws(() => qr('x'.repeat(107)))
})
