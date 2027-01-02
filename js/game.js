// The rules of the home, the visit and the cat. Each action changes the state and says if it worked.
import { HOME_ITEMS, VISIT, CARE, SUPPLIES, CLUMPS, EXTRAS, BOXES, TOY_PRICES, TOY_FROM, TOY_UPKEEP, NEW_DAYS, OUTFIT_PRICES, ARRIVING, TRUST, TABLES, CATS, NAME_LENGTH } from './config.js'
import { OUTFITS, TOYS, festive } from './coats.js'

export const newGame = () => ({
  version: 7, // the save's shape: see save.js
  stage: 'home', // home -> choose -> care
  met: false, // has the visitor's first letter been shown?
  coins: 0,
  earned: 0, // coins ever earned, and rounds and races finished, to help set prices
  rounds: 0,
  goal: null, // { id, price } of the cat or big thing being saved up for
  items: [],
  // Lists of ids. One this version doesn't know is left alone: a newer version may have added it.
  toys: [],
  outfits: [],
  wearing: [], // one for each slot at most
  boxes: [],
  facts: {},
  daily: {},
  laterUnlocked: false,
  bestRaceMs: null,
  settings: { tables: [...TABLES.start], later: 'auto' },
  cat: null
})

// Days are the tablet's own calendar days, as '2027-01-31'
export const dayOf = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
export const daysBetween = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5)
export const addDays = (day, n) => new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 10)

const pay = (state, price) => {
  if (state.coins < price) return false
  state.coins -= price
  return true
}

export function earn(state, coins) {
  state.coins += coins
  state.earned += coins
}

// Everything sold once there is a cat. kind is the list in the save that it goes into.
const priced = (kind, prices, names) => Object.entries(prices).map(([id, price]) => ({ id, kind, price, name: names[id]?.name ?? id }))
export const CATALOGUE = [
  ...EXTRAS.map(i => ({ ...i, kind: 'items' })), ...BOXES.map(i => ({ ...i, kind: 'boxes' })),
  ...priced('toys', TOY_PRICES, TOYS).map(t => ({ ...t, from: TOY_FROM[t.id] })), ...priced('outfits', OUTFIT_PRICES, OUTFITS)
]
export const owns = (state, item) => state[item.kind ?? 'items'].includes(item.id)

// What the shop shows of one kind, cheapest first. A toy with a date stays out of sight until then.
export const onShelf = (state, kind, today) => CATALOGUE.filter(i => i.kind === kind && (!i.from || i.from <= today || owns(state, i))).sort((a, b) => a.price - b.price)
export const isNew = (item, today) => !!item.from && item.from <= today && daysBetween(item.from, today) < NEW_DAYS

// ---- Toys that run down. state.used counts plays since each was last topped up. Missing means none, so a toy always starts full. ----

// Plays left, or null for a toy that never runs down
export const playsLeft = (state, id) => TOY_UPKEEP[id] ? Math.max(0, TOY_UPKEEP[id].plays - (state.used?.[id] ?? 0)) : null
export const isSpent = (state, id) => state.toys.includes(id) && playsLeft(state, id) === 0

export function playWith(state, id) {
  if (!state.toys.includes(id) || !playsLeft(state, id)) return false
  state.used = { ...state.used, [id]: (state.used?.[id] ?? 0) + 1 }
  return true
}
export function topUp(state, id) {
  if (!isSpent(state, id) || !pay(state, TOY_UPKEEP[id].price)) return false
  state.used = { ...state.used, [id]: 0 }
  return true
}

// The box needed before another toy or piece of outfit can be bought, or null
export function boxFor(state, item) {
  const box = BOXES.find(b => b.opens === item.kind)
  return box && state[item.kind].length && !owns(state, item) && !state.boxes.includes(box.id) ? box : null
}

// What can be saved up for now: a cat after the visit, then anything in the shop
const goals = state => state.stage === 'choose' ? CATS : state.stage === 'care' ? CATALOGUE.filter(i => !owns(state, i)) : []

// The price shown when saving began is kept, so it can go down but never up
export const priceOf = (state, item) => state.goal?.id === item.id ? Math.min(state.goal.price, item.price) : item.price

// Changing the goal costs nothing. null stops saving for anything.
export function setGoal(state, id) {
  const item = goals(state).find(i => i.id === id)
  if (id !== null && !item) return false
  if (state.goal?.id !== id) state.goal = item ? { id, price: item.price } : null
  return true
}

