// Notices when this device has been asleep or out of sight, so the newest game can be fetched before anything is done.
// A tablet does not always say it slept, so this also notices when its own clock has jumped.
export const AWAY = 30_000 // long enough for someone to have played on another device

export function createWatch({ onWake, hidden = () => document.hidden, now = Date.now, away = AWAY }) {
  let seen = now()
  // Call this on anything that could be the first sign of life. True if it had been away.
  const stir = () => {
    if (hidden()) return false
    const gap = now() - seen
    seen = now()
    if (gap <= away) return false
    onWake()
    return true
  }
  return { stir, tick: stir }
}

// What has been done here since the server last had this game. Rounds, and plays with a toy, can be added to a newer game from another device,
// as they only ever add. Anything else, such as buying or caring, can't, and then the player has to choose.
// Kept in memory only: after a reload, whatever is unsent counts as anything else.
export function createUnsent({ acked, record, earn, finishRace, playWith }) {
  let rounds = [], adding = [], other = 0 // other: when something that is not a round was last saved
  const waiting = () => rounds.filter(r => r.saved > acked())
  return {
    round(part, saved) { rounds = [...waiting(), { ...part, saved }] },
    other(saved) { other = saved },
    none() { rounds = []; other = 0 },

    // The newer game with the unsent rounds added, or null if that can't be done safely
    addTo(theirs, mine) {
      const parts = adding = waiting()
      if (!parts.length || other > acked()) return null
      const coins = parts.reduce((n, p) => n + (p.coins ?? 0), 0), ended = parts.filter(p => p.ended).length
      // Theirs has to carry on from where this one started, not from an older copy or a game started again
      if (theirs.earned < mine.earned - coins || theirs.rounds < mine.rounds - ended) return null
      const state = structuredClone(theirs)
      for (const p of parts) {
        if (p.id) record(state, p.id, p)
        if (p.coins) earn(state, p.coins)
        if (p.ended) state.rounds++
        if (p.toy) playWith(state, p.toy)
        if (p.raceMs) finishRace(state, p.raceMs)
      }
      return state
    },
    // After that: the same rounds are still unsent, in the game they were added to
    added(saved) { rounds = adding.map(p => ({ ...p, saved })); other = 0 }
  }
}
