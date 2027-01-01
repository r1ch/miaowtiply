import test from 'node:test'
import assert from 'node:assert/strict'
import { routes, handler } from '../api/routes.mjs'
import { memory } from './memory.mjs'
import { newGame } from '../../js/game.js'
import { newId } from '../../js/save.js'

const setup = () => {
  const run = handler(routes(memory()))
  return async (method, player, body) => {
    const r = await run({ routeKey: method + ' /game', headers: { 'x-player': player }, body: body && JSON.stringify(body) })
    return { status: r.statusCode, ...JSON.parse(r.body) }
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
  assert.equal((await put(game({ extra: 'x'.repeat(150_001) }))).status, 413)
  assert.equal((await call('PUT', id, { state: game() })).status, 400)
  assert.equal((await call('DELETE', id)).status, 404)
})
