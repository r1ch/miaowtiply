// The rules of the home, the visit and the cat. Each action changes the state and says if it worked.
import { HOME_ITEMS, VISIT, CARE, SUPPLIES, CLUMPS, EXTRAS, TRUST, TABLES, CATS, NAME_LENGTH } from './config.js'

export const newGame = () => ({
  version: 5, // the save's shape: see save.js
  stage: 'home', // home -> choose -> care
  met: false, // has the visitor's first letter been shown?
  coins: 0,
  earned: 0, // coins ever earned, and rounds and races finished, to help set prices
  rounds: 0,
  goal: null, // { id, price } of the cat or big thing being saved up for
  items: [],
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

// What can be saved up for now: a cat after the visit, then the big things
const goals = state => state.stage === 'choose' ? CATS : state.stage === 'care' ? EXTRAS.filter(i => i.big && !state.items.includes(i.id)) : []

// The price shown when saving began is kept, so it can go down but never up
export const priceOf = (state, item) => state.goal?.id === item.id ? Math.min(state.goal.price, item.price) : item.price

// Changing the goal costs nothing. null stops saving for anything.
export function setGoal(state, id) {
  const item = goals(state).find(i => i.id === id)
  if (id !== null && !item) return false
  if (state.goal?.id !== id) state.goal = item ? { id, price: item.price } : null
  return true
}

// { item, price, have, ready } or null
export function goalNow(state) {
  const item = state.goal && goals(state).find(i => i.id === state.goal.id)
  if (!item) return null
  const price = priceOf(state, item)
  return { item, price, have: Math.min(state.coins, price), ready: state.coins >= price }
}

export function buy(state, id) {
  const item = (state.stage === 'care' ? EXTRAS : HOME_ITEMS).find(i => i.id === id)
  if (!item || state.items.includes(id) || !pay(state, priceOf(state, item))) return false
  state.items.push(id)
  if (state.goal?.id === id) state.goal = null
  return true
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
    look, name, adopted: today, trust: 0, supplies: { food: [firstBag()], litter: [firstBag()] },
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

// ---- The litter tray: scoop every clump, which is free, then top it up ----

export function clumpsLeft(state, today) {
  const { cat } = state
  if (cat.cleaned === today) return 0
  if (cat.scoop?.day === today) return cat.scoop.left
  const missed = Math.max(0, daysBetween(cat.cleaned ?? cat.adopted, today) - 1)
  return Math.min(CLUMPS.most, CLUMPS.usual + missed)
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

export function groom(state, today) {
  const { cat } = state
  if (!cat || isShiny(cat, today) || !pay(state, CARE.groom.price)) return false
  cat.groomed = today
  return true
}
const isShiny = (cat, today) => !!cat.groomed && daysBetween(cat.groomed, today) < CARE.groom.shinyDays

export const trustLevel = trust => TRUST.findLast(t => trust >= t.at)

export function catToday(state, today) {
  const { cat } = state
  const vetIn = daysBetween(today, cat.vetDue)
  return {
    done: Object.fromEntries(Object.entries(JOBS).map(([job, f]) => [job, cat[f] === today])),
    allDone: cat.caredFor === today,
    // Hungry only after a whole missed day. One meal puts it right, and nothing else changes.
    hungry: daysBetween(cat.fed ?? cat.adopted, today) > 1,
    level: trustLevel(cat.trust),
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
