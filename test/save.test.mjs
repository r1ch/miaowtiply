import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { deviceStore, upgrade, findId, newId, isBlank, SCHEMA } from '../js/save.js'
import { record } from '../js/learning.js'
import { newGame, adopt, setGoal, usesLeft, clumpsLeft, doJob } from '../js/game.js'
import { KEEP, TABLES } from '../js/config.js'
import { factsFor } from '../js/facts.js'

const dir = new URL('./fixtures/', import.meta.url)
const fixtures = readdirSync(dir).filter(f => f.startsWith('schema-')).map(name => ({ name, text: readFileSync(new URL(name, dir), 'utf8').trim() }))
const first = fixtures.find(f => f.name === 'schema-1-first.json').text
export const box = (entries = {}) => {
  const m = new Map(Object.entries(entries))
  return { m, getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }
}
const ID = '11111111-2222-4333-8444-555555555555', GAME = 'miaowtiply-game:' + ID
const own = (text, more) => box({ 'miaowtiply-player': ID, [GAME]: text, ...more })

// Before schema 5 a cat had a number of meals. After it, food and litter are in bags.
const asBefore5 = cat => { delete cat.supplies; delete cat.scoop; cat.meals = 3 }
const withBags = cat => {
  if (!cat) return cat
  const { meals, ...rest } = cat
  return { scoop: null, ...rest, supplies: { food: meals ? [{ of: 4, left: meals }] : [], litter: [{ of: 4, left: 4 }] } }
}

test('there is a fixture for every schema', () => {
  for (let v = 1; v <= SCHEMA; v++) assert.ok(fixtures.some(f => JSON.parse(f.text).version === v), `schema ${v}`)
})

for (const { name, text } of fixtures) {
  for (const withCat of [false, true]) {
    test(`${name} upgrades with everything kept${withCat ? ', with a cat and unknown fields' : ''}`, () => {
      const before = JSON.parse(text)
      if (withCat) {
        if (!before.cat) { before.stage = 'choose'; before.coins += 2500; assert.ok(adopt(before, 'grey', 'Moon', '2027-01-01')); if (before.version < 7) delete before.cat.out; if (before.version < 5) asBefore5(before.cat) }
        before.fromTheFuture = { a: 1 }
        before.facts['2x3'].note = 'kept'
      }
      const storage = own(JSON.stringify(before)), state = deviceStore(storage).load()
      assert.equal(state.version, SCHEMA)
      for (const key of Object.keys(before).filter(k => !['facts', 'version', 'settings', 'cat', 'items'].includes(k))) assert.deepEqual(state[key], before[key], key)
      const moved = before.version < 6 ? ['feather'] : [] // it is a toy now
      assert.deepEqual(state.items, before.items.filter(i => !moved.includes(i)))
      if (before.version < 6) assert.deepEqual([state.toys, state.outfits, state.wearing, state.boxes], [before.items.filter(i => moved.includes(i)), [], [], []])
      assert.deepEqual(state.cat, before.version < 7 && before.cat ? { ...before.version < 5 ? withBags(before.cat) : before.cat, out: true } : before.cat)
      assert.deepEqual(state.settings, { ...before.settings, tables: TABLES.start })
      assert.equal(Object.keys(state.facts).length, Object.keys(before.facts).length)
      for (const [id, fact] of Object.entries(before.facts)) for (const key of Object.keys(fact)) assert.deepEqual(state.facts[id][key], fact[key])
      if (before.version < SCHEMA) assert.equal(storage.m.get('miaowtiply-backup:' + ID), JSON.stringify(before))
      assert.deepEqual(deviceStore(storage).load(), state)
      record(state, '2x3', { right: true, ms: 2000, today: '2027-02-01' })
    })
  }
}

test('the first version moves to a player ID, invents nothing, and its old copy stays', () => {
  const storage = box({ miaowtiply: first }), device = deviceStore(storage), state = device.load()
  assert.equal(findId(device.id), device.id)
  assert.equal(storage.m.get('miaowtiply'), first)
  assert.equal(state.coins, 170)
  assert.ok(Object.values(state.facts).every(f => f.scored === 0 && f.right === 0 && !f.times.length))
  device.save(state)
  assert.equal(deviceStore(storage).id, device.id)
})

