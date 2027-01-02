import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import * as G from '../js/game.js'
import { upgrade } from '../js/save.js'
import { createUnsent } from '../js/awake.js'
import { record } from '../js/learning.js'
import { SUPPLIES, CARE, TOY_PRICES, TOY_UPKEEP, TOY_FROM, NEW_DAYS } from '../js/config.js'
import { TOYS, WEARS } from '../js/coats.js'

const T = '2027-03-10', day = n => G.addDays(T, n), dir = new URL('./fixtures/', import.meta.url)
const fixture = name => upgrade(JSON.parse(readFileSync(new URL(`${name}.json`, dir), 'utf8')))
function newCat(coins = 0) {
  const s = Object.assign(G.newGame(), { stage: 'choose', coins: coins + 1500 })
  assert.ok(G.adopt(s, 'black', 'Moon', T))
  return s
}

test('toys run down by being played with, stay owned, and top up to full', () => {
  const s = Object.assign(newCat(130), { toys: ['laser', 'ball'] })
  for (let left = 8; left > 0; left--) { assert.equal(G.playsLeft(s, 'laser'), left); assert.ok(G.playWith(s, 'laser')) }
  assert.deepEqual([G.isSpent(s, 'laser'), G.playWith(s, 'laser'), s.toys.includes('laser'), s.coins], [true, false, true, 130])
  assert.ok(G.topUp(s, 'laser'))
  assert.deepEqual([G.playsLeft(s, 'laser'), s.coins, G.topUp(s, 'laser')], [8, 50, false]) // nothing to pay while there is some left
  for (let i = 0; i < 8; i++) G.playWith(s, 'laser')
  assert.deepEqual([G.topUp(s, 'laser'), s.coins], [false, 50])
  assert.deepEqual([G.playsLeft(s, 'ball'), G.isSpent(s, 'ball'), G.playWith(s, 'ball'), G.playWith(s, 'fish')], [null, false, false, false])
})

test('most toys are free for ever, and everything that wears out has a picture for it', () => {
  assert.deepEqual([...Object.keys(TOY_UPKEEP), 'post'].sort(), [...WEARS].sort())
  assert.ok(Object.keys(TOY_PRICES).filter(id => !TOY_UPKEEP[id]).length > Object.keys(TOY_UPKEEP).length)
})

test('toys already owned start full in every saved game there has been', () => {
  for (const f of readdirSync(dir)) {
    const old = JSON.parse(readFileSync(new URL(f, dir), 'utf8')), s = upgrade(old)
    assert.deepEqual([s.coins, s.used, s.cat?.rope], [old.coins, old.used, old.cat?.rope], f)
    if (!old.used) for (const id of s.toys) assert.ok(!G.isSpent(s, id), f)
  }
  const s = fixture('schema-7-upkeep')
  assert.deepEqual([G.playsLeft(s, 'laser'), G.playsLeft(s, 'bubbles'), G.playsLeft(s, 'fish'), G.ropeNow(s)], [0, 4, 8, 'soon'])
})

test('new rope after sixty days of care, with a week of notice, and no harm in waiting', () => {
  const s = newCat(700), at = trust => { s.cat.trust = trust; return G.ropeNow(s) }
  assert.deepEqual([at(0), at(52), at(53), at(59), at(60), at(400)], [null, null, 'soon', 'soon', 'due', 'due'])
  at(59); assert.equal(G.newRope(s), false)
  at(75); assert.ok(G.newRope(s))
  assert.deepEqual([s.coins, s.cat.trust, G.ropeNow(s), at(127), at(128), at(135)], [100, 75, null, null, 'soon', 'due'])
  assert.deepEqual([G.newRope(s), s.coins, G.ropeNow(G.newGame())], [false, 100, null])
})

