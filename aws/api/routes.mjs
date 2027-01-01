import { randomBytes } from 'node:crypto'

export class Problem extends Error {
  constructor(status, message) { super(message); this.status = status }
}

const MAX_BYTES = 100_000
const checked = state => {
  if (!state || typeof state !== 'object' || Array.isArray(state) || !Number.isInteger(state.version)) throw new Problem(400, 'That is not a saved game.')
  const text = JSON.stringify(state)
  if (Buffer.byteLength(text) > MAX_BYTES) throw new Problem(413, 'That saved game is too big.')
  return text
}

// The id is the only key to a game, so it is long, random and never listed.
// Each save must name the revision it started from, so an old tablet cannot overwrite newer progress.
export function routes(store) {
  return {
    'POST /saves': async ({ body }) => {
      const id = randomBytes(18).toString('base64url')
      await store.write(id, checked(body.state), 0)
      return { id, revision: 1 }
    },
    'GET /saves/{id}': async ({ id }) => {
      const row = await store.read(id)
      if (!row) throw new Problem(404, 'No saved game here.')
      return { revision: row.revision, state: JSON.parse(row.state) }
    },
    'PUT /saves/{id}': async ({ id, body }) => {
      if (!Number.isInteger(body.revision) || body.revision < 1) throw new Problem(400, 'Say which revision this follows.')
      if (!await store.write(id, checked(body.state), body.revision)) throw new Problem(409, 'There is newer progress. Load it first.')
      return { revision: body.revision + 1 }
    }
  }
}

export function handler(table) {
  return async event => {
    const reply = (statusCode, data) => ({ statusCode, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }, body: JSON.stringify(data) })
    try {
      const route = table[event.routeKey]
      if (!route) return reply(404, { error: 'Not found.' })
      let body = {}
      if (event.body) {
        try { body = JSON.parse(event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString() : event.body) ?? {} } catch { throw new Problem(400, 'That was not JSON.') }
      }
      return reply(200, await route({ ...event.pathParameters, body }))
    } catch (e) {
      if (e instanceof Problem) return reply(e.status, { error: e.message })
      console.error(e)
      return reply(500, { error: 'Something broke on our side. Try again.' })
    }
  }
}
