// Young mode, and just multiplying
import test from 'node:test'
import assert from 'node:assert/strict'
import { factsFor, question, parse, activeTables } from '../js/facts.js'
import { record, isLearned, pickRound, pickVisit, learnedShare } from '../js/learning.js'
import { createRound } from '../js/round.js'
import { dots, ROW_COLOURS } from '../js/dots.js'
import { square } from '../js/progress.js'
import { newGame } from '../js/game.js'
import { TABLES } from '../js/config.js'

const T = '2027-01-01', day = n => new Date(Date.UTC(2027, 0, 1 + n)).toISOString().slice(0, 10)
const game = settings => { const s = newGame(); Object.assign(s.settings, settings); return s }
const first = q => { const [x, op, y] = q.text.split(' '); return Number(op === '×' ? x : y) }
// A question may follow itself only at the very end, when at most one other is left
const noneTogether = asked => asked.forEach((q, i) => { if (q.id === asked[i + 1]?.id) assert.ok(new Set(asked.slice(i).map(x => x.id)).size <= 2, q.text) })
const repeats = list => list.slice(1).filter((q, i) => q.id === list[i].id).length

test('3 × 4 is 3 rows of 4, 12 ÷ 3 is rows of 3, and the total is never written', () => {
  assert.deepEqual([question('3x4', 3), question('3x4', 4), question('12/3')].map(q => [q.text, q.rows, q.each]), [['3 × 4', 3, 4], ['4 × 3', 4, 3], ['12 ÷ 3', 4, 3]])
  for (const id of factsFor([...TABLES.start, 1, 11, 12])) {
    const q = question(id), svg = dots(q)
    assert.equal(svg.match(/<circle/g).length, q.rows * q.each)
    assert.equal(svg.match(/class="dot-row"/g).length, q.rows)
    assert.ok(!svg.includes('<text'))
    if (!q.division) assert.ok(!svg.match(/aria-label="([^"]*)"/)[1].split(' ').includes(String(q.answer)) || [q.rows, q.each].includes(q.answer))
  }
  assert.deepEqual([...dots(question('3x4'), true).matchAll(/<text[^>]*>(\d+)/g)].map(m => m[1]), ['4', '8', '12'])
})

test('rows next to each other differ in brightness, so colour is not needed to tell them apart', () => {
  const light = hex => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b }
  ROW_COLOURS.forEach(([fill], i) => {
    const a = light(fill), b = light(ROW_COLOURS[(i + 1) % ROW_COLOURS.length][0])
    assert.ok((Math.max(a, b) + .05) / (Math.min(a, b) + .05) > 3)
  })
})

test('answers with dots are practice, and change nothing about speed, learned or the 11s and 12s', () => {
  const s = game()
  for (const d of [0, 1]) record(s, '2x3', { right: true, ms: 1000, today: day(d) })
  const before = structuredClone(s.facts['2x3'])
  for (let d = 2; d < 9; d++) record(s, '2x3', { right: d !== 5, ms: 900, today: day(d), dots: true })
  const f = s.facts['2x3']
  assert.deepEqual([f.days, f.times, f.seen, f.scored, f.right], [before.days, before.times, 9, 9, 8])
  assert.equal(square(s, 'x', 2, 3).known, 'nearly')
  record(s, '2x3', { right: true, ms: 1000, today: day(9) }) // dots off again: carries straight on
  assert.ok(isLearned(f))
  s.laterUnlocked = true; s.settings.young = true
  assert.deepEqual(activeTables(s), TABLES.start)
  s.settings.young = false
  assert.ok(activeTables(s).includes(12))
})

test('just multiply: dividing is never asked or counted, its history stays, and old saves mean both', () => {
  assert.equal(factsFor([2, 10], false).length, 17)
  const s = game({ divide: false }), history = { ...record(s, '12/3', { right: true, ms: 1000, today: T }) }
  for (let r = 0; r < 40; r++) for (const q of [...pickRound(s, day(r)), ...pickVisit(s)]) { assert.ok(!q.division); record(s, q.id, { right: true, ms: 2000, today: day(r) }) }
  assert.deepEqual(s.facts['12/3'], history)
  assert.equal(learnedShare(s, TABLES.start, false), 1)
  assert.ok(s.laterUnlocked && learnedShare(s, TABLES.start) < .7)
  assert.equal(new Set(pickRound(game(), T).map(q => q.division)).size, 2)
})

test('100 young rounds of 2s and 10s: both tables each time, everything asked, no repeat back to back', () => {
  for (const divide of [false, true]) {
    const s = game({ tables: [2, 10], young: true, divide }), all = new Set(), total = factsFor([2, 10], divide).length
    let within = 0
    for (let r = 0; r < 100; r++) {
      const list = pickRound(s, day(r >> 2)), tables = list.map(first)
      assert.deepEqual([list.length, new Set(list.map(q => q.id)).size, repeats(list)], [15, 15, 0])
      const twos = tables.filter(t => t === 2).length
      assert.ok(twos >= 5 && twos <= 10 && tables.every(t => t === 2 || t === 10), `${twos} from the 2s`)
      const round = createRound(list), asked = []
      while (!round.finished) {
        const q = round.current, right = Math.random() < .7
        assert.ok(asked.push(q) < 400, 'stuck')
        const result = round.answer(right ? q.answer : -1)
        if (result.first) record(s, q.id, { right, ms: 2000, today: day(r >> 2), dots: true })
      }
      noneTogether(asked)
      for (const q of asked) all.add(q.id)
      if (!within && all.size === total) within = r + 1
      const visit = pickVisit(s)
      assert.deepEqual([visit.length, new Set(visit.map(q => q.id)).size, new Set(visit.map(first)).size], [12, 12, 2])
    }
    assert.ok(within && within <= 6, `everything asked within ${within} rounds`)
    assert.ok(!Object.values(s.facts).some(isLearned) && !s.laterUnlocked)
  }
})

test('young mode with every table keeps moving on, though nothing becomes learned', () => {
  const s = game({ young: true })
  for (let r = 0; r < 100; r++) for (const q of pickRound(s, day(r >> 2))) record(s, q.id, { right: Math.random() < .8, ms: 2000, today: day(r >> 2), dots: true })
  assert.equal(Object.keys(s.facts).length, 126)
  const seen = Object.values(s.facts).map(f => f.seen)
  assert.ok(Math.min(...seen) >= 4, `least asked ${Math.min(...seen)}`)
})

test('one table and one kind is nine sums: rounds and visits are full, spread out and never stuck', () => {
  for (const t of [2, 7, 10]) {
    const s = game({ tables: [t], divide: false })
    for (const [list, size] of [[pickRound(s, T), 15], [pickVisit(s), 12]]) {
      const uses = {}; for (const q of list) uses[q.id] = (uses[q.id] ?? 0) + 1
      assert.deepEqual([list.length, Object.keys(uses).length, Math.max(...Object.values(uses)), repeats(list)], [size, 9, 2, 0])
    }
    for (let i = 0; i < 300; i++) {
      const round = createRound(pickRound(s, T)), asked = []
      while (!round.finished) { assert.ok(asked.push(round.current) < 400, 'stuck'); round.answer(Math.random() < .6 ? round.current.answer : -1) }
      noneTogether(asked)
      assert.equal(round.done, 15)
    }
  }
})
