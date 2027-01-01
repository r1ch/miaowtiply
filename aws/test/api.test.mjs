import test from 'node:test'
import assert from 'node:assert/strict'
import { routes, handler, MAX_BYTES, MAX_PACKED, NEW_GAMES_A_DAY } from '../api/routes.mjs'
import { randomBytes } from 'node:crypto'
import { memory, opened } from './memory.mjs'
import { newGame } from '../../js/game.js'
import { newId } from '../../js/save.js'

const setup = (store = memory(), today) => {
  const run = handler(routes(store, today))
  return async (method, player, body) => {
    const r = await run({ routeKey: method + ' /game', headers: { 'x-player': player }, body: body && JSON.stringify(body) })
    return { status: r.statusCode, ...opened(r) }
  }
}
const game = change => ({ ...newGame(), ...change })

test('save, load and save again', async () => {
  const call = setup(), id = newId()
  assert.equal((await call('GET', id)).status, 404)
  assert.equal((await call('PUT', id, { revision: 0, state: game({ coins: 10 }) })).revision, 1)
  assert.equal((await call('PUT', id, { revision: 1, state: game({ coins: 20, later: 'kept' }) })).revision, 2)
  const { revision, state } = await call('GET', id)
  assert.deepEqual([revision, state.coins, state.later], [2, 20, 'kept'])
  assert.equal((await call('GET', newId())).status, 404)
})

test('an older device cannot overwrite newer progress', async () => {
  const call = setup(), id = newId()
  await call('PUT', id, { revision: 0, state: game({ coins: 10 }) })
  await call('PUT', id, { revision: 1, state: game({ coins: 20 }) })
  for (const revision of [0, 1, 5]) assert.equal((await call('PUT', id, { revision, state: game({ coins: 1 }) })).status, 409)
  assert.equal((await call('GET', id)).state.coins, 20)
})

test('an older copy that borrows the latest revision is refused, unless the player chose it', async () => {
  const played = { coins: 265, earned: 750, rounds: 5 }
  for (const older of [{ coins: 115, earned: 600, rounds: 4 }, { ...played, rounds: 4 }, { ...played, version: newGame().version - 1 }, {}]) {
    const call = setup(), id = newId()
    await call('PUT', id, { revision: 0, state: game(played) })
    for (const replace of [undefined, false, 'true', 1]) assert.equal((await call('PUT', id, { revision: 1, state: game(older), replace })).status, 409)
    const { revision, state } = await call('GET', id)
    assert.deepEqual([revision, state.coins], [1, 265])
    assert.equal((await call('PUT', id, { revision: 1, state: game(older), replace: true })).revision, 2)
    assert.equal((await call('PUT', id, { revision: 1, state: game(older), replace: true })).status, 409) // never past a newer revision
  }
})

test('spending coins, and games from before the counters, are fine', async () => {
  const call = setup(), id = newId(), { earned, rounds, ...before } = game({ version: 3, coins: 200 })
  assert.equal((await call('PUT', id, { revision: 0, state: before })).revision, 1)
  assert.equal((await call('PUT', id, { revision: 1, state: { ...before, coins: 150 } })).revision, 2)
  assert.equal((await call('PUT', id, { revision: 2, state: game({ coins: 150, earned: 0, rounds: 0 }) })).revision, 3)
  assert.equal((await call('PUT', id, { revision: 3, state: game({ coins: 300, earned: 150, rounds: 1 }) })).revision, 4)
  assert.equal((await call('PUT', id, { revision: 4, state: game({ coins: 0, earned: 150, rounds: 1 }) })).revision, 5)
})

test('bad requests are refused', async () => {
  const call = setup(), id = newId(), put = (state, player = id) => call('PUT', player, { revision: 0, state })
  for (const bad of ['', 'nope', id.toUpperCase(), id + '0', id.slice(0, 14) + '1' + id.slice(15)]) assert.equal((await put(game(), bad)).status, 400)
  for (const bad of ['hi', null, [], {}, game({ coins: 'lots' }), game({ coins: -1 }), game({ facts: { hello: 1 } }), game({ cat: { name: 'x'.repeat(41) } })]) assert.equal((await put(bad)).status, 400)
  assert.equal((await put(game({ extra: 'x'.repeat(MAX_BYTES + 1) }))).status, 413)
  assert.equal((await call('PUT', id, { state: game() })).status, 400)
  assert.equal((await call('DELETE', id)).status, 404)
})

test('a game can grow to three times a year of play, and no further', async () => {
  const store = memory(), call = setup(store), id = newId(), filler = n => randomBytes(n / 2).toString('hex')
  const put = state => call('PUT', id, { revision: 0, state })
  for (const extra of [filler(60_000), 'x'.repeat(MAX_BYTES), 'x'.repeat(5_000_000)]) assert.equal((await put(game({ extra }))).status, 413)
  assert.equal(store.writes, 0)
  const extra = filler(46_000) // as varied as can be, so it packs to just under the limit
  assert.equal((await put(game({ extra }))).status, 200)
  assert.equal((await call('GET', id)).state.extra, extra)
  assert.ok(MAX_PACKED >= 3 * 9_106 && MAX_BYTES >= 3 * 53_560)
})

test('new games stop at the daily limit, saved ones carry on, and tomorrow starts again', async () => {
  let day = '2027-01-01'
  const call = setup(memory(), () => day), ids = Array.from({ length: NEW_GAMES_A_DAY }, newId), late = newId()
  const first = await Promise.all(ids.map(id => call('PUT', id, { revision: 0, state: game() })))
  assert.ok(first.every(r => r.status === 200))
  assert.equal((await call('PUT', late, { revision: 0, state: game() })).status, 429)
  assert.equal((await call('PUT', ids[0], { revision: 1, state: game({ coins: 5 }) })).revision, 2)
  assert.equal((await call('PUT', ids[1], { revision: 0, state: game() })).status, 409) // not a new game, so not counted
  day = '2027-01-02'
  assert.equal((await call('PUT', late, { revision: 0, state: game() })).status, 200)
})

test('a busy database means try again, and nothing that is refused is written', async () => {
  const store = memory(), call = setup(store), id = newId()
  store.busy = true
  assert.deepEqual([(await call('PUT', id, { revision: 0, state: game() })).status, (await call('GET', id)).status], [429, 429])
  store.busy = false
  await call('PUT', id, { revision: 0, state: game() })
  for (const revision of [0, 2, 9]) await call('PUT', id, { revision, state: game() })
  await call('PUT', newId(), { revision: 4, state: game() })
  assert.equal(store.writes, 1)
})

test('games saved as plain text before still open, and save', async () => {
  const store = memory(), call = setup(store), id = newId()
  store.put(id, { revision: 7, state: JSON.stringify(game({ coins: 70, earned: 90 })) })
  assert.equal((await call('GET', id)).state.coins, 70)
  assert.equal((await call('PUT', id, { revision: 7, state: game({ coins: 9, earned: 80 }) })).status, 409)
  assert.equal((await call('PUT', id, { revision: 7, state: game({ coins: 80, earned: 100 }) })).revision, 8)
  assert.equal((await call('GET', id)).state.coins, 80)
})
