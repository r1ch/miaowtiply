import test from 'node:test'
import assert from 'node:assert/strict'
import { factsFor, question, parse, activeTables } from '../js/facts.js'
import { record, isLearned, pickRound, pickVisit } from '../js/learning.js'
import { newGame } from '../js/game.js'
import { TABLES } from '../js/config.js'

const D = ['2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04']
const quick = today => ({ right: true, ms: 1500, today })
const learn = (s, ids) => { for (const id of ids) for (const d of D.slice(0, 3)) record(s, id, quick(d)) }

test('the 2 to 10 tables hold 45 multiplications and 81 divisions, with both numbers from 2 to 10', () => {
  const ids = factsFor(TABLES.start)
  assert.equal(ids.filter(i => !parse(i).division).length, 45)
  assert.equal(ids.filter(i => parse(i).division).length, 81)
  assert.ok(ids.every(i => [parse(i).a, parse(i).b].every(n => n >= 2 && n <= 10)))
})

test('with 11 and 12 on, everything to 12 x 12 is there', () => {
  const ids = factsFor([...TABLES.start, 11, 12])
  assert.equal(ids.length, 66 + 121)
  assert.ok(ids.includes('12x12') && ids.includes('84/7') && ids.includes('84/12'))
})

test('questions are correct', () => {
  for (const id of factsFor([...TABLES.start, 11, 12])) {
    const q = question(id)
    const [x, op, y] = q.text.split(' ')
    assert.equal(op === '×' ? x * y : x / y, q.answer)
    assert.ok(Number.isInteger(q.answer))
  }
})

test('learned needs three different days, right and under 3 seconds', () => {
  const s = newGame()
  for (let i = 0; i < 5; i++) record(s, '7x8', quick(D[0]))
  assert.equal(s.facts['7x8'].days.length, 1)
  record(s, '7x8', { right: true, ms: 3000, today: D[1] })
  record(s, '7x8', { right: false, ms: 500, today: D[1] })
  assert.equal(s.facts['7x8'].days.length, 1)
  record(s, '7x8', quick(D[1]))
  assert.ok(!isLearned(s.facts['7x8']))
  record(s, '7x8', quick(D[2]))
  assert.ok(isLearned(s.facts['7x8']))
})

test('11s and 12s join by themselves at 80% learned, or by the switch', () => {
  const s = newGame(), ids = factsFor(TABLES.start)
  learn(s, ids.slice(0, 100))
  assert.deepEqual(activeTables(s), TABLES.start)
  learn(s, ids.slice(100, 101))
  assert.ok(activeTables(s).includes(12))
  s.settings.later = 'off'
  assert.ok(!activeTables(s).includes(12))
  assert.ok(activeTables({ ...newGame(), settings: { tables: [2], later: 'on' } }).includes(11))
})

test('11s and 12s never join by themselves while any of 2 to 10 is switched off', () => {
  for (const off of [[6], [9], [8, 9], [6, 8, 9]]) {
    const s = newGame()
    learn(s, factsFor(TABLES.start))
    assert.ok(activeTables(s).includes(11))
    s.settings.tables = TABLES.start.filter(t => !off.includes(t))
    assert.deepEqual(activeTables(s), s.settings.tables)
    for (const q of [...pickRound(s, D[3]), ...pickVisit(s)]) assert.ok([parse(q.id).a, parse(q.id).b].every(n => n <= 10))
    s.settings.later = 'on'
    assert.ok(activeTables(s).includes(12))
    s.settings = { tables: [...TABLES.start], later: 'auto' }
    assert.ok(activeTables(s).includes(11))
  }
})

test('only tables that are on are written first, each in full and evenly', () => {
  for (const off of [[6, 8, 9], [7], [1, 2, 3, 4, 5, 6, 8, 9, 10], []]) {
    const s = newGame(), on = s.settings.tables = TABLES.start.filter(t => !off.includes(t)), uses = {}, texts = new Set()
    const firstOf = q => { const [x, op, y] = q.text.split(' ').map((w, i) => i === 1 ? w : Number(w)); return op === '×' ? x : y }
    for (let r = 0; r < 300; r++) {
      const round = pickRound(s, D[0])
      assert.deepEqual([...new Set(round.map(firstOf))].sort((a, b) => a - b), on)
      for (const q of [...round, ...(r % 10 ? [] : pickVisit(s))]) { assert.ok(on.includes(firstOf(q)), q.text); uses[firstOf(q)] = (uses[firstOf(q)] ?? 0) + 1; texts.add(q.text) }
      round.forEach((q, i) => record(s, q.id, { right: i % 5 !== 0, ms: 4000, today: D[0] }))
    }
    assert.ok(Math.max(...Object.values(uses)) / Math.min(...Object.values(uses)) < 1.35, JSON.stringify(uses))
    for (const t of on) for (let n = 2; n <= 10; n++) for (const text of [`${t} × ${n}`, `${t * n} ÷ ${t}`]) assert.ok(texts.has(text), text)
  }
})

