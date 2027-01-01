// The screens. Rules live in game.js, round.js and learning.js.
import { HOME_ITEMS, EXTRAS, CARE, CATS, NAME_IDEAS, NAME_LENGTH, VISIT, TABLES } from './config.js'
import * as G from './game.js'
import { createRound } from './round.js'
import { record, pickRound, pickVisit, isLearned } from './learning.js'
import { parse, factsFor } from './facts.js'
import { room, catPortrait, itemIcon, visitor, coin, paw } from './art.js'
import { deviceStore } from './save.js'

const store = deviceStore()
const app = document.getElementById('app'), sayBox = document.getElementById('say')
let state = await store.load()
let quiz = null          // the round, race or visit being played
let picked = null        // { look, name } while choosing a cat
let show = place         // the screen on display

const today = () => G.dayOf(new Date())
const save = () => store.save(state).catch(() => say('This tablet could not save. Ask a grown-up to check its storage.'))
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
const num = n => n.toLocaleString('en-GB')
const price = n => n ? `<span class="price">${coin}${num(n)}</span>` : 'Free'
const secs = ms => `${(ms / 1000).toFixed(1)} seconds`
const fact = q => { const { a, b, division } = parse(q.id); return division ? `${a * b} ÷ ${a} = ${b}` : `${q.text} = ${q.answer}` }

function go(screen) { sayBox.classList.remove('show'); show = screen; show() }
let sayTimer
function say(text) {
  sayBox.textContent = text
  sayBox.classList.add('show')
  clearTimeout(sayTimer)
  sayTimer = setTimeout(() => sayBox.classList.remove('show'), 3200)
}

// ---- Home, before and after the cat ----

function place(justBought) {
  const scroll = app.querySelector('.panel')?.scrollTop ?? 0
  const caring = state.stage === 'care', cat = state.cat
  const now = caring && G.catToday(state, today())
  const level = now ? now.level.id : null
  const lap = level === 'lap' && now.allDone && !now.hungry
  app.innerHTML = `<div class="place">
    <header class="top"><h1>${caring ? esc(cat.name) : 'Miaowtiply'}</h1><span class="purse price">${coin}${num(state.coins)}</span>
      <button class="gear" data-act="gate" aria-label="Grown-ups"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/></svg></button></header>
    <div class="scene">${room({
      items: state.items, justBought, done: now?.done, label: caring ? `Your home, with ${esc(cat.name)}` : 'Your home',
      cat: caring && { look: cat.look, level, lap, shiny: now.shiny, hungry: now.hungry, mood: ['purring', 'lap'].includes(level) ? 'happy' : 'awake' }
    })}</div>
    <div class="panel">${caring ? carePanel(now) : homePanel()}</div></div>`
  app.querySelector('.panel').scrollTop = scroll
}

const plays = () => `<div class="plays"><button class="btn go" data-act="practise">${paw} Practise</button><button class="btn" data-act="race">Race</button></div>`

const shop = (list, first = '') => `<ul class="list">${first}${list.map(i => {
  const have = state.items.includes(i.id), can = state.coins >= i.price
  return `<li><button class="thing ${have ? 'have' : can ? 'can' : ''}" data-act="buy" data-id="${i.id}" ${have ? 'disabled' : ''}>${itemIcon(i.id)}
    <span>${i.name}<small>${have ? 'In your home' : can ? 'Tap to buy' : `${num(i.price - state.coins)} more coins`}</small></span>${have ? '' : price(i.price)}</button></li>`
}).join('')}</ul>`

const homePanel = () => G.homeReady(state)
  ? `<div class="news"><span>Your home is ready for a cat!</span><button class="btn go" data-act="visit">Ask for a home visit</button></div>${plays()}${shop(HOME_ITEMS)}`
  : `${plays()}<h2>Get your home ready for a cat</h2>${shop(HOME_ITEMS)}`

