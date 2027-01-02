// The screens. Rules live in game.js, round.js and learning.js.
import { HOME_ITEMS, EXTRAS, CARE, BOXES, SUPPLIES, TOY_UPKEEP, PLAY_MS, CATS, NAME_IDEAS, NAME_LENGTH, VISIT, VISITOR, TABLES, LEARNED, ONLINE, OFFLINE } from './config.js'
import * as G from './game.js'
import { createRound } from './round.js'
import { record, pickRound, pickVisit, isLearned } from './learning.js'
import { parse, activeTables, allOn, divides } from './facts.js'
import { dots } from './dots.js'
import { room, spot, places, bagPicture, clumpPicture, trayPicture, bowlPicture, itemIcon, visitor, coin, paw, discoBall, toyPicture, outfitPicture, boxPicture, playRoom, dressingRoom, playPlaces, dressingPlaces } from './art.js'
import { catPicture, liveCat } from './cat.js'
import { OUTFITS, TOYS } from './coats.js'
import { deviceStore, findId, isBlank } from './save.js'
import { createSync } from './sync.js'
import { createUpdater } from './update.js'
import { createOffline } from './offline.js'
import { createWatch, createUnsent } from './awake.js'
import { isOpen, setOpen } from './tracker.js'
import { chaseBar, nextChase } from './chase.js'
import { square, VIEWS, learnedOverTime, median } from './progress.js'
import { qrSvg } from './qr.js'
import { passportSvg, toPicture } from './passport.js'

const VERSION = new URL(import.meta.url).searchParams.get('v') ?? 'unstamped'
const device = deviceStore()
const app = document.getElementById('app'), sayBox = document.getElementById('say')
let state = G.newGame()
let broken = null        // 'newer' or 'unreadable': while set, nothing is ever saved
let quiz = null          // the round, race or visit being played
let picked = null        // { look, name } while choosing a cat
let show = place         // the screen on display
let pet = null           // the living cat on it, at home
let offLap = false       // called down from a lap to play
let hands = null         // 'feed' or 'litter' while doing that job by hand, in place of the panel

const today = () => G.dayOf(new Date())
const unsent = createUnsent({ acked: () => device.sync.acked ?? 0, record, earn: G.earn, finishRace: G.finishRace, playWith: G.playWith })
// part: what was just done in a round, if that is all that changed
function save(part) {
  if (broken) return
  try {
    if (!device.save(state)) { catchUp(); return say('Your game was open in another window too. This one has caught up.') }
  } catch (e) { window.reportError?.(new Error('Could not save: ' + e.message)); return say('This device could not save. Ask a grown-up to check its storage.') }
  part ? unsent.round(part, state.saved) : unsent.other(state.saved)
  sync.soon()
}
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
const num = n => n.toLocaleString('en-GB')
const price = n => n ? `<span class="price">${coin}${num(n)}</span>` : 'Free'
const secs = ms => `${(ms / 1000).toFixed(1)} seconds`
const fact = q => { const { a, b, division } = parse(q.id); return division ? `${a * b} ÷ ${a} = ${b}` : `${q.text} = ${q.answer}` }

function go(screen) { sayBox.classList.remove('show'); pet = hands = null; offLap = false; show = screen; show(); offlineNote() }
let sayTimer
function say(text, fromVisitor) {
  sayBox.innerHTML = `${fromVisitor ? visitor : ''}<span>${esc(text)}</span>`
  sayBox.classList.add('show')
  clearTimeout(sayTimer)
  sayTimer = setTimeout(() => sayBox.classList.remove('show'), fromVisitor ? 5000 : 3200)
}

// ---- Opening, updating and online saving ----

function openGame() {
  broken = null
  try { state = device.load() } catch (e) { broken = e.kind ?? 'unreadable'; console.error(e); if (broken !== 'newer') window.reportError?.(new Error('A saved game would not open: ' + e.message)) }
  device.sync.dirty ? unsent.other(state.saved ?? 0) : unsent.none()
}

// The same game can be open twice on one device. Whatever the other window saved is taken up before doing anything here.
function catchUp() {
  if (broken === 'unreadable' || !device.changed) return
  openGame()
  if (!quiz && show === place) broken ? go(stuck) : place()
}
addEventListener('storage', catchUp)
for (const type of ['pointerdown', 'click', 'keydown']) addEventListener(type, catchUp, true)

// Shown instead of a blank game, so nobody thinks their cat has gone
function stuck() {
  app.innerHTML = `<div class="moment"><h1>${broken === 'newer' ? 'Getting the latest version' : 'Your game needs a grown-up'}</h1>
    <p>${broken === 'newer' ? 'This game was last played on a newer version. It will open as soon as this one is up to date. Nothing is lost.'
      : 'The saved game on this device could not be opened. It has not been changed or deleted.'}</p>
    <button class="btn go" data-act="retry">Try again</button>
    ${broken === 'newer' ? '' : '<button class="btn plain hold" data-hold="fresh">Hold to start a new game (keeps a copy of the old one)</button>'}</div>`
}

const sync = createSync({
  api: ONLINE.api, device, getState: () => { catchUp(); return state }, problem: () => broken,
  onFresh: newer => { state = newer; broken = null; unsent.none(); if (!quiz) acts.home() },
  join: newer => unsent.addTo(newer, state),
  onJoined: both => {
    state = both
    if (device.save(state)) unsent.added(state.saved)
    if (!quiz && show === place) place()
  },
  onClash: () => { if (show === place) go(compare) },
  onNewer: () => updater.check()
})

const offline = createOffline({ version: VERSION, wanted: OFFLINE })
const updater = createUpdater({
  offline, online: () => navigator.onLine,
  current: VERSION, page: location.pathname + location.search, memory: sessionStorage,
  isSafe: () => show === place && !hands || show === stuck,
  reload: () => location.reload()
})
// A quiet note at home while there is no connection. Nothing is shown during a round.
const note = document.body.appendChild(Object.assign(document.createElement('p'), { className: 'offline', hidden: true, textContent: 'Offline - your game is saved on this device' }))
const offlineNote = () => { note.hidden = show !== place || !!quiz || navigator.onLine && !sync.cutOff }
const awake = () => !document.hidden && navigator.onLine
setInterval(() => { if (awake()) updater.check() }, 60000)

// ---- Waking up. Whichever device is being used carries on from the newest game. ----

const catching = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'catching', hidden: true, innerHTML: `<p role="status">${paw} Catching up...</p>` }))
let checked = Date.now()
// A round is never interrupted: the newest game is fetched behind it. Anything else waits a moment for it, but never for long.
async function wake() {
  checked = Date.now()
  if (!sync.on || !navigator.onLine) return // the 'online' event checks as soon as there is a connection
  const looking = sync.pull()
  if (quiz) return
  catching.hidden = false
  await Promise.race([looking, new Promise(done => setTimeout(done, 2000))])
  catching.hidden = true
}
const watch = createWatch({ onWake: wake })
setInterval(() => {
  offlineNote()
  if (drawnOn !== today() && show === place && !quiz && !hands && !document.hidden && state.stage === 'care') place() // a new day: new jobs, and perhaps a new toy
  // Left open in view, now and then
  if (!watch.tick() && awake() && !quiz && show === place && Date.now() - checked > 300_000) { checked = Date.now(); sync.pull() }
}, 5000)
for (const type of ['pointerdown', 'keydown', 'focus', 'pageshow']) addEventListener(type, watch.stir, true)
addEventListener('pagehide', () => sync.now())

let other = null // { id, state, revision } of a different game someone asked to open here
async function openPlayer(id) {
  if (!sync.on) return say('Playing on another device is not switched on yet.')
  if (!id) return say('That does not look like a player ID.')
  if (id === device.id) return say('That game is already on this device.')
  if (!navigator.onLine) return say('Opening that game needs a connection. Nothing has changed here.')
  say('Looking for that game...')
  const found = await sync.look(id)
  if (found.found === 'no') return say('There is no saved game with that ID.')
  if (found.found !== 'yes') return say('Opening that game needs a connection. Nothing has changed here. Try again in a bit.')
  if (quiz) return
  other = { id, ...found }
  isBlank(state) && !broken ? useOther() : go(compare)
}
async function useOther() {
  await sync.now() // send this game first; it also stays on this device under its own ID
  device.take(other.id, other.state, other.revision)
  other = null
  openGame(); acts.home()
}

// Two different games: never choose for them
function compare() {
  const theirs = other ?? sync.clash
  if (!theirs) return go(place)
  const endOf = id => other ? `<br>Player ID ends in ${id.slice(-5)}` : ''
  const card = (title, s, act, label, id) => `<div class="game"><h2>${title}</h2>${s.cat ? catPicture(s.cat.look, 'awake', s.wearing) : ''}
    <p>${s.cat ? esc(s.cat.name) : 'No cat yet'}<br>${num(s.coins)} coins${s.earned ? `, ${num(s.earned)} earned in all` : ''}<br>${Object.values(s.facts).filter(isLearned).length} questions learned${s.saved ? `<br>Played ${new Date(s.saved).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}` : ''}${endOf(id ?? '')}</p>
    <button class="btn" data-act="${act}">${label}</button></div>`
  app.innerHTML = `<div class="moment"><h1>Which game do you want to keep here?</h1>
    <p>${other ? 'This device already has a different game.' : 'This game was also played on another device. Only one can carry on.'}</p>
    <div class="games">${card(other ? 'Already on this device' : 'On this device', state, 'keep-mine', 'Keep this one', device.id)}${card(other ? 'The game you are opening' : 'On the other device', theirs.state, 'use-theirs', 'Use this one', other?.id)}</div>
    ${other ? '<p>Neither game is deleted. To come back to the other one later, you need its own passport or player ID.</p>' : ''}</div>`
}