test('a first round is 15 different questions mixing both kinds', () => {
  for (let i = 0; i < 50; i++) {
    const round = pickRound(newGame(), D[0])
    assert.equal(new Set(round.map(q => q.id)).size, 15)
    const divisions = round.filter(q => q.id.includes('/')).length
    assert.ok(divisions >= 5 && divisions <= 10, `${divisions} divisions`)
  }
})

test('later rounds are 10 being learned and 5 known, and bring back missed ones', () => {
  const s = newGame(), ids = factsFor(TABLES.start)
  learn(s, ids.slice(0, 40))
  record(s, '7x8', { right: false, ms: 9000, today: D[3] })
  for (let i = 0; i < 50; i++) {
    const round = pickRound(s, D[3])
    assert.equal(round.length, 15)
    assert.equal(round.filter(q => isLearned(s.facts[q.id])).length, 5)
    assert.ok(round.some(q => q.id === '7x8'))
  }
})

test('rounds still fill when everything is learned, or one table is chosen', () => {
  const s = newGame()
  learn(s, factsFor([...TABLES.start, 11, 12]))
  assert.equal(pickRound(s, D[3]).length, 15)
  const one = newGame(); one.settings.tables = [1]
  assert.equal(pickRound(one, D[0]).length, 15)
  assert.ok(pickRound(one, D[0]).every(q => [1].includes(parse(q.id).a) || parse(q.id).b === 1))
})

test('the visit asks 12 different practised questions', () => {
  const s = newGame()
  for (let i = 0; i < 3; i++) for (const q of pickRound(s, D[0])) record(s, q.id, quick(D[0]))
  const visit = pickVisit(s)
  assert.equal(new Set(visit.map(q => q.id)).size, 12)
  assert.ok(visit.every(q => s.facts[q.id]))
})

test('every round mixes all nine tables evenly, with no 1s, 11s or 12s', () => {
  const uses = {}
  let asked = 0, divisions = 0
  for (let game = 0; game < 20; game++) {
    const s = newGame()
    // Old history for the 1s, and half the games stuck on one table
    for (const id of ['1x7', '7/7', '7/1']) record(s, id, { right: false, ms: 9000, today: D[0] })
    if (game % 2) for (const id of factsFor([7])) record(s, id, { right: false, ms: 9000, today: D[0] })
    for (let r = 0; r < 20; r++) {
      const round = pickRound(s, D[r >> 3]), facts = round.map(q => parse(q.id))
      assert.equal(new Set(round.map(q => q.id)).size, 15)
      assert.deepEqual([...new Set(facts.flatMap(f => [f.a, f.b]))].sort((a, b) => a - b), TABLES.start)
      for (const f of facts) { asked++; divisions += f.division; for (const t of new Set([f.a, f.b])) uses[t] = (uses[t] ?? 0) + 1 }
      round.forEach((q, i) => record(s, q.id, { right: i % 5 !== 0, ms: i % 3 ? 2000 : 5000, today: D[r >> 3] }))
    }
    assert.ok(pickVisit(s).every(q => [parse(q.id).a, parse(q.id).b].every(n => TABLES.start.includes(n))))
  }
  const counts = Object.values(uses)
  assert.ok(Math.max(...counts) / Math.min(...counts) < 2, JSON.stringify(uses))
  assert.ok(divisions / asked > 0.4 && divisions / asked < 0.6, String(divisions / asked))
})

test('a steady player learns every table', () => {
  const s = newGame()
  let day = 0
  for (; day < 200 && !factsFor([...TABLES.start, 11, 12]).every(id => isLearned(s.facts[id])); day++) {
    const today = new Date(Date.UTC(2027, 0, 1 + day)).toISOString().slice(0, 10)
    for (let r = 0; r < 4; r++) for (const q of pickRound(s, today)) record(s, q.id, { right: Math.random() < 0.9, ms: Math.random() < 0.8 ? 2000 : 5000, today })
  }
  assert.ok(day < 200, 'finished in ' + day + ' days')
})