function carePanel(now) {
  const { cat } = state, name = esc(cat.name)
  const job = (id, label, doneLabel) => {
    const cost = G.jobCost(state, id), short = state.coins < cost
    return now.done[id] ? `<button class="job done" disabled>${doneLabel}</button>`
      : `<button class="job ${short ? 'short' : ''}" data-act="job" data-id="${id}">${label}<span>${id === 'feed' && cat.meals ? `${cat.meals} in the bag` : price(cost)}</span></button>`
  }
  const mood = now.hungry ? `${name} is so happy to see you! And ready for a meal.` : now.level.text.replace('{cat}', name)
  const vet = now.vet === 'due'
    ? `<div class="news"><span>It is time for ${name}'s check-up at the vet.</span><button class="btn" data-act="vet" ${state.coins < CARE.vet.price ? 'disabled' : ''}>Go ${price(CARE.vet.price)}</button></div>`
    : now.vet === 'soon' ? `<div class="news"><span>Vet check-up in ${now.vetIn} ${now.vetIn === 1 ? 'day' : 'days'}. It costs ${CARE.vet.price} coins.</span></div>` : ''
  return `<p>${mood}</p>
    <div class="jobs">${job('water', 'Fresh water', 'Water is fresh')}${job('feed', 'Feed', 'Fed today')}${job('litter', 'Clean litter', 'Litter is clean')}</div>
    ${vet}${plays()}<h2>Treats for ${name}</h2>
    ${shop(EXTRAS, `<li><button class="thing ${now.shiny ? 'have' : state.coins >= CARE.groom.price ? 'can' : ''}" data-act="groom" ${now.shiny ? 'disabled' : ''}>
      <svg viewBox="0 0 60 52" aria-hidden="true"><rect x="6" y="8" width="48" height="16" rx="8" fill="#7C6BB0"/><path d="M12 24v16M20 24v16M28 24v16M36 24v16M44 24v16" stroke="#43386B" stroke-width="4" stroke-linecap="round"/></svg>
      <span>Grooming<small>${now.shiny ? 'Lovely and shiny' : 'Brushed until shiny'}</small></span>${now.shiny ? '' : price(CARE.groom.price)}</button></li>`)}`
}

const PET = { hiding: 'Two eyes blink at you.', peeking: '{cat} sniffs your hand.', out: '{cat} rubs against your leg.', purring: 'Purrrrrr.', lap: 'Purrrrrr. {cat} is very happy.' }

// ---- Questions ----

function startQuiz(kind) {
  const visit = kind === 'visit'
  quiz = {
    kind, round: createRound(visit ? pickVisit(state) : pickRound(state, today()), { retry: !visit }),
    typed: '', waiting: false, began: performance.now(), asked: 0, lastKey: 0
  }
  go(askScreen)
}

