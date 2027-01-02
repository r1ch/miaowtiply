import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { upgrade } from '../js/save.js'
import { createRound } from '../js/round.js'
import { question } from '../js/facts.js'
import * as G from '../js/game.js'
import { HOME_ITEMS, CATS, SUPPLIES, ROUND } from '../js/config.js'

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
const care = (s, d) => { while (G.scoop(s, d)); return ['water', 'feed', 'litter'].map(j => G.doJob(s, j, d)) }
const stock = s => { for (const k of ['food', 'litter']) s.cat.supplies[k] = [{ of: 99, left: 99 }] }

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
  const s = G.newGame(); s.stage = 'choose'; s.coins = 1507
  assert.equal(CATS.length, 18)
  assert.equal(G.adopt(s, 'ginger', '   ', T), false)
  assert.equal(G.adopt(s, 'dragon', 'Bob', T), false)
  assert.equal(G.adopt(s, 'black', '  Sir   Fluff ', T), true)
  assert.deepEqual([s.cat.name, s.coins, s.stage, s.cat.trust], ['Sir Fluff', 7, 'care', 0])
})

test('the first bags give four meals and four top-ups, then a bag is needed; jobs cost no coins', () => {
  const s = withCat(1000)
  for (let d = 0; d < 4; d++) assert.ok(care(s, day(d)).every(Boolean))
  assert.deepEqual([s.coins, s.cat.supplies], [1000, { food: [], litter: [] }])
  assert.deepEqual(care(s, day(4)), [{ trusted: false }, false, false])
  assert.ok(G.buyBag(s, 'food', 'big') && G.buyBag(s, 'litter', 'small'))
  assert.deepEqual([s.coins, G.usesLeft(s, 'food'), G.usesLeft(s, 'litter')], [470, 5, 2])
  assert.deepEqual(G.doJob(s, 'feed', day(4)), { trusted: false })
  assert.deepEqual(G.doJob(s, 'litter', day(4)), { trusted: true })
})

test('bag prices, at most three of each, and two rounds always cover both small bags', () => {
  const sizes = kind => SUPPLIES[kind].bags.map(b => [b.price, b.uses])
  assert.deepEqual([sizes('food'), sizes('litter')], [[[200, 2], [450, 5]], [[80, 2], [210, 6]]])
  assert.ok(SUPPLIES.food.bags[0].price + SUPPLIES.litter.bags[0].price <= 2 * ROUND.questions * ROUND.firstTimeCoins)
  const s = withCat(1000)
  assert.ok(G.buyBag(s, 'food', 'small') && G.buyBag(s, 'food', 'big'))
  assert.equal(G.buyBag(s, 'food', 'small'), false)
  for (const [kind, size] of [['food', 'huge'], ['maxBags', 'small'], ['water', 'small']]) assert.equal(G.buyBag(s, kind, size), false)
  assert.equal(s.coins, 350)
  s.coins = 79
  assert.equal(G.buyBag(s, 'litter', 'small'), false)
  G.doJob(s, 'feed', T)
  assert.deepEqual(s.cat.supplies.food.map(b => b.left), [3, 2, 5])
})

test('every clump is scooped before the top-up, and a half-done tray is remembered that day', () => {
  const s = withCat(0)
  assert.equal(G.clumpsLeft(s, T), 3)
  G.scoop(s, T)
  assert.equal(G.doJob(s, 'litter', T), false)
  assert.equal(G.clumpsLeft(structuredClone(s), T), 2)
  G.scoop(s, T); G.scoop(s, T)
  assert.equal(G.scoop(s, T), false)
  assert.ok(G.doJob(s, 'litter', T))
  assert.deepEqual([G.clumpsLeft(s, T), G.scoop(s, T), G.doJob(s, 'litter', T)], [0, false, false])
  assert.deepEqual([1, 2, 3, 9, 300].map(d => G.clumpsLeft(s, day(d))), [3, 3, 3, 3, 3])
})

test('jobs for today: what is left, what needs buying, and what is worth knowing early', () => {
  const s = withCat(1000), at = (d = T) => G.jobsToday(s, d), job = (id, d) => at(d).jobs.find(j => j.id === id)
  s.cat.supplies = { food: [{ of: 5, left: 5 }], litter: [] }
  assert.deepEqual([at().left, at().low, job('litter').scoops, job('litter').out], [3, ['litter'], 3, null]) // scooping comes first, with a word about the litter
  for (let i = 0; i < 3; i++) G.scoop(s, T)
  assert.deepEqual([job('litter').out, at().low], ['litter', []]) // said once, on the job itself
  G.buyBag(s, 'litter', 'small')
  for (const id of ['water', 'feed', 'litter']) assert.ok(G.doJob(s, id, T))
  assert.deepEqual([at().left, at().low], [0, []])
  s.cat.supplies.food = []
  assert.deepEqual([at().left, at().low], [0, ['food']])
  const late = at(day(200))
  assert.deepEqual([late.left, late.jobs.length, job('feed', day(200)).out], [3, 3, 'food']) // however long away, three jobs
  s.cat.vetDue = day(3); assert.deepEqual([at().vet, at().vetIn], ['soon', 3])
  s.cat.vetDue = day(4); assert.equal(at().vet, null)
})

test('the nearly-out note comes one day ahead', () => {
  const s = withCat(0), at = (left, d = T) => { s.cat.supplies.food = left ? [{ of: 5, left }] : []; return G.runningOut(s, 'food', d) }
  assert.deepEqual([at(2), at(1), at(0)], [null, 'last', 'out'])
  s.cat.fed = T
  assert.deepEqual([at(1), at(0)], [null, 'last'])
  assert.equal(at(0, day(1)), 'out')
})

