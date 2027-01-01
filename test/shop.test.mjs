import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as G from '../js/game.js'
import { upgrade, deviceStore } from '../js/save.js'
import { TOY_PRICES, OUTFIT_PRICES, BOXES, HOME_ITEMS, CATS } from '../js/config.js'
import { OUTFITS, TOYS, PIECES } from '../js/coats.js'
import { toyPicture, outfitPicture, boxPicture, playRoom, dressingRoom } from '../js/art.js'
import { catPicture } from '../js/cat.js'

const T = '2027-03-10'
const fixture = name => upgrade(JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8')))
const withCat = (coins = 0) => Object.assign(G.newGame(), { stage: 'care', coins, cat: fixture('schema-6').cat })
const item = id => G.CATALOGUE.find(i => i.id === id)

test('everything for sale has a name and a picture, and everything drawn is for sale or comes on a date', () => {
  assert.deepEqual(Object.keys(TOYS).sort(), Object.keys(TOY_PRICES).sort())
  const dates = ['santa', 'witch']
  assert.deepEqual(Object.keys(OUTFITS).filter(id => !dates.includes(id)).sort(), Object.keys(OUTFIT_PRICES).sort())
  for (const id in TOY_PRICES) assert.ok(TOYS[id].name && TOYS[id].hint && !/undefined|NaN/.test(toyPicture(id) + playRoom({ toys: [id] })), id)
  for (const id in OUTFIT_PRICES) {
    assert.ok(['hat', 'face', 'neck', 'body'].includes(OUTFITS[id].slot) && OUTFITS[id].name && PIECES[id], id)
    assert.ok(!/undefined|NaN/.test(outfitPicture(id) + dressingRoom({ outfits: [id] }) + catPicture('grey', 'awake', [id])), id)
  }
  for (const b of BOXES) assert.ok(!/undefined|NaN/.test(boxPicture(b.id)))
  const ids = [...G.CATALOGUE, ...HOME_ITEMS, ...CATS].map(i => i.id)
  assert.equal(new Set(ids).size, ids.length)
})

for (const [kind, box, a, b] of [['toys', 'toybox', 'mouse', 'ball'], ['outfits', 'dressingbox', 'bow', 'crown']]) {
  test(`${kind}: one without the box, and as many as you like with it`, () => {
    const s = withCat(9000)
    assert.ok(G.buy(s, a))
    const coins = s.coins
    assert.deepEqual([G.buy(s, b), G.buy(s, a), s.coins, s[kind]], [false, false, coins, [a]])
    assert.equal(G.boxFor(s, item(b)).id, box)
    assert.ok(G.buy(s, box) && G.buy(s, b))
    assert.deepEqual([s[kind], s.boxes, G.boxFor(s, item(b)), G.buy(s, box)], [[a, b], [box], null, false])
    assert.equal(s.coins, 9000 - 1500 - item(a).price - item(b).price)
  })
}

test('a feather already owned is the first toy, costs nothing again, and needs the box for a second', () => {
  const s = fixture('schema-5'), old = JSON.parse(readFileSync(new URL('./fixtures/schema-5.json', import.meta.url), 'utf8'))
  assert.ok(old.items.includes('feather'))
  assert.deepEqual([s.toys, s.items.includes('feather'), s.coins, s.goal], [['feather'], false, old.coins, old.goal])
  s.coins = 5000
  assert.deepEqual([G.buy(s, 'feather'), G.buy(s, 'mouse'), G.buy(s, 'toybox'), G.buy(s, 'mouse')], [false, false, true, true])
})

test('anything in the shop can be saved for, and a goal that needs its box first says so', () => {
  const s = withCat(5000)
  for (const i of G.CATALOGUE) assert.ok(G.setGoal(s, i.id), i.id)
  G.setGoal(s, 'crown')
  assert.ok(G.goalNow(s).ready)
  G.buy(s, 'bow'); s.coins = 6500
  assert.deepEqual([G.goalNow(s).ready, G.goalNow(s).box.id, G.buy(s, 'crown')], [false, 'dressingbox', false])
  assert.ok(G.buy(s, 'dressingbox') && G.goalNow(s).ready && G.buy(s, 'crown'))
  assert.deepEqual([s.coins, s.goal], [0, null])
})

test('nothing here is sold before there is a cat', () => {
  for (const stage of ['home', 'choose']) for (const i of G.CATALOGUE) {
    const s = Object.assign(G.newGame(), { stage, coins: 50000 })
    assert.deepEqual([G.buy(s, i.id), G.setGoal(s, i.id), s.coins], [false, false, 50000])
  }
})

test('one piece in each slot, only what is owned, and it never costs coins or changes trust', () => {
  const s = fixture('schema-6-rooms'), { coins, cat: { trust } } = s
  assert.ok(G.wear(s, 'party'))
  assert.deepEqual(s.wearing.toSorted(), ['cape', 'glasses', 'party'])
  assert.equal(G.wear(s, 'wizard'), false)
  G.wear(s, 'glasses'); assert.deepEqual(s.wearing.toSorted(), ['cape', 'party'])
  G.wear(s, null); assert.deepEqual([s.wearing, s.outfits.length], [[], 5])
  assert.deepEqual([s.coins, s.cat.trust], [coins, trust])
})

test('a chosen hat wins over the hat of the day, and glasses do not', () => {
  const s = fixture('schema-6-rooms')
  assert.ok(!G.worn(s, '2027-12-25').includes('santa'))
  s.wearing = ['glasses']
  assert.deepEqual(G.worn(s, '2027-12-25'), ['glasses', 'santa'])
  assert.deepEqual(G.worn(s, '2027-03-11'), ['glasses'])
})

test('things from a newer version are kept in the save and left out of the picture', () => {
  const s = fixture('schema-6-rooms'), m = new Map(), store = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }
  s.toys.push('rocket'); s.outfits.push('scuba'); s.wearing.push('scuba'); s.boxes.push('hatbox')
  deviceStore(store).save(s)
  const again = deviceStore(store).load()
  G.wear(again, 'scarf'); assert.ok(G.buy(Object.assign(again, { coins: 300 }), 'mouse'))
  assert.ok(again.toys.includes('rocket') && again.outfits.includes('scuba') && again.wearing.includes('scuba') && again.boxes.includes('hatbox'))
  assert.ok(!G.worn(again, T).includes('scuba'))
})
