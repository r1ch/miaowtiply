// A fact is one thing to learn: '7x8' (asked either way round) or '56/7'.
import { TABLES } from './config.js'

export const multiply = (a, b) => `${Math.min(a, b)}x${Math.max(a, b)}`
export const division = (product, by) => `${product}/${by}`

export function parse(id) {
  const division = id.includes('/')
  const [x, y] = id.split(division ? '/' : 'x').map(Number)
  return division
    ? { id, division, a: y, b: x / y, answer: x / y, family: multiply(y, x / y) }
    : { id, division, a: x, b: y, answer: x * y, family: id }
}

// Tables go from x2 to x10. They meet 1, 11 or 12 only when that table is in play too.
export function factsFor(tables, divide = true) {
  const ids = new Set()
  for (const t of tables) {
    for (let n = 1; n <= 12; n++) {
      if ((n === 1 || (n > 10 && t <= 10)) && !tables.includes(n)) continue
      ids.add(multiply(t, n))
      if (divide) ids.add(division(t * n, t))
    }
  }
  return [...ids]
}

const EFFORT = { 1: 0, 2: 0, 5: 0, 10: 0, 3: 1, 4: 1, 9: 2, 11: 2, 6: 3, 7: 3, 8: 3, 12: 3 }
export const effort = id => { const { a, b } = parse(id); return Math.min(EFFORT[a], EFFORT[b]) }

// A question belongs to the table written first: 7 x 6 is from the 7s, and 42 / 7 is too.
// Only tables that are on are ever written first, though any number can come second.
export function tablesOf(id, active) {
  const { division, a, b } = parse(id)
  return (division || a === b ? [a] : [a, b]).filter(t => active.includes(t))
}

export function question(id, table = parse(id).a) {
  const { division, a, b, answer } = parse(id)
  const [x, y] = table === a ? [a, b] : [b, a]
  // rows and each: how it looks as rows of dots
  return { id, answer, text: division ? `${a * b} ÷ ${a}` : `${x} × ${y}`, division, rows: division ? answer : x, each: division ? a : y }
}

// 11s and 12s never join by themselves while a grown-up has any of 2 to 10 switched off.
// Nor in young mode. Settings that older saves lack: divide means on, and young means off.
export const divides = settings => settings.divide ?? true
export const allOn = settings => TABLES.start.every(t => settings.tables.includes(t))
export const activeTables = ({ settings, laterUnlocked }) => {
  const later = settings.later === 'on' || (settings.later === 'auto' && laterUnlocked && allOn(settings) && !settings.young)
  return later ? [...settings.tables, ...TABLES.later] : [...settings.tables]
}