// A link from another device: .../#player=ID. Taken out of the address bar straight away.
function readLink() {
  if (!location.hash.startsWith('#player=')) return
  const id = findId(location.hash)
  history.replaceState(null, '', location.pathname + location.search)
  openPlayer(id)
}
addEventListener('hashchange', readLink)
addEventListener('online', () => { updater.check(); sync.pull().then(offlineNote) })
addEventListener('offline', offlineNote)

// ---- Home, before and after the cat ----

let drawnOn = null // the day home was drawn for
function place(justBought, pour) {
  const scroll = app.querySelector('.panel')?.scrollTop ?? 0
  const caring = state.stage === 'care', cat = state.cat
  const now = caring && G.catToday(state, today())
  const level = now ? now.level.id : null
  const lap = level === 'lap' && now.allDone && !now.hungry && !offLap
  drawnOn = today()
  const home = toyAtHome(), homeSpent = home && G.isSpent(state, home)
  app.innerHTML = `<div class="place ${folded() ? 'slim' : ''}">
    <header class="top"><h1>${caring ? esc(cat.name) : 'Miaowtiply'}</h1><span class="purse price">${coin}${num(state.coins)}</span>
      <button class="gear" data-act="gate" aria-label="Grown-ups"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/></svg></button></header>
    <div class="scene ${night ? 'night' : ''}">${room({
      items: [...state.items, ...state.stage === 'home' ? [] : ['certificate'], ...toyAtHome() === 'feather' ? ['feather'] : []], justBought, done: now?.done, worn: G.ropeNow(state) === 'due' ? ['post'] : [], clumps: caring ? G.clumpsLeft(state, today()) : 0, pour, label: caring ? `Your home, with ${esc(cat.name)}` : 'Your home',
      cat: caring && { look: cat.look, level, lap, shiny: now.shiny }
    })}${caring && roaming(level) && toyAtHome() ? `<button class="toy" data-act="toy" data-id="${toyAtHome()}" aria-label="${TOYS[toyAtHome()].name}">${toyPicture(home, homeSpent)}</button>` : ''}</div>
    <div class="panel">${caring ? (hands ? byHand() : carePanel(now)) : state.stage === 'choose' ? savingPanel() : homePanel()}</div></div>`
  app.querySelector('.panel').scrollTop = scroll
  const layer = app.querySelector('#cat')
  const free = layer && roaming(level) && !lap && places(state.items), was = free && pet?.place in free ? pet.place : 'rug', back = !pet
  pet = layer && liveCat(layer, { look: cat.look, wear: G.worn(state, today()), ...spot({ level, lap }), ...free && { places: free, place: was, at: free[was], rest: free[was].rest ?? 'sit' }, onact: did => speak(did, level) })
  if (!free) return
  if (free[was].quiet) pet.go('rug')
  if (justBought && justBought === toyAtHome()) acts.toy(justBought)
  else if (justBought in free) pet.go(justBought) // straight onto its new thing
  else if (back) pet.play(now.hungry || Math.random() < .5 ? 'hello' : 'nuzzle', true)
}
// Hidden fun in the room
let night = false, pokes = 0
function disco(scene) {
  if (scene.querySelector('.disco')) return
  scene.insertAdjacentHTML('beforeend', `<div class="disco" aria-hidden="true"><i></i><i></i><i></i>${discoBall}</div>`)
  setTimeout(() => scene.querySelector('.disco')?.remove(), 13000)
  pet?.go(pet.place === 'tray' || pet.place === 'litter' ? 'rug' : pet.place, ['dance', 'somersault', 'dance'])
  say('Disco time!')
}
function speak(did, level) {
  if (show === place && G.comeOut(state, did)) {
    save(); place(); pet.play('hello', true)
    return say(G.trustLevel(state.cat).text.replace('{cat}', state.cat.name))
  }
  return SAYS[did] && say(SAYS[did](level).replace('{cat}', state.cat.name))
}
const roaming = level => level !== 'peeking'
// A cat in place of a still picture on the other screens
const animate = (box, look, act, wear = []) => { box.innerHTML = '<svg viewBox="-160 -345 320 365"></svg>'; liveCat(box.firstChild, { look, wear }).play(act) }

const plays = () => `<div class="plays"><button class="btn go" data-act="practise">${paw} Practise</button><button class="btn" data-act="race">Race</button></div>`

const icon = ({ kind, id }) => kind === 'toys' ? toyPicture(id) : kind === 'outfits' ? outfitPicture(id) : kind === 'boxes' ? boxPicture(id) : itemIcon(id)
const needs = box => `Get the ${box.name.toLowerCase()} to have more ${box.opens}`

const shop = (list, first = '') => `<ul class="list">${first}${list.map(i => {
  const have = G.owns(state, i), cost = G.priceOf(state, i), box = G.boxFor(state, i), can = !box && state.coins >= cost, saving = state.goal?.id === i.id, page = i.big || i.kind
  const spent = have && i.kind === 'toys' && G.isSpent(state, i.id)
  if (spent) return `<li><button class="thing ${state.coins >= TOY_UPKEEP[i.id].price ? 'can' : ''}" data-act="top-up" data-id="${i.id}">${toyPicture(i.id, true)}<span>${i.name}<small>${TOY_UPKEEP[i.id].fix}</small></span>${price(TOY_UPKEEP[i.id].price)}</button></li>`
  const note = have ? { toys: 'Yours to play with', outfits: 'Yours to wear' }[i.kind] ?? 'In your home' : box ? needs(box) : can ? 'Tap to buy' : saving ? 'You are saving for this' : `${num(cost - state.coins)} more coins${page ? '. Tap to save up' : ''}`
  return `<li><button class="thing ${have ? 'have' : can ? 'can' : saving ? 'saving' : ''}" data-act="${page ? 'big' : 'buy'}" data-id="${i.id}" ${have ? 'disabled' : ''}>${icon(i)}
    <span>${i.name}${!have && G.isNew(i, today()) ? ' <i class="new">New!</i>' : ''}<small>${note}</small></span>${have ? '' : price(cost)}</button></li>`
}).join('')}</ul>`

// ---- Saving up, for a cat or a big thing ----

const isCat = item => CATS.includes(item)
const picture = (item, mood) => isCat(item) ? catPicture(item.id, mood) : icon(item)
const bar = (g, cat) => `<span class="fill" aria-hidden="true"><i style="width:${g.have / g.price * 100}%"></i></span><span class="togo"><span>${num(g.have)} of ${num(g.price)}</span> <b>${G.toGo(g, cat)}</b></span>`

function goalCard() {
  const g = G.goalNow(state)
  return !g ? '' : `<button class="saving-for" data-act="${isCat(g.item) ? 'cat' : 'big'}" data-id="${g.item.id}">${picture(g.item, 'happy')}
    <span><b>${g.ready ? 'You have enough for' : 'Saving up for'} ${g.item.name ?? g.item.look}</b>${bar(g, isCat(g.item))}${g.box ? `<small>${needs(g.box)}</small>` : ''}</span></button>`
}

const left = cost => `You will have ${num(state.coins - cost)} ${state.coins - cost === 1 ? 'coin' : 'coins'} left.` // shown before anything big is bought

function bigThing(id) {
  const item = G.CATALOGUE.find(i => i.id === id), cost = G.priceOf(state, item), box = G.boxFor(state, item), can = !box && state.coins >= cost, saving = state.goal?.id === id
  const about = box ? `${needs(box)}.` : item.opens ? `Lets you have more than one ${item.opens === 'toys' ? 'toy' : 'outfit'}, and opens the ${item.room.toLowerCase()}!` : ''
  const shy = item.kind === 'items' || roaming(G.trustLevel(state.cat).id) ? '' : `<p>${shyCat()}</p>`
  app.innerHTML = `<div class="moment side"><div class="hero thing-pic">${item.kind === 'outfits' ? catPicture(state.cat.look, 'awake', G.tryOn(state, id)) : icon(item)}</div><div><h1>${item.name}</h1><div class="big">${price(cost)}</div>
    ${about ? `<p>${about}</p>` : ''}${shy}${box ? `<button class="btn go" data-act="big" data-id="${box.id}">See the ${box.name.toLowerCase()}</button>` : ''}
    ${can ? `<p>${left(cost)}</p>` : state.coins < cost ? `<div class="progress">${bar({ have: state.coins, price: cost })}</div>` : ''}
    ${can ? `<button class="btn go" data-act="buy" data-id="${id}">Buy it</button>` : saving ? `<button class="btn" data-act="save-for" data-id="">Stop saving for this</button>` : `<button class="btn ${box ? '' : 'go'}" data-act="save-for" data-id="${id}">Save up for this one</button>`}
    <button class="btn plain" data-act="home">Back</button></div></div>`
}

// Where all this is going: home, then the visit, then a cat
const things = n => `${n} more ${n === 1 ? 'thing' : 'things'}`
const house = '<svg viewBox="0 0 60 52" aria-hidden="true"><path d="M30 4L4 27h7v21h38V27h7z" fill="#E2655A"/><path d="M11 27h38v21H11z" fill="#F6D9CF"/><path d="M25 32h10v16H25z" fill="#8F5B34"/></svg>'
const waiting = count => `<div class="waiting" aria-hidden="true">${CATS.slice(0, count).map(c => catPicture(c.id, 'face')).join('')}</div>`
// The same cats, waving one after another. Draw the row first, then wake it.
const WAVERS = CATS.slice(0, 6)
const wavers = `<div class="wavers" aria-hidden="true">${'<div><svg viewBox="-90 -244 198 254"></svg></div>'.repeat(WAVERS.length)}</div>`
const wave = () => app.querySelectorAll('.wavers svg').forEach((svg, i) => liveCat(svg, { look: WAVERS[i].id, only: ['wave'], wait: .3 + i * .25, light: true }))

