export class Problem extends Error {
  constructor(status, message) { super(message); this.status = status }
}

const MAX_BYTES = 150_000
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
  if (Buffer.byteLength(text) > MAX_BYTES) throw new Problem(413, 'That saved game is too big.')
  return text
}

// What has been earned, the rounds played and the save format only ever go up, so a game with less is an older copy.
// Games from before the counters have neither number, and neither holds them back.
const isOlder = (state, than) => than.earned > state.earned || than.rounds > state.rounds || than.version > state.version

// The player ID is the only key to a game. It comes in the x-player header and is never logged.
// Each save names the revision it follows (0 for the first), so an older device cannot overwrite newer progress.
// Nor can an older copy that borrows the latest revision, as two windows on one device once did, unless the player chose it:
// then the game sends replace: true.
export function routes(store) {
  return {
    'GET /game': async ({ player }) => {
      const row = await store.read(player)
      if (!row) throw new Problem(404, 'No saved game here.')
      return { revision: row.revision, state: JSON.parse(row.state) }
    },
    'PUT /game': async ({ player, body }) => {
      if (!Number.isInteger(body.revision) || body.revision < 0) throw new Problem(400, 'Say which revision this follows.')
      const text = checked(body.state), newer = () => new Problem(409, 'There is newer progress. Load it first.')
      if (body.revision && body.replace !== true) {
        const row = await store.read(player)
        if (row && isOlder(body.state, JSON.parse(row.state))) throw newer()
      }
      if (!await store.write(player, text, body.revision)) throw newer() // only if nothing has been saved since that look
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
      const player = event.headers?.['x-player'] ?? ''
      if (!ID.test(player)) throw new Problem(400, 'That is not a player ID.')
      let body = {}
      if (event.body) {
        try { body = JSON.parse(event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString() : event.body) ?? {} } catch { throw new Problem(400, 'That was not JSON.') }
      }
      return reply(200, await route({ player, body }))
    } catch (e) {
      if (e instanceof Problem) return reply(e.status, { error: e.message })
      console.error(e.name) // the name only: a message could hold a player ID
      return reply(500, { error: 'Something broke on our side. Try again.' })
    }
  }
}
