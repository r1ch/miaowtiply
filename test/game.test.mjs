import test from 'node:test'
import assert from 'node:assert/strict'
import { createRound } from '../js/round.js'
import { question } from '../js/facts.js'
import * as G from '../js/game.js'
import { deviceStore } from '../js/save.js'
import { HOME_ITEMS, CATS } from '../js/config.js'

const T = '2027-01-01', day = n => G.addDays(T, n)
const fifteen = () => Array.from({ length: 15 }, (_, i) => question(`2x${i % 9 + 2}`))
const withCat = (coins = 0) => {
  const s = G.newGame()
  s.coins = 2250
  for (const i of HOME_ITEMS) G.buy(s, i.id)
  G.finishVisit(s, 10)
  G.adopt(s, 'ginger', 'Biscuit', T)
  s.coins = coins
  return s
}
const care = (s, d) => ['water', 'feed', 'litter'].map(j => G.doJob(s, j, d))

test('a perfect round pays 150', () => {
  const r = createRound(fifteen())
  while (!r.finished) r.answer(r.current.answer)
  assert.deepEqual([r.coins, r.firstTime, r.done], [150, 15, 15])
})

test('a missed question comes back three later, until right, for 5', () => {
  const r = createRound(fifteen()), missed = r.current
  assert.equal(r.answer(-1).coins, 0)
  for (let i = 0; i < 3; i++) { assert.notEqual(r.current, missed); r.answer(r.current.answer) }
  assert.equal(r.current, missed)
  r.answer(-1)
  while (!r.finished) r.answer(r.current.answer)
  assert.deepEqual([r.coins, r.firstTime, r.done, r.missed.length], [145, 14, 15, 1])
})

test('missing the last question asks it again', () => {
  const r = createRound(fifteen().slice(0, 1))
  r.answer(-1)
  assert.equal(r.finished, false)
  assert.equal(r.answer(r.current.answer).coins, 5)
  assert.ok(r.finished)
})

test('the visit has no second goes and no coins', () => {
  const r = createRound(fifteen().slice(0, 12), { retry: false })
  r.answer(-1)
  while (!r.finished) r.answer(r.current.answer)
  assert.deepEqual([r.firstTime, r.done, r.coins], [11, 12, 0])
})

test('the home costs 2,250, which is 15 perfect rounds', () => {
  assert.equal(HOME_ITEMS.reduce((n, i) => n + i.price, 0), 2250)
})

test('buying needs the coins, and happens once', () => {
  const s = G.newGame()
  assert.equal(G.buy(s, 'food'), false)
  s.coins = 500
  assert.equal(G.buy(s, 'food'), true)
  assert.equal(G.buy(s, 'food'), false)
  assert.equal(G.buy(s, 'tree'), false)
  assert.equal(s.coins, 300)
})

test('the visit needs the whole home and 10 right, and failing costs nothing', () => {
  const s = G.newGame()
  assert.equal(G.finishVisit(s, 12), false)
  s.coins = 2260
  for (const i of HOME_ITEMS) G.buy(s, i.id)
  assert.equal(G.finishVisit(s, 9), false)
  assert.deepEqual([s.stage, s.coins, s.items.length], ['home', 10, 6])
  assert.equal(G.finishVisit(s, 10), true)
  assert.equal(s.stage, 'choose')
})

test('adopting is free and needs a name', () => {
  const s = G.newGame(); s.stage = 'choose'; s.coins = 7
  assert.equal(CATS.length, 6)
  assert.equal(G.adopt(s, 'ginger', '   ', T), false)
  assert.equal(G.adopt(s, 'dragon', 'Bob', T), false)
  assert.equal(G.adopt(s, 'black', '  Sir   Fluff ', T), true)
  assert.deepEqual([s.cat.name, s.coins, s.stage, s.cat.trust], ['Sir Fluff', 7, 'care', 0])
})

test('first bag gives four meals, then food is 50; litter 25; water free', () => {
  const s = withCat(1000)
  for (let d = 0; d < 4; d++) care(s, day(d))
  assert.equal(s.coins, 900)
  care(s, day(4))
  assert.equal(s.coins, 825)
})

test('trust goes up once per full day and never down', () => {
  const s = withCat(1000)
  assert.deepEqual(care(s, T).map(r => r.trusted), [false, false, true])
  assert.deepEqual(care(s, T), [false, false, false])
  assert.equal(s.cat.trust, 1)
  G.doJob(s, 'water', day(1))
  assert.equal(s.cat.trust, 1)
  care(s, day(40))
  assert.equal(s.cat.trust, 2)
  assert.deepEqual([0, 1, 2, 4, 7, 99].map(t => G.trustLevel(t).id), ['hiding', 'peeking', 'out', 'purring', 'lap', 'lap'])
})

test('after missed days one meal fixes hunger, with no backlog', () => {
  const s = withCat(1000)
  care(s, T)
  assert.equal(G.catToday(s, day(1)).hungry, false)
  assert.equal(G.catToday(s, day(9)).hungry, true)
  const { coins, cat: { trust } } = structuredClone(s)
  G.doJob(s, 'feed', day(9))
  assert.equal(G.catToday(s, day(9)).hungry, false)
  assert.deepEqual([s.coins, s.cat.trust], [coins, trust])
})

test('a job that costs too much does nothing', () => {
  const s = withCat(0)
  assert.equal(G.doJob(s, 'litter', T), false)
  assert.equal(s.cat.cleaned, null)
})

test('vet: reminder, then due every 14 days, never stacking', () => {
  const s = withCat(1000)
  assert.equal(G.catToday(s, day(10)).vet, null)
  assert.equal(G.catToday(s, day(11)).vet, 'soon')
  assert.equal(G.vet(s, day(13)), false)
  assert.equal(G.catToday(s, day(50)).vet, 'due')
  assert.equal(G.vet(s, day(50)), true)
  assert.equal(s.coins, 700)
  assert.equal(G.catToday(s, day(50)).vetIn, 14)
})

test('extras and grooming', () => {
  const s = withCat(2900)
  for (const id of ['feather', 'perch', 'tree']) assert.ok(G.buy(s, id))
  assert.ok(G.groom(s, T))
  assert.equal(G.groom(s, day(1)), false)
  assert.equal(s.coins, 0)
  assert.equal(G.catToday(s, day(3)).shiny, false)
})

test('race keeps the best time', () => {
  const s = G.newGame()
  assert.deepEqual(G.finishRace(s, 9000), { before: null, isBest: true })
  assert.deepEqual(G.finishRace(s, 9500), { before: 9000, isBest: false })
  G.finishRace(s, 8000)
  assert.equal(s.bestRaceMs, 8000)
})

test('days use the local calendar and cross clock changes', () => {
  assert.equal(G.dayOf(new Date(2027, 0, 5, 23, 59)), '2027-01-05')
  assert.equal(G.daysBetween('2027-03-27', '2027-03-29'), 2)
  assert.equal(G.addDays('2027-02-27', 2), '2027-03-01')
})

test('saving round trips, and unreadable saves are kept aside', async () => {
  const m = new Map(), storage = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }
  const store = deviceStore(storage)
  assert.equal((await store.load()).stage, 'home')
  const s = withCat(42)
  await store.save(s)
  assert.deepEqual(await store.load(), s)
  m.set('cat-times-tables', '{broken')
  assert.equal((await store.load()).coins, 0)
  assert.equal(m.get('cat-times-tables-unreadable'), '{broken')
})
