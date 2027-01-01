import test from 'node:test'
import assert from 'node:assert/strict'
import { createRound } from '../js/round.js'
import { question } from '../js/facts.js'
import * as G from '../js/game.js'
import { HOME_ITEMS, CATS } from '../js/config.js'

const T = '2027-01-01', day = n => G.addDays(T, n)
const fifteen = () => Array.from({ length: 15 }, (_, i) => question(`2x${i % 9 + 2}`))
const withCat = (coins = 0) => {
  const s = G.newGame()
  s.coins = 2250
  for (const i of HOME_ITEMS) G.buy(s, i.id)
  G.finishVisit(s, 10)
  s.coins = 3000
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

test('adopting needs a name and a real cat', () => {
  const s = G.newGame(); s.stage = 'choose'; s.coins = 2507
  assert.equal(CATS.length, 10)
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
  const s = withCat(31700)
  for (const id of ['feather', 'perch', 'tree', 'garden']) assert.ok(G.buy(s, id))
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

test('how many things are still needed', () => {
  const s = G.newGame(); s.coins = 2250
  assert.equal(G.stillNeeded(s), 6)
  G.buy(s, 'bed')
  assert.equal(G.stillNeeded(s), 5)
  for (const i of HOME_ITEMS) G.buy(s, i.id)
  assert.deepEqual([G.stillNeeded(s), G.homeReady(s)], [0, true])
})

const approved = coins => Object.assign(G.newGame(), { stage: 'choose', coins })

test('every cat has to be saved up for, and only the price is spent', () => {
  assert.deepEqual(Object.fromEntries(CATS.map(c => [c.id, c.price])), { ginger: 3000, black: 2500, grey: 2500, calico: 4000, cream: 4000, tuxedo: 3000, golden: 5000, snowdrop: 6000, moonlight: 7000, candyfloss: 8000 })
  for (const c of CATS) {
    assert.equal(G.adopt(approved(c.price - 1), c.id, 'Moon', T), false)
    const s = approved(c.price + 20)
    assert.ok(G.setGoal(s, c.id) && G.adopt(s, c.id, 'Moon', T))
    assert.deepEqual([s.coins, s.goal, s.stage, s.cat.look], [20, null, 'care', c.id])
  }
})

test('the goal can change at any time without touching the coins', () => {
  const s = approved(450)
  assert.equal(G.goalNow(s), null)
  for (const id of ['calico', 'black', null, 'grey']) { assert.ok(G.setGoal(s, id)); assert.equal(s.coins, 450) }
  assert.deepEqual([G.goalNow(s).have, G.goalNow(s).price, G.goalNow(s).ready], [450, 2500, false])
  assert.equal(G.setGoal(s, 'tree'), false)
  assert.equal(s.goal.id, 'grey')
  s.coins = 2600
  assert.ok(G.goalNow(s).ready)
})

test('a price never goes up for the cat being saved for, but may go down', () => {
  const s = approved(2000)
  s.goal = { id: 'calico', price: 2000 } // chosen when it cost less
  G.setGoal(s, 'calico')
  assert.ok(G.goalNow(s).ready && G.adopt(s, 'calico', 'Moon', T))
  assert.equal(s.coins, 0)
  const t = approved(4000); t.goal = { id: 'calico', price: 9000 }
  assert.ok(G.adopt(t, 'calico', 'Moon', T))
})

test('big things can be saved for once there is a cat, and the goal ends when bought', () => {
  const s = withCat(8000)
  assert.deepEqual([G.setGoal(s, 'feather'), G.setGoal(s, 'ginger'), G.setGoal(s, 'tree')], [false, false, true])
  assert.ok(G.buy(s, 'perch'))
  assert.equal(s.goal.id, 'tree')
  s.coins = 8000
  assert.ok(G.buy(s, 'tree'))
  assert.deepEqual([s.goal, s.coins, G.setGoal(s, 'tree')], [null, 0, false])
  assert.ok(G.setGoal(s, 'garden') && G.goalNow(s).price === 20000)
})

test('coins earned add up and spending does not reduce them', () => {
  const s = G.newGame()
  G.earn(s, 200); G.buy(s, 'food')
  assert.deepEqual([s.earned, s.coins], [200, 0])
})