test('the 1s stop being asked, but their history and a grown-up\'s own choice of tables stay', () => {
  const old = JSON.parse(fixtures.find(f => f.name === 'schema-2.json').text)
  const ones = Object.keys(old.facts).filter(id => /^1x|\/1$/.test(id))
  assert.ok(ones.length)
  const state = upgrade(old)
  for (const id of ones) assert.deepEqual(state.facts[id], old.facts[id])
  for (const tables of [[2, 5, 10], [1, 2], [1, 2, 3, 4, 5, 6, 7, 8, 9]]) {
    assert.deepEqual(upgrade({ ...old, settings: { tables, later: 'on' } }).settings, { tables, later: 'on' })
  }
})

test("the visitor's letter is only for those still getting their home ready", () => {
  const at = stage => upgrade({ ...JSON.parse(first), stage, cat: stage === 'care' ? { name: 'Moon' } : null }).met
  assert.deepEqual([at('home'), at('choose'), at('care'), newGame().met], [false, true, true, false])
})

test('a cat already adopted, and things bought at the old prices, stay at no cost', () => {
  const old = { ...JSON.parse(fixtures.find(f => f.name === 'schema-3.json').text), coins: 35 }
  old.items.push('feather', 'perch', 'tree')
  const now = upgrade(old)
  assert.deepEqual([now.cat, [...now.items.slice(0, -2), ...now.toys, ...now.items.slice(-2)], now.coins, now.goal, now.stage], [{ ...withBags(old.cat), out: true }, old.items, 35, null, 'care'])
})

test('a cat still hiding comes out, with its trust as it was', () => {
  const old = JSON.parse(fixtures.find(f => f.name === 'schema-6.json').text)
  for (const trust of [0, 1, 5]) assert.deepEqual(upgrade({ ...old, cat: { ...old.cat, trust } }).cat, { ...old.cat, trust, out: true })
})

test('moving to bags keeps every meal, gives litter, and never asks for a job twice in a day', () => {
  const old = JSON.parse(fixtures.find(f => f.name === 'schema-4.json').text), today = '2027-03-01'
  for (const meals of [0, 1, 4]) {
    const now = upgrade({ ...old, cat: { ...old.cat, meals, fed: today, cleaned: today, watered: null, caredFor: null } })
    assert.deepEqual([usesLeft(now, 'food'), usesLeft(now, 'litter'), clumpsLeft(now, today), now.coins], [meals, 4, 0, old.coins])
    assert.deepEqual([doJob(now, 'feed', today), doJob(now, 'litter', today)], [false, false])
    assert.deepEqual(doJob(now, 'water', today), { trusted: true })
  }
})

test('having passed the visit without choosing, the cats are there to save up for', () => {
  const now = upgrade(JSON.parse(fixtures.find(f => f.name === 'schema-3-choosing.json').text))
  assert.deepEqual([now.stage, now.coins, now.goal, now.cat], ['choose', 120, null, null])
  assert.ok(setGoal(now, 'calico'))
})

test('tables switched off by hand stay off through every upgrade, save and reopening', () => {
  const tables = [2, 3, 4, 5, 7, 10]
  for (const { text } of fixtures) {
    const old = JSON.parse(text), storage = own(JSON.stringify({ ...old, settings: { ...old.settings, tables } }))
    for (let i = 0; i < 3; i++) {
      const device = deviceStore(storage), state = device.load()
      assert.deepEqual(state.settings.tables, tables)
      record(state, '2x3', { right: true, ms: 2000, today: '2027-02-01' })
      device.save(state)
    }
  }
})

test('a migration that fails leaves the save alone and says so', () => {
  const storage = own(first)
  const device = deviceStore(storage, { steps: { 1: () => { throw new Error('bug') } } })
  assert.throws(() => device.load(), { kind: 'unreadable' })
  assert.equal(storage.m.get(GAME), first)
  assert.throws(() => deviceStore(own(first), { steps: { 1: s => ({ version: SCHEMA }) } }).load(), { kind: 'unreadable' })
})

test('a full disk half way through an upgrade puts the old save back', () => {
  const storage = own(first), set = storage.setItem
  let fail = true
  storage.setItem = (k, v) => { if (k === GAME && fail) { fail = false; storage.m.set(k, 'half'); throw new Error('full') } set(k, v) }
  assert.throws(() => deviceStore(storage).load())
  assert.equal(storage.m.get(GAME), first)
})

test('newer and broken saves are never opened as a blank game', () => {
  const newer = JSON.stringify({ ...newGame(), version: SCHEMA + 1 })
  for (const [text, kind] of [[newer, 'newer'], ['{broken', 'unreadable'], ['null', 'unreadable'], ['{"version":2}', 'unreadable']]) {
    const storage = own(text)
    assert.throws(() => deviceStore(storage).load(), { kind })
    assert.equal(storage.m.get(GAME), text)
  }
})

