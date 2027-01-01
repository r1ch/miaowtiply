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

test('bad requests are refused', async () => {
  const call = setup(), id = newId(), put = (state, player = id) => call('PUT', player, { revision: 0, state })
  for (const bad of ['', 'nope', id.toUpperCase(), id + '0', id.slice(0, 14) + '1' + id.slice(15)]) assert.equal((await put(game(), bad)).status, 400)
  for (const bad of ['hi', null, [], {}, game({ coins: 'lots' }), game({ coins: -1 }), game({ facts: { hello: 1 } }), game({ cat: { name: 'x'.repeat(41) } })]) assert.equal((await put(bad)).status, 400)
  assert.equal((await put(game({ extra: 'x'.repeat(150_001) }))).status, 413)
  assert.equal((await call('PUT', id, { state: game() })).status, 400)
  assert.equal((await call('DELETE', id)).status, 404)
})
