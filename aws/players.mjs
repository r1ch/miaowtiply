// Turns a DynamoDB scan of saved games into a short table. Used by players.sh.
import { isLearned } from '../js/learning.js'
import { unpack } from './api/pack.mjs'

const STAGES = { home: 'Getting home ready', choose: 'Choosing a cat', care: 'Has a cat' }

export function summarise({ Items }, fullIds = false) {
  return Items.filter(({ pk }) => pk.S.startsWith('player#')).map(({ pk, saved, state }) => {
    const id = pk.S.replace('player#', ''), game = JSON.parse(unpack(state.S ?? Buffer.from(state.B, 'base64'))), facts = Object.values(game.facts)
    const days = [...Object.keys(game.daily ?? {}), ...facts.flatMap(f => [f.on, ...f.days])].sort()
    return {
      player: fullIds ? id : id.slice(-5),
      'first played': days[0] ?? '-',
      'last saved (UTC)': saved.S.slice(0, 16).replace('T', ' '),
      'save format': game.version,
      stage: STAGES[game.stage] ?? game.stage,
      coins: game.coins,
      // Counted since save format 4, so less than the whole story for older games
      earned: game.earned ?? '-',
      rounds: game.rounds ?? '-',
      answered: facts.reduce((n, f) => n + f.seen, 0),
      learned: facts.filter(isLearned).length
    }
  }).sort((a, b) => b['last saved (UTC)'].localeCompare(a['last saved (UTC)']))
}

export function table(rows) {
  if (!rows.length) return 'No saved games yet.'
  const heads = Object.keys(rows[0]), wide = heads.map(h => Math.max(h.length, ...rows.map(r => String(r[h]).length)))
  const line = cells => cells.map((c, i) => String(c).padEnd(wide[i])).join('  ').trimEnd()
  return [line(heads), line(wide.map(n => '-'.repeat(n))), ...rows.map(r => line(heads.map(h => r[h])))].join('\n')
}

if (process.argv[1]?.endsWith('players.mjs')) {
  let text = ''
  for await (const part of process.stdin) text += part
  console.log(table(summarise(JSON.parse(text), process.argv.includes('--full-ids'))))
}
