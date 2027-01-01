// Saving, behind one small interface: { load(), save(state) }, both async.
// To move to a server, write another function that returns the same two and use it in app.js.
import { newGame } from './game.js'

const KEY = 'miaowtiply'

const usable = s => s?.version === 1 && Number.isFinite(s.coins) && Array.isArray(s.items) &&
  ['home', 'choose', 'care'].includes(s.stage) && typeof s.facts === 'object' && Array.isArray(s.settings?.tables) &&
  (s.stage !== 'care' || !!s.cat)

// Fills in whatever an older save did not record. Nothing is guessed: counts start at zero from here.
export function upToDate(state) {
  const facts = Object.fromEntries(Object.entries(state.facts).map(([id, f]) => [id, { scored: 0, right: 0, times: [], ...f }]))
  return { ...newGame(), ...state, facts }
}

export function deviceStore(storage = globalThis.localStorage) {
  return {
    async load() {
      const text = storage.getItem(KEY)
      if (!text) return newGame()
      try {
        const state = JSON.parse(text)
        if (usable(state)) return upToDate(state)
      } catch { /* fall through */ }
      storage.setItem(KEY + '-unreadable', text) // never throw progress away
      return newGame()
    },
    async save(state) { storage.setItem(KEY, JSON.stringify(state)) }
  }
}
