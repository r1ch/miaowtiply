// The bar at the top of a round, as a little scene with a cat in it. How far the cat has got is how much of the
// round is done. It moves only just after an answer, and keeps still while there is a question to think about.
import { puppet } from './cat.js'
import { TOY_ART, FLUTTER } from './art.js'

const { min, max, sin, abs, PI } = Math
const n = v => Math.round(v * 10) / 10, mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k)
const SCALE = .8 // of every drawing below. The bar's height in style.css goes with it: 46 * SCALE.
const GROUND = 41, SIZE = .2, NOSE = 24 // the cat's size, and how far its nose is in front of its middle
const at = (x, y, s = 1, more = '') => `translate(${n(x)} ${n(y)})scale(${Math.round(s * 1000) / 1000})${more}`
const HEART = '<path d="M0 6C-9 0-7-7-3-6Q0-5 0-2Q0-5 3-6C7-7 9 0 0 6Z" fill="#F0567F"/>'
const sitting = { happy: 1, blush: 1 }

// before and after: how much room there is behind the cat at the start, and past its nose at the end.
// behind and front: what is drawn either side of the cat. walk and rest: its pose on the way, and at the end.
// show(put, now): moves the rest. now.nose is the cat's nose, now.f how far along, now.t a clock that runs only
// while things move, and now.end goes from 0 to 1 after the last answer.
const SCENES = {
  wool: {
    after: 34, floor: '#F7D9E6', walk: { pupil: 1 }, rest: ['sit', sitting],
    behind: '<path data-k="thread" fill="none" stroke="#8D5BD6" stroke-width="2.5" stroke-linecap="round"/>', front: `<g data-k="ball">${TOY_ART.yarn}</g>`,
    show(put, { nose, x: cat, f, end }) {
      const s = mix(.52, .34, f), x = mix(nose + 16, cat + 17, ease(min(1, end * 3))), from = 8
      let d = `M${from} 42`
      for (let i = from; i < x - 12; i += 12) d += `q3-4 6 0t6 0`
      put('thread', d, 'd'); put('ball', at(x, GROUND + 2, s, `rotate(${n(x * 7)} 0 -24)`))
    }
  },
  mouse: {
    before: 12, after: 58, floor: '#CFE8C9', walk: { pupil: 1, low: 12, hy: -104, ly: .3, duck: 1 }, rest: ['sit', { hr: 12, pupil: 1, lx: .7, gx: .8 }],
    behind: '<path data-k="hole" d="M-13 0V-15A13 13 0 0 1 13-15V0Z" fill="#3B2E50" stroke="#A9784C" stroke-width="3"/>',
    front: `<g data-k="cheese"><path d="M-8 0V-7L8-11V0Z" fill="#FFD25E" stroke="#C99A1E" stroke-width="1.5" stroke-linejoin="round"/><circle cx="2" cy="-4" r="1.8" fill="#E0AC35"/></g><g data-k="mouse">${TOY_ART.mouse}</g><g data-k="peep"><circle cx="-6" cy="-15" r="4.500" fill="#F4B9C2" stroke="#4E7FB5"/><circle cx="6" cy="-15" r="4.500" fill="#F4B9C2" stroke="#4E7FB5"/><path d="M-8 0V-8A8 7 0 0 1 8-8V0Z" fill="#9FC6EE" stroke="#4E7FB5"/><circle cx="-3" cy="-8" r="1.400" fill="#1D1830"/><circle cx="3" cy="-8" r="1.400" fill="#1D1830"/><circle cy="-4.500" r="1.600" fill="#E2456B"/></g>`,
    show(put, { wide, end, t, moving }) {
      const x = wide - 48, gone = ease(min(1, end * 3.5)), up = ease(max(0, min(1, end * 2.5 - 1)))
      put('hole', at(wide - 15, GROUND)); put('cheese', at(wide - 33, GROUND, 1 - gone))
      put('mouse', at(x + gone * 34, GROUND - (moving ? abs(sin(t * 9)) * 1.5 : 0), .3 * (1 - gone * .6))); put('mouse', gone < 1 ? 1 : 0, 'opacity')
      put('peep', at(wide - 15, GROUND, 1, `scale(1 ${n(max(.01, up))})`)); put('peep', up > 0 ? 1 : 0, 'opacity')
    }
  },
  treats: {
    after: 8, floor: '#CBE6F5', walk: {}, rest: ['sit', { ...sitting, tongue: 1 }],
    behind: '<g data-k="fish"></g>', front: '',
    make: total => ({ fish: Array.from({ length: total }, (_, i) => `<g data-k="f${i}"><path d="M-9 0L-15-5Q-12 0-15 5Z" fill="${i === total - 1 ? '#F2B632' : '#F2744E'}"/><path d="M-11 0Q0-11 11 0Q0 11-11 0Z" fill="${i === total - 1 ? '#FFD95E' : '#FF9F5A'}"/><circle cx="5" cy="-1.500" r="1.600" fill="#1D1830"/></g>`).join('') }),
    show(put, { f, total, lane }) {
      const s = min(.72, lane[1] / total / 30)
      for (let i = 0; i < total; i++) { const left = max(0, min(1, ((i + 1) / total - f) * total * 3)); put('f' + i, at(lane[0] + lane[1] * (i + 1) / total - 6, GROUND - 7, max(.01, s * left * (i === total - 1 ? 1.3 : 1)))) }
    }
  },
  butterfly: {
    after: 30, floor: '#D9EFC4', walk: { ly: -.7, gy: -.8, pupil: 1 }, rest: ['sit', { cross: 1, ly: -.1, blush: 1, pupil: .8 }],
    behind: '<g data-k="flowers"></g>', front: `<g data-k="fly">${FLUTTER}</g>`,
    make: () => ({ flowers: [.12, .3, .47, .68, .86].map((v, i) => `<g data-k="w${i}"><path d="M0 0V-8" stroke="#5FA35A" stroke-width="2"/><circle cy="-10" r="4" fill="${['#F58FB4', '#FFF', '#FFD25E', '#B79CF2', '#F58FB4'][i]}"/><circle cy="-10" r="1.600" fill="#E59A2E"/></g>`).join('') }),
    show(put, { nose, x, wide, t, end, moving }) {
      const k = ease(min(1, end * 1.8)), y = 13 + sin(t * 7) * 6
      ;[.12, .3, .47, .68, .86].forEach((v, i) => put('w' + i, at(wide * v, GROUND + 2)))
      put('fly', at(mix(nose + 15, x, k), mix(y, GROUND - 33, k), mix(.36, .3, k), `rotate(${n((1 - k) * 16)})`))
      put('flap', `scale(${n(moving || k > 0 && k < 1 ? .35 + abs(sin(t * 17)) * .65 : 1)} 1)`)
    }
  },
  bed: {
    after: 6, floor: '#8E9AD8', walk: { open: .42, ly: .5, low: 3, el: 8, er: 8 }, rest: ['curl', { happy: 0 }], asleep: true,
    behind: '<g data-k="sky" fill="#FFE9A8"><path d="M4-7A8 8 0 1 0 7 5A7 7 0 0 1 4-7Z"/></g><g data-k="stars" fill="#FFF6D0"></g><g data-k="bed"><ellipse cy="-7" rx="29" ry="8" fill="#C9576B"/><ellipse cy="-8" rx="23" ry="5" fill="#F6D9CF"/></g>',
    front: '<g data-k="rim"><path d="M-29-8C-29 7 29 7 29-8C24 0-24 0-29-8Z" fill="#E27386"/></g><g data-k="zed"><path d="M0 0h6l-6 7h6M9-8h5l-5 6h5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',
    make: () => ({ stars: [.2, .36, .55, .7].map((v, i) => `<circle data-k="s${i}" r="${1.4 + i % 2 * .6}"/>`).join('') }),
    show(put, { wide, end }) {
      put('sky', at(wide * .46, 13)); [.2, .36, .55, .7].forEach((v, i) => put('s' + i, at(wide * v, 9 + i * 7 % 12)))
      put('bed', at(wide - 31, GROUND + 2)); put('rim', at(wide - 31, GROUND + 2))
      put('zed', at(wide - 30, 13 - end * 5)); put('zed', max(0, min(1, end * 3 - 1.2)), 'opacity')
    }
  },
  // now and then it is the other way round
  turned: {
    before: 42, after: 8, floor: '#FBE3B5', walk: { open: 1.1, pupil: .5, mo: .5, el: 14, er: 14 }, rest: ['sit', { ...sitting, lx: -.6, hr: -8 }],
    behind: '', front: `<g data-k="mouse">${TOY_ART.mouse}</g><g data-k="heart">${HEART}</g>`,
    show(put, { nose, end, t, moving }) {
      const k = ease(min(1, end * 2)), x = nose - 66 + k * 8
      put('mouse', at(x, GROUND - (moving ? abs(sin(t * 15)) * 3 : 0), .3)); put('heart', at(x + 12, 20 - end * 10, max(.01, min(1, end * 2)))); put('heart', end ? 1 : 0, 'opacity')
    }
  }
}
export const CHASES = ['paw', ...Object.keys(SCENES)]

