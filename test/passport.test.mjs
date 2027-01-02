import test from 'node:test'
import assert from 'node:assert/strict'
import { passportSvg, inGroups } from '../js/passport.js'
import { findId, newId } from '../js/save.js'

const make = o => passportSvg({ picture: '<svg viewBox="0 0 1 1"><path id="cat"/></svg>', name: 'Moon', kind: 'Grey', id: newId(), qr: '<svg viewBox="0 0 2 2"><path id="qr"/></svg>', address: 'example.test/', on: '2 Jan 2027', ...o })

test('the ID on the page, in fours, gets the game back when typed in', () => {
  const id = newId(), page = make({ id })
  const rows = [...page.matchAll(/xml:space="preserve">([^<]+)</g)].map(m => m[1])
  assert.equal(rows.length, 2)
  assert.equal(findId(rows.join(' ')), id)
  assert.equal(inGroups(id).length, 8)
})

test('everything is on one page, with both pictures, and a name cannot break it', () => {
  const page = make({ name: `<b>"Mr" & 'Fluff'</b>` })
  assert.match(page, /viewBox="0 0 794 1123"/)
  for (const part of ['id="cat"', 'id="qr"', 'keep this page somewhere safe', 'Anyone who has it can open this game']) assert.ok(page.includes(part), part)
  assert.ok(!page.includes('<b>'))
  assert.ok(!/href|url\(/.test(page)) // nothing is fetched from anywhere
})
