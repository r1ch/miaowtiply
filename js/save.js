// Saving on this device. Each player has a random ID, and their game is kept under it.
//
// The rule: never change the shape of a saved game without raising SCHEMA, adding a step to
// `migrations` and adding a fixture in test/fixtures. See CLAUDE.md.
import { newGame } from './game.js'

export const SCHEMA = 7

// Each step takes a save from that schema to the next one, and keeps any field it does not know.
const migrations = {
  // Counts and times were added. Nothing is guessed: they start from zero.
  1: s => ({
    daily: {}, ...s, version: 2,
    facts: Object.fromEntries(Object.entries(s.facts).map(([id, f]) => [id, { scored: 0, right: 0, times: [], ...f }]))
  }),
  // The 1s are no longer asked, unless a grown-up had chosen their own tables. Their history stays.
  2: s => ({ ...s, version: 3, settings: { ...s.settings, tables: String(s.settings.tables) === '1,2,3,4,5,6,7,8,9,10' ? s.settings.tables.slice(1) : s.settings.tables } }),
  // Saving up for a cat or a big thing was added, with the visitor's letter for those still getting
  // their home ready. Coins earned and rounds are counted from now on. Nothing owned changes.
  3: s => ({ met: s.stage !== 'home', earned: 0, rounds: 0, goal: null, ...s, version: 4 }),
  // Food and litter now come in bags. Meals that were left stay, in the bag they were in, and the
  // tray gets its free first bag. Jobs already done today stay done.
  4: s => {
    if (!s.cat) return { ...s, version: 5 }
    const { meals, ...cat } = s.cat
    return { ...s, version: 5, cat: { scoop: null, ...cat, supplies: { food: meals > 0 ? [{ of: Math.max(4, meals), left: meals }] : [], litter: [{ of: 4, left: 4 }] } } }
  },
  // Toys and outfits have lists of their own, with a box for each. A feather already owned is the first toy.
  5: s => ({
    toys: s.items.includes('feather') ? ['feather'] : [], outfits: [], wearing: [], boxes: [],
    ...s, version: 6, items: s.items.filter(i => i !== 'feather')
  }),
  // A new cat comes out after its first meal or stroke, not after days of care. Any cat already home is out.
  6: s => ({ ...s, version: 7, cat: s.cat && { ...s.cat, out: true } })
}

export class SaveProblem extends Error {
  constructor(kind, cause) { super(`Saved game is ${kind}`, { cause }); this.kind = kind } // 'newer' or 'unreadable'
}

const usable = s => Number.isFinite(s.coins) && [s.items, s.toys, s.outfits, s.wearing, s.boxes].every(Array.isArray) && ['home', 'choose', 'care'].includes(s.stage) &&
  !!s.facts && typeof s.facts === 'object' && Array.isArray(s.settings?.tables) && (s.stage !== 'care' || !!s.cat)

export function upgrade(saved, steps = migrations) {
  if (!Number.isInteger(saved?.version)) throw new SaveProblem('unreadable')
  if (saved.version > SCHEMA) throw new SaveProblem('newer')
  try {
    let state = structuredClone(saved)
    while (state.version < SCHEMA) state = steps[state.version](state)
    if (!usable(state)) throw new Error('Missing parts')
    return state
  } catch (e) { throw new SaveProblem('unreadable', e) }
}

// What has been earned and the rounds played only ever go up, so a game with less of either is an older copy of it.
// Starting the whole game again is the one exception.
export const isOlder = (s, than) => !isBlank(s) && (than.earned > s.earned || than.rounds > s.rounds)

export const isBlank = s => s.stage === 'home' && !s.coins && !s.items.length && !Object.keys(s.facts).length

