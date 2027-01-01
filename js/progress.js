// Turns saved answers into the grown-ups' progress maps.
import { LEARNED } from './config.js'
import { multiply, division } from './facts.js'
import { isLearned } from './learning.js'

export const median = list => {
  if (!list.length) return null
  const s = [...list].sort((a, b) => a - b), m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

// op 'x': a x b. op '/': (a x b) / a, whose answer is b.
export function square(state, op, a, b) {
  const id = op === 'x' ? multiply(a, b) : division(a * b, a)
  const f = state.facts[id]
  const text = op === 'x' ? `${a} × ${b} = ${a * b}` : `${a * b} ÷ ${a} = ${b}`
  if (!f) return { id, text, known: 'new', seen: 0, days: 0, scored: 0, right: 0, accuracy: null, speed: null, times: [], on: null }
  return {
    id, text, seen: f.seen, days: f.days.length, scored: f.scored, right: f.right, times: f.times, on: f.on,
    known: isLearned(f) ? 'learned' : f.days.length === LEARNED.days - 1 ? 'nearly' : 'learning',
    accuracy: f.scored ? f.right / f.scored : null,
    speed: median(f.times)
  }
}

// How dark each square is, 0 (nothing to show) to 3 (best), and what is written on it
export const VIEWS = {
  known: {
    name: 'How well known',
    shade: s => ({ new: 0, learning: 1, nearly: 2, learned: 3 })[s.known],
    label: s => s.known === 'new' ? '' : s.known === 'learned' ? '✓' : String(s.days),
    key: [['', 'Not tried'], ['0-1', 'Learning'], ['2', 'Nearly'], ['✓', 'Learned']],
    note: 'The number is how many days it was right and quick. Three days means learned.'
  },
  accuracy: {
    name: 'Accuracy',
    shade: s => s.accuracy === null ? 0 : s.accuracy < 0.7 ? 1 : s.accuracy < 0.9 ? 2 : 3,
    label: s => s.accuracy === null ? '' : String(Math.round(s.accuracy * 100)),
    key: [['', 'No answers counted'], ['0', 'Under 70%'], ['70', '70 to 89%'], ['90', '90% or more']],
    note: 'The number is the percentage right first time.'
  },
  speed: {
    name: 'Speed',
    shade: s => s.speed === null ? 0 : s.speed >= 6000 ? 1 : s.speed >= LEARNED.underMs ? 2 : 3,
    label: s => s.speed === null ? '' : (Math.floor(s.speed / 100) / 10).toFixed(s.speed >= 9950 ? 0 : 1),
    key: [['', 'No right answers timed'], ['6.0', '6 seconds or more'], ['3.0', '3 to 6 seconds'], ['2.9', 'Under 3 seconds']],
    note: 'The number is the usual time in seconds over the latest five right answers.'
  }
}

// [[day, how many were learned by then]], from the day each question was learned
export function learnedOverTime(state) {
  const perDay = {}
  for (const f of Object.values(state.facts)) if (isLearned(f)) { const day = f.days[LEARNED.days - 1]; perDay[day] = (perDay[day] ?? 0) + 1 }
  let total = 0
  return Object.keys(perDay).sort().map(day => [day, total += perDay[day]])
}