// { item, price, have, box, ready } or null. box: what has to be bought first
export function goalNow(state) {
  const item = state.goal && goals(state).find(i => i.id === state.goal.id)
  if (!item) return null
  const price = priceOf(state, item), box = boxFor(state, item)
  return { item, price, box, have: Math.min(state.coins, price), ready: !box && state.coins >= price }
}

// The line under every savings bar. Nothing when there are enough coins but something else has to come first.
export function toGo({ have, price, box }, isCat) {
  const n = Math.ceil(price - have)
  if (n > 0) return `${n.toLocaleString('en-GB')} ${n === 1 ? 'coin' : 'coins'} to go`
  return box ? '' : isCat ? 'Hooray! You can bring your cat home now!' : 'Hooray! You can get it now!'
}

export function buy(state, id) {
  const item = (state.stage === 'care' ? CATALOGUE : HOME_ITEMS).find(i => i.id === id)
  if (!item || owns(state, item) || boxFor(state, item) || !pay(state, priceOf(state, item))) return false
  state[item.kind ?? 'items'].push(id)
  if (state.goal?.id === id) state.goal = null
  return true
}

// ---- Dressing up, which is free ----

// What would be worn with this on too: it takes the place of anything in the same slot
export const tryOn = (state, id) => [...state.wearing.filter(w => w !== id && OUTFITS[w]?.slot !== OUTFITS[id].slot), id]

// Puts something on, or takes it off if it is on. null takes everything off.
export function wear(state, id) {
  if (id === null) state.wearing = []
  else if (!state.outfits.includes(id) || !OUTFITS[id]) return false
  else state.wearing = state.wearing.includes(id) ? state.wearing.filter(w => w !== id) : tryOn(state, id)
  return true
}

// What the cat has on today. A few dates bring a hat of their own, unless a hat has been chosen.
export function worn(state, today) {
  const on = state.wearing.filter(id => OUTFITS[id]), hat = festive(today, state.cat?.adopted)
  return hat === 'none' || on.some(id => OUTFITS[id].slot === 'hat') ? on : [...on, hat]
}

export const stillNeeded = state => HOME_ITEMS.filter(i => !state.items.includes(i.id)).length
export const homeReady = state => HOME_ITEMS.every(i => state.items.includes(i.id))

export function finishVisit(state, rightAnswers) {
  const passed = state.stage === 'home' && homeReady(state) && rightAnswers >= VISIT.pass
  if (passed) state.stage = 'choose'
  return passed
}

const firstBag = () => ({ of: SUPPLIES.firstBag, left: SUPPLIES.firstBag })

export const cleanName = name => String(name ?? '').replace(/\s+/g, ' ').trim().slice(0, NAME_LENGTH).trim()

export function adopt(state, look, name, today) {
  name = cleanName(name)
  const chosen = CATS.find(c => c.id === look)
  if (state.stage !== 'choose' || !name || !chosen || !pay(state, priceOf(state, chosen))) return false
  state.goal = null
  state.cat = {
    look, name, adopted: today, out: false, trust: 0, supplies: { food: [firstBag()], litter: [firstBag()] },
    fed: null, watered: null, cleaned: null, caredFor: null, scoop: null, // scoop: { day, left } once scooping has begun
    vetDue: addDays(today, CARE.vet.everyDays), groomed: null
  }
  state.stage = 'care'
  return true
}

const JOBS = { feed: 'fed', water: 'watered', litter: 'cleaned' }
const NEEDS = { feed: 'food', litter: 'litter' } // what each job uses up

// ---- Food and litter. Bags are { of, left }, and the one being used is first. ----

export const usesLeft = (state, kind) => state.cat.supplies[kind].reduce((n, bag) => n + bag.left, 0)

export function buyBag(state, kind, size) {
  const bags = state.cat?.supplies[kind], bag = SUPPLIES[kind]?.bags?.find(b => b.id === size)
  if (!bags || !bag || bags.length >= SUPPLIES.maxBags || !pay(state, bag.price)) return false
  bags.push({ of: bag.uses, left: bag.uses })
  return true
}

function useOne(state, kind) {
  const bags = state.cat.supplies[kind]
  if (!bags.length) return false
  if (--bags[0].left <= 0) bags.shift()
  return true
}

// null while there is plenty, 'last' when there will be none for tomorrow, 'out' when a job is waiting for it
export function runningOut(state, kind, today) {
  const field = JOBS[Object.keys(NEEDS).find(job => NEEDS[job] === kind)], left = usesLeft(state, kind), waiting = state.cat[field] !== today
  return waiting && !left ? 'out' : left - waiting <= 0 ? 'last' : null
}