function goalPath() {
  const needed = G.stillNeeded(state), passed = state.stage !== 'home', goal = G.goalNow(state)
  const at = passed ? (goal?.ready ? 4 : 3) : needed ? 1 : 2
  const words = passed ? '' : needed ? `${things(needed)}, then the visit!` : ''
  const step = (n, picture, name) => `<span class="step ${n === at ? 'now' : n < at ? 'past' : ''}">${picture}<span>${name}${n < at ? ' ✓' : ''}</span></span>`
  const label = passed ? 'Meet the cats' : `${words || 'Your home is ready for the visit'} Hear from ${VISITOR} again.`
  return `<button class="goal" data-act="${passed ? 'meet' : 'letter'}" aria-label="${label}">
    <span class="steps">${step(1, house, 'Get home ready')}<i></i>${step(2, visitor, `${VISITOR} visits`)}<i></i>${step(3, coin, 'Save up')}<i></i>${step(4, waiting(1), 'Bring cat home')}</span>
    ${words ? `<b>${words}</b>` : ''}</button>`
}

// The path and what is being saved for, which fold away to one line
const arrow = '<svg class="arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const stepNow = () => {
  const g = G.goalNow(state)
  return state.stage === 'home' ? (G.stillNeeded(state) ? 1 : 2) : state.stage === 'choose' ? (g?.ready ? 4 : 3) : g ? (g.ready ? 6 : 5) : 0
}
const folded = () => { const step = stepNow(); return step > 0 && !isOpen(localStorage, step) }
function tracker() {
  const step = stepNow(), g = G.goalNow(state)
  if (!step) return ''
  if (!folded()) return `<div class="tracker"><div>${step < 5 ? goalPath() : ''}${step > 2 ? goalCard() : ''}</div><button class="fold" data-act="fold" aria-expanded="true" aria-label="Make this smaller">${arrow}</button></div>`
  const [image, words] = step === 1 ? [house, things(G.stillNeeded(state))] : step === 2 ? [visitor, `Ready for ${VISITOR}'s visit`]
    : !g ? [coin, 'Choose a cat'] : [picture(g.item, 'face'), g.ready ? (isCat(g.item) ? 'Ready to bring home!' : 'Ready to buy!') : `${num(g.have)} of ${num(g.price)}`]
  return `<button class="tracker slim-line" data-act="fold" aria-expanded="false" aria-label="${words}${step > 2 && g && !g.ready ? `, ${G.toGo(g)}` : ''}. Show more">${image}<b>${words}</b>${arrow}</button>`
}

const homePanel = () => G.homeReady(state)
  ? `${tracker()}<button class="btn go invite" data-act="visit">Your home is ready! Invite ${VISITOR}</button>${plays()}${shop(HOME_ITEMS)}`
  : `${tracker()}${plays()}<h2>Get your home ready for a cat</h2>${shop(HOME_ITEMS)}`

const savingPanel = () => `${tracker()}${state.goal
  ? `${plays()}<button class="btn plain" data-act="meet">See all the cats</button>`
  : `<button class="btn go invite" data-act="meet">Choose a cat to save up for</button>${plays()}<p>Every cat is waiting at the adoption centre. Play rounds to earn coins, then bring yours home.</p>`}`

// The visitor's letter: shown once by itself, and again whenever the path is tapped
function letter() {
  const needed = G.stillNeeded(state), have = HOME_ITEMS.length - needed
  const then = 'After that, you choose a cat to save up for, and bring it home!'
  const lines = !needed ? ['You have everything a cat needs!', 'Invite me. Then you can choose a cat to save up for.']
    : have ? [`You have ${have} ${have === 1 ? 'thing' : 'things'} for a cat already. Well done!`, `Get ${things(needed)}, then I will visit to see if your home is ready.`, then]
    : ["I'm coming to see if your home is ready for a cat!", `Get ${needed} things for your home, then I will visit.`, then]
  app.innerHTML = `<div class="moment side letter"><div class="who">${visitor}</div><div><ul class="says"><li><h1><b>Hello! I'm ${VISITOR} from the cat adoption centre.</b></h1></li>${lines.map(l => `<li>${l}</li>`).join('')}</ul>
    ${wavers}<div class="row">${needed ? '<button class="btn go" data-act="home">Let\'s go!</button>' : `<button class="btn go" data-act="visit">Invite ${VISITOR}</button><button class="btn plain" data-act="home">Later</button>`}</div></div></div>`
  wave()
}

function ready(justBought) {
  app.innerHTML = `<div class="moment side"><div class="ready-room">${room({ items: state.items, justBought, label: 'Your home, ready for a cat' })}</div><div><h1>Your home is ready!</h1>
    ${wavers}<p>Pass ${VISITOR}'s visit, then choose one of these cats to save up for.</p>
    <button class="btn go invite" data-act="visit">Invite ${VISITOR}</button><button class="btn plain" data-act="home">Later</button></div></div>`
  wave()
}

const carePanel = now => `${jobsCard(now)}${toyAtHome() ? mend(toyAtHome()) : ''}${tracker()}${plays()}${slimLine()}${doors()}<div class="shop">${shelves(now)}</div>`

// What needs something soon. short and cost: for the slim line under the buttons, once today's jobs are done.
function comingUp() {
  const { low, vet, vetIn, rope } = G.jobsToday(state, today()), name = esc(state.cat.name), days = `${vetIn} ${vetIn === 1 ? 'day' : 'days'}`
  const pay = (act, { price: cost }, says, short) => ({ act, says, go: `Go ${price(cost)}`, short, cost: price(cost) })
  return [
    ...low.map(kind => ({ act: 'cupboard', id: kind, says: `${SUPPLIES[kind].name} is running low: ${uses(kind)} left`, go: 'Get more', short: `Get more ${kind}` })),
    ...vet === 'due' ? [pay('vet', CARE.vet, `${name} is ready for a check-up at the vet`, 'Vet check-up')]
      : vet ? [{ says: `Vet check-up in ${days}: ${CARE.vet.price} coins`, short: `Vet in ${days}` }] : [],
    ...rope === 'due' ? [pay('rope', CARE.rope, 'The scratching post would love some new rope', 'New rope')]
      : rope ? [{ says: `The scratching post will want new rope soon: ${CARE.rope.price} coins`, short: 'New rope soon' }] : []
  ]
}
function slimLine() {
  const soon = G.jobsToday(state, today()).left ? [] : comingUp()
  return soon.length ? `<div class="soon-line" role="group" aria-label="Coming up">${soon.map(s => s.act ? `<button data-act="${s.act}" data-id="${s.id ?? ''}" aria-label="${s.says}">${s.short}${s.cost ?? ''}</button>` : `<span>${s.short}</span>`).join('')}</div>` : ''
}

// Everything there is to do for the cat today. Once it is all done the card goes, until tomorrow.
const water = '<svg viewBox="0 0 60 52" aria-hidden="true"><path d="M4 22h52l-7 24q-1 4-5 4H16q-4 0-5-4z" fill="#5E8FD0"/><ellipse cx="30" cy="22" rx="26" ry="9" fill="#3F6FB3"/><ellipse cx="30" cy="23" rx="21" ry="6" fill="#BFE3F7"/><path d="M30 1q7 8 7 12a7 7 0 0 1-14 0q0-4 7-12z" fill="#7CC4EC"/></svg>'
const tick = '<svg class="tick" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#22795A"/><path d="M6.5 12.5l4 4 7-8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const full = kind => bagPicture(kind, { of: 1, left: 1 })
function jobsCard(now) {
  const { jobs, left } = G.jobsToday(state, today()), name = esc(state.cat.name)
  const looks = {
    feed: () => [full('food'), 'Food', 'Fed', uses('food')],
    water: () => [water, 'Water', 'Fresh', 'Free'],
    litter: n => [trayPicture, 'Litter tray', 'Clean', n ? `${n} to scoop` : 'Now top it up']
  }
  const button = ({ id, done, scoops, out }) => {
    const [image, label, did, detail] = looks[id](scoops)
    return done ? `<div class="job done">${image}<b>${label}</b><span>${did}</span>${tick}</div>`
      : `<button class="job" data-act="${out ? 'cupboard' : id === 'water' ? 'job' : 'hands'}" data-id="${out ?? id}">${image}<b>${label}</b><span>${out ? `Get more ${out}` : detail}</span></button>`
  }
  const mood = now.hungry ? `${name} is so happy to see you! And ready for a meal.` : now.level.text.replace('{cat}', name), soon = comingUp()
  return !left ? '' : `<section class="today" aria-label="Jobs for today"><div><h2>Jobs for today</h2><p>${mood}</p></div><div class="jobs">${jobs.map(button).join('')}</div>
    ${soon.length ? `<div class="soon"><h3>Coming up</h3>${soon.map(s => s.act ? `<button data-act="${s.act}" data-id="${s.id ?? ''}"><span>${s.says}</span><b>${s.go}</b></button>` : `<p>${s.says}</p>`).join('')}</div>` : ''}</section>`
}

// ---- The shop, in tabs ----