function askScreen() {
  const { round, kind } = quiz
  const ghost = kind === 'race' && state.bestRaceMs ? '<b title="Your best"></b>' : ''
  app.innerHTML = `<div class="quiz"><header class="bar"><button class="gear" data-act="leave" aria-label="Stop"><svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    <div class="track" role="img" aria-label="Question ${round.done + 1} of ${round.total}"><i>${paw}</i>${ghost}</div><span id="count"></span></header>
    <section class="ask"><div class="sum"></div><div class="typed" aria-live="polite"></div><div class="cheer"></div></section>
    <div class="foot pad"></div></div>`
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
  app.querySelector('.track i').style.width = `${100 * done / total}%`
  app.querySelector('#count').textContent = `${done} / ${total}`
}
function runGhost() {
  const mine = quiz, mark = app.querySelector('.track b')
  const step = () => {
    if (quiz !== mine || !mark.isConnected) return
    mark.style.left = `${Math.min(100, 100 * (performance.now() - mine.began) / state.bestRaceMs)}%`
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
  if (result.first) record(state, result.question.id, { right: result.right, ms: quiz.lastKey - quiz.asked, today: today() })
  state.coins += result.coins
  save()
  showTrack()
  if (result.right) {
    showTyped(true)
    app.querySelector('.cheer').innerHTML = result.coins ? `+${result.coins} ${coin}` : 'Yes!'
    setTimeout(() => quiz === mine && nextQuestion(), 650)
    return
  }
  app.querySelector('.sum').textContent = fact(result.question)
  app.querySelector('.typed').hidden = true
  app.querySelector('.cheer').textContent = kind === 'visit' ? 'Good try.' : 'Good try. This one will come back soon.'
  const foot = app.querySelector('.foot')
  foot.className = 'foot answer'
  foot.innerHTML = '<button class="btn go" data-act="next">Got it</button>'
}

function endQuiz() {
  const { kind, round, began } = quiz
  if (kind === 'visit') {
    const passed = G.finishVisit(state, round.firstTime)
    save()
    return go(passed ? visitPassed : visitAgain)
  }
  if (kind === 'race') quiz.race = { ms: performance.now() - began, ...G.finishRace(state, performance.now() - began) }
  save()
  go(roundOver)
}

function roundOver() {
  const { round, race, kind } = quiz
  const time = !race ? '' : race.before === null ? `<p>You took ${secs(race.ms)}. That is your time to beat.</p>`
    : race.isBest ? `<p>New best! ${secs(race.ms)}. Your old best was ${secs(race.before)}.</p>`
    : `<p>You took ${secs(race.ms)}. Your best is still ${secs(race.before)}.</p>`
  app.innerHTML = `<div class="moment">${state.cat ? `<div class="hero">${catPortrait(state.cat.look, 'happy')}</div>` : ''}<h1>${round.firstTime === round.total ? 'Every one right first time!' : 'Round finished'}</h1>
    <div class="big">+${round.coins} ${coin}</div><p>${round.firstTime} of ${round.total} right first time.</p>${time}
    ${round.missed.length ? `<p>Worth another look:</p><div class="sums">${round.missed.map(q => `<span>${fact(q)}</span>`).join('')}</div>` : ''}
    <div class="row"><button class="btn go" data-act="home">${state.cat ? `Back to ${esc(state.cat.name)}` : 'Back home'}</button><button class="btn" data-act="${kind === 'race' ? 'race' : 'practise'}">Play again</button></div></div>`
}

// ---- Home visit ----

function visitStart() {
  app.innerHTML = `<div class="moment side"><div class="who">${visitor}</div><div><ul class="says"><li>Hello! I'm Jo from the adoption centre.</li>${HOME_ITEMS.map(i => `<li>${i.praise}</li>`).join('')}
    <li>Now I have ${VISIT.questions} questions for you. Get ${VISIT.pass} right and you can choose a cat. Take your time.</li></ul>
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
  app.innerHTML = `<div class="moment"><div class="who">${visitor}</div><h1>${quiz.round.firstTime} right. You passed!</h1>
    <p>This is a wonderful home for a cat. Come and meet them.</p><button class="btn go" data-act="meet">Meet the cats</button></div>`
}

// ---- Choosing ----

function choose() {
  app.innerHTML = `<div class="moment"><h1>Who will you take home?</h1><div class="cats">${CATS.map(c =>
    `<button data-act="pick" data-id="${c.id}">${catPortrait(c.id)}${c.look}<small>${c.nature}</small></button>`).join('')}</div></div>`
}
function naming() {
  app.innerHTML = `<div class="moment side"><div class="hero">${catPortrait(picked.look, 'happy')}</div><div>
    <h1>What is your cat's name?</h1><input id="name" maxlength="${NAME_LENGTH}" aria-label="Cat's name" placeholder="Type or tap a name" autocomplete="off" autocapitalize="words" value="${esc(picked.name)}">
    <div class="row">${NAME_IDEAS.map(n => `<button class="chip" data-act="name" data-id="${n}">${n}</button>`).join('')}</div>
    <div class="row"><button class="btn go" id="adopt" data-act="adopt" ${G.cleanName(picked.name) ? '' : 'disabled'}>Bring your cat home</button><button class="btn plain" data-act="meet">Look again</button></div></div></div>`
}

// ---- Grown-ups ----

function gate() {
  app.innerHTML = `<div class="moment"><h1>For grown-ups</h1><p>Hold the button for two seconds to open the settings.</p>
    <button class="btn hold" data-hold="grownups">Hold to open</button><button class="btn plain" data-act="home">Back</button></div>`
}
function grownups() {
  const { settings } = state
  const all = [...TABLES.start, ...TABLES.later]
  const learnt = t => {
    const ids = factsFor([t]).filter(id => { const f = parse(id); return !f.division || f.a === t })
    return `${ids.filter(id => isLearned(state.facts[id])).length} / ${ids.length}`
  }
  const chip = (act, id, on, label = id) => `<button class="chip ${on ? 'on' : ''}" aria-pressed="${on}" data-act="${act}" data-id="${id}">${label}</button>`
  app.innerHTML = `<div class="moment"><div class="grown"><h1>Settings</h1>
    <h2>Tables to practise</h2><div class="row">${TABLES.start.map(t => chip('table', t, settings.tables.includes(t))).join('')}</div>
    <h2>11s and 12s</h2><div class="row">${[['auto', 'When ready'], ['on', 'On'], ['off', 'Off']].map(([id, l]) => chip('later', id, settings.later === id, l)).join('')}</div>
    <p>"When ready" adds them once ${TABLES.unlockShare * 100}% of the tables up to 10 are learned. ${state.laterUnlocked ? 'They have been unlocked.' : ''}</p>
    <h2>Learned so far</h2><p>Learned means right first time in under 3 seconds on 3 different days. Each table counts multiplying and dividing.</p>
    <div class="progress">${all.map(t => `<div><span>${t} times</span><span>${learnt(t)}</span></div>`).join('')}</div>
    <h2>Start the whole game again</h2><p>This removes the cat, the coins and everything learned on this tablet. It cannot be undone.</p>
    <div class="row"><button class="btn plain hold" data-hold="restart">Hold to erase and start again</button></div>
    <div class="row"><button class="btn go" data-act="home">Done</button></div></div></div>`
}

// ---- Taps ----

const acts = {
  home: () => { quiz = null; go(state.stage === 'choose' ? choose : place) },
  leave: () => acts.home(),
  practise: () => startQuiz('practice'),
  race: () => startQuiz('race'),
  next: () => nextQuestion(),
  buy: id => {
    if (!G.buy(state, id)) return say('Play a round to earn more coins.')
    save(); place(id)
  },
  visit: () => go(visitStart),
  'visit-go': () => startQuiz('visit'),
  meet: () => { quiz = null; go(choose) },
  pick: id => { picked = { look: id, name: '' }; go(naming) },
  name: id => { picked.name = id; naming() },
  adopt: () => {
    if (!G.adopt(state, picked.look, picked.name, today())) return
    save(); go(place); say(`Welcome home, ${state.cat.name}!`)
  },
  job: id => {
    const before = G.trustLevel(state.cat.trust).id, hungry = G.catToday(state, today()).hungry
    const result = G.doJob(state, id, today())
    if (!result) return say('Play a round to earn more coins.')
    save(); place()
    const level = G.trustLevel(state.cat.trust)
    if (level.id !== before) say(level.text.replace('{cat}', state.cat.name))
    else if (result.trusted) say(`${state.cat.name} trusts you a little more today.`)
    else if (id === 'feed' && hungry) say(`${state.cat.name} feels much better.`)
  },
  vet: () => { if (G.vet(state, today())) { save(); place(); say(`All healthy! Well done, ${state.cat.name}.`) } },
  groom: () => { if (!G.groom(state, today())) return say('Play a round to earn more coins.'); save(); place(); say(`${state.cat.name} looks wonderful.`) },
  pet: () => {
    app.querySelector('.cat > *')?.parentNode.classList.add('hop')
    setTimeout(() => app.querySelector('.cat')?.classList.remove('hop'), 450)
    say(PET[G.trustLevel(state.cat.trust).id].replace('{cat}', state.cat.name))
  },
  gate: () => go(gate),
  table: id => {
    const t = Number(id), { tables } = state.settings
    const next = tables.includes(t) ? tables.filter(x => x !== t) : [...tables, t].sort((a, b) => a - b)
    if (!next.length) return say('Keep at least one table.')
    state.settings.tables = next; save(); keepScroll(grownups)
  },
  later: id => { state.settings.later = id; save(); keepScroll(grownups) }
}
const held = {
  grownups: () => go(grownups),
  restart: () => { state = G.newGame(); save(); go(place) }
}
function keepScroll(screen) {
  const top = app.firstElementChild.scrollTop
  screen()
  app.firstElementChild.scrollTop = top
}

app.addEventListener('click', e => {
  const el = e.target.closest('[data-act], [data-key]')
  if (!el || el.disabled) return
  if (el.dataset.key) { if (e.detail === 0) press(el.dataset.key) } // fingers are handled below
  else acts[el.dataset.act](el.dataset.id)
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
  if (show !== askScreen || e.repeat) return
  if (/^\d$/.test(e.key)) press(e.key)
  else if (e.key === 'Backspace') press('del')
  else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') quiz.waiting ? app.querySelector('[data-act=next]')?.click() : press('ok')
})
// Waking the tablet on a new day
document.addEventListener('visibilitychange', () => { if (!document.hidden && show === place) place() })

acts.home()