test('a toy with a date comes into the shop on that day, and says New! for a while', () => {
  const s = newCat(), toys = d => G.onShelf(s, 'toys', d).map(i => i.id), toy = id => G.CATALOGUE.find(i => i.id === id)
  assert.deepEqual(Object.keys(TOYS), Object.keys(TOY_PRICES))
  assert.equal(toys('2027-01-31').length, 9)
  assert.ok(toys('2027-02-01').includes('catnip') && !toys('2027-02-01').includes('daffodil'))
  assert.equal(toys('2027-06-01').length, 15)
  for (const [id, from] of Object.entries(TOY_FROM)) assert.deepEqual([-1, 0, NEW_DAYS - 1, NEW_DAYS].map(n => G.isNew(toy(id), G.addDays(from, n))), [false, true, true, false], id)
  assert.equal(G.isNew(toy('mouse'), T), false)
  s.toys = ['pool'] // bought on a device whose clock was ahead
  assert.ok(toys('2027-01-31').includes('pool'))
})

test('plays on two devices add up, and never ask the player to choose', () => {
  const start = Object.assign(newCat(), { toys: ['laser'], saved: 1 }), mine = structuredClone(start), theirs = structuredClone(start)
  const unsent = createUnsent({ acked: () => 1, record, earn: G.earn, finishRace: G.finishRace, playWith: G.playWith })
  G.playWith(mine, 'laser'); unsent.round({ toy: 'laser' }, 2)
  G.playWith(theirs, 'laser'); G.playWith(theirs, 'laser'); G.earn(theirs, 150); theirs.rounds++
  const both = unsent.addTo(theirs, mine)
  assert.deepEqual([G.playsLeft(both, 'laser'), both.coins, both.rounds], [5, 150, 1])
  theirs.used.laser = 8
  assert.equal(G.playsLeft(unsent.addTo(theirs, mine), 'laser'), 0)
})

// Sixty days of real care. The player does so many rounds a day, looks after the cat, sees the vet when there is enough,
// and keeps enough back for food and litter. thrifty: buys big bags when possible. toys: plays with all four that run down, once a day.
export function sixtyDays({ rounds, thrifty = true, toys = false }) {
  const s = newCat(), out = { full: 0, care: 0, vet: 0, fun: 0, vets: 0 }
  if (toys) s.toys = Object.keys(TOY_UPKEEP)
  const spend = (on, job) => { const was = s.coins, ok = job(); out[on] += was - s.coins; return ok }
  for (let d = 1; d <= 60; d++) {
    s.coins += rounds * 145
    for (const kind of ['litter', 'food']) if (G.runningOut(s, kind, day(d)) === 'out') {
      const keep = kind === 'food' ? 0 : G.usesLeft(s, 'food') ? 0 : SUPPLIES.food.bags[0].price
      const size = thrifty && s.coins - keep >= SUPPLIES[kind].bags[1].price ? 'big' : 'small'
      spend('care', () => G.buyBag(s, kind, size))
    }
    while (G.scoop(s, day(d)));
    const done = ['water', 'feed', 'litter'].map(job => G.doJob(s, job, day(d)))
    if (done.every(Boolean)) out.full++
    if (s.coins >= CARE.vet.price + 145 && spend('vet', () => G.vet(s, day(d)))) out.vets++
    if (toys) for (const id of s.toys) { if (G.isSpent(s, id) && s.coins >= 450) spend('fun', () => G.topUp(s, id)); G.playWith(s, id) }
  }
  return { ...out, left: s.coins, aDay: Math.round((out.care + out.vet) / 60), withToys: Math.round((out.care + out.vet + out.fun) / 60) }
}

test('one round a day keeps a cat fed and clean for sixty days, and two leave plenty for fun', () => {
  for (const thrifty of [true, false]) assert.equal(sixtyDays({ rounds: 1, thrifty }).full, 60, `thrifty: ${thrifty}`)
  const two = sixtyDays({ rounds: 2 }), toys = sixtyDays({ rounds: 2, toys: true })
  assert.ok(two.full === 60 && two.vets === 4 && two.left > 7000, JSON.stringify(two))
  assert.ok(toys.full === 60 && toys.left > 4000, JSON.stringify(toys))
  if (process.env.SHOW) for (const o of [{ rounds: 1 }, { rounds: 1, thrifty: false }, { rounds: 2 }, { rounds: 2, toys: true }, { rounds: 2, thrifty: false, toys: true }]) console.log(JSON.stringify(o), JSON.stringify(sixtyDays(o)))
})