let tab = 'care'
const TABS = { care: 'Care', toys: 'Toys', outfits: 'Outfits', big: 'Big goals' }
function shelves(now) {
  const of = kind => G.onShelf(state, kind, today()), box = BOXES.find(b => b.opens === tab)
  const first = box && !state.boxes.includes(box.id)
  const stock = tab === 'care' ? treats(now) : tab === 'big' ? shop([...of('boxes'), ...of('items')])
    : `${first ? `<p>Have any one of these. To have more, get the ${box.name.toLowerCase()}.</p>` : ''}${shop([...first ? of('boxes').filter(b => b.id === box.id) : [], ...of(tab)])}`
  return `<h2>Shop for ${esc(state.cat.name)}</h2><div class="tabs">${Object.entries(TABS).map(([id, name]) => chip('tab', id, tab === id, name)).join('')}</div>${stock}`
}
function treats(now) {
  return shop([], `<li><button class="thing" data-act="cupboard">${bagPicture('food', { of: 1, left: 1 })}<span>Food and litter<small>In the cupboard</small></span></button></li>
    <li><button class="thing ${now.shiny ? 'have' : state.coins >= CARE.groom.price ? 'can' : ''}" data-act="groom" ${now.shiny ? 'disabled' : ''}>
      <svg viewBox="0 0 60 52" aria-hidden="true"><rect x="6" y="8" width="48" height="16" rx="8" fill="#7C6BB0"/><path d="M12 24v16M20 24v16M28 24v16M36 24v16M44 24v16" stroke="#43386B" stroke-width="4" stroke-linecap="round"/></svg>
      <span>Grooming<small>${now.shiny ? 'Lovely and shiny' : 'Brushed until shiny'}</small></span>${now.shiny ? '' : price(CARE.groom.price)}</button></li>`)
}

// ---- The play room and the dressing room ----

const known = (ids, names) => ids.filter(id => names[id]) // a newer version may have added some
const boxed = id => state.boxes.includes(id)
const toyAtHome = () => state.cat && !boxed('toybox') && known(state.toys, TOYS)[0] // before there is a play room for it
const shyCat = () => `${esc(state.cat.name)} is still shy. Try a meal or a stroke, and out comes your cat!`

// The way in to each room, or a look at the box that opens it
function doors() {
  const outfit = !boxed('dressingbox') && known(state.outfits, OUTFITS)[0]
  return `<div class="doors">${BOXES.map(b => {
    const open = boxed(b.id), n = state[b.opens].length
    return `<button class="door ${open ? 'open' : ''}" data-act="${open ? 'room' : 'big'}" data-id="${open ? b.opens : b.id}">${boxPicture(b.id)}<span>${b.room}<small>${open ? `${n} ${n === 1 ? b.opens.slice(0, -1) : b.opens}` : `Locked. Get the ${b.name.toLowerCase()}`}</small></span></button>`
  }).join('')}</div>${outfit ? `<button class="btn plain" data-act="wear" data-id="${outfit}">${state.wearing.includes(outfit) ? 'Take off' : 'Put on'}: ${OUTFITS[outfit].name}</button>` : ''}`
}

function roomFor(title, art, places, tray) {
  app.innerHTML = `<div class="place fun"><header class="top"><button class="gear" data-act="home" aria-label="Back home"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M14 5l-7 7 7 7"/></svg></button><h1>${title}</h1><span class="purse price">${coin}${num(state.coins)}</span></header>
    <div class="scene">${art}</div><div class="panel"></div></div>`
  app.querySelector('.panel').innerHTML = tray()
  pet = liveCat(app.querySelector('#cat'), { look: state.cat.look, wear: G.worn(state, today()), places, place: 'rug', at: places.rug, onact: did => speak(did, 'out') })
}
const choice = (act, id, on, picture, name) => `<button class="pick ${on ? 'on' : ''}" aria-pressed="${on}" data-act="${act}" data-id="${id}">${picture}<span>${name}</span></button>`
const more = (id, empty) => `${empty ? `<p>Nothing here yet.</p>` : ''}<button class="btn plain" data-act="shop" data-id="${id}">${empty ? 'Go to the shop' : `Get more ${id}`}</button>`

// A toy that has run down stays hers. The cat goes to see what is the matter with it, and it says what it needs.
let out = null // the toy that was taken out last, and if it had run down: { id, spent }
const spentToys = () => known(state.toys, TOYS).filter(id => G.isSpent(state, id))
const mend = id => G.isSpent(state, id) && !(out?.id === id && !out.spent && pet?.playing === id) ? `<div class="mend"><span>${TOY_UPKEEP[id].says}</span><button class="btn" data-act="top-up" data-id="${id}">${TOY_UPKEEP[id].fix} ${price(TOY_UPKEEP[id].price)}</button></div>` : ''
function playsNote(id, on) {
  const n = G.playsLeft(state, id)
  return n === null ? '' : `<small>${n ? `${n} ${n === 1 ? 'play' : 'plays'} left` : on && !out?.spent ? 'Last play' : TOY_UPKEEP[id].fix}</small>`
}
// Counted once it has been out for a little while, so a tap by mistake is free
let playTimer
function countPlay(id) {
  const by = pet
  clearTimeout(playTimer)
  playTimer = setTimeout(() => {
    if (!by || pet !== by || by.playing !== id || !G.playWith(state, id)) return
    save({ toy: id })
    if (show === playing && pet === by) redrawToys()
  }, PLAY_MS)
}
function redrawToys() {
  const panel = app.querySelector('.panel'), top = panel.scrollTop
  panel.innerHTML = toyTray(); panel.scrollTop = top
}
const toyTray = () => { const toys = known(state.toys, TOYS), on = pet?.playing; return `${on ? mend(on) : ''}<div class="picks">${toys.map(id => choice('toy', id, on === id, toyPicture(id, G.isSpent(state, id) && !(on === id && !out?.spent)), TOYS[id].name + playsNote(id, on === id))).join('')}</div>${more('toys', !toys.length)}` }
const playing = () => { out = null; roomFor('Play room', playRoom({ toys: known(state.toys, TOYS), worn: spentToys() }), playPlaces, toyTray) }

function rail() {
  const own = known(state.outfits, OUTFITS), slots = ['hat', 'face', 'neck', 'body']
  const treat = G.worn(state, today()).find(id => !state.wearing.includes(id))
  return `${treat ? `<p>${OUTFITS[treat].name}: just for today! Choose a hat to change it.</p>` : ''}<div class="picks">${choice('wear', '', !known(state.wearing, OUTFITS).length, '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="14" fill="none" stroke="#645D7C" stroke-width="4"/><path d="M10 30L30 10" stroke="#645D7C" stroke-width="4"/></svg>', 'No outfit')}${
    own.sort((a, b) => slots.indexOf(OUTFITS[a].slot) - slots.indexOf(OUTFITS[b].slot)).map(id => choice('wear', id, state.wearing.includes(id), outfitPicture(id), OUTFITS[id].name)).join('')}</div>${more('outfits', !own.length)}`
}
const dressing = () => roomFor('Dressing room', dressingRoom({ outfits: known(state.outfits, OUTFITS) }), dressingPlaces, rail)
const ROOMS = { toys: playing, outfits: dressing }

// ---- The cupboard, and the jobs done by hand ----

const uses = kind => { const n = G.usesLeft(state, kind); return `${n} ${SUPPLIES[kind].use}${n === 1 ? '' : 's'}` }
const bags = kind => state.cat.supplies[kind].map(bag => bagPicture(kind, bag)).join('')

let wanted = null // the kind a job is waiting for, if that is why the cupboard was opened
function cupboard() {
  const ready = wanted && G.usesLeft(state, wanted), job = wanted === 'food' ? 'feed' : 'litter'
  const isFull = kind => state.cat.supplies[kind].length >= SUPPLIES.maxBags
  app.innerHTML = `<div class="moment store"><div class="row"><h1>Cupboard</h1><div class="purse-line price">${coin}${num(state.coins)}</div></div><div class="shelves">${['food', 'litter'].map(kind => `<div class="shelf ${kind === wanted ? 'wanted' : ''}">
      <h2>${SUPPLIES[kind].name}</h2><div class="bags">${bags(kind) || '<i>Empty</i>'}</div><p>${uses(kind)} left</p>
      ${isFull(kind) ? '<p>This shelf is full.</p>' : SUPPLIES[kind].bags.map(b => `<button class="thing ${state.coins >= b.price ? 'can' : ''}" data-act="bag" data-id="${kind} ${b.id}">${full(kind)}
        <span>${b.id === 'big' ? 'Big bag' : 'Small bag'}<small>${b.uses} ${SUPPLIES[kind].use}s</small></span>${price(b.price)}</button>`).join('')}</div>`).join('')}</div>
    <div class="row">${state.coins < SUPPLIES.food.bags[0].price ? `<button class="btn go" data-act="practise">${paw} Play a round for coins</button>` : ''}${ready && !G.catToday(state, today()).done[job] ? `<button class="btn go" data-act="back-to" data-id="${job}">${job === 'feed' ? `Feed ${esc(state.cat.name)}` : 'Do the litter tray'}</button>` : ''}<button class="btn plain" data-act="home">Back to ${esc(state.cat.name)}</button></div></div>`
}

const SPOTS = [[22, 34], [52, 28], [80, 40], [36, 70], [68, 74]]
function byHand() {
  const back = '<button class="btn plain" data-act="put-down">Back</button>'
  if (hands === 'feed') return `<div class="hands"><h2>Tip the food into the bowl</h2><div class="pouring"><span class="bowl">${bowlPicture}</span><button class="tip" data-act="job" data-id="feed" data-drag aria-label="Tip the food into the bowl">${bagPicture('food', state.cat.supplies.food[0])}</button></div>${back}</div>`
  const left = G.clumpsLeft(state, today()), bag = state.cat.supplies.litter[0]
  return `<div class="hands"><h2>${left ? 'Tap each clump to scoop it out' : bag ? 'All scooped! Now top it up' : 'All scooped! Now it needs fresh litter'}</h2>
    <div class="tray">${trayPicture}${SPOTS.slice(0, left).map(([x, y]) => `<button class="clump" data-act="scoop" style="left:${x}%;top:${y}%" aria-label="Scoop this clump">${clumpPicture}</button>`).join('')}</div>
    <div class="row">${left ? '' : bag ? `<button class="btn go top-up" data-act="job" data-id="litter">${bagPicture('litter', bag)} Tip in fresh litter</button>` : '<button class="btn go" data-act="cupboard" data-id="litter">Get more litter</button>'}${back}</div></div>`
}
const redraw = () => { app.querySelector('.panel').innerHTML = byHand() }

