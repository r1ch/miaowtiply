// A fact is one thing to learn: '7x8' (asked either way round) or '56/7'.
import { TABLES } from './config.js'

export const multiply = (a, b) => `${Math.min(a, b)}x${Math.max(a, b)}`
export const divide = (product, by) => `${product}/${by}`

export function parse(id) {
  const division = id.includes('/')
  const [x, y] = id.split(division ? '/' : 'x').map(Number)
  return division
    ? { id, division, a: y, b: x / y, answer: x / y, family: multiply(y, x / y) }
    : { id, division, a: x, b: y, answer: x * y, family: id }
}

// Tables go from x2 to x10. They meet 1, 11 or 12 only when that table is in play too.
export function factsFor(tables) {
  const ids = new Set()
  for (const t of tables) {
    for (let n = 1; n <= 12; n++) {
      if ((n === 1 || (n > 10 && t <= 10)) && !tables.includes(n)) continue
      ids.add(multiply(t, n))
      ids.add(divide(t * n, t))
    }
  }
  return [...ids]
}

const EFFORT = { 1: 0, 2: 0, 5: 0, 10: 0, 3: 1, 4: 1, 9: 2, 11: 2, 6: 3, 7: 3, 8: 3, 12: 3 }
export const effort = id => { const { a, b } = parse(id); return Math.min(EFFORT[a], EFFORT[b]) }

export function question(id, random = Math.random) {
  const { division, a, b, answer } = parse(id)
  const [x, y] = random() < 0.5 ? [a, b] : [b, a]
  return { id, answer, text: division ? `${a * b} ÷ ${a}` : `${x} × ${y}` }
}

export const activeTables = ({ settings, laterUnlocked }) => {
  const later = settings.later === 'on' || (settings.later === 'auto' && laterUnlocked)
  return later ? [...settings.tables, ...TABLES.later] : [...settings.tables]
}