test('player IDs are random, valid, and found inside links', () => {
  const ids = new Set(Array.from({ length: 500 }, () => newId()))
  assert.equal(ids.size, 500)
  for (const id of ids) assert.equal(findId(`https://example.test/#player=${id}`), id)
  assert.equal(findId('hello'), null)
  const id = [...ids][0], bare = id.replaceAll('-', ''), fours = bare.match(/.{4}/g) // as typed from a passport
  for (const typed of [bare, bare.toUpperCase(), fours.join(' '), ` ${fours.slice(0, 4).join('  ')}\n${fours.slice(4).join(' ')} `]) assert.equal(findId(typed), id)
  for (const wrong of [bare.slice(1), bare + '0', bare.slice(0, 12) + '1' + bare.slice(13)]) assert.equal(findId(wrong), null)
})

test('the largest possible save stays well under the server limit', () => {
  const s = newGame()
  for (const id of factsFor([...TABLES.start, 11, 12])) for (let d = 1; d <= 6; d++) record(s, id, { right: true, ms: d < 4 ? 2999 : 59999, today: `2027-01-0${d}` })
  for (let i = 0; i < KEEP.days + 50; i++) record(s, '7x8', { right: i % 2 === 0, ms: 99999, today: new Date(Date.UTC(2027, 1, 1 + i)).toISOString().slice(0, 10) })
  assert.equal(Object.keys(s.daily).length, KEEP.days)
  assert.deepEqual(s.facts['7x8'].times, Array(KEEP.times).fill(KEEP.slowestMs))
  assert.ok(JSON.stringify(s).length < 75_000, String(JSON.stringify(s).length))
  assert.ok(!isBlank(s) && isBlank(newGame()))
  assert.equal(upgrade(s).version, SCHEMA)
})

// The bug of version 4255506d and before: the second window wrote its old copy over the first one's new round
test('two windows on one device: one that is behind never writes over the other', () => {
  const storage = own(JSON.stringify({ ...newGame(), coins: 115, earned: 600, rounds: 4 })), one = deviceStore(storage), two = deviceStore(storage)
  const a = one.load(), b = two.load()
  Object.assign(a, { coins: 265, earned: 750, rounds: 5 }); one.save(a)
  const before = storage.m.get('miaowtiply-game:' + ID)
  assert.equal(two.save(b), false)
  assert.equal(storage.m.get('miaowtiply-game:' + ID), before)
  assert.deepEqual([one.changed, two.changed, two.load().coins, two.changed], [false, true, 265, false])
  const c = two.load(); c.coins = 275; assert.equal(two.save(c), true)
  assert.deepEqual([one.changed, one.load().coins], [true, 275])
})

test('an older copy written by a window still on the old version is undone, and kept to one side', () => {
  const stale = JSON.stringify({ ...newGame(), coins: 115, earned: 600, rounds: 4 }), storage = own(stale), one = deviceStore(storage)
  const a = one.load(); Object.assign(a, { coins: 265, earned: 750, rounds: 5 }); one.save(a)
  storage.setItem('miaowtiply-game:' + ID, stale)
  for (const device of [one, deviceStore(storage)]) assert.deepEqual([device.load().coins, device.sync.dirty], [265, true])
  assert.equal(storage.m.get('miaowtiply-aside:' + ID), stale)
  // but starting again, and choosing an older game, are meant
  one.save(newGame()); assert.equal(deviceStore(storage).load().coins, 0)
  one.save({ ...a, saved: 1 }); one.take(ID, JSON.parse(stale), 3); assert.equal(deviceStore(storage).load().coins, 115)
})

test('a few older copies are kept, and running out of room for them never stops a save', () => {
  const storage = own(JSON.stringify(newGame())), device = deviceStore(storage), s = device.load()
  for (let i = 1; i <= 9; i++) { s.rounds = i; s.coins = i * 10; device.save(s); device.save(s) }
  assert.deepEqual(JSON.parse(storage.m.get('miaowtiply-recent:' + ID)).map(t => JSON.parse(t).rounds), [8, 7, 6, 5])
  const set = storage.setItem
  storage.setItem = (k, v) => { if (/last|recent/.test(k)) throw new Error('full'); set(k, v) }
  s.rounds = 10; assert.equal(device.save(s), true)
  assert.equal(JSON.parse(storage.m.get('miaowtiply-game:' + ID)).rounds, 10)
})