const SAYS = { stroke: level => PET[level], boop: () => 'Boop!', tummy: () => '{cat} loves a tummy rub.', knead: () => 'Purrrrrr.', meow: () => 'Miaow!', wake: () => 'Hello, {cat}!', megasneeze: () => 'Aaa... aaa... TISHOO!', eek: () => 'Eek! Who touched that tail?', melt: () => '{cat} has melted.', mouse: () => 'Squeak!', bow: () => 'Ta-da!', magic: () => 'Magic!', caught: () => 'Got it!', pool: () => 'Splish, splash!', hatch: () => 'Cheep! Somebody is in there!', inbox: () => 'If it fits, {cat} sits.', tunnel: () => 'Whoosh!', tangled: () => 'Oops! All tangled up.', kiss: () => 'Mwah!' }
const PET = { peeking: '{cat} sniffs your hand.', out: '{cat} rubs against your leg.', purring: 'Purrrrrr.', lap: 'Purrrrrr. {cat} is very happy.' }

// ---- Questions ----

let chaseKind // what the bar at the top showed last time, so the next round has something else
function startQuiz(kind) {
  const visit = kind === 'visit'
  quiz = {
    kind, round: createRound(visit ? pickVisit(state) : pickRound(state, today()), { retry: !visit }),
    dots: !!state.settings.young, typed: '', waiting: false, began: performance.now(), asked: 0, lastKey: 0, chase: chaseKind = nextChase(chaseKind)
  }
  go(askScreen)
}

function askScreen() {
  const { round, kind } = quiz
  const ghost = kind === 'race' && state.bestRaceMs && !quiz.dots ? '<b title="Your best"></b>' : ''
  app.innerHTML = `<div class="quiz ${quiz.dots ? 'young' : ''}"><header class="bar"><h1 class="unseen">${kind === 'visit' ? `${VISITOR}'s questions` : kind === 'race' ? 'Race' : 'Practice round'}</h1><button class="gear" data-act="leave" aria-label="Stop"><svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    <div class="track" role="img" aria-label="Question ${round.done + 1} of ${round.total}">${quiz.chase === 'paw' ? `<i>${paw}</i>${ghost}` : ghost}</div><span id="count"></span></header>
    <section class="ask"><div class="line"><div class="sum"></div><div class="typed" aria-live="polite"></div></div>${quiz.dots ? '<div class="dots"></div>' : ''}<div class="cheer"></div></section>
    <div class="foot pad"></div></div>`
  // Her own cat, or the one she is saving for
  quiz.bar = quiz.chase === 'paw' ? null : chaseBar(app.querySelector('.track'), { kind: quiz.chase, total: round.total, done: round.done, look: state.cat?.look ?? state.goal?.id, wear: state.cat ? G.worn(state, today()) : [] })
  nextQuestion()
  if (ghost) runGhost()
}

function nextQuestion() {
  const { round } = quiz
  if (round.finished) return endQuiz()
  Object.assign(quiz, { typed: '', waiting: false })
  const foot = app.querySelector('.foot')
  if (!foot.classList.contains('pad') || !foot.children.length) {
    foot.className = 'foot pad'
    foot.innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button class="key" data-key="${n}">${n}</button>`).join('') +
      '<button class="key del" data-key="del">Undo</button><button class="key" data-key="0">0</button><button class="key ok" data-key="ok">OK</button>'
  }
  app.querySelector('.sum').textContent = round.current.text
  if (quiz.dots) app.querySelector('.dots').innerHTML = dots(round.current)
  app.querySelector('.cheer').textContent = round.current.tries ? 'Have another go at this one' : ''
  showTyped(); showTrack()
  quiz.asked = quiz.lastKey = performance.now()
}

function showTyped(right) {
  const box = app.querySelector('.typed')
  box.hidden = false
  box.textContent = quiz.typed
  box.classList.toggle('right', !!right)
}
function showTrack() {
  const { done, total } = quiz.round
  if (quiz.bar) quiz.bar(done)
  else app.querySelector('.track i').style.width = `${100 * done / total}%`
  app.querySelector('#count').textContent = `${done} / ${total}`
}
function runGhost() {
  const mine = quiz, mark = app.querySelector('.track b'), best = state.bestRaceMs // as it was at the start, as this race may beat it
  const step = () => {
    if (quiz !== mine || !mark.isConnected) return
    mark.style.left = `${Math.min(100, 100 * (Math.min(mine.over ?? Infinity, performance.now()) - mine.began) / best)}%`
    requestAnimationFrame(step)
  }
  step()
}

function press(key) {
  if (!quiz || show !== askScreen || quiz.waiting) return
  if (key === 'ok') return quiz.typed && submit()
  if (key === 'del') quiz.typed = quiz.typed.slice(0, -1)
  else if (quiz.typed.length < 3) { quiz.typed += key; quiz.lastKey = performance.now() }
  showTyped()
}

function submit() {
  const mine = quiz, { round, kind } = quiz
  quiz.waiting = true
  const result = round.answer(Number(quiz.typed))
  // Timed to the last number typed, so finding OK does not count against anyone
  const part = { ...result.first && { id: result.question.id, right: result.right, ms: quiz.lastKey - quiz.asked, today: today(), dots: quiz.dots }, coins: result.coins }
  if (part.id) record(state, part.id, part)
  G.earn(state, part.coins)
  if (round.finished) settle(part); else save(part)
  showTrack()
  if (result.right) {
    showTyped(true)
    app.querySelector('.cheer').innerHTML = result.coins ? `+${result.coins} ${coin}` : 'Yes!'
    setTimeout(() => quiz === mine && nextQuestion(), round.finished && quiz.bar ? 1900 : 650)
    return
  }
  app.querySelector('.sum').textContent = fact(result.question)
  app.querySelector('.typed').hidden = true
  app.querySelector('.cheer').textContent = kind === 'visit' ? 'Good try.' : 'Good try. This one will come back soon.'
  const foot = app.querySelector('.foot')
  foot.className = 'foot answer'
  foot.innerHTML = '<button class="btn go" data-act="next">Got it</button>'
  if (quiz.dots) countRows(result.question)
}

// Lights the rows one at a time with the running count. A tap shows them all, and Got it moves on.
const unlit = () => app.querySelectorAll('.dots .counting .dot-row:not(.lit)')
function countRows(question) {
  app.querySelector('.dots').innerHTML = `<div class="counting">${dots(question, true)}</div>`
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return unlit().forEach(row => row.classList.add('lit'))
  const box = app.querySelector('.counting')
  const next = () => { const row = box.isConnected && unlit()[0]; if (row) { row.classList.add('lit'); setTimeout(next, 550) } }
  setTimeout(next, 250)
}

// Everything about a round is saved with its last answer, so nothing is lost if the game closes during the big finish
function settle(part) {
  const { kind, round, began } = quiz
  if (kind === 'visit') {
    quiz.passed = G.finishVisit(state, round.firstTime)
    return save(quiz.passed ? undefined : part)
  }
  state.rounds++
  quiz.over = performance.now() + 650 // the cat's big finish is not on the clock
  const ms = quiz.over - began
  if (kind === 'race') quiz.race = quiz.dots ? { ms, untimed: true } : { ms, ...G.finishRace(state, ms) } // no records with dots
  save({ ...part, ended: true, ...quiz.race && !quiz.dots && { raceMs: ms } })
}
const endQuiz = () => go(quiz.kind !== 'visit' ? roundOver : quiz.passed ? visitPassed : visitAgain)

function roundOver() {
  const { round, race, kind } = quiz
  const time = !race ? '' : race.untimed ? `<p>You took ${secs(race.ms)}.</p>` : race.before === null ? `<p>You took ${secs(race.ms)}. That is your time to beat.</p>`
    : race.isBest ? `<p>New best! ${secs(race.ms)}. Your old best was ${secs(race.before)}.</p>`
    : `<p>You took ${secs(race.ms)}. Your best is still ${secs(race.before)}.</p>`
  app.innerHTML = `<div class="moment">${state.cat ? `<div class="hero">${catPicture(state.cat.look, 'happy', G.worn(state, today()))}</div>` : ''}<h1>${round.firstTime === round.total ? 'Every one right first time!' : 'Round finished'}</h1>
    <div class="big">+${round.coins} ${coin}</div><p>${round.firstTime} of ${round.total} right first time.</p>${time}${goalCard()}
    ${round.missed.length ? `<p>Worth another look:</p><div class="sums">${round.missed.map(q => `<span>${fact(q)}</span>`).join('')}</div>` : ''}
    <div class="row"><button class="btn go" data-act="home">${state.cat ? `Back to ${esc(state.cat.name)}` : 'Back home'}</button><button class="btn" data-act="${kind === 'race' ? 'race' : 'practise'}">Play again</button></div></div>`
  if (state.cat) animate(app.querySelector('.hero'), state.cat.look, 'joy', G.worn(state, today()))
}

// ---- Home visit ----

