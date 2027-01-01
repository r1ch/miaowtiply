import { festive } from '../js/coats.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { CATS } from '../js/config.js'
import { COATS, OUTFITS, PIECES, TOYS } from '../js/coats.js'
import { catPicture, MOODS } from '../js/cat.js'
import { FLAP, boxPicture, dressingRoom, outfitPicture, places, playRoom, room, spot, toyPicture } from '../js/art.js'

test('every cat has a coat, and the six first ones are still there', () => {
  assert.deepEqual(CATS.map(c => c.id).sort(), Object.keys(COATS).sort())
  for (const id of ['ginger', 'black', 'grey', 'calico', 'cream', 'tuxedo']) assert.ok(COATS[id])
})

test('every cat can be drawn in every mood and at every level of trust', () => {
  for (const { id } of CATS) {
    for (const mood of Object.keys(MOODS)) assert.doesNotMatch(catPicture(id, mood), /undefined|NaN|null/)
    for (const level of ['hiding', 'peeking', 'out', 'purring', 'lap']) {
      const cat = { look: id, level, lap: level === 'lap', shiny: true }
      const html = room({ items: ['carrier', 'bowls'], done: { water: true, feed: true }, cat, label: 'Home' })
      assert.doesNotMatch(html, /undefined|NaN|null/)
      assert.equal(html.includes('id="cat"'), !!spot(cat))
    }
  }
})

test('the cat dresses up on a few dates, and on the day of the month it was adopted', () => {
  const on = (day, adopted = '2027-01-20') => festive(day, adopted)
  assert.deepEqual(['2028-01-01', '2027-10-31', '2027-12-25', '2027-02-20', '2027-01-20', '2027-02-21'].map(d => on(d)), ['party', 'witch', 'santa', 'party', 'none', 'none'])
})

test('there is one sun and one moon, with or without the garden', () => {
  for (const items of [[], ['garden']]) {
    const drawn = room({ items, label: 'x' })
    assert.deepEqual([drawn.split(/<circle [^>]*fill="#FFE07A"/).length - 1, drawn.split('fill="#FFF1BF"').length - 1], [1, 1])
  }
})

test('everything to wear fits every cat, alone and one in each place', () => {
  for (const look of Object.keys(COATS)) for (const mood of Object.keys(MOODS)) {
    for (const id of Object.keys(OUTFITS)) assert.ok(PIECES[id] && !/undefined|NaN/.test(catPicture(look, mood, [id])), `${look} ${mood} ${id}`)
    assert.ok(!/undefined|NaN/.test(catPicture(look, mood, ['crown', 'hearts', 'medal', 'jumper'])))
  }
  assert.equal(catPicture('ginger', 'awake', []).replace(/cat\d+/g, ''), catPicture('ginger').replace(/cat\d+/g, ''))
  assert.deepEqual([...new Set(Object.values(OUTFITS).map(o => o.slot))].sort(), ['body', 'face', 'hat', 'neck'])
})

test('every toy, outfit, box and new room has its picture', () => {
  const art = [...Object.keys(TOYS).map(toyPicture), ...Object.keys(OUTFITS).map(outfitPicture), boxPicture('toybox'), boxPicture('dressingbox'), playRoom(), dressingRoom(), playRoom({ toys: Object.keys(TOYS) }), dressingRoom({ outfits: Object.keys(OUTFITS) })]
  for (const a of art) assert.ok(a.includes('<svg') && !/undefined|NaN/.test(a), a.slice(0, 200))
})

test('the way out to the garden and back both go through the cat flap', () => {
  const { garden } = places(['garden'])
  assert.ok(garden.outside && garden.way().at(-1).by === 'flapout' && garden.out.at(-1).by === 'flapin')
  const drawn = room({ items: ['garden'], cat: { look: 'ginger', level: 'purring' }, label: 'x' })
  assert.equal(drawn.split(FLAP.door).length - 1, 1)
})