// Finds an ID in a link, or as typed from a passport: in fours, with gaps, dashes or neither
const ID = /(?<![0-9a-f])[0-9a-f]{4}(?:[-\s]*[0-9a-f]{4}){7}(?![0-9a-f])/i
export function findId(text) {
  const hex = ID.exec(String(text ?? ''))?.[0].replace(/[-\s]/g, '').toLowerCase()
  return hex && /^.{12}4.{3}[89ab]/.test(hex) ? dashed(hex) : null
}
const dashed = hex => [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-')

export function newId(source = globalThis.crypto) {
  const b = source.getRandomValues(new Uint8Array(16))
  b[6] = b[6] & 0x0f | 0x40
  b[8] = b[8] & 0x3f | 0x80
  return dashed([...b].map(x => x.toString(16).padStart(2, '0')).join(''))
}

const PLAYER = 'miaowtiply-player', FIRST_KEY = 'miaowtiply' // where games lived before players had IDs
const gameKey = id => `miaowtiply-game:${id}`, syncKey = id => `miaowtiply-sync:${id}`
const backupKey = id => `miaowtiply-backup:${id}`, asideKey = id => `miaowtiply-aside:${id}`
const lastKey = id => `miaowtiply-last:${id}`, recentKey = id => `miaowtiply-recent:${id}`, RECENT = 4

export function deviceStore(storage = globalThis.localStorage, { makeId = newId, steps } = {}) {
  let id = storage.getItem(PLAYER)
  if (!id) {
    id = makeId()
    const first = storage.getItem(FIRST_KEY) // copied, and left where it was
    if (first) storage.setItem(gameKey(id), first)
    storage.setItem(PLAYER, id)
  }
  let seen = null // the saved text this window last read or wrote
  const spare = write => { try { write() } catch { /* full: the game itself matters more than its spare copies */ } }
  const put = text => {
    const before = storage.getItem(lastKey(id))
    storage.setItem(gameKey(id), text)
    seen = text
    spare(() => storage.setItem(lastKey(id), text))
    spare(() => keep(before, text))
  }
  // A few older copies, one for each round or so, in case a bad save ever has to be undone by hand
  function keep(before, text) {
    if (!before || JSON.parse(before).rounds === JSON.parse(text).rounds) return
    const recent = JSON.parse(storage.getItem(recentKey(id)) ?? '[]')
    storage.setItem(recentKey(id), JSON.stringify([before, ...recent].slice(0, RECENT)))
  }
  // The last save, if the game in storage is an older copy. Versions up to 4255506d, still open in another window,
  // can write an old copy over a newer one. They don't know about the last save, so it is safe from them.
  function newerThan(state) {
    try {
      const last = upgrade(JSON.parse(storage.getItem(lastKey(id))), steps)
      return isOlder(state, last) ? last : null
    } catch { return null }
  }
  const device = {
    get id() { return id },

    // True if another window of the same browser has saved this game since
    get changed() { const text = storage.getItem(gameKey(id)); return text !== null && text !== seen },

    // Throws a SaveProblem, with the saved game untouched, if it cannot be opened
    load() {
      const text = seen = storage.getItem(gameKey(id))
      if (!text) return newGame()
      let saved
      try { saved = JSON.parse(text) } catch (e) { throw new SaveProblem('unreadable', e) }
      const state = upgrade(saved, steps), better = newerThan(state)
      if (better) {
        device.setAside()
        put(JSON.stringify(better))
        device.setSync({ dirty: true })
        return better
      }
      if (saved.version !== SCHEMA) {
        storage.setItem(backupKey(id), text)
        try { put(JSON.stringify(state)) } catch (e) { put(text); throw e }
      } else spare(() => storage.setItem(lastKey(id), text))
      return state
    },

    // False, with nothing written, if another window has saved since this one last looked
    save(state) {
      if (device.changed) return false
      state.saved = Math.max(Date.now(), (state.saved ?? 0) + 1)
      put(JSON.stringify(state))
      device.setSync({ dirty: true })
      return true
    },

    // Keeps a copy of whatever is saved now, before something replaces it
    setAside() {
      const text = storage.getItem(gameKey(id))
      if (text) storage.setItem(asideKey(id), text)
    },

    // Take a game from the server: an update to this player, or a different player
    take(playerId, state, revision) {
      if (playerId === id) device.setAside()
      const text = JSON.stringify(state)
      storage.setItem(gameKey(playerId), text)
      spare(() => storage.setItem(lastKey(playerId), text))
      storage.setItem(syncKey(playerId), JSON.stringify({ revision, dirty: false, sent: [], acked: state.saved ?? 0 }))
      storage.setItem(PLAYER, playerId)
      id = playerId
      seen = text
    },

    // revision: the server's copy this game follows. dirty: changes not sent yet. sent: saves whose reply has not come.
    // replace: the player chose this game over the one online, even if that has more in it.
    // acked: when the newest save that the server is known to have was made.
    get sync() { return { revision: 0, dirty: true, sent: [], ...JSON.parse(storage.getItem(syncKey(id)) ?? '{}') } },
    setSync(change) { storage.setItem(syncKey(id), JSON.stringify({ ...device.sync, ...change })) }
  }
  return device
}