function visitStart() {
  app.innerHTML = `<div class="moment side"><div class="who">${visitor}</div><div><ul class="says"><li><h1>Hello! It's ${VISITOR}. Can I look around?</h1></li>${HOME_ITEMS.map(i => `<li>${i.praise}</li>`).join('')}
    <li>Now I have ${VISIT.questions} questions for you. Get ${VISIT.pass} right and your home is approved. Then you can choose a cat to save up for. Take your time.</li></ul>
    <div class="row"><button class="btn go" data-act="visit-go">I'm ready</button><button class="btn plain" data-act="home">Not yet</button></div></div></div>`
}
function visitAgain() {
  const { round } = quiz
  app.innerHTML = `<div class="moment"><div class="who">${visitor}</div><h1>${round.firstTime} right. Nearly there!</h1>
    <p>Your home is lovely and it stays just as it is. Practise these, then ask me back any time.</p>
    <div class="sums">${round.missed.map(q => `<span>${fact(q)}</span>`).join('')}</div>
    <div class="row"><button class="btn go" data-act="practise">Practise</button><button class="btn plain" data-act="home">Back home</button></div></div>`
}
function visitPassed() {
  app.innerHTML = `<div class="moment side party"><div class="award">${itemIcon('certificate')}</div><div><h1>${quiz.round.firstTime} right. You passed!</h1>
    <p>Your home is now an approved cat home. Your certificate is going up on the wall.</p><p>Come and meet the cats, and choose one to save up for.</p><button class="btn go" data-act="meet">Meet the cats</button></div>
    <div class="confetti" aria-hidden="true">${Array.from({ length: 24 }, (_, i) => `<i style="left:${i * 4.2}%;animation-delay:${i * 7 % 12 / 10}s"></i>`).join('')}</div></div>`
}

// ---- Choosing ----

function choose() {
  const cats = special => `<div class="cats ${special ? 'special' : ''}">${CATS.filter(c => !!c.special === special).sort((a, b) => a.price - b.price).map(c =>
    `<button class="${state.goal?.id === c.id ? 'on' : ''}" data-act="cat" data-id="${c.id}">${catPicture(c.id)}${c.look}${price(G.priceOf(state, c))}${state.goal?.id === c.id ? '<small>You are saving for this cat</small>' : ''}</button>`).join('')}</div>`
  app.innerHTML = `<div class="moment"><h1>Who will you save up for?</h1><p>You have ${num(state.coins)} coins. You can change your mind any time, and your coins stay yours.</p>${cats(false)}<h2>Very special cats</h2>${cats(true)}
    <button class="btn plain" data-act="home">Back home</button></div>`
}
function oneCat(id) {
  const c = CATS.find(c => c.id === id), cost = G.priceOf(state, c), can = state.coins >= cost, saving = state.goal?.id === id
  app.innerHTML = `<div class="moment side"><div class="hero arrive">${catPicture(id, 'happy')}</div><div><h1>${c.look}</h1><p>${c.nature}${saving ? ' So happy to see you, and waiting for you here at the adoption centre!' : ''}</p>
    <div class="big">${price(cost)}</div>${can ? `<p>You have enough! ${left(cost)}</p>` : `<div class="progress">${bar({ have: state.coins, price: cost })}</div>`}
    <div class="row">${can ? `<button class="btn go" data-act="pick" data-id="${id}">Take this cat home</button>` : saving ? '<button class="btn go" data-act="practise">Earn more coins</button>' : `<button class="btn go" data-act="save-for" data-id="${id}">Save up for this one</button>`}
    <button class="btn plain" data-act="meet">${saving ? 'See all the cats' : 'Look at the others'}</button>${saving ? '<button class="btn plain" data-act="home">Back home</button>' : ''}</div></div></div>`
  animate(app.querySelector('.hero'), id, 'hello')
}
function naming() {
  app.innerHTML = `<div class="moment side"><div class="hero">${catPicture(picked.look, 'happy')}</div><div>
    <h1>What is your cat's name?</h1><input id="name" maxlength="${NAME_LENGTH}" aria-label="Cat's name" placeholder="Type or tap a name" autocomplete="off" autocapitalize="words" enterkeyhint="done" value="${esc(picked.name)}">
    <div class="row">${NAME_IDEAS.map(n => `<button class="chip" data-act="name" data-id="${n}">${n}</button>`).join('')}</div>
    <p>${left(G.priceOf(state, CATS.find(c => c.id === picked.look)))}</p>
    <div class="row"><button class="btn go" id="adopt" data-act="adopt" ${G.cleanName(picked.name) ? '' : 'disabled'}>Bring your cat home ${price(G.priceOf(state, CATS.find(c => c.id === picked.look)))}</button><button class="btn plain" data-act="meet">Look again</button></div></div></div>`
}

// ---- Grown-ups ----

function gate() {
  app.innerHTML = `<div class="moment"><h1>For grown-ups</h1><p>Hold the button for two seconds to open the settings.</p>
    <button class="btn hold" data-hold="grownups">Hold to open</button><button class="btn plain" data-act="home">Back</button></div>`
}
let map = { op: 'x', view: 'known', at: null } // what the progress map is showing