// Something different from last time. The mouse gets its own back only rarely.
export function nextChase(last, random = Math.random) {
  const bag = CHASES.filter(k => k !== last).flatMap(k => k === 'turned' ? [k] : [k, k, k])
  return bag[Math.floor(random() * bag.length)]
}

const MOVE = .55, END = 1.1 // seconds: an answer, and then the finish
// Fills the track, keeping what was in it as the marker for a race. Returns a function to call with the number done.
export function chaseBar(track, { kind, look, wear = [], total, done = 0 }) {
  const scene = SCENES[kind], { before = 0, after } = scene, calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const ghost = track.innerHTML, made = scene.make?.(total) ?? {}
  const fill = s => s.replace(/(<g data-k="(\w+)"[^>]*>)(?=<\/g>)/g, (all, open, k) => open + (made[k] ?? ''))
  track.classList.add('chase')
  track.innerHTML = `<svg aria-hidden="true"><rect width="100%" height="100%" rx="${16 * SCALE}" fill="${scene.floor}" opacity=".45"/><g transform="scale(${SCALE})"><rect data-k="done" height="46" rx="16" fill="${scene.floor}"/>${fill(scene.behind)}<g data-k="cat"></g>${fill(scene.front)}</g></svg><span class="lane" style="left:${(before + 48) * SCALE}px;right:${after * SCALE}px">${ghost}</span>`
  const svg = track.firstChild, parts = { flap: svg.querySelector('[data-flap]') }, was = {}
  for (const e of svg.querySelectorAll('[data-k]')) parts[e.dataset.k] = e
  const put = (k, v, a = 'transform') => { if (was[k + a] !== v) parts[k]?.setAttribute(a, was[k + a] = v) }
  const cat = puppet(parts.cat, look ?? ['ginger', 'grey', 'calico', 'black'][Math.floor(Math.random() * 4)], wear)
  let f = done / total, from = f, to = f, since = Infinity, t = 0, stride = 0, lastNose = null, then = 0, frame = 0

  function draw() {
    const wide = (track.clientWidth || 400) / SCALE, lane = [before + 48, max(20, wide - before - 48 - after)]
    const nose = lane[0] + lane[1] * f, moving = since < MOVE, end = to < 1 || moving ? 0 : min(1, (since - MOVE) / END)
    if (lastNose !== null) stride += abs(nose - lastNose) / (88 * SIZE)
    lastNose = nose
    const going = moving ? sin(min(1, since / MOVE) * PI) ** .5 : 0
    // at the end it turns to face you and sits, or curls up in bed
    const turn = ease(min(1, end * 4)), x = mix(nose - NOSE, kind === 'bed' ? wide - 31 : nose - NOSE, turn)
    if (turn < .5) cat('side', { up: 1, yaw: 90 * (1 - turn * 1.2), stride, going, beat: t * 2, ...scene.walk })
    else cat(scene.rest[0], { beat: t * 2, ...scene.rest[1] })
    const hop = turn > 0 && turn < 1 ? sin(turn * PI) * 7 : scene.asleep ? 0 : abs(sin(max(0, end - .45) * 9)) * (1 - end) * 9
    put('cat', at(x, GROUND + 1 - hop, SIZE)); put('done', n(mix(nose + 4, wide, turn)), 'width')
    scene.show(put, { nose, x, f, t, wide, end, total, lane, moving })
  }
  function tick(now) {
    if (!svg.isConnected) return
    const dt = min(.05, (now - then) / 1000); then = now; since += dt; t += dt
    f = mix(from, to, ease(min(1, since / MOVE)))
    draw()
    frame = since < MOVE + (to >= 1 ? END : 0) ? requestAnimationFrame(tick) : 0
  }
  draw()
  new ResizeObserver(() => { if (!svg.isConnected || frame) return; lastNose = null; draw() }).observe(track)
  return count => {
    if (count / total === to) return
    from = f; to = count / total
    if (calm) { f = to; since = Infinity; lastNose = null; return draw() }
    since = 0; then = performance.now()
    cancelAnimationFrame(frame); frame = requestAnimationFrame(tick)
  }
}