test('a month of care with missed days: one round a day is enough, and nothing is ever lost', () => {
  const s = withCat(0), missed = new Set([5, 6, 7, 15, 22, 23])
  let spent = 0, before = 0
  for (let d = 0; d < 31; d++) {
    if (missed.has(d)) continue
    const today = day(d)
    assert.equal(G.catToday(s, today).hungry, missed.has(d - 1))
    assert.equal(G.clumpsLeft(s, today), 3)
    s.coins += 150
    for (const kind of ['food', 'litter']) if (G.runningOut(s, kind, today)) { const c = s.coins; assert.ok(G.buyBag(s, kind, 'small')); spent += c - s.coins }
    assert.ok(care(s, today).every(Boolean))
    assert.equal(s.cat.trust, ++before)
    assert.equal(G.catToday(s, today).hungry, false)
  }
  assert.equal(s.cat.trust, 31 - missed.size)
  assert.ok(spent / before <= 145, `${spent / before} coins a day`)
})

test('trust goes up once per full day and never down', () => {
  const s = withCat(1000); stock(s)
  assert.deepEqual(care(s, T).map(r => r.trusted), [false, false, true])
  assert.deepEqual(care(s, T), [false, false, false])
  assert.equal(s.cat.trust, 1)
  G.doJob(s, 'water', day(1))
  assert.equal(s.cat.trust, 1)
  care(s, day(40))
  assert.equal(s.cat.trust, 2)
  assert.deepEqual([0, 1, 3, 4, 7, 99].map(trust => G.trustLevel({ trust, out: true }).id), ['out', 'out', 'out', 'purring', 'lap', 'lap'])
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

test('a new cat peeks out, then a first meal or stroke brings it out the same day', () => {
  for (const meet of [s => G.doJob(s, 'feed', T), s => G.comeOut(s, 'stroke')]) {
    const s = approved(3000); G.adopt(s, 'ginger', 'Moon', T)
    const { coins } = s
    assert.equal(G.catToday(s, T).level.id, 'peeking')
    G.doJob(s, 'water', T); G.comeOut(s, 'boop')
    assert.equal(G.trustLevel(s.cat).id, 'peeking')
    assert.ok(meet(s))
    assert.deepEqual([G.trustLevel(s.cat).id, s.cat.trust, s.coins], ['out', 0, coins])
    assert.equal(G.comeOut(s, 'stroke'), false)
  }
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
  assert.deepEqual(Object.fromEntries(CATS.map(c => [c.id, c.price])), { ginger: 1750, black: 1500, grey: 1500, calico: 2250, cream: 2250, tuxedo: 1750, golden: 3000, snowdrop: 3500, moonlight: 4000, candyfloss: 4500, milkyway: 5000, lightning: 5500, aurora: 5500, nightwing: 5500, rainbow: 6000, mermaid: 7000, unicorn: 8500, fairy: 11500 })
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
  assert.deepEqual([G.goalNow(s).have, G.goalNow(s).price, G.goalNow(s).ready], [450, 1500, false])
  assert.equal(G.setGoal(s, 'tree'), false)
  assert.equal(s.goal.id, 'grey')
  s.coins = 1600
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

test('coins to go: counts down, and cheers at the end', () => {
  const at = (coins, id = 'moonlight') => { const s = approved(coins); G.setGoal(s, id); return G.toGo(G.goalNow(s), true) }
  assert.equal(at(1060), '2,940 coins to go')
  assert.equal(at(3999), '1 coin to go')
  for (const coins of [4000, 9999]) assert.equal(at(coins), 'Hooray! You can bring your cat home now!')
  assert.equal(at(1060, 'black'), '440 coins to go') // a different cat
  const s = approved(1060); s.goal = { id: 'moonlight', price: 7000 }
  assert.equal(G.toGo(G.goalNow(s), true), '2,940 coins to go') // chosen when it cost more
  assert.equal(G.toGo({ have: 500, price: 500, box: {} }), '') // the box comes first
  assert.equal(G.toGo({ have: 500, price: 500 }), 'Hooray! You can get it now!')
})

test('when cats get cheaper, whoever is saving for one pays the new price', () => {
  for (const c of CATS) {
    const s = approved(c.price); s.goal = { id: c.id, price: c.price * 2 } // chosen when it cost more
    assert.deepEqual([G.goalNow(s).price, G.goalNow(s).ready, G.priceOf(s, c)], [c.price, true, c.price])
    assert.ok(G.adopt(s, c.id, 'Moon', T))
    assert.equal(s.coins, 0)
  }
  // in every saved game there has been, whatever it was saving for, and coins stay as they were
  const dir = new URL('./fixtures/', import.meta.url)
  for (const f of readdirSync(dir)) {
    const old = JSON.parse(readFileSync(new URL(f, dir), 'utf8')), s = upgrade(old), g = G.goalNow(s)
    assert.equal(s.coins, old.coins, f)
    if (g) assert.equal(g.price, Math.min(old.goal.price, g.item.price), f)
    if (old.cat) assert.equal(s.cat.look, old.cat.look, f)
  }
})

test('big things can be saved for once there is a cat, and the goal ends when bought', () => {
  const s = withCat(8000)
  assert.deepEqual([G.setGoal(s, 'post'), G.setGoal(s, 'ginger'), G.setGoal(s, 'tree')], [false, false, true])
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
