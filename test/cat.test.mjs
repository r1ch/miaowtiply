import test from 'node:test'
import assert from 'node:assert/strict'
import { CATS } from '../js/config.js'
import { COATS } from '../js/coats.js'
import { catPicture, MOODS } from '../js/cat.js'
import { room, spot } from '../js/art.js'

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