// Today's jobs, and what is worth knowing early. Only ever today: a missed day is never mentioned.
// out: what has to be bought before this job can be finished. low: what will not last past today.
export function jobsToday(state, today) {
  const now = catToday(state, today), scoops = clumpsLeft(state, today)
  const jobs = ['feed', 'water', 'litter'].map(id => {
    const kind = NEEDS[id], first = id === 'litter' ? scoops : 0
    return { id, done: now.done[id], scoops: first, out: kind && !now.done[id] && !first && !usesLeft(state, kind) ? kind : null }
  })
  return { jobs, left: jobs.filter(j => !j.done).length, low: Object.values(NEEDS).filter(kind => runningOut(state, kind, today) && !jobs.some(j => j.out === kind)), vet: now.vet, vetIn: now.vetIn, rope: ropeNow(state) }
}

// ---- The litter tray: scoop every clump, which is free, then top it up ----

export function clumpsLeft(state, today) {
  const { cat } = state
  if (cat.cleaned === today) return 0
  if (cat.scoop?.day === today) return cat.scoop.left
  return CLUMPS
}

export function scoop(state, today) {
  const left = state.cat ? clumpsLeft(state, today) : 0
  if (!left) return false
  state.cat.scoop = { day: today, left: left - 1 }
  return true
}

// Returns false, or { trusted: true } when this job completes the day's care
export function doJob(state, job, today) {
  const { cat } = state, field = JOBS[job]
  if (!cat || !field || cat[field] === today) return false
  if (job === 'litter' && clumpsLeft(state, today)) return false
  if (NEEDS[job] && !useOne(state, NEEDS[job])) return false
  cat[field] = today
  comeOut(state, job)
  const complete = Object.values(JOBS).every(f => cat[f] === today)
  if (!complete || cat.caredFor === today) return { trusted: false }
  cat.caredFor = today
  cat.trust++
  return { trusted: true }
}

export function vet(state, today) {
  const { cat } = state
  if (!cat || daysBetween(today, cat.vetDue) > 0 || !pay(state, CARE.vet.price)) return false
  cat.vetDue = addDays(today, CARE.vet.everyDays) // from today: late visits never pile up
  return true
}

// New rope for the scratching post. cat.rope is the trust (so, days of care) when it last had some.
// null, 'soon' or 'due'. Left undone it only looks worn.
export function ropeNow({ cat }) {
  const days = cat ? cat.trust - (cat.rope ?? 0) : 0, { everyDays, remindDays } = CARE.rope
  return days >= everyDays ? 'due' : days >= everyDays - remindDays ? 'soon' : null
}
export function newRope(state) {
  if (ropeNow(state) !== 'due' || !pay(state, CARE.rope.price)) return false
  state.cat.rope = state.cat.trust
  return true
}

export function groom(state, today) {
  const { cat } = state
  if (!cat || isShiny(cat, today) || !pay(state, CARE.groom.price)) return false
  cat.groomed = today
  return true
}
const isShiny = (cat, today) => !!cat.groomed && daysBetween(cat.groomed, today) < CARE.groom.shinyDays

export const trustLevel = cat => cat.out === false ? ARRIVING : TRUST.findLast(t => cat.trust >= t.at)

// A new cat leaves its carrier after its first meal or stroke. True if this was the one.
export function comeOut({ cat }, did) {
  if (!cat || cat.out !== false || !ARRIVING.until.includes(did)) return false
  return cat.out = true
}

export function catToday(state, today) {
  const { cat } = state
  const vetIn = daysBetween(today, cat.vetDue)
  return {
    done: Object.fromEntries(Object.entries(JOBS).map(([job, f]) => [job, cat[f] === today])),
    allDone: cat.caredFor === today,
    // Hungry only after a whole missed day. One meal puts it right, and nothing else changes.
    hungry: daysBetween(cat.fed ?? cat.adopted, today) > 1,
    level: trustLevel(cat),
    shiny: isShiny(cat, today),
    vetIn,
    vet: vetIn <= 0 ? 'due' : vetIn <= CARE.vet.remindDays ? 'soon' : null
  }
}

// Keeps the best race time. Returns what to show.
export function finishRace(state, ms) {
  const before = state.bestRaceMs
  const isBest = before === null || ms < before
  if (isBest) state.bestRaceMs = ms
  return { before, isBest }
}