const chip = (act, id, on, label = id) => `<button class="chip ${on ? 'on' : ''}" aria-pressed="${on}" data-act="${act}" data-id="${id}">${label}</button>`
const date = day => new Date(day + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const sec = ms => (ms / 1000).toFixed(1)

function progressMap() {
  const view = VIEWS[map.view], n = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
  const cell = (a, b) => {
    const s = square(state, map.op, a, b), here = map.at === `${a},${b}`
    return `<button class="sq s${view.shade(s)} ${here ? 'here' : ''}" data-act="square" data-id="${a},${b}" aria-label="${s.text}">${view.label(s)}</button>`
  }
  return `<div class="row">${chip('map-op', 'x', map.op === 'x', 'Multiply')}${chip('map-op', '/', map.op === '/', divides(state.settings) ? 'Divide' : 'Divide (off)')}</div>${!divides(state.settings) && map.op === '/' ? `<p><b>Dividing is switched off.</b> This is what was done before.</p>` : ''}
    <div class="row">${Object.entries(VIEWS).map(([id, v]) => chip('map-view', id, map.view === id, v.name)).join('')}</div>
    <div class="map"><span class="corner">${map.op === 'x' ? '×' : '÷'}</span>${n.map(b => `<span>${b}</span>`).join('')}${n.map(a => `<span class="${activeTables(state).includes(a) ? '' : 'off'}">${a}</span>${n.map(b => cell(a, b)).join('')}`).join('')}</div>
    <p>${map.op === 'x' ? 'Each square is row times column. 7 × 8 and 8 × 7 are kept as one question, so a table that is off can still fill in.' : 'The row is what you divide by. The column is the answer.'} ${view.note} Row numbers in grey are tables not being asked.${state.settings.young ? ' <b>Young mode is on.</b> Answers given with dots count as practice and towards accuracy, but not towards speed or learned, because counting is not the same as knowing.' : ''}</p>
    <div class="key-row">${view.key.map(([label, name], i) => `<span><i class="sq s${i}">${label}</i>${name}</span>`).join('')}</div>
    ${squareDetails()}`
}
function squareDetails() {
  if (!map.at) return '<p class="detail">Tap a square to see more about it.</p>'
  const s = square(state, map.op, ...map.at.split(',').map(Number))
  if (!s.seen) return `<div class="detail"><b>${s.text}</b><p>Not tried yet.</p></div>`
  const uncounted = s.seen - s.scored
  return `<div class="detail"><b>${s.text}</b><p>${VIEWS.known.key[VIEWS.known.shade(s)][1]}. Right and quick on ${s.days} of ${LEARNED.days} days.<br>
    Asked ${s.seen} ${s.seen === 1 ? 'time' : 'times'}, last on ${date(s.on)}.<br>
    ${s.scored ? `Right first time ${s.right} of ${s.scored}.` : 'Right answers were not counted yet.'}${uncounted && s.scored ? ` The first ${uncounted} came before right answers were counted.` : ''}<br>
    ${s.times.length ? `Latest right answers: ${s.times.map(sec).join(', ')} seconds. Usual time ${sec(median(s.times))}.` : 'No answer times yet.'}</p></div>`
}

function overTime() {
  const points = learnedOverTime(state), now = today()
  const total = points.at(-1)?.[1] ?? 0
  const days = Object.keys(state.daily).sort().reverse()
  const learnedBy = day => points.findLast(([d]) => d <= day)?.[1] ?? 0
  let chart = `<p>Nothing learned yet. It takes at least ${LEARNED.days} days of practice.</p>`
  if (total) {
    const from = G.addDays(points[0][0], -1), span = Math.max(1, G.daysBetween(from, now)), top = Math.max(5, Math.ceil(total / 5) * 5)
    const x = d => 44 + 500 * Math.min(1, G.daysBetween(from, d) / span), y = v => 150 - 130 * v / top
    const line = `M${x(from)} ${y(0)}` + points.map(([d, v]) => `H${x(d)}V${y(v)}`).join('') + `H${x(now)}`
    chart = `<svg class="chart" viewBox="0 0 600 180" role="img" aria-label="${total} questions learned by ${date(now)}">
      <path d="M44 ${y(0)}H544M44 ${y(top)}H544" stroke="#DAD5EA"/><text x="36" y="${y(0) + 5}" text-anchor="end">0</text><text x="36" y="${y(top) + 5}" text-anchor="end">${top}</text>
      <path d="${line}" fill="none" stroke="#1F4484" stroke-width="3" stroke-linejoin="round"/><circle cx="${x(now)}" cy="${y(total)}" r="6" fill="#1F4484" stroke="#F3F1FA" stroke-width="2"/>
      <text x="556" y="${y(total) + 6}" class="total">${total}</text><text x="44" y="172">${date(from)}</text><text x="544" y="172" text-anchor="end">Today</text></svg>`
  }
  return `<h2>Questions learned</h2>${chart}${days.length ? `<details><summary>Day by day</summary><table><tr><th>Day</th><th>Asked</th><th>Right first time</th><th>Learned so far</th></tr>${
    days.slice(0, 30).map(d => `<tr><td>${date(d)}</td><td>${state.daily[d][0]}</td><td>${state.daily[d][1]}</td><td>${learnedBy(d)}</td></tr>`).join('')}</table></details>` : ''}`
}

const link = () => `${location.origin}${location.pathname}#player=${device.id}`
const otherDevice = () => !sync.on ? '' : `<h2>Play on another device</h2>
  <p>Scan this with the other device's camera, or open the link there. Keep it private: anyone with this ID can open and change the game.</p>
  <div class="row">${qrSvg(link())}<div class="ids"><code>${device.id}</code><button class="btn" data-act="copy-link">Copy link</button><button class="btn plain" data-act="copy-id">Copy ID</button></div></div>
  <div class="row"><button class="btn go" data-act="passport">Cat passport</button></div><p>A page to print or keep as a picture. If this device is ever lost or cleared, it gets the game back.</p>
  <p>Or bring a game to this device:</p><div class="row"><input id="other-id" aria-label="Player ID or link" placeholder="Paste a player ID or link" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="btn" data-act="open-id">Open it</button></div>`

function grownups() {
  const { settings } = state
  app.innerHTML = `<div class="moment"><div class="grown"><h1>Settings</h1>
    <p>This device's player ID ends in <b>${device.id.slice(-5)}</b>. Game version <b>${VERSION}</b>.</p>
    <h2>Progress</h2>${progressMap()}${overTime()}
    <h2>Tables to practise</h2><div class="row">${TABLES.choices.map(t => chip('table', t, settings.tables.includes(t))).join('')}</div>
    <p>Asking now, ${divides(settings) ? 'multiplying and dividing' : 'just multiplying'}: <b>${activeTables(state).join(', ')}</b>. Every round mixes them.${allOn(settings) ? '' : ' A table that is off is never asked, but its number can still come second, as in 7 × 6 from the 7s.'}</p>
    <h2>Multiply or divide</h2><div class="row">${chip('divide', 'on', divides(settings), 'Multiply and divide')}${chip('divide', 'off', !divides(settings), 'Just multiply')}</div>
    <h2>Young mode: show dots to count</h2><div class="row">${chip('young', 'off', !settings.young, 'Off')}${chip('young', 'on', !!settings.young, 'On')}</div>
    <p>Shows 3 × 4 as 3 rows of 4 dots. Coins are the same, but answers given with dots don't count as learned or as a best time, because counting is not the same as knowing. Nothing is lost when it is switched on or off.</p>
    <h2>11s and 12s</h2><div class="row">${[['auto', 'When ready'], ['on', 'On'], ['off', 'Off']].map(([id, l]) => chip('later', id, settings.later === id, l)).join('')}</div>
    <p>"When ready" adds them once ${TABLES.unlockShare * 100}% of the 2 to 10 tables are learned, and only while all of those are switched on and young mode is off. ${settings.later === 'auto' && state.laterUnlocked && allOn(settings) && !settings.young ? 'They have been unlocked.' : ''}</p>
    ${otherDevice()}
    <h2>Start the whole game again</h2><p>This removes the cat, the coins and everything learned ${sync.on ? 'for this player, on every device' : 'on this device'}. It cannot be undone.</p>
    <div class="row"><button class="btn plain hold" data-hold="restart">Hold to erase and start again</button></div>
    <div class="row"><button class="btn go" data-act="home">Done</button></div></div></div>`
}

// Drawn before the screen opens, so it never shows half a page
let page = null // { file, url }
async function openPassport() {
  say('Making the passport...')
  await sync.now()
  if (!device.sync.revision) return say('This game has not been saved online yet, so a passport could not bring it back. Connect to the internet and try again.')
  const { cat } = state, adopted = state.stage === 'care'
  const svg = passportSvg({
    picture: adopted ? catPicture(cat.look, 'awake', G.worn(state, today())) : visitor, name: adopted ? cat.name : 'A cat of my own, soon',
    kind: adopted ? CATS.find(c => c.id === cat.look).look : `With ${VISITOR} from the adoption centre`, id: device.id, qr: qrSvg(link()), address: location.host + location.pathname, on: date(today())
  })
  try {
    const file = new File([await toPicture(svg)], 'cat-passport.png', { type: 'image/png' })
    if (page) URL.revokeObjectURL(page.url)
    page = { file, url: URL.createObjectURL(file) }
  } catch (e) { window.reportError?.(e); return say('The passport could not be made on this device. Try another one.') }
  if (show === grownups) go(passport)
}
function passport() {
  app.innerHTML = `<div class="moment passport"><h1 class="unseen">Cat passport</h1><img src="${page.url}" alt="Cat passport, with the QR code and player ID for this game">
    <div class="row">${window.print ? '<button class="btn go" data-act="print">Print</button>' : ''}<button class="btn" data-act="save-passport">Save as a picture</button><button class="btn plain" data-act="settings">Back</button></div>
    <p>If nothing happens, press and hold the picture to save it, or scan it with a phone and print from there. Keep it private: anyone who has it can open and change the game.</p></div>`
}
async function savePassport() {
  const files = [page.file]
  // Phones and tablets have their own way to save or send a picture
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files })) {
    try { return await navigator.share({ files }) } catch (e) { if (e.name === 'AbortError') return }
  }
  Object.assign(document.createElement('a'), { href: page.url, download: page.file.name }).click()
  say('Saved with your downloads.')
}

async function copy(text, done) {
  try { await navigator.clipboard.writeText(text); say(done) } catch { say('Could not copy. Press and hold the ID to select it.') }
}

// ---- Taps ----

