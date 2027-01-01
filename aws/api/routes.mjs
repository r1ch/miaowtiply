import { gzipSync } from 'node:zlib'
import { pack } from './pack.mjs'
import { Busy } from './busy.mjs'

export class Problem extends Error {
  constructor(status, message) { super(message); this.status = status }
}

// A year of daily play with everything bought is about 54,000 bytes, or 9,100 packed. These are three times that.
export const MAX_BYTES = 165_000, MAX_PACKED = 28_000
export const NEW_GAMES_A_DAY = 50
const tooBig = () => new Problem(413, 'That saved game is too big.')
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const FACT = /^\d{1,3}[x/]\d{1,2}$/
const isObject = v => !!v && typeof v === 'object' && !Array.isArray(v)

// Checks the outline only: newer games may add fields, and they must survive the trip
function checked(state) {
  const ok = isObject(state) && Number.isInteger(state.version) && state.version >= 1 &&
    Number.isFinite(state.coins) && state.coins >= 0 && ['home', 'choose', 'care'].includes(state.stage) &&
    Array.isArray(state.items) && isObject(state.settings) &&
    isObject(state.facts) && Object.keys(state.facts).every(id => FACT.test(id)) &&
    (state.cat === null || (isObject(state.cat) && typeof state.cat.name === 'string' && state.cat.name.length <= 40))
  if (!ok) throw new Problem(400, 'That is not a saved game.')
  const text = JSON.stringify(state)
  if (Buffer.byteLength(text) > MAX_BYTES) throw tooBig()
  const packed = pack(text)
  if (packed.length > MAX_PACKED) throw tooBig()
  return packed
}

// What has been earned, the rounds played and the save format only ever go up, so a game with less is an older copy.
// Games from before the counters have neither number, and neither holds them back.
const isOlder = (state, than) => than.earned > state.earned || than.rounds > state.rounds || than.version > state.version

// The player ID is the only key to a game. It comes in the x-player header and is never logged.
// Each save names the revision it follows (0 for the first), so an older device cannot overwrite newer progress.
// Nor can an older copy that borrows the latest revision, as two windows on one device once did, unless the player chose it:
// then the game sends replace: true.
// Everything that can be refused is refused before writing, as writing is what costs.
export function routes(store, today = () => new Date().toISOString().slice(0, 10)) {
  return {
    'GET /game': async ({ player }) => {
      const row = await store.read(player)
      if (!row) throw new Problem(404, 'No saved game here.')
      return { revision: row.revision, state: JSON.parse(row.state) }
    },
    'PUT /game': async ({ player, body }) => {
      if (!Number.isInteger(body.revision) || body.revision < 0) throw new Problem(400, 'Say which revision this follows.')
      const packed = checked(body.state), newer = () => new Problem(409, 'There is newer progress. Load it first.')
      const row = await store.read(player)
      if ((row?.revision ?? 0) !== body.revision) throw newer()
      if (row && body.replace !== true && isOlder(body.state, JSON.parse(row.state))) throw newer()
      if (!row && !await store.countNew(today(), NEW_GAMES_A_DAY)) throw new Problem(429, 'No more new games today. Try again tomorrow.')
      if (!await store.write(player, packed, body.revision)) throw newer() // only if nothing has been saved since that look
      return { revision: body.revision + 1 }
    }
  }
}

export function handler(table) {
  return async event => {
    const headers = { 'content-type': 'application/json', 'cache-control': 'no-store' }
    const reply = (statusCode, data) => ({ statusCode, headers, body: JSON.stringify(data) })
    // Always compressed, as sending costs too. Every browser and Node undo it unasked; curl needs --compressed.
    const packed = data => ({ statusCode: 200, headers: { ...headers, 'content-encoding': 'gzip' }, isBase64Encoded: true, body: gzipSync(JSON.stringify(data)).toString('base64') })
    try {
      const route = table[event.routeKey]
      if (!route) return reply(404, { error: 'Not found.' })
      const player = event.headers?.['x-player'] ?? ''
      if (!ID.test(player)) throw new Problem(400, 'That is not a player ID.')
      let body = {}
      if (event.body) {
        const text = event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString() : event.body
        if (text.length > MAX_BYTES + 1000) throw tooBig()
        try { body = JSON.parse(text) ?? {} } catch { throw new Problem(400, 'That was not JSON.') }
      }
      return packed(await route({ player, body }))
    } catch (e) {
      if (e instanceof Problem) return reply(e.status, { error: e.message })
      if (e instanceof Busy) return reply(429, { error: 'Too busy just now. Try again soon.' })
      console.error(e.name) // the name only: a message could hold a player ID
      return reply(500, { error: 'Something broke on our side. Try again.' })
    }
  }
}
