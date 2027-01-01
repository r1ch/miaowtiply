import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { summarise, table } from '../players.mjs'
import { pack } from '../api/pack.mjs'
import { newGame } from '../../js/game.js'
import { newId } from '../../js/save.js'

const row = (id, saved, state) => ({ pk: { S: 'player#' + id }, saved: { S: saved }, state: { S: JSON.stringify(state) } })

test('players are listed latest first, by the end of their ID only', () => {
  const a = newId(), b = newId(), game = JSON.parse(readFileSync(new URL('../../test/fixtures/schema-2.json', import.meta.url), 'utf8'))
  const scan = { Items: [row(a, '2027-01-02T10:00:00.000Z', game), row(b, '2027-01-03T10:00:00.000Z', newGame())] }
  const [first, second] = summarise(scan)
  assert.equal(first.player, b.slice(-5))
  assert.deepEqual(Object.values(second), [a.slice(-5), '2027-01-01', '2027-01-02 10:00', 2, 'Has a cat', 35, '-', '-', 46, 0])
  assert.deepEqual([first.earned, first.rounds], [0, 0])
  assert.ok(!table([first, second]).includes(a) && !table([first, second]).includes('Moon'))
  assert.equal(summarise(scan, true)[1].player, a)
  assert.equal(table(summarise({ Items: [] })), 'No saved games yet.')
})

test('compressed games are read too, and rows that are not games are left out', () => {
  const plain = row(newId(), '2027-01-02T10:00:00.000Z', newGame()), packed = { ...plain, state: { B: pack(plain.state.S).toString('base64') } }
  assert.deepEqual(summarise({ Items: [packed, { pk: { S: 'day#2027-01-02' } }] }), summarise({ Items: [plain] }))
})