const acts = {
  fold: () => {
    setOpen(localStorage, stepNow(), folded())
    app.querySelector('.place').classList.toggle('slim', folded())
    app.querySelector('.tracker').outerHTML = tracker()
    app.querySelector('[data-act="fold"]').focus({ preventScroll: true })
  },
  home: () => {
    const wasPlaying = quiz
    quiz = null
    if (broken) return go(stuck)
    go(place)
    if (updater.moveIfSafe()) return
    if (sync.clash) return go(compare)
    if (wasPlaying) sync.now()
    if (state.stage === 'home' && !state.met) { state.met = true; save(); go(letter) }
  },
  retry: () => { openGame(); acts.home(); updater.check() },
  'keep-mine': async () => { if (other) other = null; else await sync.settle('mine'); acts.home() },
  'use-theirs': async () => { if (other) await useOther(); else await sync.settle('theirs') },
  leave: () => acts.home(),
  practise: () => startQuiz('practice'),
  race: () => startQuiz('race'),
  next: () => nextQuestion(),
  buy: id => {
    if (!G.buy(state, id)) return say('Play a round to earn more coins.')
    const item = G.CATALOGUE.find(i => i.id === id)
    if (item?.kind === 'outfits') G.wear(state, id)
    save()
    if (['toys', 'outfits', 'boxes'].includes(item?.kind)) return bought(item)
    if (state.stage !== 'home') return go(() => { show = place; place(id) })
    const left = G.stillNeeded(state)
    if (!left) return go(() => ready(id))
    place(id)
    say(`${HOME_ITEMS.find(i => i.id === id).praise} ${things(left)} to get!`, true)
  },
  letter: () => go(letter),
  visit: () => go(visitStart),
  'visit-go': () => startQuiz('visit'),
  meet: () => { quiz = null; go(choose) },
  cat: id => { quiz = null; go(() => oneCat(id)) },
  big: id => { quiz = null; go(() => bigThing(id)) },
  'save-for': id => {
    if (!G.setGoal(state, id || null)) return
    save(); acts.home()
    if (id) say('Great choice! Every round gets you closer.')
  },
  pick: id => { picked = { look: id, name: '' }; go(naming) },
  name: id => { picked.name = id; naming() },
  adopt: () => {
    if (!G.adopt(state, picked.look, picked.name, today())) return
    save(); go(place); say(`Welcome home, ${state.cat.name}!`)
  },
  job: id => {
    const before = G.trustLevel(state.cat).id, hungry = G.catToday(state, today()).hungry
    const result = G.doJob(state, id, today())
    if (!result) return
    hands = null
    save(); place(null, id === 'feed')
    if (id === 'litter') pet?.go('litter')
    else if (id === 'feed') pet?.go('rug', ['pour', 'eat'])
    else pet?.play('drink', true)
    const level = G.trustLevel(state.cat)
    const grown = level.id !== before && level.text.replace('{cat}', state.cat.name)
    if (!G.jobsToday(state, today()).left) {
      app.querySelector('.panel').scrollTop = 0 // the card has gone from the top
      say(`All done! ${grown || `${state.cat.name} is happy and cosy.`}`)
    }
    else if (grown) say(grown)
    else if (result.trusted) say(`${state.cat.name} trusts you a little more today.`)
    else if (id === 'feed' && hungry) say(`${state.cat.name} feels much better.`)
  },
  hands: id => {
    hands = id; redraw()
    app.querySelector('.panel').scrollTop = 0
    if (id === 'litter') pet?.go('rug', 'sniff')
  },
  'put-down': () => { hands = null; place() },
  scoop: () => {
    if (!G.scoop(state, today())) return
    save(); redraw(); app.querySelector('.mess')?.lastElementChild?.remove()
  },
  cupboard: id => { wanted = id || null; go(cupboard) },
  'back-to': id => { go(place); acts.hands(id) },
  bag: id => {
    const [kind, size] = id.split(' ')
    if (!G.buyBag(state, kind, size)) return say('Play a round to earn more coins.')
    save(); keepScroll(cupboard)
  },
  vet: () => { if (!G.vet(state, today())) return say(`You need ${num(CARE.vet.price - state.coins)} more coins. There is no rush.`); save(); place(); say(`All healthy! Well done, ${state.cat.name}.`) },
  groom: () => { if (!G.groom(state, today())) return say('Play a round to earn more coins.'); save(); place(); pet?.go('rug', 'brush'); say(`${state.cat.name} looks wonderful.`) },
  pet: () => {
    say(PET[G.trustLevel(state.cat).id].replace('{cat}', state.cat.name))
  },
  use: id => pet?.go(id),
  sky: (_, e) => {
    const scene = e.closest('.scene'); if (!scene) return
    scene.classList.toggle('night', night = !night)
    say(night ? 'Night night! The stars are out.' : 'Good morning!')
    if (!pet) return
    if (!night) pet.go('rug', 'yawn')
    else if (state.items.includes('bed')) pet.go('bed')
    else pet.play('yawn', true)
  },
  picture: (_, e) => {
    const scene = e.closest('.scene'); if (!scene) return
    e.classList.remove('wobble'); void e.getBoundingClientRect(); e.classList.add('wobble')
    if (++pokes % 3 === 0) disco(scene)
  },
  bow: () => pet?.play('bow'),
  tab: id => { tab = id; app.querySelector('.shop').innerHTML = shelves(G.catToday(state, today())) },
  shop: id => { tab = id; acts.home(); app.querySelector('.shop')?.scrollIntoView() },
  room: id => roaming(G.trustLevel(state.cat).id) ? go(ROOMS[id]) : say(`${state.cat.name} is still shy. Try a meal or a stroke first!`),
  // Starts a toy, or puts it away if it is out
  toy: id => {
    if (!pet) return
    if (show === place && !offLap && G.trustLevel(state.cat).id === 'lap') { offLap = true; place() }
    const stop = pet.playing === id, spent = G.isSpent(state, id)
    out = stop ? null : { id, spent }
    pet.toy(stop ? false : id, spent)
    if (stop || spent) clearTimeout(playTimer); else countPlay(id)
    if (show === playing) redrawToys()
    say(stop ? `${state.cat.name} had a lovely time.` : spent ? TOY_UPKEEP[id].says : matchMedia('(prefers-reduced-motion: reduce)').matches ? 'Toys keep still, because this device is set to reduce motion.' : `${TOYS[id].hint}!`.replace('!!', '!'))
  },
  'top-up': id => {
    if (!G.topUp(state, id)) return say(`${num(TOY_UPKEEP[id].price - state.coins)} more coins to go. There are always free toys to play with!`)
    save()
    out = { id, spent: false }
    if (show === playing) { pet.toy(id); countPlay(id); redrawToys() } else place()
    say(`${TOYS[id].name}: all ready to play again!`)
  },
  rope: () => { if (!G.newRope(state)) return say(`You need ${num(CARE.rope.price - state.coins)} more coins. There is no rush.`); save(); place(); pet?.go('post'); say('Lovely new rope, just right for scratching!') },
  wear: id => {
    if (!G.wear(state, id || null)) return
    save()
    if (show === place) return place()
    pet.wear(G.worn(state, today()))
    const top = app.querySelector('.panel').scrollTop
    app.querySelector('.panel').innerHTML = rail()
    app.querySelector('.panel').scrollTop = top
  },
  gate: () => go(gate),
  table: id => {
    const t = Number(id), { tables } = state.settings
    const next = tables.includes(t) ? tables.filter(x => x !== t) : [...tables, t].sort((a, b) => a - b)
    if (!next.length) return say('Keep at least one table.')
    state.settings.tables = next; save(); keepScroll(grownups)
  },
  divide: id => { state.settings.divide = id === 'on'; save(); keepScroll(grownups) },
  young: id => { state.settings.young = id === 'on'; save(); keepScroll(grownups) },
  // Keeps her place while counting, or skips to the end when the rows are being counted for her
  'dot-row': (_, row) => {
    if (row.closest('.counting')) return unlit().forEach(r => r.classList.add('lit'))
    const on = row.classList.contains('on')
    for (const r of row.parentNode.children) r.classList.toggle('on', r === row && !on)
    row.parentNode.classList.toggle('following', !on)
  },
  'map-op': id => { map = { ...map, op: id }; keepScroll(grownups) },
  'map-view': id => { map.view = id; keepScroll(grownups) },
  square: id => { map.at = map.at === id ? null : id; keepScroll(grownups) },
  'copy-link': () => copy(link(), 'Link copied.'),
  'copy-id': () => copy(device.id, 'Player ID copied.'),
  passport: () => openPassport(),
  print: () => window.print(),
  'save-passport': () => savePassport(),
  settings: () => go(grownups),
  'open-id': () => openPlayer(findId(app.querySelector('#other-id').value)),
  later: id => { state.settings.later = id; save(); keepScroll(grownups) }
}
// Straight to the new thing, in its room if that is open
function bought({ id, kind, opens, name, room }) {
  const out = roaming(G.trustLevel(state.cat).id), into = opens ?? kind
  if (out && boxed(BOXES.find(b => b.opens === into).id)) go(ROOMS[into])
  else go(() => { show = place; place(id) })
  if (opens) say(`The ${room.toLowerCase()} is open!`)
  else if (kind === 'outfits') say(`${state.cat.name} has a new outfit: ${name}!`)
  else if (show === playing) acts.toy(id)
}
const held = {
  grownups: () => go(grownups),
  fresh: () => { device.setAside(); broken = null; state = G.newGame(); save(); go(place) },
  restart: () => { state = G.newGame(); save(); device.setSync({ replace: true }); go(place) }
}
function keepScroll(screen) {
  const top = app.firstElementChild.scrollTop
  screen()
  app.firstElementChild.scrollTop = top
}

// Dragging the food bag: it follows the finger, and tips when let go near the bowl. A tap works too.
let dragged = null
app.addEventListener('pointerdown', e => {
  const el = e.target.closest('[data-drag]')
  if (!el) return
  dragged = { el, x: e.clientX, y: e.clientY, far: false }
  el.setPointerCapture(e.pointerId)
})
app.addEventListener('pointermove', e => {
  if (!dragged?.el.isConnected || dragged.done) return
  const dx = e.clientX - dragged.x, dy = e.clientY - dragged.y
  if (Math.hypot(dx, dy) > 12) dragged.far = true
  if (dragged.far) dragged.el.style.transform = `translate(${dx}px, ${dy}px)`
})
const drop = () => {
  if (!dragged?.far || dragged.done) return
  dragged.done = true
  const a = dragged.el.getBoundingClientRect(), b = app.querySelector('.bowl')?.getBoundingClientRect()
  dragged.el.style.transform = ''
  if (b && a.left < b.right && a.right > b.left && a.top < b.bottom) acts.job('feed')
}
app.addEventListener('pointerup', drop)
app.addEventListener('pointercancel', () => { if (dragged) { dragged.el.style.transform = ''; dragged = null } })

app.addEventListener('click', e => {
  const el = e.target.closest('[data-act], [data-key]')
  if (!el || el.disabled) return
  if (e.detail && el.hasAttribute('data-drag') && dragged?.far) return // it was dragged, not tapped
  if (el.dataset.key) { if (e.detail === 0) press(el.dataset.key) } // fingers are handled below
  else acts[el.dataset.act](el.dataset.id, el)
})
// Number keys act on touch, so fast typing with two thumbs is never lost
let holdTimer
const endHold = () => { clearTimeout(holdTimer); app.querySelector('.holding')?.classList.remove('holding') }
app.addEventListener('pointerdown', e => {
  const key = e.target.closest('[data-key]')
  if (key) return press(key.dataset.key)
  const hold = e.target.closest('[data-hold]')
  if (hold) { hold.classList.add('holding'); holdTimer = setTimeout(() => { endHold(); held[hold.dataset.hold]() }, 2000) }
})
for (const type of ['pointerup', 'pointercancel', 'pointerleave']) app.addEventListener(type, endHold)
app.addEventListener('contextmenu', e => { if (e.target.closest('button')) e.preventDefault() })
app.addEventListener('input', e => {
  if (e.target.id !== 'name') return
  picked.name = e.target.value
  app.querySelector('#adopt').disabled = !G.cleanName(picked.name)
})
addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.id === 'name') return e.target.blur() // puts the keyboard away, so the button under it can be seen
  if (show !== askScreen || e.repeat) return
  if (/^\d$/.test(e.key)) press(e.key)
  else if (e.key === 'Backspace') press('del')
  else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') quiz.waiting ? app.querySelector('[data-act=next]')?.click() : press('ok')
})
// Waking the tablet on a new day
document.addEventListener('visibilitychange', () => {
  catchUp()
  if (document.hidden) return sync.now()
  if (show === place) place()
  if (navigator.onLine) updater.check()
  if (!watch.stir()) sync.pull()
})

// For error reports: which screen, and the names to take out. See errors.js
window.miaowtiplyNow = () => ({ screen: show.name || 'other', hide: [state?.cat?.name, picked?.name, sync.clash?.state?.cat?.name, other?.state?.cat?.name, device.id] })
openGame()
if (sync.on && navigator.onLine) { // start from the newest game, without waiting long for it
  app.innerHTML = '<div class="moment"><h1>Miaowtiply</h1></div>'
  await Promise.race([sync.pull(), new Promise(done => setTimeout(done, 2500))])
}
if (show === place && !quiz) acts.home()
readLink()
updater.check()
window.miaowtiplyStarted = true // see the check in index.html
offline.start().then(kept => {
  // Ask the browser not to clear the game away. Firefox would ask the player, so not there.
  if (kept && !/Firefox/.test(navigator.userAgent)) navigator.storage?.persist?.().catch(() => {})
})
