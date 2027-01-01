import test from 'node:test'
import assert from 'node:assert/strict'
import { routes, handler } from '../api/routes.mjs'

// The DynamoDB code in store.mjs is not covered here: this is an in-memory stand-in
const memory = () => {
  const rows = new Map()
  return {
    read: async id => rows.get(id) ?? null,
    write: async (id, state, follows) => {
      if ((rows.get(id)?.revision ?? 0) !== follows) return false
      rows.set(id, { state, revision: follows + 1 })
      return true
    }
  }
}
const setup = () => {
  const run = handler(routes(memory()))
  return async (routeKey, { id, body } = {}) => {
    const r = await run({ routeKey, pathParameters: id ? { id } : undefined, body: body && JSON.stringify(body) })
    return { status: r.statusCode, ...JSON.parse(r.body) }
  }
}
const state = { version: 1, coins: 10 }

test('create, read, save', async () => {
  const call = setup()
  const { id, revision } = await call('POST /saves', { body: { state } })
  assert.ok(id.length >= 24 && revision === 1)
  assert.equal((await call('PUT /saves/{id}', { id, body: { revision, state: { ...state, coins: 20 } } })).revision, 2)
  assert.equal((await call('GET /saves/{id}', { id })).state.coins, 20)
})

test('an old revision cannot overwrite newer progress', async () => {
  const call = setup()
  const { id } = await call('POST /saves', { body: { state } })
  await call('PUT /saves/{id}', { id, body: { revision: 1, state } })
  assert.equal((await call('PUT /saves/{id}', { id, body: { revision: 1, state } })).status, 409)
})

test('bad requests are refused', async () => {
  const call = setup()
  assert.equal((await call('POST /saves', { body: { state: 'hi' } })).status, 400)
  assert.equal((await call('POST /saves', { body: { state: { version: 1, x: 'a'.repeat(100_001) } } })).status, 413)
  assert.equal((await call('GET /saves/{id}', { id: 'nope' })).status, 404)
  assert.equal((await call('PUT /saves/{id}', { id: 'nope', body: { revision: 1, state } })).status, 409)
  assert.equal((await call('GET /everything')).status, 404)
})
