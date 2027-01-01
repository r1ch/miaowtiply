// What the player knows, and which questions to ask next.
import { ROUND, LEARNED, TABLES, VISIT, KEEP } from './config.js'
import { factsFor, activeTables, effort, parse, question } from './facts.js'

export const isLearned = record => (record?.days.length ?? 0) >= LEARNED.days

// Only a first try counts towards learning. Times are kept silent in the game.
// seen: every time asked. scored and right: asked and right since those were first counted,
// which is later than seen for the earliest saves. times: the latest right answers, in ms.
export function record(state, id, { right, ms, today }) {
  const r = state.facts[id] ??= { days: [], seen: 0, scored: 0, right: 0, times: [], everRight: false, lastRight: false, quick: false, on: today }
  r.seen++
  r.scored++
  if (right) {
    r.right++
    r.times = [...r.times, Math.min(Math.round(ms), KEEP.slowestMs)].slice(-KEEP.times)
  }
  r.lastRight = right
  r.quick = right && ms < LEARNED.underMs
  r.everRight ||= right
  r.on = today
  if (r.quick && !isLearned(r) && !r.days.includes(today)) r.days.push(today)
  countToday(state, right, today)
  if (!state.laterUnlocked && learnedShare(state, TABLES.start) >= TABLES.unlockShare) state.laterUnlocked = true
  return r
}

// daily: { '2027-01-31': [asked, right] }, the latest days only
function countToday(state, right, today) {
  const [asked, good] = state.daily[today] ?? [0, 0]
  state.daily[today] = [asked + 1, good + (right ? 1 : 0)]
  const days = Object.keys(state.daily).sort()
  for (const old of days.slice(0, Math.max(0, days.length - KEEP.days))) delete state.daily[old]
}

export function learnedShare(state, tables) {
  const ids = factsFor(tables)
  return ids.filter(id => isLearned(state.facts[id])).length / ids.length
}

export function shuffle(list, random = Math.random) {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

export function pickRound(state, today, random = Math.random) {
  const ids = shuffle(factsFor(activeTables(state)), random)
  const rec = id => state.facts[id]
  const oldest = (a, b) => rec(a).on.localeCompare(rec(b).on)

  const learned = ids.filter(id => isLearned(rec(id))).sort(oldest)
  const started = ids.filter(id => rec(id) && !isLearned(rec(id)))
  const missed = started.filter(id => !rec(id).lastRight).sort(oldest)
  const creditedToday = id => rec(id).days.includes(today)
  const building = started.filter(id => rec(id).lastRight && !creditedToday(id)).sort(oldest)
  const secure = started.filter(id => rec(id).quick) // right and quick last time
  const resting = started.filter(id => rec(id).lastRight && creditedToday(id))
  // New ones lean towards easier tables, with multiplying and dividing turn about
  const weight = new Map(ids.map(id => [id, effort(id) * 0.25 + random()]))
  const fresh = ids.filter(id => !rec(id)).sort((a, b) => weight.get(a) - weight.get(b))
  const mixed = []
  const [times, divs] = [fresh.filter(id => !parse(id).division), fresh.filter(id => parse(id).division)]
  while (times.length || divs.length) { if (times.length) mixed.push(times.shift()); if (divs.length) mixed.push(divs.shift()) }

  const chosen = new Set(), families = new Set()
  const take = (list, upTo) => {
    for (const relaxed of [false, true]) { // avoid 7 x 8 giving away 56 / 7, unless short of questions
      for (const id of list) {
        if (chosen.size >= upTo) return
        if (chosen.has(id) || (!relaxed && families.has(parse(id).family))) continue
        chosen.add(id); families.add(parse(id).family)
      }
    }
  }
  const room = started.length < ROUND.maxInProgress ? Math.min(ROUND.newPerRound, mixed.length) : 0
  take([...missed, ...building], ROUND.learning - room)
  take(mixed, ROUND.learning)
  take([...missed, ...building], ROUND.learning)
  take([...learned, ...secure, ...resting], ROUND.questions)
  take([...mixed, ...missed, ...building], ROUND.questions)

  const order = shuffle([...chosen], random)
  // Only possible when grown-ups choose very few tables
  const pool = [...order]
  while (order.length < ROUND.questions && pool.length) order.push(pool[order.length % pool.length])
  return order.map(id => question(id, random))
}

// The home visit asks only what has been practised, favouring ones answered right before.
export function pickVisit(state, random = Math.random) {
  const ids = shuffle(factsFor(activeTables(state)), random)
  const right = ids.filter(id => state.facts[id]?.everRight)
  const seen = ids.filter(id => state.facts[id] && !state.facts[id].everRight)
  const unseen = ids.filter(id => !state.facts[id])
  return [...right, ...seen, ...unseen].slice(0, VISIT.questions).map(id => question(id, random))
}
