// Saving, behind one small interface: { load(), save(state) }, both async.
// To move to a server, write another function that returns the same two and use it in app.js.
import { newGame } from './game.js'

const KEY = 'cat-times-tables'

const usable = s => s?.version === 1 && Number.isFinite(s.coins) && Array.isArray(s.items) &&
  ['home', 'choose', 'care'].includes(s.stage) && typeof s.facts === 'object' && Array.isArray(s.settings?.tables) &&
  (s.stage !== 'care' || !!s.cat)

export function deviceStore(storage = globalThis.localStorage) {
  return {
    async load() {
      const text = storage.getItem(KEY)
      if (!text) return newGame()
      try {
        const state = JSON.parse(text)
        if (usable(state)) return { ...newGame(), ...state }
      } catch { /* fall through */ }
      storage.setItem(KEY + '-unreadable', text) // never throw progress away
      return newGame()
    },
    async save(state) { storage.setItem(KEY, JSON.stringify(state)) }
  }
}
