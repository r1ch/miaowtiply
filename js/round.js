// Runs a list of questions. Knows nothing about the screen, the clock or saving.
import { ROUND } from './config.js'

// A few questions later, and not next to another copy of itself while there is anywhere else
function comeBack(queue, q) {
  const clear = i => queue[i - 1]?.id !== q.id && queue[i]?.id !== q.id
  for (let i = ROUND.retryGap; i <= queue.length; i++) if (clear(i)) return i
  for (let i = Math.min(ROUND.retryGap, queue.length); i > 0; i--) if (clear(i)) return i
  return ROUND.retryGap
}

export function createRound(questions, { retry = true } = {}) {
  const queue = questions.map(q => ({ ...q, tries: 0 }))
  const round = {
    total: questions.length, done: 0, firstTime: 0, coins: 0, missed: [],
    get current() { return queue[0] ?? null },
    get finished() { return queue.length === 0 },
    answer(value) {
      const q = queue.shift()
      const first = q.tries === 0, right = value === q.answer
      q.tries++
      let coins = 0
      if (right) {
        coins = !retry ? 0 : first ? ROUND.firstTimeCoins : ROUND.retryCoins
        if (first) round.firstTime++
      } else {
        if (first) round.missed.push(q)
        if (retry) queue.splice(comeBack(queue, q), 0, q)
      }
      if (right || !retry) round.done++
      round.coins += coins
      return { question: q, right, first, coins }
    }
  }
  return round
}
