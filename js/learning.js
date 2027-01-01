// What the player knows, and which questions to ask next.
import { ROUND, LEARNED, TABLES, VISIT, KEEP } from './config.js'
import { factsFor, activeTables, divides, effort, parse, question, tablesOf } from './facts.js'

export const isLearned = record => (record?.days.length ?? 0) >= LEARNED.days

// Only a first try counts towards learning. Times are kept silent in the game.
// seen: every time asked. scored and right: asked and right since those were first counted,
// which is later than seen for the earliest saves. times: the latest right answers, in ms.
// dots: answered with dots to count, which is good practice but not the same as knowing it. So it
// adds no time and no day towards learned, and leaves what was already there alone.
export function record(state, id, { right, ms, today, dots = false }) {
  const r = state.facts[id] ??= { days: [], seen: 0, scored: 0, right: 0, times: [], everRight: false, lastRight: false, quick: false, on: today }
  r.seen++
  r.scored++
  if (right) {
    r.right++
    if (!dots) r.times = [...r.times, Math.min(Math.round(ms), KEEP.slowestMs)].slice(-KEEP.times)
  }
  r.lastRight = right
  r.quick = right && (dots ? r.quick : ms < LEARNED.underMs)
  r.everRight ||= right
  r.on = today
  if (!dots && r.quick && !isLearned(r) && !r.days.includes(today)) r.days.push(today)
  countToday(state, right, today)
  if (!dots && !state.laterUnlocked && learnedShare(state, TABLES.start, divides(state.settings)) >= TABLES.unlockShare) state.laterUnlocked = true
  return r
}

// daily: { '2027-01-31': [asked, right] }, the latest days only
function countToday(state, right, today) {
  const [asked, good] = state.daily[today] ?? [0, 0]
  state.daily[today] = [asked + 1, good + (right ? 1 : 0)]
  const days = Object.keys(state.daily).sort()
  for (const old of days.slice(0, Math.max(0, days.length - KEEP.days))) delete state.daily[old]
}

export function learnedShare(state, tables, divide) {
  const ids = factsFor(tables, divide)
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

// Chooses questions so that the tables that are on, the numbers they are paired with, and
// multiplying and dividing, all come up evenly. Each time it takes the one most due by that
// measure; equal ones go in list order.
function chooser(tables) {
  const chosen = [], families = new Set() // chosen: [{ id, table }], the table being the one written first
  const used = {}, paired = {}, kinds = { true: 0, false: 0 }
  const has = id => chosen.some(c => c.id === id)
  const other = (id, table) => { const { a, b } = parse(id); return a === table ? b : a }
  const count = ({ id, table }, by) => {
    const n = other(id, table)
    used[table] = (used[table] ?? 0) + by
    paired[n] = (paired[n] ?? 0) + by
    kinds[parse(id).division] += by
  }
  const best = list => {
    let found = null, least = Infinity
    for (const id of list) {
      const { division } = parse(id)
      for (const table of tablesOf(id, tables)) {
        const cost = 2 * (used[table] ?? 0) + (paired[other(id, table)] ?? 0) + 2 * Math.max(0, kinds[division] - kinds[!division])
        if (cost < least) { least = cost; found = { id, table } }
      }
    }
    return found
  }
  const add = pick => { chosen.push(pick); families.add(parse(pick.id).family); count(pick, 1) }
  return {
    chosen,
    take(list, upTo) {
      for (const relaxed of [false, true]) { // avoid 7 x 8 giving away 56 / 7, unless short of questions
        while (chosen.length < upTo) {
          const pick = best(list.filter(id => !has(id) && (relaxed || !families.has(parse(id).family))))
          if (!pick) break
          add(pick)
        }
      }
    },
    // Swaps in a question for any table still left out, in place of one from a table used more than once
    cover(list) {
      for (const table of tables.filter(t => !used[t])) {
        const id = list.find(id => !has(id) && tablesOf(id, tables).includes(table))
        const spare = chosen.findLastIndex(c => used[c.table] > 1)
        if (!id || spare < 0) continue
        count(chosen[spare], -1)
        chosen.splice(spare, 1)
        add({ id, table })
      }
    }
  }
}

export function pickRound(state, today, random = Math.random) {
  const tables = activeTables(state)
  const ids = shuffle(factsFor(tables, divides(state.settings)), random)
  const rec = id => state.facts[id]
  const oldest = (a, b) => rec(a).on.localeCompare(rec(b).on)

  const learned = ids.filter(id => isLearned(rec(id))).sort(oldest)
  const started = ids.filter(id => rec(id) && !isLearned(rec(id)))
  const missed = started.filter(id => !rec(id).lastRight).sort(oldest)
  const creditedToday = id => rec(id).days.includes(today)
  const building = started.filter(id => rec(id).lastRight && !creditedToday(id)).sort(oldest)
  const secure = started.filter(id => rec(id).quick) // right and quick last time
  const resting = started.filter(id => rec(id).lastRight && creditedToday(id))
  // Between new ones that are equally due, the easier tends to come first
  const weight = new Map(ids.map(id => [id, effort(id) * 0.25 + random()]))
  const fresh = ids.filter(id => !rec(id)).sort((a, b) => weight.get(a) - weight.get(b))

  const { chosen, take, cover } = chooser(tables)
  const room = started.length < ROUND.maxInProgress ? Math.min(ROUND.newPerRound, fresh.length) : 0
  take(missed, ROUND.learning - room)
  take(building, ROUND.learning - room)
  take(fresh, ROUND.learning)
  take(missed, ROUND.learning)
  take(building, ROUND.learning)
  take([...learned, ...secure, ...resting], ROUND.questions)
  take(fresh, ROUND.questions)
  take([...missed, ...building], ROUND.questions)
  cover([...missed, ...building, ...secure, ...learned, ...resting, ...fresh])

  return inOrder(chosen, ROUND.questions, random)
}

// With very few tables there are not enough questions, so go round them again in the same order:
// that keeps each one as far as possible from its repeat.
function inOrder(chosen, total, random) {
  const order = shuffle(chosen, random), pool = [...order]
  while (order.length < total && pool.length) order.push(pool[order.length % pool.length])
  return order.map(({ id, table }) => question(id, table))
}

// The home visit asks only what has been practised, favouring ones answered right before.
export function pickVisit(state, random = Math.random) {
  const tables = activeTables(state), ids = shuffle(factsFor(tables, divides(state.settings)), random)
  const { chosen, take } = chooser(tables)
  take(ids.filter(id => state.facts[id]?.everRight), VISIT.questions)
  take(ids.filter(id => state.facts[id] && !state.facts[id].everRight), VISIT.questions)
  take(ids.filter(id => !state.facts[id]), VISIT.questions)
  return inOrder(chosen, VISIT.questions, random)
}
