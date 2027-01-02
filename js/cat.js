// The cat. One drawing made of moving parts, described by a pose: a flat set of numbers.
// An animation only says which numbers to aim for, and springs carry every part there,
// so ears flop and the tail follows through without being drawn frame by frame.
import { COATS, TOYS, blossom, dressed, finish, mix } from './coats.js'
import { FLAP, GLASS, INSIDE, TOY_ART, TOY_FRONT, TOY_WORN, FLUTTER } from './art.js'

const { sin, cos, PI, max, min, abs, random } = Math
const n = v => Math.round(v * 10) / 10
const clamp = (v, a, b) => max(a, min(b, v))
const lerp = (a, b, k) => a + (b - a) * k
const pick = list => list[random() * list.length | 0]

// ---- Poses. Feet stand on y = 0, and up is negative. ----
const SIT = {
  x: 0, y: 0, roll: 0, sq: 1, z: 1,                 // whole cat: place, roll over, squash, how close
  bh: 126, bw: 60, sw: 36, bx: 0,                   // body: height, hips, shoulders, lean
  hx: 0, hy: -150, hr: 0,                           // head: place and tilt
  lx: 0, ly: 0, gx: 0, gy: 0, cross: 0,             // face turn, then where the eyes look
  open: 1, happy: 0, pupil: .5, mo: 0, tongue: 0, blush: .5,
  el: 0, er: 0,                                     // ears: + is outwards
  plx: -18, ply: 0, prx: 18, pry: 0, pads: 0, legs: 1, feet: 1,
  tx: 42, ty: -16, ta: -8, tc: -125, tl: 1, wrap: 0, wag: 7 // tail: root, first angle, curl, length, in front, sway
}
const POSES = {
  sit: SIT,
  loaf: { ...SIT, bh: 88, bw: 82, sw: 66, hy: -100, legs: 0, feet: 0, open: .62, tx: 76, ty: -15, ta: 168, tc: 22, tl: .95, wrap: 1, wag: 2 },
  curl: { ...SIT, bh: 88, bw: 100, sw: 84, hx: -44, hy: -44, hr: -9, ly: .4, open: 0, legs: 0, feet: 0, tx: 90, ty: -52, ta: 138, tc: 66, tl: 1.3, wrap: 1, wag: 1, el: 8, er: 8 },
  crouch: { ...SIT, bh: 90, bw: 68, sw: 50, hy: -98, pupil: 1, plx: -32, prx: 32, tx: 46, ty: -30, ta: -50, tc: -50, wag: 16, el: -6, er: -6 },
  reach: { ...SIT, bh: 150, bw: 52, sw: 34, hy: -174, pupil: 1, wag: 14, el: -6, er: -6 },
  flop: { ...SIT, y: -16, x: -62, roll: 82, bh: 140, bw: 54, sw: 42, hy: -156, hr: -42, plx: -40, ply: -76, prx: 26, pry: -58, happy: 1, pads: 1, tx: 26, ty: -6, ta: 92, tc: 70, wag: 10, blush: 1 },
  peek: { ...SIT, bh: 84, bw: 66, sw: 50, hy: -96, pupil: .9, plx: -30, prx: 30, tx: 20, ty: -20, ta: -60, tc: -30, tl: .5, wag: 4 },
  // side-on, facing right
  side: { ...SIT, hx: 62, hy: -124, lx: .8, gx: .6, pupil: .8, wag: 12 },
  eat: { ...SIT, hx: 84, hy: -26, lx: .5, ly: .9, open: 0, happy: 1, wag: 16, el: 10, er: 10 },
  rear: { ...SIT, hx: 66, hy: -112, hr: 44, lx: .6, ly: -.3, gx: .6, happy: 1, wag: 22 }
}

// ---- Animations. keys: [seconds, what to change from the base pose], where '+hy' adds to it.
// actor: something else in the scene, and where it is. move: small repeated motion on top. ----
const both = v => ({ el: v, er: v }), floorOdd = v => Math.floor(v) % 2 > 0
const ACTS = {
  glance: { len: 2.6, keys: [[0, { lx: -.9, gx: -.9, hr: -3 }], [1.1, { lx: .9, gx: .9, hr: 4, er: -8 }], [2.1, {}]] },
  tilt: { len: 2, keys: [[0, { hr: 17, hx: 6, pupil: .9, ...both(-7) }], [1.6, {}]] },
  slowBlink: { len: 2.6, keys: [[0, { open: .5 }], [.5, { open: 0, hr: 4 }], [1.5, { open: .7 }], [2.2, {}]], fx: [[1.5, 'heart']] },
  twitch: { len: .5, keys: [[0, { er: 26 }], [.1, { er: -10 }], [.2, { er: 20 }], [.3, {}]] },
  lick: { len: 1.5, keys: [[0, { tongue: .8, open: .7 }], [.9, {}]], move: (t, p) => { p.lx += sin(t * 9) * .15 } },
  meow: { len: 1.4, keys: [[0, { '+hy': -6, mo: .9, open: .85, ...both(7) }], [.55, { mo: .35 }], [.75, { mo: .8 }], [1.1, {}]], fx: [[.15, 'note'], [.7, 'note']] },
  yawn: { len: 2.8, keys: [[0, { '+hy': -6, hr: -6, ly: -.5, open: .5 }], [.5, { '+hy': -12, hr: -8, ly: -.9, mo: 1.7, tongue: .25, open: 0, ...both(26) }], [1.8, { open: .4, ...both(4) }], [2.3, {}]] },
  wash: {
    len: 4.6, keys: [[0, { prx: 20, pry: -112, hr: 8, ly: .6, open: 0, happy: .5, tongue: 1, hx: 2 }], [1.7, { prx: 42, pry: -150, hr: 12, tongue: 0, open: 0, happy: .7, er: 20 }], [3.9, {}]],
    move: (t, p) => { if (t < 1.7) { p.pry += sin(t * 11) * 6; p.hy += sin(t * 11) * 2.5 } else if (t < 3.8) { p.pry += sin(t * 8) * 17; p.prx += cos(t * 8) * 6; p.hr += sin(t * 8) * 4 } }
  },
  knead: {
    len: 4.4, keys: [[0, { bh: 114, hy: -138, open: 0, happy: 1, blush: 1 }], [4, {}]], purr: true, fx: [[.6, 'heart'], [1.8, 'heart'], [3, 'heart']],
    move: (t, p) => { const s = sin(t * 6.5); p.ply -= max(0, s) * 24; p.pry -= max(0, -s) * 24; p.bx += s * 4; p.hx += s * 5; p.hr += s * 3 }
  },
  boop: { len: 1.9, keys: [[0, { cross: 1, ly: .35, pupil: .8, '+hy': 4, ...both(14) }], [.9, { open: 0, hr: -9, tongue: .7 }], [1.15, { open: 1, hr: 6, tongue: .7, happy: 0 }], [1.6, {}]], fx: [[.05, 'star']] },
  joy: {
    len: 2, keys: [[0, { sq: .84, pupil: 1 }], [.18, { sq: 1.14, y: -52, happy: 1, plx: -40, ply: -96, prx: 40, pry: -96, pads: 1, blush: 1 }], [.5, { sq: .88, happy: 1 }], [.72, { sq: 1.12, y: -38, happy: 1, plx: -40, ply: -96, prx: 40, pry: -96, pads: 1 }], [1.02, { sq: .92, happy: 1, blush: 1 }], [1.6, {}]],
    fx: [[.2, 'star'], [.3, 'heart'], [.45, 'star'], [.75, 'star'], [.9, 'heart']]
  },
  tummy: {
    base: 'flop', len: 5, keys: [[0, {}], [4.6, {}]], purr: true, fx: [[.9, 'heart'], [1.9, 'heart'], [2.9, 'heart'], [3.8, 'heart']],
    move: (t, p) => { p.ply += sin(t * 7) * 9; p.pry += cos(t * 7) * 9; p.hr += sin(t * 2.4) * 7; p.roll += sin(t * 2.4) * 4 }
  },
  eat: {
    spot: 'eating', side: 4.6, base: 'eat', len: 6, keys: [[0, {}], [4, { base: 'side', tongue: .9, happy: 1, blush: 1 }], [4.7, { base: 'sit', tongue: .9, happy: 1, blush: 1 }], [5.6, { base: 'sit' }]], fx: [[.9, 'crumb'], [1.3, 'crumb'], [1.8, 'crumb'], [2.3, 'crumb'], [2.9, 'crumb'], [3.5, 'crumb'], [4.9, 'heart']],
    move: (t, p) => { if (t > .6 && t < 3.9) { const s = sin(t * 10); p.hy += s * 6; p.hr += s * 2; p.mo += .3 + s * .3; p.el += s * 4; p.er -= s * 4 } }
  },
  drink: {
    spot: 'drinking', side: 4, base: 'eat', len: 5.2, keys: [[0, { hy: -32, happy: .5 }], [3.6, { base: 'side', tongue: .8 }], [4.1, { base: 'sit', tongue: .8 }]], fx: [[1, 'drop'], [1.7, 'drop'], [2.4, 'drop'], [3.1, 'drop']],
    move: (t, p) => { if (t > .6 && t < 3.5) { const s = sin(t * 14); p.tongue += .7 + s * .5; p.hy += s * 2 } }
  },
  hello: {
    base: 'reach', len: 3.2, keys: [[0, { happy: 0, pupil: 1, blush: 1, plx: -34, ply: -70, prx: 62, pry: -150, pads: 1, mo: .5, el: 0, er: 0 }], [1.3, { happy: 1, blush: 1, plx: -34, ply: -70, prx: 62, pry: -150, pads: 1, hr: -8 }], [2.7, { base: 'sit' }]], fx: [[.3, 'heart'], [1.4, 'heart']],
    move: (t, p) => { if (t > .2 && t < 2.6) { p.prx += sin(t * 11) * 13; p.hr += sin(t * 5.5) * 5 } }
  },
  // A special cat showing off. What fills the air comes from its coat.
  magic: {
    base: 'sit', len: 5, keys: [[0, { sq: .88, happy: 1 }], [.35, { base: 'reach', plx: -70, ply: -176, prx: 70, pry: -176, pads: 1, happy: 1, blush: 1, mo: .6, '+hy': -4 }], [4.2, { base: 'sit', happy: 1, blush: 1 }], [4.8, {}]],
    fx: Array.from({ length: 22 }, (_, i) => [.5 + i * .16, 'magic']), move: (t, p) => { if (t > .4 && t < 4.1) { p.plx += sin(t * 7) * 9; p.prx += sin(t * 7) * 9; p.hr += sin(t * 3.5) * 7 } }
  },
  somersault: {
    base: 'sit', len: 2.3, keys: [[0, { sq: .8, pupil: 1 }], [.3, { y: -150, sq: 1.08, pupil: 1, plx: -34, ply: -50, prx: 34, pry: -50 }], [.42, { y: -135, roll: 360, sq: 1, happy: 1, plx: -34, ply: -50, prx: 34, pry: -50 }], [.92, { roll: 360, sq: .8, happy: 1 }], [1.2, { roll: 360, happy: 1, plx: -62, ply: -120, prx: 62, pry: -120, pads: 1, blush: 1 }], [2, { roll: 360 }]],
    fx: [[1.1, 'star'], [1.15, 'star'], [1.25, 'heart']]
  },
  kiss: {
    base: 'sit', len: 3, keys: [[0, { prx: 8, pry: -114, open: 0, happy: 1, blush: 1, ly: .2 }], [.9, { prx: 78, pry: -126, pads: 1, mo: .25, blush: 1, hr: 8, open: 1 }], [2.4, {}]],
    fx: [[.95, 'kiss'], [1.1, 'kiss'], [1.3, 'kiss'], [1.5, 'kiss']]
  },
  juggle: {
    base: 'sit', len: 6, keys: [[0, { ly: -.7, gy: -.8, pupil: .9, pads: 1 }], [4.8, { happy: 1, blush: 1 }], [5.6, {}]], actor: 'balls', at: () => [0, -104], fx: [[4.9, 'star'], [5, 'star']],
    stage: (layer, t) => [...layer.children].forEach((ball, i) => { const u = (t * .85 + i / 3) % 1, way = floorOdd(t * .85 + i / 3) ? -1 : 1, k = min(1, max(0, (5 - t) * 3)); ball.setAttribute('transform', `translate(${n(way * (u - .5) * 124)} ${n(-sin(u * PI) * 168)})scale(${n(k * 10) / 10})`) }),
    move: (t, p) => { if (t > 4.7) return; const s = sin(t * 10.7); p.plx = -60; p.prx = 60; p.ply = -84 - max(0, s) * 22; p.pry = -84 - max(0, -s) * 22; p.gx = s * .8; p.lx = s * .25 }
  },
  dream: { base: 'curl', len: 6.5, keys: [[0, {}], [3, { tongue: .7 }], [5, {}]], actor: 'dream', at: t => [-8, -176 + sin(t * 1.6) * 5], stage: (layer, t) => layer.lastElementChild.setAttribute('transform', `translate(${n(sin(t * 1.5) * 16)} ${n(cos(t * 3) * 4)})scale(${cos(t * 1.5) > 0 ? -1 : 1} 1)`), move: (t, p) => { p.el += max(0, sin(t * 9)) * 10 } },
  hiccup: {
    len: 4, keys: [[0, {}], [.3, { '+hy': -16, sq: 1.08, pupil: .2, mo: .5 }], [.5, { pupil: .6 }], [1.4, { '+hy': -18, sq: 1.1, pupil: .2, mo: .5 }], [1.6, { pupil: .6, gx: -.6 }], [2.5, { '+hy': -24, sq: 1.15, y: -22, pupil: .1, mo: .7 }], [2.75, { happy: 1, blush: 1 }], [3.6, {}]],
    fx: [[.32, 'bubble'], [1.42, 'bubble'], [2.52, 'bubble'], [2.6, 'bubble']]
  },
  eek: {
    base: 'sit', len: 3.2, keys: [[0, { y: -58, sq: 1.16, pupil: .1, mo: .7, ta: -60, tc: -30, plx: -44, ply: -70, prx: 44, pry: -70, ...both(-14) }], [.4, { sq: .88, pupil: .3 }], [.8, { lx: 1, gx: 1, ly: .7, gy: .8, hr: 10, hx: 12, pupil: .9 }], [2, { lx: 0, open: .6, hr: -6 }], [2.7, {}]]
  },
  bow: {
    base: 'sit', len: 2.8, keys: [[0, { prx: -4, pry: -66 }], [.45, { prx: -4, pry: -66, '+hy': 40, ly: .9, open: 0, happy: .6, bh: 108, blush: 1 }], [1.6, { happy: 1, blush: 1, '+hy': -4 }], [2.4, {}]], fx: [[1.7, 'star'], [1.8, 'star']]
  },
  sing: {
    base: 'sit', len: 5, keys: [[0, { '+hy': -6, hr: -10, ly: -.8, open: 0, mo: .4 }], [.5, { '+hy': -12, hr: -12, ly: -1, open: 0, mo: 1.3, ...both(14) }], [4.3, {}]], fx: [.6, 1.1, 1.7, 2.2, 2.8, 3.4, 3.9].map(t => [t, 'note']),
    move: (t, p) => { if (t > .5 && t < 4.2) { p.mo += sin(t * 6) * .45; p.hr += sin(t * 2.5) * 5 } }
  },
  melt: {
    base: 'loaf', len: 5.5, keys: [[0, { sq: .8, open: 0, happy: 1, blush: 1 }], [.7, { sq: .52, bw: 104, sw: 88, '+hy': 8, open: 0, happy: 1, blush: 1, tongue: .8, tl: 1.2 }], [4.6, { sq: .9, open: .5 }], [5.1, {}]], purr: true, fx: [.8, 1.3, 1.8, 2.3, 2.8, 3.3, 3.8].map(t => [t, 'heart'])
  },
  megasneeze: {
    base: 'sit', len: 7, keys: [[0, { '+hy': -6, ly: -.4, open: .6, mo: .3 }], [.7, { '+hy': -2, open: .8 }], [1.1, { '+hy': -14, ly: -.8, open: .4, mo: .8, ...both(12) }], [1.7, { '+hy': -4, open: .8, gx: .7 }], [2.1, { '+hy': -24, ly: -1, open: 0, mo: 1.6, sq: 1.14, ...both(28) }], [2.9, { z: 1.5, y: 40, '+hy': 26, ly: 1, open: 0, mo: .4, sq: .76, ...both(-34) }], [3.4, { cross: .8, pupil: .4, hr: -9, tongue: .6, ...both(16) }], [6.3, {}]],
    actor: 'dizzy', at: (t, nose) => [nose[0], nose[1] - 66], stage: (layer, t) => [...layer.children].forEach((e, i) => { const a = t * 4 + i * 2.1; e.setAttribute('transform', `translate(${n(cos(a) * 62)} ${n(sin(a) * 14)})scale(${t > 3.4 && t < 6.3 ? 1 : 0})`) }),
    fx: Array.from({ length: 18 }, (_, i) => [2.92 + i * .012, 'burst']), move: (t, p) => { if (t > 3.5 && t < 6.3) { p.hr += sin(t * 4) * 9; p.hx += sin(t * 4) * 7 } }
  },
  wave: {
    base: 'sit', len: 2.9, keys: [[0, { prx: 62, pry: -124, pads: 1, mo: .5, blush: 1, hr: -5, pupil: .9 }], [1.1, { prx: 62, pry: -124, pads: 1, happy: 1, blush: 1, hr: -7 }], [2.4, {}]],
    move: (t, p) => { if (t > .15 && t < 2.35) { p.prx += sin(t * 11) * 14; p.hr += sin(t * 5.5) * 4 } }
  },
  // Caring: food being poured, fresh litter, and a tray that needs doing
  pour: {
    base: 'sit', len: 3.6, keys: [[0, { lx: .7, gx: .9, ly: -.7, gy: -.8, pupil: 1, hr: 6, ...both(-8) }], [1.3, { lx: .7, gx: .9, ly: 0, gy: 0, pupil: 1, hr: 9, hx: 8, tongue: .9, ...both(-8) }], [2.2, { lx: .7, gx: .8, ly: .9, gy: .9, pupil: 1, hr: 8, hx: 12, '+hy': 8, tongue: .5 }], [3.3, {}]],
    move: (t, p) => { if (t > 3.2) return; const s = sin(t * 9); p.ply -= max(0, s) * 18; p.pry -= max(0, -s) * 18; p.bx += s * 2; p.ta += s * 14 }
  },
  sniff: {
    len: 2, keys: [[0, { lx: .5, ly: .9, gy: .8, hx: 14, '+hy': 20, ...both(-6) }], [1.6, {}]], move: (t, p) => { if (t < 1.6) { p.hy += sin(t * 22) * 2; p.mo += max(0, sin(t * 22)) * .12 } }
  },
  dig: {
    base: 'crouch', len: 5.2, keys: [[0, { ly: 1, gy: .9, pupil: .7, '+hy': 14 }], [1.3, { ly: .8, open: 0, happy: .9, '+hy': 8 }], [4, { base: 'sit', happy: 1, blush: 1, '+hy': -4 }], [4.9, { base: 'sit' }]], after: 'rug',
    fx: Array.from({ length: 12 }, (_, i) => [1.45 + i * .2, 'sand']),
    move: (t, p) => {
      if (t < 1.3) { p.hy += sin(t * 22) * 2; return }
      if (t > 3.9) return
      const s = sin(t * 15); p.plx = -20 + s * 8; p.prx = 20 + s * 8; p.ply = -8 - max(0, s) * 34; p.pry = -8 - max(0, -s) * 34; p.bx += s * 5; p.ta += s * 16
    }
  },
  mess: {
    base: 'sit', len: 5.4, keys: [[0, { lx: 1, gx: 1, ly: .8, gy: .7, hx: 22, '+hy': 14 }], [1.1, { lx: .2, gx: 1, gy: .5, hx: -16, '+hy': -10, hr: -12, sq: 1.07, pupil: .05, tongue: 1.1, mo: .4, ...both(30) }], [2.2, { prx: 6, pry: -118, pupil: .3, open: .6, hr: -5, hx: -6, ...both(22) }], [3.3, { prx: 6, pry: -118, gx: 1, gy: .6, open: .6, pupil: .3, hr: -7, hx: -8, ...both(22) }], [4.1, { prx: 6, pry: -118, pupil: .9, hr: 5, hx: -4, ...both(8) }], [5, {}]], after: 'rug',
    fx: [[.5, 'whiff'], [.9, 'whiff'], [1.5, 'whiff']], move: (t, p) => { if (t < 1.1) p.hy += sin(t * 22) * 2 }
  },
  sneeze: {
    len: 2.4, keys: [[0, { '+hy': -6, ly: -.5, open: .5, mo: .4, ...both(8) }], [.5, { '+hy': -14, ly: -1, open: 0, mo: 1.1, sq: 1.05, ...both(18) }], [1, { '+hy': 22, ly: .9, open: 0, mo: .3, sq: .88, ...both(-30) }], [1.25, { pupil: 1, hr: 6, gx: -.3 }], [2, {}]],
    fx: [[1.02, 'drop'], [1.05, 'drop'], [1.08, 'drop'], [1.12, 'star']]
  },
  peekaboo: {
    base: 'sit', len: 4, keys: [[0, { plx: -25, ply: -134, prx: 25, pry: -134, open: 0, ly: .2 }], [1.3, { plx: -25, ply: -134, prx: 44, pry: -112, open: 1, lx: .3, hr: 5, pupil: .9 }], [1.9, { plx: -25, ply: -134, prx: 25, pry: -134, open: 0, ly: .2 }], [2.5, { plx: -66, ply: -124, prx: 66, pry: -124, pads: 1, happy: 1, blush: 1, '+hy': -8, sq: 1.05 }], [3.5, {}]],
    fx: [[2.5, 'star'], [2.55, 'heart'], [2.7, 'star']]
  },
  dance: {
    base: 'sit', len: 5.2, keys: [[0, { happy: 1, blush: 1, pads: 1 }], [4.8, {}]], fx: [[.3, 'note'], [1.1, 'note'], [1.9, 'note'], [2.7, 'note'], [3.5, 'note'], [4.2, 'star']],
    move: (t, p) => { if (t > 4.7) return; const s = sin(t * 7.8); p.bx += s * 9; p.hx += s * 17; p.hr += s * 11; p.y -= abs(s) * 9; p.sq += .05 * cos(t * 15.6); p.plx = -40; p.prx = 40; p.ply = -44 - s * 34; p.pry = -44 + s * 34; p.ta += s * 22 }
  },
  nuzzle: {
    len: 4, keys: [[0, { z: 1.75, y: 60, pupil: 1, hr: -4 }], [1, { z: 1.85, y: 74, hr: 14, hx: 12, happy: 1, blush: 1, ...both(10) }], [1.9, { z: 1.85, y: 74, hr: -14, hx: -12, happy: 1, blush: 1, ...both(10) }], [2.8, { z: 1.75, y: 60, hr: 5, open: 1, pupil: 1 }], [3.3, {}]], purr: true, fx: [[1, 'heart'], [1.7, 'heart'], [2.4, 'heart']]
  },
  scratch: {
    spot: 'post', side: 4.3, turn: -66, grip: t => t > .35 && t < 3.9 ? t * 13 : null, base: 'side', len: 4.7, keys: [[0, {}], [.15, { base: 'rear' }], [3.9, { base: 'side', happy: 1 }], [4.3, { base: 'sit', happy: 1 }]], fx: [[.7, 'crumb'], [1.2, 'crumb'], [1.7, 'crumb'], [2.2, 'crumb'], [2.8, 'crumb'], [3.4, 'crumb']], after: 'rug',
    move: (t, p) => { if (t > .4 && t < 3.8) { p.hr += sin(t * 13) * 4; p.hx += sin(t * 13) * 3 } }
  },
  brush: {
    len: 5, keys: [[0, { open: 0, happy: 1, blush: 1, '+hy': -4 }], [4.6, {}]], purr: true, actor: 'brush', at: t => [62 + cos(t * 3.4) * 8, -96 - sin(t * 3.4) * 62],
    fx: [[.8, 'star'], [1.7, 'heart'], [2.6, 'star'], [3.5, 'heart'], [4.2, 'star']], move: (t, p) => { p.hr += 7 + sin(t * 3.4) * 7; p.hx += 5 }
  },
  butterfly: {
    len: 8, keys: [[0, { pupil: .9 }], [3, { cross: .9, pupil: .8, ly: .2, ...both(10) }], [4.9, { cross: .5, '+hy': -12, ly: -.6, open: 0, mo: 1, ...both(18) }], [5.3, { '+hy': 20, ly: .9, open: 0, sq: .9, ...both(-30) }], [5.6, { pupil: 1 }], [7.5, {}]],
    actor: 'butterfly', watch: t => t < 2.9 || t > 5.6, fx: [[5.32, 'drop'], [5.36, 'drop'], [5.4, 'star']],
    at: (t, nose) => { const k = t < 3 ? 1 - t / 3 : t > 5.3 ? (t - 5.3) / 2.7 : 0, side = t < 3 ? 1 : -1; return [nose[0] + side * k * 150 + sin(t * 3.1) * 46 * min(1, k * 3), nose[1] - 6 - k * 120 - abs(sin(t * 4)) * 26 * min(1, k * 3)] }
  },
  wake: { len: 3.4, keys: [[0, { base: 'loaf', open: .3 }], [.6, { base: 'loaf', hy: -66, bh: 96, legs: 1, plx: -46, prx: 46, open: 0, mo: 1.5, ty: -40, ta: -60, tc: -40, wrap: 0, ...both(24) }], [2, { open: .5 }], [2.9, {}]] },
  // ---- Playing ----
  swat: { side: .55, base: 'side', len: .7, keys: [[0, { ly: .7, pupil: 1 }], [.5, { base: 'sit', happy: 1 }]], grip: t => t < .4 ? t * 16 : null },
  swipe: { base: 'reach', len: .9, keys: [[0, { sq: .86, ly: -1, gy: -1 }], [.18, { y: -52, sq: 1.1, plx: -30, ply: -196, prx: 30, pry: -196, pads: 1, ly: -1, gy: -1 }], [.6, { sq: .9 }]] },
  splash: {
    base: 'sit', len: 3.4, keys: [[0, { ly: .5, pupil: 1 }], [.3, { happy: 1, blush: 1 }], [2.9, { ly: 0 }]], fx: Array.from({ length: 9 }, (_, i) => [.35 + i * .28, 'splash']),
    move: (t, p) => { if (t < .25 || t > 2.8) return; const s = sin(t * 11); p.plx = -50; p.prx = 50; p.ply = -44 - s * 30; p.pry = -44 + s * 30; p.bx += s * 4; p.hx += s * 6; p.hr += s * 6 }
  },
  catch: { base: 'crouch', len: 1.5, keys: [[0, { sq: .86, ly: .8, happy: 1, blush: 1 }], [.25, { ly: .8, happy: 1, blush: 1, wag: 24 }]], fx: [[.2, 'star'], [.5, 'heart']], move: (t, p) => { p.hy += sin(t * 16) * 2; p.ta += sin(t * 16) * 8 } },
  puzzled: { base: 'crouch', len: 1.3, keys: [[0, { ly: 1, gy: 1, pupil: .3 }], [.45, { hr: 15, ly: .6, gy: .7, pupil: .8 }], [.95, { hr: -13, ly: .5 }]] },
  bunnykick: { base: 'flop', len: 3, keys: [[0, {}], [2.6, { base: 'sit', happy: 1, blush: 1 }]], fx: [[.6, 'heart'], [1.3, 'star'], [2, 'heart']], move: (t, p) => { if (t > .4 && t < 2.5) { p.pry += sin(t * 22) * 12; p.ply -= sin(t * 22) * 12; p.hr += sin(t * 9) * 5 } } },
  tangled: { base: 'sit', len: 3.2, keys: [[0, { pupil: .2, mo: .4, ...both(-10) }], [.8, { cross: .6, pupil: .6, hr: -8 }], [2, { happy: 1, blush: 1, tongue: .5 }]], actor: 'wool', at: () => [0, 0], move: (t, p) => { p.hr += sin(t * 9) * 5; p.bx += sin(t * 9) * 4 } },
  peepbox: {
    base: 'sit', len: 7, keys: [[0, { sq: .9 }], [.5, { bh: 60, hy: -30, sq: .9, tl: .1 }], [1.6, { bh: 78, hy: -138, sq: .8, tl: .1, pupil: 1, gx: -.8, lx: -.5 }], [2.6, { bh: 60, hy: -30, sq: .9, tl: .1 }], [3.3, { y: -30, sq: 1.1, plx: -60, ply: -130, prx: 60, pry: -130, pads: 1, mo: .9, pupil: 1 }], [3.9, { plx: -52, ply: -96, prx: 52, pry: -96, happy: 1, blush: 1 }], [6.3, { happy: 1 }]],
    fx: [[3.4, 'star'], [3.5, 'star'], [4, 'heart']]
  },
  pounce: { base: 'crouch', len: 1.5, keys: [[0, { sq: .9 }], [.55, { base: 'reach', y: -46, sq: 1.1, plx: -62, ply: -172, prx: 62, pry: -172, pads: 1 }], [.95, { sq: .88 }], [1.2, {}]], move: (t, p) => { if (t < .55) { p.bx += sin(t * 34) * 5; p.ta += sin(t * 34) * 8 } } }
}
// What appears around a special cat showing off, if its coat asks for more than particles
const overhead = { at: t => [0, -232 + max(0, .6 - t) * 200 + max(0, t - 4.4) * 300] }
const SHOWS = {
  storm: { at: t => { const [x, y] = overhead.at(t); return [x, y - 62] }, stage: (layer, t) => layer.firstElementChild.setAttribute('transform', `translate(0 ${n(-34 + 34 * clamp((t - .7) * 2, 0, 1) + sin(t * 3) * 4)})`) }, // the bolts slide out and bob: nothing flashes
  arch: overhead,
  lights: { ...overhead, stage: (layer, t) => [...layer.children].forEach((e, i) => { e.setAttribute('transform', `translate(${n(sin(t * 1.1 + i * 2) * 20)} ${n(sin(t * 1.7 + i) * 8)})`); e.setAttribute('opacity', n((.34 + .14 * sin(t * 1.3 + i * 2)) * 10) / 10) }) },
  // round and round, passing behind the cat
  planets: { at: () => [0, -118], stage: (layer, t) => [...layer.children].forEach((e, i) => {
    const a = t * (1.9 - i * .12) + i * 1.7, x = cos(a) * (118 + i * 9), deep = sin(a), size = (1.5 + deep * .35) * clamp(min(t * 2, (4.9 - t) * 2), 0, 1)
    e.setAttribute('transform', `translate(${n(x)} ${n(deep * 34 - x * .28)})scale(${n(size * 100) / 100})`); e.setAttribute('visibility', deep < 0 && abs(x) < 74 ? 'hidden' : 'visible')
  }) }
}
const FACING = ['flapout', 'flapin', 'away', 'toward', 'drop'] // towards or away from you, not side-on
export const ACT_NAMES = Object.keys(ACTS)

// Springs: [stiffness, damping]. Ears and tail are loose, eyes are quick.
const SPRING = { open: [700, 50], happy: [500, 42], gx: [420, 36], gy: [420, 36], mo: [420, 34], tongue: [420, 34], el: [320, 15], er: [320, 15], lx: [130, 18], ly: [130, 18], plx: [260, 24], ply: [260, 24], prx: [260, 24], pry: [260, 24], ta: [60, 9], tc: [60, 9], hr: [130, 14], y: [240, 24], sq: [380, 22], legs: [300, 34], feet: [300, 34], wrap: [300, 34], pads: [300, 34], z: [90, 17] }
const LOOSE = [120, 17]

// ---- The drawing ----
const HEAD = 'M0-50C36-50 61-31 64-1C67 30 40 49 0 49C-40 49-67 30-64-1C-61-31-36-50 0-50Z'
const FLUFF = 'M0-50C36-50 58-34 63-8L76-2L67 9L75 22L60 24C48 42 26 49 0 49C-26 49-48 42-60 24L-75 22L-67 9L-76-2L-63-8C-58-34-36-50 0-50Z'
const EAR = 'M-25 8C-19-16-4-41 7-45C18-41 25-12 21 18Z'

const sparks = (fill, list) => `<g fill="${fill}">${list.map(([x, y, s]) => s < 1 ? `<circle cx="${x}" cy="${y}" r="${n(s * 4)}"/>` : `<path transform="translate(${x} ${y})scale(${s})" d="M0-6l1.6 4.4 4.4 1.6-4.4 1.6L0 6l-1.6-4.4L-6 0l4.4-1.6z"/>`).join('')}</g>`
// A glowing band: wide and soft at the edge, bright in the middle
const glow = (d, colours, w) => `<g fill="none" stroke-linecap="round">${colours.map(([k, wide, see]) => `<path d="${d}" stroke="${k}" stroke-width="${wide * w}" opacity="${see}"/>`).join('')}</g>`
const galaxy = (c, d, w) => glow(d, [['#7A4FD0', 38, .5], [c.a, 24, .6], [c.b, 12, .65], ['#fff', 4, .75]], w)
const lights = (c, list, w) => list.map(([d, k]) => glow(d, [[k, 20, .28], [k, 11, .5], ['#EFFFF8', 2.5, .7]], w)).join('')
const bolt = (c, place, d = 'M6-34L-22 6H-4L-10 36L22-8H4L14-34Z') => `<g transform="${place}"><path d="${d}" transform="translate(4 3)" fill="${c.b}"/><path d="${d}" fill="${c.a}"/></g>`
const FACE_ONLY = ['points', 'tuxedo', 'stars', 'bolt', 'glow', 'heart'] // not on the back of the head
const HEAD_MARKS = {
  bolt: c => bolt(c, '', 'M10-64L-58 4L-33 3L-50 50L6-14L-19-13L36-64Z'),
  galaxy: c => galaxy(c, 'M-62-16Q-30-50 58-44', .62) + sparks('#fff', [[-36, -34, 1.1], [14, -46, 1.3], [-8, -38, .5], [38, -36, .6], [-54, 4, .6], [56, -8, .7], [-58, 20, .5], [58, 22, .5], [28, -28, .45]]),
  aurora: c => lights(c, [['M-50-30Q-28-54-10-34T28-40T60-26', c.a], ['M-34-46Q-10-58 10-46T48-44', c.b]], .7) + sparks('#fff', [[-58, 6, .6], [57, 4, .6], [0, -22, .9]]),
  glow: c => `<g fill="none" stroke="${c.a}" stroke-width="4" stroke-linecap="round"><path d="M0-22V-46M0-34C-10-50-26-46-22-34C-20-28-8-28 0-34M0-34C10-50 26-46 22-34C20-28 8-28 0-34"/></g>` + sparks(c.b, [[-50, 2, .7], [-57, 14, .5], [50, 2, .7], [57, 14, .5]]),
  tabby: c => `<path d="M0-56v30M-16-54l4 22M16-54l-4 22M-72 2l20 4M-70 18l19 1M72 2l-20 4M70 18l-19 1" stroke="${c.marks}" stroke-width="7.5" stroke-linecap="round"/>`,
  spots: c => `<g fill="${c.marks}"><ellipse cx="-12" cy="-36" rx="6" ry="8"/><ellipse cx="12" cy="-36" rx="6" ry="8"/><circle cy="-22" r="4.5"/><circle cx="-56" cy="6" r="5"/><circle cx="-54" cy="20" r="4"/><circle cx="56" cy="6" r="5"/><circle cx="54" cy="20" r="4"/></g>`,
  patches: c => `<path d="M-4-60C-50-62-80-30-74 8c22 12 50 8 58-10 6-16 4-32 16-48z" fill="${c.a}"/><path d="M16-60c40 0 62 30 58 64-20 6-40-4-46-20-4-14-4-28-16-38z" fill="${c.b}"/>`,
  points: c => `<ellipse cy="18" rx="45" ry="33" fill="${c.marks}" opacity=".35"/><ellipse cy="22" rx="33" ry="27" fill="${c.marks}"/>`,
  rosettes: c => `<path d="M-9-52l3 15M9-52l-3 15" stroke="${c.marks}" stroke-width="5" stroke-linecap="round"/><g fill="${c.a}" stroke="${c.marks}" stroke-width="4" stroke-dasharray="11 4"><circle cx="-24" cy="-36" r="6"/><circle cx="24" cy="-36" r="6"/><circle cx="-55" cy="6" r="5"/><circle cx="55" cy="6" r="5"/><circle cx="-52" cy="23" r="4"/><circle cx="52" cy="23" r="4"/></g>`,
  stars: c => `<path d="M9-41A13 13 0 1 0 9-19A10 10 0 1 1 9-41Z" fill="${c.a}"/><g fill="${c.b}"><circle cx="-34" cy="-30" r="2.2"/><circle cx="30" cy="-34" r="2.6"/><circle cx="-52" cy="-8" r="2"/><circle cx="52" cy="-10" r="2"/><circle cx="-54" cy="20" r="2.4"/><circle cx="55" cy="18" r="2.4"/></g>`,
  heart: c => `<path d="M0-16C-24-32-11-46 0-35C11-46 24-32 0-16Z" fill="${c.a}"/>`,
  rainbow: c => `<g fill="none" stroke-width="5">${c.rings.map((k, i) => `<path d="M${-33 + i * 5}-32a${33 - i * 5} ${30 - i * 5} 0 0 1 ${66 - i * 10} 0" stroke="${k}"/>`).join('')}</g>`,
  scales: c => `<path d="${[[-20, -36], [0, -36], [20, -36], [-10, -25], [10, -25], [0, -14]].map(([x, y]) => `M${x - 9} ${y}a9 9 0 0 0 18 0`).join('')}" fill="none" stroke="${c.marks}" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>`,
  petals: c => `<g fill="${c.a}"><circle cx="-54" cy="2" r="4"/><circle cx="54" cy="2" r="4"/></g>`,
  tuxedo: c => `<path d="M0-38C3-8 8 8 22 19C48 30 38 62 0 62S-48 30-22 19C-8 8-3-8 0-38Z" fill="${c.pale}"/>`
}
// Drawn for a sitting body, and stretched with it
const BODY_MARKS = {
  bolt: c => bolt(c, 'translate(-46 -62)scale(.9)') + bolt(c, 'translate(50 -50)scale(-.65 .65)'),
  galaxy: c => galaxy(c, 'M-76-104Q-20-64 76-34', 1) + sparks('#fff', [[-44, -80, 1.2], [-52, -50, .7], [44, -48, 1.4], [30, -86, .8], [50, -72, .6], [-40, -26, 1], [-22, -94, .6], [52, -22, .6]]),
  aurora: c => lights(c, [['M-74-60Q-50-92-30-66T14-66T74-62', c.a], ['M-66-88Q-36-108-10-88T60-90', c.b], ['M-70-34Q-50-52-36-34M36-34Q52-52 72-34', c.a]], 1) + sparks('#fff', [[-50, -44, .7], [48, -78, .8]]),
  glow: c => `<g fill="none" stroke="${c.a}" stroke-width="4" stroke-linecap="round"><path d="M-50-30q-10-24 8-34 14-4 14 8-2 8-10 6M50-30q10-24-8-34-14-4-14 8 2 8 10 6"/></g>` + sparks(c.b, [[-38, -88, .8], [38, -88, .8], [-54, -66, .5], [54, -66, .5]]),
  tabby: c => `<path d="M-66-88l26 8M-70-64l26 6M-72-40l24 3M66-88l-26 8M70-64l-26 6M72-40l-24 3" stroke="${c.marks}" stroke-width="9" stroke-linecap="round"/>`,
  spots: c => `<g fill="${c.marks}"><circle cx="-40" cy="-78" r="6"/><circle cx="-50" cy="-54" r="7"/><circle cx="-38" cy="-34" r="5.5"/><circle cx="40" cy="-78" r="6"/><circle cx="50" cy="-54" r="7"/><circle cx="38" cy="-34" r="5.5"/></g>`,
  rosettes: c => `<g fill="${c.a}" stroke="${c.marks}" stroke-width="4.5" stroke-dasharray="13 5"><circle cx="-36" cy="-84" r="7"/><circle cx="-50" cy="-60" r="8"/><circle cx="-38" cy="-36" r="7"/><circle cx="36" cy="-84" r="7"/><circle cx="50" cy="-60" r="8"/><circle cx="38" cy="-36" r="7"/><circle cx="-58" cy="-30" r="5"/><circle cx="58" cy="-30" r="5"/></g>`,
  stars: c => `<g fill="${c.a}"><path d="M-42-74l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5z"/><path d="M44-60l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/><path d="M-46-36l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></g><g fill="${c.b}"><circle cx="-28" cy="-52" r="2.2"/><circle cx="34" cy="-84" r="2.2"/><circle cx="36" cy="-32" r="2.5"/><circle cx="-54" cy="-54" r="2"/></g>`,
  rainbow: c => `<g fill="none" stroke-width="7">${c.rings.map((k, i) => `<path d="M${-74 + i * 2} ${-88 + i * 7}q22 6 ${30 - i} ${20 - i}M${74 - i * 2} ${-88 + i * 7}q-22 6-${30 - i} ${20 - i}" stroke="${k}"/>`).join('')}</g>`,
  scales: c => `<path d="${[0, 1, 2, 3, 4, 5].flatMap(r => [0, 1, 2, 3, 4, 5, 6].map(i => `M${-74 + i * 21 + r % 2 * 10} ${-112 + r * 17}a10.5 10 0 0 0 21 0`)).join('')}" fill="none" stroke="${c.marks}" stroke-width="2.5" opacity=".6"/>`,
  petals: c => [[-42, -72], [44, -58], [-50, -36], [38, -88]].map(([x, y]) => blossom(x, y, .55, c.a, c.b)).join(''),
  patches: c => `<path d="M14-130c50 8 62 50 56 84-26 4-42-12-44-34-2-18-2-36-12-50z" fill="${c.a}"/><path d="M-74-66c22-2 34 10 32 30-2 16-16 26-34 24z" fill="${c.b}"/>`
}
const SIDE_MARKS = {
  bolt: c => bolt(c, 'translate(-20 -68)rotate(28)scale(.95)'),
  galaxy: c => galaxy(c, 'M-86-92Q-20-60 80-82', .85) + sparks('#fff', [[-52, -62, 1.2], [-20, -84, 1.4], [14, -62, 1], [-36, -90, .6], [34, -90, .7], [-4, -72, .6], [-62, -46, .6]]),
  aurora: c => lights(c, [['M-84-70Q-58-100-34-76T14-78T76-70', c.a], ['M-70-94Q-40-108-14-92T40-96', c.b]], .9) + sparks('#fff', [[-46, -56, .8], [6, -58, .6], [24, -88, .9]]),
  glow: c => `<g fill="none" stroke="${c.a}" stroke-width="4" stroke-linecap="round"><path d="M-66-60q-4-28 18-28 16 0 14 14-2 10-12 8M-20-94q18 2 18 18 0 12-12 10"/></g>` + sparks(c.b, [[-28, -58, .8], [14, -60, .6], [-8, -56, .5]]),
  tabby: c => `<path d="M-46-104l6 34M-22-106l5 32M4-104l4 30M28-106l2 28" stroke="${c.marks}" stroke-width="9" stroke-linecap="round"/>`,
  rainbow: c => `<g fill="none" stroke-width="6">${c.rings.map((k, i) => `<path d="M${-62 + i * 6}-106q14 30 ${-4} 60" stroke="${k}"/>`).join('')}</g>`,
  patches: c => `<path d="M-90-110h56q14 30-10 44-24 10-46 4z" fill="${c.b}"/><path d="M6-110h46q4 34-20 38-28 0-26-38z" fill="${c.a}"/>`,
  spots: c => `<g fill="${c.marks}"><circle cx="-54" cy="-78" r="7"/><circle cx="-30" cy="-88" r="6"/><circle cx="-24" cy="-66" r="6"/><circle cx="0" cy="-84" r="7"/><circle cx="18" cy="-66" r="5"/><circle cx="30" cy="-88" r="6"/></g>`,
  rosettes: c => `<g fill="${c.a}" stroke="${c.marks}" stroke-width="4" stroke-dasharray="13 5"><circle cx="-54" cy="-76" r="8"/><circle cx="-30" cy="-86" r="7"/><circle cx="-22" cy="-62" r="6"/><circle cx="0" cy="-82" r="8"/><circle cx="18" cy="-64" r="6"/><circle cx="30" cy="-86" r="7"/></g>`,
  heart: c => `<path d="M-22-62C-46-76-34-94-22-84C-10-94 2-76-22-62Z" fill="${c.a}"/>`,
  tuxedo: () => ''
}
// What a special cat is born with, on its head
const CROWN = {
  flowers: `<path d="M-40-38Q0-62 40-38" fill="none" stroke="#5FAE74" stroke-width="5" stroke-linecap="round"/>${[[-37, -38, '#FF9CC4'], [-19, -48, '#FFFFFF'], [0, -52, '#C9A6FF'], [19, -48, '#FFFFFF'], [37, -38, '#FF9CC4']].map(([x, y, k]) => blossom(x, y, .82, k, '#FFD25E')).join('')}`,
  sea: `<g transform="translate(35 -42)rotate(14)"><path d="M0-17l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#FF9F7A" stroke="#D9694A" stroke-width="2.5" stroke-linejoin="round"/><g fill="#FFE3D3"><circle r="2"/><circle cy="-8" r="1.5"/><circle cx="7" cy="-2" r="1.5"/><circle cx="-7" cy="-2" r="1.5"/></g></g><g fill="#FFF8F2" stroke="#D8C6D8" stroke-width="1.5"><circle cx="14" cy="-50" r="4.5"/><circle cx="3" cy="-52" r="3.5"/><circle cx="-6" cy="-52" r="3"/></g>`
}
const MANE = '<path d="M8-54C-30-62-58-36-62 6C-50-2-46-8-40-20C-40-8-44 2-48 8C-34 0-26-14-22-28C-14-34 0-40 8-54Z" fill="#FF9CC4"/><path d="M8-54C-20-58-42-42-50-14C-36-20-26-34-22-28C-14-34 0-40 8-54Z" fill="#C9A6FF"/><path d="M8-54C-10-54-28-46-36-32C-22-34-8-38 8-54Z" fill="#9FE0F0"/>'
const HORN = '<path d="M-9-44L6-104L15-45Q3-38-9-44Z" fill="#FFD25E" stroke="#C98E1E" stroke-width="2.5" stroke-linejoin="round"/><path d="M-5-58l18 4M-1-72l12 3M2-86l7 2" stroke="#C98E1E" stroke-width="3" stroke-linecap="round"/>'
const wingArt = ([a, b, line, spot] = ['#E9CBFF', '#FFD9EC', '#B184DE', '#FFF3B8']) => `<path d="M0 0C14-58 84-88 104-54C114-26 74-4 22-2C64 2 88 26 68 46C44 62 12 34 0 0Z" fill="${a}" stroke="${line}" stroke-width="3" stroke-linejoin="round"/><path d="M12-8C32-44 72-62 86-46C90-30 56-14 12-8ZM14 8C38 10 62 24 56 36C42 44 22 26 14 8Z" fill="${b}"/><g fill="${spot}"><circle cx="80" cy="-46" r="6"/><circle cx="52" cy="32" r="4.5"/></g>`

const FX = {
  flake: '<path d="M0-11V11M-9.5-5.5L9.5 5.5M-9.5 5.5L9.5-5.5" stroke="#8FC4F5" stroke-width="3" stroke-linecap="round"/>',
  comet: '<path d="M0 0L30-16" stroke="#FFE9A8" stroke-width="5" stroke-linecap="round"/><path d="M0-10l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#FFD25E"/>',
  bubble: '<circle r="10" fill="#BDEBFA" fill-opacity=".55" stroke="#5FB4DC" stroke-width="2"/><circle cx="-3.5" cy="-4" r="2.5" fill="#fff"/>',
  zap: '<path d="M4-15L-9 3H-1L-5 16L9-3H1L6-15Z" fill="#FFE02E" stroke="#E0A800" stroke-width="1.5" stroke-linejoin="round"/>',
  flutter: '<path d="M0 2C-4-12-18-10-14 0C-12 6-3 6 0 2C4-12 18-10 14 0C12 6 3 6 0 2Z" fill="#4FC3F7"/><path d="M0-4V6" stroke="#14284F" stroke-width="2.5" stroke-linecap="round"/>',
  petal: '<path d="M0-9C8-6 8 6 0 9C-8 6-8-6 0-9Z" fill="#FF9CC4"/>',
  dot: '<circle r="6" fill="#fff"/>',
  kiss: '<path d="M0 8C-22-8-10-22 0-11C10-22 22-8 0 8Z" fill="#F0537F"/>',
  burst: '<path d="M0-12l3.5 8.5 8.5 3.5-8.5 3.5L0 12l-3.5-8.5L-12 0l8.5-3.5z" fill="#FFD25E"/>',
  heart: '<path d="M0 8C-22-8-10-22 0-11C10-22 22-8 0 8Z" fill="#F0537F"/>',
  star: '<path d="M0-12l3.5 8.5 8.5 3.5-8.5 3.5L0 12l-3.5-8.5L-12 0l8.5-3.5z" fill="#FFD25E"/>',
  note: '<path d="M-3 7V-10l11-3V4" fill="none" stroke="#7C6BE0" stroke-width="3"/><g fill="#7C6BE0"><ellipse cx="-6" cy="7" rx="5" ry="4"/><ellipse cx="5" cy="4" rx="5" ry="4"/></g>',
  zed: '<path d="M-7-8H7L-7 8H7" fill="none" stroke="#6F7FC0" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
  splash: '<path d="M0-14C12 1 9 12 0 12S-12 1 0-14Z" fill="#8FDCF7" stroke="#4FB0D8" stroke-width="1.5"/>',
  sand: '<circle r="5" fill="#EFE3C6" stroke="#B99F6B" stroke-width="2"/>',
  whiff: '<path d="M-3 14q-7-7 0-14t0-14M8 12q-6-6 0-12t0-12" fill="none" stroke="#8FAF4E" stroke-width="4" stroke-linecap="round"/>',
  crumb: '<circle r="3.5" fill="#9A6440"/>',
  drop: '<path d="M0-7C6 1 5 6 0 6S-6 1 0-7Z" fill="#6CC3F0"/>'
}
// How each kind of particle flies: life, speed across, speed down, gravity, sway. The rest drift up.
const spread = v => (random() - .5) * v
const MOTION = {
  crumb: () => [.7, spread(90), -60, 320], drop: () => [.7, spread(90), -60, 320],
  splash: x => [1, Math.sign(x) * (20 + random() * 110), -210 - random() * 90, 420],
  sand: x => [1.2, Math.sign(x) * (30 + random() * 90), -190 - random() * 60, 320],
  zed: () => [2.6, 16 + spread(46), -26], kiss: () => [1.7, 70 + random() * 50, -60 - random() * 40],
  flake: () => [2.6, 0, 62, 0, 40], petal: () => [2.6, 0, 58, 0, 60], comet: () => [1.1, -130, 75], zap: () => [1, spread(30), 150], flutter: () => [2.4, spread(60), -62, 0, 90], bubble: () => [2.4, spread(40), -50, 0, 34],
  burst: () => [1.5, spread(620), -120 - random() * 260, 420]
}
const MOUSE = '<path d="M-16-8C-34-10-30-24-44-20" fill="none" stroke="#D99AA5" stroke-width="3.5" stroke-linecap="round"/><path d="M-18 0C-22-20 0-28 14-18C24-14 28-8 28-5C26 0 20 0 14 0Z" fill="#A9A3B8" stroke="#6F6882" stroke-width="2.5" stroke-linejoin="round"/><circle cx="8" cy="-21" r="8" fill="#F4B9C2" stroke="#6F6882" stroke-width="2.5"/><path d="M3-4Q9-9 10-16" fill="none" stroke="#E2456B" stroke-width="5"/><circle cx="18" cy="-11" r="2.2" fill="#1D1830"/><circle cx="28" cy="-6" r="2.5" fill="#EE7F8E"/>'
const fish = 'M-16 0Q-4-13 10 0L20-8V8L10 0Q-4 13-16 0Z'
const ACTOR = {
  storm: '<g><path d="M-44 20L-62 50H-50L-56 76L-32 40H-44L-36 20ZM52 20L34 50H46L40 76L64 40H52L60 20Z" fill="#FFE02E" stroke="#E0A800" stroke-width="2.5" stroke-linejoin="round"/></g><path d="M-92 26C-122 24-122-14-92-16C-88-46-50-54-32-34C-16-62 32-60 42-32C66-44 92-28 88-8C116-8 116 26 90 26Z" fill="#6A6291" stroke="#3B3558" stroke-width="3"/><path d="M-78-10C-74-28-54-34-42-22M-14-34C0-46 20-42 28-28" fill="none" stroke="#9A92C4" stroke-width="5" stroke-linecap="round"/>',
  planets: '<g><circle r="17" fill="#F5A962"/><path d="M-16-5Q0 1 16-5M-16 5Q0 11 15 6" stroke="#FFD9A8" stroke-width="3.5" fill="none"/><path d="M-15-4C-34 2-34 12-14 8C4 6 30-6 28-12C26-16 20-13 15-8" fill="none" stroke="#FFE9A8" stroke-width="4" stroke-linecap="round"/></g><g><circle r="13" fill="#6FB8F5"/><path d="M-8-8q8-3 9 3t-8 6zM3 3q7-1 7 3-4 6-8 4z" fill="#7BD88F"/></g><g><circle r="11" fill="#F08AD0"/><circle cx="-3" cy="-3" r="3" fill="#FFC4E8"/><circle cx="4" cy="4" r="2" fill="#C95FA8"/></g><g><circle r="8" fill="#FFF1BF"/><circle cx="2" cy="2" r="2" fill="#E0CC8A"/></g>',
  lights: ['#6FF0B0', '#8AD0F0', '#B98AF5'].map((k, i) => `<path d="M-150 ${50 + i * 4}Q-110 ${-30 - i * 22}-64 ${20 - i * 20}T30 ${4 - i * 20}T150 ${30 - i * 18}L150 ${-50 - i * 20}Q90 ${-20 - i * 20} 30 ${-70 - i * 18}T-64 ${-56 - i * 20}T-150 ${-20 - i * 18}Z" fill="${k}" opacity=".42"/>`).join(''),
  wool: '<path d="M-54-30Q0-4 54-34M-50-58Q0-30 48-62M-38-90Q4-62 40-84M-56-40Q-10-80 44-96M-62-176Q0-140 62-186M-40-190Q10-210 50-150" fill="none" stroke="#B48CF0" stroke-width="5" stroke-linecap="round"/>',
  arch: `<g fill="none" stroke-width="9">${['#FF7A8A', '#FFB35C', '#FFE36B', '#7BD88F', '#6FB8F5', '#B48CF0'].map((k, i) => `<path d="M${-122 + i * 9} 60a${122 - i * 9} ${122 - i * 9} 0 0 1 ${244 - i * 18} 0" stroke="${k}"/>`).join('')}</g><g fill="#fff"><circle cx="-100" cy="62" r="20"/><circle cx="-122" cy="68" r="14"/><circle cx="-78" cy="68" r="14"/><circle cx="100" cy="62" r="20"/><circle cx="122" cy="68" r="14"/><circle cx="78" cy="68" r="14"/></g>`,
  balls: ['#E2456B', '#5B7FE0', '#F2B33D'].map(k => `<g><circle r="13" fill="${k}"/><path d="M-9-6Q0 0 10-5M-10 3Q0 8 9 5M-3-12Q3 0-2 12" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2"/></g>`).join(''),
  dizzy: [0, 1, 2].map(() => '<path d="M0-9l2.5 6.5 6.5 2.5-6.5 2.5L0 9l-2.5-6.5L-9 0l6.5-2.5z" fill="#FFD25E"/>').join(''),
  dream: `<g fill="#fff" stroke="#C9C2E0" stroke-width="2.5"><circle cx="-34" cy="62" r="5"/><circle cx="-24" cy="46" r="8"/><path d="M-44 24C-70 20-66-14-42-14C-38-40 0-44 12-26C38-36 62-14 48 4C60 26 30 36 14 26C0 40-32 40-44 24Z"/></g><g transform="translate(0 0)"><path d="${fish}" fill="#5B9FE0"/><circle cx="-7" cy="-2" r="2" fill="#1D1830"/></g>`,
  butterfly: '<path d="M0 1V-9" stroke="#4B3A5E" stroke-width="3.5" stroke-linecap="round"/><path d="M0-9l-4-6M0-9l4-6" stroke="#4B3A5E" stroke-width="1.5"/><g data-wings><path d="M0-4C-6-20-23-18-20-7C-19-1-8 0 0-3C-12 0-16 11-8 12C-3 12-1 4 0-1Z" fill="#8C7BEA"/><path d="M0-4C6-20 23-18 20-7C19-1 8 0 0-3C12 0 16 11 8 12C3 12 1 4 0-1Z" fill="#8C7BEA"/><circle cx="-12" cy="-9" r="3" fill="#FFD25E"/><circle cx="12" cy="-9" r="3" fill="#FFD25E"/></g>',
  brush: '<g transform="rotate(68)"><rect x="-26" y="-9" width="52" height="15" rx="7" fill="#7C6BB0"/><rect x="24" y="-6" width="44" height="10" rx="5" fill="#9484C6"/><path d="M-20 6v9M-12 6v9M-4 6v9M4 6v9M12 6v9M20 6v9" stroke="#43386B" stroke-width="3" stroke-linecap="round"/></g>'
}
const FEATHER = '<path d="M0 0C-20 8-26 30-15 48C-2 40 8 20 0 0Z" fill="#E0559F"/><path d="M0 0C18 8 27 26 20 44C4 38-4 20 0 0Z" fill="#4FB0C6"/><path d="M0 0C-5 16-3 36 2 54C10 38 10 16 0 0Z" fill="#FFD25E"/><circle r="5" fill="#6B5B4B"/>'

let end = [0, 0, 0]
// wide: 1 for a tail seen from the side, 0 for one pointing straight towards or away from you
function tailPoints(p, wide = 1) {
  const parts = 10, pts = [], tip = p.roll * PI / 180, level = cos(tip) > .25 && p.roll < 180
  let x = p.tx, y = p.ty
  for (let i = 0; i <= parts; i++) {
    pts.push([x, level ? min(y, (-9 - p.y + 40 - x * sin(tip)) / cos(tip) - 40) : y]) // it lies along the floor, never through it
    const sway = p.sway * sin(p.beat - i * .45) * i / parts, a = (p.ta + p.tc * i / parts + sway) * PI / 180, step = 12.5 * p.tl
    x += (cos(a) * wide + sin(sway * PI / 90) * (1 - wide)) * step; y += sin(a) * step
  }
  return pts
}
function tailPath(pts, from = 0) {
  const [[x0, y0], [x1, y1]] = pts.slice(-2)
  end = [x1, y1, Math.atan2(y1 - y0, x1 - x0) * 180 / PI] // the very tip, for anything that sits there
  const q = pts.slice(from)
  let d = `M${n(q[0][0])} ${n(q[0][1])}`
  for (let i = 1; i < q.length - 1; i++) d += `Q${n(q[i][0])} ${n(q[i][1])} ${n((q[i][0] + q[i + 1][0]) / 2)} ${n((q[i][1] + q[i + 1][1]) / 2)}`
  return d + `L${n(q.at(-1)[0])} ${n(q.at(-1)[1])}`
}
const standingTail = (p, side) => tailPoints({ ...p, tx: -62 * side, ty: -80, ta: -158 - p.duck * 30, tc: 84 - p.duck * 76, tl: .95 }, side)
function leg(p, side) {
  const x = lerp(side < 0 ? p.plx : p.prx, side * 17, p.up), y = lerp(side < 0 ? p.ply : p.pry, 0, p.up) - 10
  const sx = lerp(p.bx + side * p.sw * .5, side * 17, p.up), sy = lerp(-p.bh * .55, -60, p.up), kx = (sx + x) / 2 + side * (y < sy ? 16 : 3), ky = (sy + y) / 2 + (y < sy ? 14 : 0)
  const q = (t, a, b, c) => n((1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c)
  // the outline starts part way down, so the top of the leg melts into the chest
  const t = .45, mx = kx + (x - kx) * t, my = ky + (y - ky) * t
  return { fur: `M${n(sx)} ${n(sy)}Q${n(kx)} ${n(ky)} ${n(x)} ${n(y)}`, line: `M${q(t, sx, kx, x)} ${q(t, sy, ky, y)}Q${n(mx)} ${n(my)} ${n(x)} ${n(y)}`, x, y }
}

// ---- On all fours, for walking, turning, jumping, climbing, scratching and eating ----
// p.up goes from 0 (sitting) to 1 (standing). p.yaw is which way a standing cat faces, in degrees:
// 0 is towards you, 90 to the right, -90 to the left and 180 away. It turns through every angle in between.
// The body is four curves, written as points, so sitting melts into standing and standing turns side-on.
const STAND = [0, -101, 23, -101, 41, -88, 41, -66, 41, -46, 24, -33, 0, -33, -24, -33, -41, -46, -41, -66, -41, -88, -23, -101, 0, -101]
const ASIDE = [-3, -100, 20, -100, 67, -109, 67, -72, 67, -40, 24, -35, 0, -35, -28, -34, -75, -25, -75, -64, -75, -104, -26, -102, -3, -100]
const melt = (a, b, k) => k <= 0 ? a : k >= 1 ? b : a.map((v, i) => v + (b[i] - v) * k)
const curves = q => { const v = q.map(n); return `M${v[0]} ${v[1]}C${v.slice(2, 8).join(' ')} ${v.slice(8, 14).join(' ')} ${v.slice(14, 20).join(' ')} ${v.slice(20).join(' ')}Z` }
// What is drawn on a sitting body, fitted to a standing one
const STANDING = { x: .68, y: .54, drop: -33 }
// stride counts steps, air is how far through a jump, grip is the scratching
function paws(p) {
  const at = (hipX, phase, fore) => {
    if (p.grip !== null && fore) { const s = sin(p.grip + phase * 6.3) * 17; return [100 + s * .9, -8 + s * .4] }
    if (p.air >= 0) { const k = p.air, reach = sin(min(1, k * 1.3) * PI); return fore ? [hipX + 14 + reach * 34, -8 - reach * 24 + (phase > .5 ? 7 : 0)] : [hipX - 8 - reach * 36, -4 - reach * 16 + (phase > .5 ? 7 : 0)] }
    const t = (p.stride + phase) % 1, go = p.going
    return t < .5 ? [hipX + (22 - 88 * t) * go, 0] : [hipX + (-22 + 88 * (t - .5)) * go, -sin((t - .5) * 2 * PI) * 17 * go]
  }
  return { hN: [-46, at(-46, 0)], fN: [36, at(36, .25, true)], hF: [-36, at(-34, .5)], fF: [46, at(48, .75, true)] }
}
function sideParts(p, o) {
  const a = p.yaw * PI / 180, s = abs(sin(a)), c = cos(a), face = p.yaw < 0 ? -1 : 1
  const bob = p.air >= 0 ? 0 : -abs(sin(p.stride * 2 * PI)) * 3 * p.going, trunk = `translate(0 ${n(bob + p.low)})`, pc = v => n(v * 100) / 100
  o.side.transform = `scale(${face} 1)`
  o.trunk = { transform: trunk }
  o.trunkC = o.trunkF = o.trunkE = { d: curves(melt(STAND, ASIDE, s)) }
  o.sideMarks = { transform: `scale(${pc(max(.05, s))} 1)` }
  o.sideDress = { transform: `${trunk}scale(${pc(max(.05, s))} 1)`, display: s < .1 ? 'none' : 'inline' }
  // the chest, or from behind the rump, is the round end of the body: it narrows away as the cat turns side-on
  const rx = 42 * abs(c), x = c > 0 ? lerp(41, 67, s) - rx : rx - lerp(41, 75, s), shown = rx > 4
  o.end = { display: shown ? 'inline' : 'none' }
  o.capeB = { display: shown ? 'inline' : 'none' }
  o.ahead = { display: shown ? 'inline' : 'none' }
  if (shown) {
    const fit = `translate(${n(x)} ${STANDING.drop})scale(${pc(face * STANDING.x * abs(c))} ${STANDING.y})`
    o.endC = { cx: n(x), rx: n(rx) }
    o.endIn = { transform: fit }; o.ahead.transform = o.capeB.transform = trunk + fit
    o.bibS = { visibility: c > 0 ? 'visible' : 'hidden' }
  }
  const legs = paws(p)
  for (const k in legs) {
    const back = k[0] === 'h', far = k[1] === 'F', wide = (far ? 1 : -1) * (back ? 19 : 17) * c
    const [h0, [f, lift]] = legs[k], depth = v => (v * c - 36 * abs(c)) * .16 // further away is higher up
    const x0 = h0 * s + wide, x = f * s + wide, y = lift + depth(f)
    const y0 = -60 + bob + p.low, yy = y - 9, kx = (x0 + x) / 2 + (back ? -9 : 5) * s, ky = (y0 + yy) / 2, t = .4
    const q = (a, b, c) => n((1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c)
    o['sl' + k] = { d: `M${q(x0, kx, x)} ${q(y0, ky, yy)}Q${n(kx + (x - kx) * t)} ${n(ky + (yy - ky) * t)} ${n(x)} ${n(yy)}` }
    o['sf' + k] = { d: `M${n(x0)} ${n(y0)}Q${n(kx)} ${n(ky)} ${n(x)} ${n(yy)}` }
    o['sp' + k] = { transform: `translate(${n(x + 5 * s)} ${n(yy)})` }
    o['st' + k] = { transform: `translate(${n(-7 * (1 - s))} 1)`, visibility: c < -.3 ? 'hidden' : 'visible' }
  }
  o.far = { opacity: n(s) }
  const tail = standingTail(p, s)
  o.tlS = o.tcS = o.trS = { d: tailPath(tail) }; o.ttS = { d: tailPath(tail, 7) }
  const flap = (.75 + .25 * sin(p.beat * (p.air >= 0 ? 11 : 3))) * (1 - p.tuck * .68) / (s + abs(c))
  o.wingSN = { transform: `${trunk}translate(${n(4 * s - 14 * c)} -88)scale(${pc(flap * (-1.1 * s - c))} 1.05)rotate(${n(28 * s)})` }
  o.wingSF = { transform: `${trunk}translate(${n(16 * s + 14 * c)} ${n(-88 - 4 * s)})scale(${pc(flap * (-.9 * s + c))} ${pc(1.05 - .1 * s)})rotate(${n(44 * s)})` }
}
// Which way the standing cat is seen, for what is drawn in front of what
const VIEWS = {
  front: ['tail', 'capeB', 'wF', 'wN', 'hF', 'fF', 'trunk', 'hN', 'fN', 'ahead', 'dress'],
  side: ['tail', 'capeB', 'wF', 'hF', 'fF', 'trunk', 'hN', 'fN', 'ahead', 'dress', 'wN'],
  back: ['fF', 'fN', 'hF', 'trunk', 'hN', 'ahead', 'dress', 'capeB', 'wF', 'wN', 'tail']
}
const viewOf = yaw => abs(yaw) > 101 ? 'back' : abs(yaw) > 35 ? 'side' : 'front'

// Every moving part: pose in, attributes out
function parts(p) {
  const o = {}, w = p.bw, h = p.bh, s = p.sw, b = p.bx
  o.all = { transform: `translate(${n(p.x)} ${n(p.y)})rotate(${n(p.roll)} 0 -40)scale(${n(1000 / p.sq) / 1000} ${n(p.sq * 1000) / 1000})` }
  const lean = p.roll > 180 ? 0 : p.roll // right over is a somersault, not lying down
  o.shadow = { rx: n(lerp(max(w, abs(lean) * 1.3) * 1.16, 50, p.up) * max(.3, 1 + min(0, p.y + abs(lean) * .6) / 160)), cx: n(p.x + lean * .75) }
  const u = p.up, body = curves(melt([b, -h, b + s * 1.1, -h, w * .98, -h * .56, w, -h * .25, w * 1.02, -3, w * .7, 0, 0, 0, -w * .7, 0, -w * 1.02, -3, -w, -h * .25, -w * .98, -h * .56, b - s * 1.1, -h, b, -h], STAND, u))
  o.clip = o.fill = o.edge = { d: body }
  o.marks = { transform: `${u ? `translate(0 ${n(STANDING.drop * u)})` : ''}scale(${n(lerp(w / 60, STANDING.x, u) * 100) / 100} ${n(lerp(h / 126, STANDING.y, u) * 100) / 100})` }
  o.bib = { cx: n(lerp(b * .6, 0, u)), cy: n(lerp(-h * .52, -68, u)), rx: n(lerp(s * .62 + 4, 18, u)), ry: n(lerp(h * .33, 22, u)), opacity: n(max(u, clamp((96 - w) / 10, 0, 1))) }
  const points = melt(tailPoints(p).flat(), u ? standingTail(p, 0).flat() : 0, u), pairs = points.flatMap((v, i) => i % 2 ? [] : [[v, points[i + 1]]])
  const tail = tailPath(pairs), tip = tailPath(pairs, 7), front = p.wrap > .5 && u < .5
  for (const k of ['B', 'F']) {
    const on = (k === 'F') === front
    o['tail' + k] = { visibility: on ? 'visible' : 'hidden' }
    if (on) { o['tl' + k] = o['tc' + k] = o['tr' + k] = { d: tail }; o['tt' + k] = { d: tip } }
  }
  const aside = u >= 1
  o.front = { display: aside ? 'none' : 'inline' }
  o.legsFront = { display: o.front.display }
  o.side = { display: aside ? 'inline' : 'none' }
  if (aside) { sideParts(p, o); o.shadow = { rx: p.tilt > 30 ? 0 : n(50 + 24 * abs(sin(p.yaw * PI / 180))), cx: 0 } }
  // turning its back: the face slides round the edge of the head and out of sight
  const away = clamp((abs(p.yaw) - 100) / 55, 0, 1), round = p.yaw < 0 ? -1 : 1
  const slide = away ? `translate(${n(round * away * 56)} 0)scale(${n((1 - away * .9) * 100) / 100} 1)` : 'scale(1 1)', gone = away > .9 ? 'none' : 'inline'
  o.mask = { display: gone, transform: slide }
  o.inner = { opacity: n(1 - away) }
  o.footL = { transform: `translate(${n(lerp(-w * .7, -19, u))} ${n(-9 - 11 * u)})scale(${n((1 - u * .22) * 100) / 100})`, opacity: n(max(p.feet, u)) }
  o.footR = { transform: `translate(${n(lerp(w * .7, 19, u))} ${n(-9 - 11 * u)})scale(${n((1 - u * .22) * 100) / 100})`, opacity: n(max(p.feet, u)) }
  for (const [k, side] of [['L', -1], ['R', 1]]) {
    const l = leg(p, side), up = clamp(-l.y / 50 - .4, 0, 1)
    o['leg' + k] = { opacity: n(max(p.legs, u)), visibility: max(p.legs, u) < .06 ? 'hidden' : 'visible' }
    o['ll' + k] = { d: l.line }; o['lf' + k] = { d: l.fur }
    o['paw' + k] = { transform: `translate(${n(l.x)} ${n(l.y)})scale(1 ${n((1 + up * .35) * 100) / 100})` }
    o['pad' + k] = { opacity: n(p.pads * up) }; o['toe' + k] = { opacity: n(1 - p.pads * up) }
  }
  o.fin = { transform: `translate(${n(end[0])} ${n(end[1])})rotate(${n(end[2])})` }
  const flap = (.78 + .22 * sin(p.beat * (p.y < -25 ? 11 : 1.6))) * (1 - p.tuck * .68)
  for (const [k, side] of [['L', -1], ['R', 1]]) o['wing' + k] = { transform: `translate(${n(b * (1 - u) + side * 14)} ${n(lerp(-h * .74, -88, u))})scale(${n(side * flap * (1 - p.wrap * .45) * 100) / 100} ${n((1 - p.wrap * .35) * 100) / 100})` }
  if (aside) o.neck = { transform: `translate(${n(p.hx * .82)} ${n(p.hy + 42)})rotate(${n(p.hr * .5)})`, opacity: n(clamp((-60 - p.hy) / 20, 0, 1)) }
  else o.neck = { transform: `translate(${n(p.hx * .75 + b * .25)} ${n(p.hy + 45)})rotate(${n(p.hr * .4)})`, opacity: n(clamp((-60 - p.hy) / 20, 0, 1)) }
  o.head = { transform: `translate(${n(p.hx)} ${n(p.hy)})rotate(${n(p.hr)})` }
  o.earL = { transform: `translate(${n(-38 - p.lx * 4)} ${n(-35 - p.ly * 3)})rotate(${n(-p.el)})scale(${n((1 + p.lx * .1) * 100) / -100} 1)` }
  o.earR = { transform: `translate(${n(38 - p.lx * 4)} ${n(-35 - p.ly * 3)})rotate(${n(p.er)})scale(${n((1 - p.lx * .1) * 100) / 100} 1)` }
  o.hmarks = { transform: `translate(${n(p.lx * 8)} ${n(p.ly * 6)})` }
  o.face = { display: gone, transform: `translate(${n(p.lx * 12 * (1 - away))} ${n(p.ly * 9)})${slide}` }
  const lid = clamp(p.open, 0, 1.1) * (1 - clamp(p.happy, 0, 1)), shut = lid < .13
  for (const [k, side] of [['L', -1], ['R', 1]]) {
    const wide = 1 - max(0, p.lx * side) * .14
    o['eye' + k] = { transform: `translate(${side * 27} ${n(4 + (1 - lid) * 4)})scale(${n(wide * 100) / 100} ${n(max(lid, .05) * 100) / 100})`, visibility: shut ? 'hidden' : 'visible' }
    o['pupil' + k] = { rx: n(5 + p.pupil * 6.5), cx: n(p.gx * 4 - side * p.cross * 8), cy: n(p.gy * 4 + p.cross * 4) }
    o['glint' + k] = { transform: `translate(${n(p.gx * 2 - side * p.cross * 5)} ${n(p.gy * 2)})` }
    const arc = n(9 - clamp(p.happy, 0, 1) * 23)
    o['shut' + k] = { d: `M${side * 27 - 14} ${n(7 + p.happy * 3)}q14 ${arc} 28 0`, visibility: shut ? 'visible' : 'hidden' }
  }
  const m = clamp(p.mo, 0, 1.8), t = clamp(p.tongue, 0, 1.3)
  o.open = { d: `M${n(-8 - m * 3)} 27Q0 ${n(30 - m * 2)} ${n(8 + m * 3)} 27C${n(10 + m * 4)} ${n(29 + m * 14)} 6 ${n(29 + m * 18)} 0 ${n(29 + m * 18)}S${n(-10 - m * 4)} ${n(29 + m * 14)} ${n(-8 - m * 3)} 27Z`, visibility: m < .08 ? 'hidden' : 'visible' }
  const deep = m * 9
  o.tongue = { d: `M-6 ${n(28 + deep)}h12v${n(3 + t * 9)}a6 6 0 0 1-12 0z`, visibility: t < .08 && m < .5 ? 'hidden' : 'visible' }
  o.blushes = { opacity: n(p.blush * .55) }
  return o
}

let made = 0
function markup(coat, wear, p, live) {
  const on = dressed(wear)
  const c = finish(coat), fancy = !!c.top, id = `cat${++made}`, o = parts(p)
  const at = (k, more = '') => `data-p="${k}"${Object.entries(o[k] ?? {}).map(([a, v]) => ` ${a}="${v}"`).join('')}${more}`
  const fill = k => fancy ? `url(#${id}${k})` : c.fur, blend = (k, from, to, box) => fancy ? `<linearGradient id="${id}${k}" gradientUnits="userSpaceOnUse" x1="0" x2="0" ${box}><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>` : ''
  const thick = c.plume ? 38 : c.fluffy ? 30 : 20, head = c.fluffy ? FLUFF : HEAD
  const ringLong = c.rings ? n(118 / c.rings.length) : 0, bare = !on.head // a hat goes in place of a crown, and a horn pokes through it
  const WING = c.wings ? wingArt(c.wings === true ? undefined : c.wings) : ''
  const wing = k => `<g ${at('wing' + k)}>${WING}</g>`
  const tail = k => `<g ${at('tail' + k)} fill="none" stroke-linecap="round" stroke-linejoin="round"><path ${at('tl' + k)} stroke="${c.line}" stroke-width="${thick + 5}"/><path ${at('tc' + k)} stroke="${c.tail}" stroke-width="${thick}"/>${c.pattern === 'tabby' ? `<path ${at('tr' + k)} stroke="${c.marks}" stroke-width="${thick}" stroke-linecap="butt" stroke-dasharray="8 15" stroke-dashoffset="-22"/>` : ''}${(c.rings ?? []).map((ring, i) => `<path ${at('tr' + k)} stroke="${ring}" stroke-width="${thick}" stroke-linecap="${i === c.rings.length - 1 ? 'round' : 'butt'}" stroke-dasharray="${ringLong} 999" stroke-dashoffset="${n(-6 - i * ringLong)}"/>`).join('')}${c.fin ? `<g ${at('fin')}><path d="M-4-3C10-8 20-30 42-28C38-14 34-8 26 0C34 8 38 14 42 28C20 30 10 8-4 3Z" fill="${c.fin}" stroke="${c.line}" stroke-width="2.5" stroke-linejoin="round"/><path d="M12-5L32-20M12 5L32 20" stroke="#fff" stroke-opacity=".7" stroke-width="2.5" stroke-linecap="round"/></g>` : ''}${c.tip !== c.tail ? `<path ${at('tt' + k)} stroke="${c.tip}" stroke-width="${thick}"/>` : ''}</g>`
  const foot = k => `<g ${at('foot' + k)}><ellipse rx="21" ry="12" fill="${c.paws}" stroke="${c.line}" stroke-width="2.5"/><path d="M-6 2v7M6 2v7" stroke="${c.line}" stroke-width="2.5" stroke-linecap="round"/></g>`
  const limb = k => `<g ${at('leg' + k)}><path ${at('ll' + k)} fill="none" stroke="${c.line}" stroke-width="31" stroke-linecap="round"/><path ${at('lf' + k)} fill="none" stroke="${on.sleeves ?? fill('g')}" stroke-width="26" stroke-linecap="round"/>
    <g ${at('paw' + k)}><ellipse rx="17" ry="12" fill="${c.paws}" stroke="${c.line}" stroke-width="2.5"/><path ${at('toe' + k)} d="M-5 3v6M5 3v6" stroke="${c.line}" stroke-width="2.5" stroke-linecap="round"/><g ${at('pad' + k)} fill="#F2949F"><ellipse cy="3" rx="7" ry="5"/><circle cx="-9" cy="-3" r="2.8"/><circle cx="-3" cy="-6.5" r="2.8"/><circle cx="3" cy="-6.5" r="2.8"/><circle cx="9" cy="-3" r="2.8"/></g></g></g>`
  const ear = k => `<g ${at('ear' + k)}><path d="${EAR}" fill="${k === 'L' && c.pattern === 'patches' ? c.a : k === 'R' && c.pattern === 'patches' ? c.b : c.ears}" stroke="${c.line}" stroke-width="2.5" stroke-linejoin="round"/><path d="${EAR}" transform="translate(1 2)scale(.58)" ${at('inner')} fill="#F4A9AE"/></g>`
  const eye = k => `<g ${at('eye' + k)}><ellipse rx="16" ry="18" fill="${c.lash === '#2B2440' ? c.line : '#15131F'}"/><ellipse rx="14" ry="16" fill="${k === 'R' ? c.eye2 : c.eye}"/><ellipse ${at('pupil' + k)} ry="13" fill="#1D1830"/><g ${at('glint' + k)} fill="#fff"><circle cx="-5" cy="-7" r="4.8"/><circle cx="5" cy="6" r="2.4"/></g>${c.lashes ? `<path d="${k === 'L' ? 'M-14-8l-9-6M-10-14l-6-9' : 'M14-8l9-6M10-14l6-9'}" stroke="${c.lash}" stroke-width="3.5" stroke-linecap="round"/>` : ''}</g><path ${at('shut' + k)} fill="none" stroke="${c.lash}" stroke-width="4.5" stroke-linecap="round"/>`
  // the far legs are in shade, but only once the cat is side-on
  const sideLimb = k => {
    const far = k[1] === 'F', sleeve = on.sleeves && k[0] === 'f' && on.sleeves, fur = (stroke, more = '') => `<path ${at('sf' + k)} fill="none" stroke="${stroke}" stroke-width="23" stroke-linecap="round"${more}/>`
    return `<g data-l="${k}"><path ${at('sl' + k)} fill="none" stroke="${c.line}" stroke-width="28" stroke-linecap="round"/>${fur(sleeve || fill('g'))}${far ? `<g ${at('far')}>${fur(sleeve ? mix(sleeve, '#5A5878', .25) : c.shade)}</g>` : ''}<g ${at('sp' + k)}><ellipse rx="16" ry="10" fill="${c.paws}"/>${far ? `<g ${at('far')}><ellipse rx="16" ry="10" fill="${mix(c.paws, c.shade, .5)}"/></g>` : ''}<ellipse rx="16" ry="10" fill="none" stroke="${c.line}" stroke-width="2.5"/><path ${at('st' + k)} d="M4 0v6M10-1v6" stroke="${c.line}" stroke-width="2.2" stroke-linecap="round"/></g></g>`
  }
  const layer = (name, inner) => inner ? `<g data-l="${name}">${inner}</g>` : ''
  const aside = () => `<g ${at('side')}>${layer('tail', `<g ${at('trunk')}>${tail('S')}</g>`)}${layer('capeB', on.back && `<g ${at('capeB')}>${on.back}</g>`)}${layer('wF', WING && `<g ${at('wingSF')}>${WING}</g>`)}${sideLimb('hF')}${sideLimb('fF')}${layer('trunk', `<g ${at('trunk')}><path ${at('trunkF')} fill="${fill('g')}"/>
      <g clip-path="url(#${id}s)"><g ${at('sideMarks')}>${SIDE_MARKS[c.pattern]?.(c) ?? `<g transform="translate(-4 -24)scale(1.2 .66)">${BODY_MARKS[c.pattern]?.(c) ?? ''}</g>`}<path d="M-80-44Q0-62 80-48V-20H-80Z" fill="${c.bib ? c.pale : c.shade}" opacity="${c.bib ? .9 : .3}"/>${on.paintSide ?? ''}</g>
      <g ${at('end')} clip-path="url(#${id}e)"><path d="M-120-120H120V-20H-120Z" fill="${fill('g')}"/><g ${at('endIn')}>${BODY_MARKS[c.pattern]?.(c) ?? ''}<path d="M62-130V4H-60C10 0 46-34 40-130z" fill="${c.shade}" opacity=".35"/>${c.bib ? `<ellipse ${at('bibS')} cy="-65" rx="26.5" ry="41" fill="${c.pale}"/>` : ''}${on.paint ?? ''}</g></g></g>
      <path ${at('trunkE')} fill="none" stroke="${c.line}" stroke-width="2.5"/></g>`)}${sideLimb('hN')}${sideLimb('fN')}${layer('ahead', on.front && `<g ${at('ahead')}>${on.front}</g>`)}${layer('dress', on.side && `<g ${at('sideDress')}>${on.side}</g>`)}${layer('wN', WING && `<g ${at('wingSN')}>${WING}</g>`)}</g>`
  return `<defs>${live ? `<clipPath id="${id}s"><path ${at('trunkC')}/></clipPath><clipPath id="${id}e"><ellipse ${at('endC')} cy="-67" ry="42"/></clipPath>` : ''}<clipPath id="${id}b"><path ${at('clip')}/></clipPath><clipPath id="${id}h"><path d="${head}"/></clipPath>${blend('f', c.top, c.fur, 'y1="-50" y2="40"')}${blend('g', c.fur, c.low, 'y1="-110" y2="-8"')}</defs>
    <ellipse ${at('shadow')} cy="0" ry="11" fill="#2B2440" opacity=".16"/>
    <g ${at('all')}>${live ? aside() : ''}<g ${at('front')}>${on.back ? `<g ${at('marks')}>${on.back}</g>` : ''}${c.wings ? wing('L') + wing('R') : ''}${tail('B')}
      <g clip-path="url(#${id}b)"><path ${at('fill')} fill="${fill('g')}"/><g ${at('marks')}>${BODY_MARKS[c.pattern]?.(c) ?? ''}<path d="M62-130V4H-60C10 0 46-34 40-130z" fill="${c.shade}" opacity=".35"/></g>${c.bib ? `<ellipse ${at('bib')} fill="${c.pale}"/>` : ''}${on.paint ? `<g ${at('marks')}>${on.paint}</g>` : ''}</g>
      <path ${at('edge')} fill="none" stroke="${c.line}" stroke-width="2.5"/>
      ${foot('L')}${foot('R')}<g data-p="legsBack">${limb('L')}${limb('R')}</g>${on.front ? `<g ${at('marks')}>${on.front}</g>` : ''}${tail('F')}</g>
      <g ${at('neck')}>${c.ruff ? `<path d="M-44-22Q-60-8-54 4L-42 4L-46 21L-29 19L-23 36L-9 28L0 42L9 28L23 36L29 19L46 21L42 4L54 4Q60-8 44-22Z" fill="${c.pale}" stroke="${c.line}" stroke-width="2.5" stroke-linejoin="round"/>` : ''}${on.neck ?? ''}</g>
      <g ${at('head')}>${ear('L')}${ear('R')}
        <g clip-path="url(#${id}h)"><path d="${head}" fill="${fill('f')}"/><path d="M70-50V60H-50C30 50 56 20 44-50z" fill="${c.shade}" opacity=".3"/><g ${at('hmarks')}>${FACE_ONLY.includes(c.pattern) ? `<g ${at('mask')}>${HEAD_MARKS[c.pattern](c)}</g>` : HEAD_MARKS[c.pattern]?.(c) ?? ''}</g></g>
        <path d="${head}" fill="none" stroke="${c.line}" stroke-width="2.5" stroke-linejoin="round"/>
        <g ${at('face')}>${c.bib && c.pattern !== 'tuxedo' ? `<path d="M0 17C12 10 27 17 26 29C25 40 10 43 0 40C-10 43-25 40-26 29C-27 17-12 10 0 17Z" fill="${c.pale}"/>` : ''}
          <g ${at('blushes')} fill="#F4788C"><ellipse cx="-46" cy="23" rx="9" ry="5.5"/><ellipse cx="46" cy="23" rx="9" ry="5.5"/></g>
          <path d="M-38 24l-38-7M-38 30l-37 3M38 24l38-7M38 30l37 3" stroke="${c.whisker}" stroke-width="2" stroke-linecap="round"/>
          ${on.under ?? ''}${eye('L')}${eye('R')}<path ${at('open')} fill="#8E2F47"/><path ${at('tongue')} fill="#F58A9B"/>
          <path d="M0 21v4.5q-7 8-13 1M0 25.5q7 8 13 1" fill="none" stroke="${c.mouth}" stroke-width="3" stroke-linecap="round"/>
          <path d="M-7 15Q0 12 7 15Q6 21 0 23Q-6 21-7 15Z" fill="#EE7F8E"/>${on.face ?? ''}</g>
        ${c.horn ? MANE : ''}${bare ? CROWN[c.crown] ?? '' : on.head}${c.horn ? HORN : ''}${on.over ?? ''}</g>
      <g ${at('legsFront')}></g></g>`
}
const still = (base, more) => ({ ...POSES[base], sway: 0, beat: 0, up: 0, yaw: 0, stride: 0, going: 0, air: -1, grip: null, low: 0, tilt: 0, tuck: 0, duck: 0, ...more })
const coatOf = look => typeof look === 'string' ? COATS[look] : look

// A still picture, for cards and headings
export const MOODS = { awake: ['sit'], face: ['sit', { tl: .3 }], happy: ['sit', { happy: 1, blush: 1 }], asleep: ['curl'], loaf: ['loaf'] }
// wear: a list of ids from OUTFITS, or a single one
export const catPicture = (look, mood = 'awake', wear = 'none') =>
  `<svg viewBox="${mood === 'awake' && dressed(wear).head ? '-130 -276 260 290' : mood === 'asleep' ? '-124 -140 248 164' : mood === 'face' ? '-82 -240 164 142' : '-120 -240 240 254'}" aria-hidden="true">${markup(coatOf(look), wear, still(...MOODS[mood]))}</svg>`

// A small cat that does nothing by itself: pose({ ... }) puts it in a pose, side-on or facing you. For the bar in a round.
export function puppet(host, look, wear) {
  const p = still('sit')
  host.innerHTML = markup(coatOf(look), wear, p, true)
  const nodes = {}, cache = {}
  for (const e of host.querySelectorAll('[data-p]')) (nodes[e.dataset.p] ??= []).push(e)
  return (base, more) => {
    const o = parts(Object.assign(p, still(base, more)))
    for (const k in o) for (const a in o[k]) if (nodes[k] && cache[k + a] !== o[k][a]) { cache[k + a] = o[k][a]; for (const e of nodes[k]) e.setAttribute(a, o[k][a]) }
  }
}

// ---- A living cat ----
// svg: an empty <svg> with its viewBox set. It stops by itself when the svg leaves the page.
// Options: look, wear (a list of ids from OUTFITS), rest ('sit', 'loaf', 'curl' or 'peek'), at: { x, y, scale }, onact(name),
// places: { name: { x, y, scale, rest, act, quiet } } it may wander between (but not to a quiet one), and place: where it starts,
// only: the one list of things it does by itself, wait: seconds before the first, light: fewer frames, for many cats at once,
// shy (only small, quiet moves) and dozy (purrs in its sleep instead of waking when tapped)
export function liveCat(svg, options) {
  const cfg = { look: 'ginger', wear: 'none', rest: 'sit', at: { x: 0, y: 0, scale: 1 }, only: null, wait: 3, light: false, shy: false, dozy: false, onact() {}, ...options }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const ID = `flap${made}`
  svg.innerHTML = `<defs><clipPath id="${ID}h"><path d="${FLAP.clip}" transform="translate(${FLAP.x} ${FLAP.y})"/></clipPath><clipPath id="${ID}g"><path d="${GLASS}"/></clipPath>${Object.entries(INSIDE).map(([k, d]) => `<clipPath id="${ID}${k}"><path d="${d}"/></clipPath>`).join('')}</defs><g data-hole visibility="hidden" transform="translate(${FLAP.x} ${FLAP.y})">${FLAP.frame}${FLAP.hole}</g><g data-flap visibility="hidden" transform="translate(${FLAP.x} ${FLAP.y})"><g data-door>${FLAP.door}</g></g><g data-room><g data-behind></g><g data-mouse visibility="hidden"><rect x="-50" y="-44" width="96" height="58" fill="transparent"/>${MOUSE}</g><g data-in><g data-cat transform="translate(${cfg.at.x} ${cfg.at.y})scale(${cfg.at.scale})"><g data-body></g><g data-toy visibility="hidden"><path data-string fill="none" stroke="#6B5B4B" stroke-width="2.5"/><g data-feather>${FEATHER}</g></g><g data-actor visibility="hidden"></g><g data-fx></g></g></g><g data-before></g></g>`
  const area = svg.parentNode // touches anywhere near the cat are noticed
  const $ = s => svg.querySelector(s), body = $('[data-body]'), fxLayer = $('[data-fx]'), holder = $('[data-cat]'), actorLayer = $('[data-actor]')
  const pos = still(cfg.rest), vel = {}, KEYS = Object.keys(SIT)
  let nodes, layers, last, cache, act = null, time = 0, next = cfg.wait, blinkAt = 2, purr = 0, petting = 0, stroked = 0, heartIn = 0
  let queue = [], here = { turn: 0, ...cfg.at }, place = cfg.place ?? null, trip = null, wander = 16, moved = '', leant = '', near = false
  // Now and then a mouse runs along the skirting board
  let mouse = null, mouseIn = cfg.places ? 50 + random() * 70 : Infinity
  const mouseLayer = $('[data-mouse]')
  const sendMouse = () => { if (calm || mouse) return; mouse = { x: 268, way: 1, t: 0, hop: 0, fast: 1 }; mouseLayer.setAttribute('visibility', 'visible') }
  function scurry(dt) {
    if (!mouse) { if ((mouseIn -= dt) < 0) sendMouse(); return }
    mouse.t += dt; mouse.hop = max(0, mouse.hop - dt)
    const still = mouse.t % 1.5 > 1.05 && !mouse.hop && mouse.fast === 1 // stops to sniff
    if (!still) mouse.x += mouse.way * 105 * mouse.fast * dt
    if (mouse.x > 500) { mouse = null; mouseIn = 60 + random() * 90; return mouseLayer.setAttribute('visibility', 'hidden') }
    mouseLayer.setAttribute('transform', `translate(${n(mouse.x)} ${n(446 - sin(mouse.hop / .5 * PI) * 34 - (still ? 0 : abs(sin(mouse.t * 18)) * 3))})`)
    mouseLayer.setAttribute('opacity', n(clamp(min(mouse.x - 264, 504 - mouse.x) / 14, 0, 1)))
  }
  // The cat flap: swing is how far open it hangs, in radians, and it settles by itself when let go
  const flap = { on: false, swing: 0, speed: 0, push: null, view: '' }
  const roomLayer = $('[data-room]'), flapLayer = $('[data-flap]'), holeLayer = $('[data-hole]'), doorLayer = $('[data-door]')
  function swingFlap(dt) {
    if (!flap.on) return
    if (flap.push !== null) { const was = flap.swing; flap.swing += (flap.push - flap.swing) * min(1, dt * 13); flap.speed = (flap.swing - was) / max(dt, .001) }
    else { flap.speed += (-62 * flap.swing - 3.6 * flap.speed) * dt; flap.swing += flap.speed * dt }
    doorLayer.setAttribute('transform', `scale(${n((1 + sin(flap.swing) * .1) * 100) / 100} ${n(max(.06, cos(flap.swing)) * 100) / 100})`)
    if (flap.push === null && !trip?.step.by?.startsWith('flap') && abs(flap.swing) < .03 && abs(flap.speed) < .1) setFlap(false)
  }
  function setFlap(on) { flap.on = on; for (const l of [flapLayer, holeLayer]) l.setAttribute('visibility', on ? 'visible' : 'hidden') }
  // What the cat is seen through: the hole in the door, the glass, or nothing. Once through, the flap hangs in front of it.
  function seeThrough(view) {
    if (view === flap.view) return
    flap.view = view
    view ? roomLayer.setAttribute('clip-path', `url(#${ID}${view})`) : roomLayer.removeAttribute('clip-path')
    view ? svg.append(flapLayer) : roomLayer.before(flapLayer)
  }
  let facing = 0, landed = 0, inside = ''
  let game = null, look = null, toy = null, bat = null, frame = 0, before = 0, odd = made % 2 > 0, // cats side by side draw on different frames
     bits = []

  function dress() {
    body.innerHTML = markup(coatOf(cfg.look), cfg.wear, pos, true)
    nodes = {}; cache = {}; last = { L: false, R: false, view: '', behind: false }
    layers = Object.fromEntries([...body.querySelectorAll('[data-l]')].map(e => [e.dataset.l, e]))
    body.querySelectorAll('[data-p]').forEach(e => (nodes[e.dataset.p] ??= []).push(e))
    draw()
  }
  function draw() {
    const o = parts(pos)
    for (const k in o) {
      if (!nodes[k]) continue
      const was = cache[k] ??= {}
      for (const a in o[k]) if (was[a] !== o[k][a]) { was[a] = o[k][a]; for (const e of nodes[k]) e.setAttribute(a, was[a]) }
    }
    if (pos.up >= 1) {
      const view = viewOf(pos.yaw), behind = view === 'back'
      if (view !== last.view) { last.view = view; for (const k of VIEWS[view]) if (layers[k]) nodes.side[0].append(layers[k]) }
      if (behind !== last.behind) { last.behind = behind; (behind ? nodes.side[0] : nodes.legsFront[0]).before(nodes.neck[0], nodes.head[0]) }
    }
    // a lifted paw passes in front of the face
    for (const [k, y] of [['L', pos.ply], ['R', pos.pry]]) { const up = y < -62; if (up !== last[k]) { last[k] = up; nodes[up ? 'legsFront' : 'legsBack'][0].append(nodes['leg' + k][0]) } }
  }
  function puff(kind, x, y) {
    if (calm || bits.length > 21) return
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'g')
    el.innerHTML = kind === 'dot' ? FX.dot.replace('#fff', pick(ACTOR.arch.match(/#[0-9A-F]{6}/g))) : FX[kind]; fxLayer.append(el)
    const [life, vx, vy, g = 0, drift = 0] = MOTION[kind]?.(x) ?? [1.5, 0, -52]
    bits.push({ el, x, y, t: 0, life, vx: vx + (MOTION[kind] ? 0 : (random() - .5) * 46), vy, g, drift, size: .8 + random() * .5 })
  }
  // Where the top of the head is now, allowing for a rolled over cat
  const crown = (dx = 0, dy = -48) => { const a = pos.roll * PI / 180, x = pos.hx + dx, y = pos.hy + dy + 40; return [pos.x + x * cos(a) - y * sin(a), pos.y - 40 + x * sin(a) + y * cos(a)] }

  function aim(t) {
    const want = { ...POSES[cfg.rest] }
    const way = trip ?? game?.run, heading = sin((pos.yaw + clamp(facing - pos.yaw, -35, 35)) * PI / 180) // the head leads the turn
    if (way) {
      const { by } = way.step, flapping = by?.startsWith('flap')
      Object.assign(want, POSES.side, { lx: heading * .85, gx: heading * .6, hx: heading * 62, hr: by === 'climb' ? way.dir * 62 : -here.turn * .7, hy: -124 + pos.low * .8 + sin(pos.stride * 4 * PI) * 2.5 * pos.going })
      if (FACING.includes(by)) want.hx += sin(pos.stride * 2 * PI) * 3 * pos.going
      if (flapping) want.wag = 5
      if (by === 'flapout' && way.t > .2 && way.t < .5) Object.assign(want, { hy: -92, el: -24, er: -24 }) // head down, and push
      if (way.ready > 0) Object.assign(want, { ly: -.8, gy: -.9, pupil: 1, el: -6, er: -6 })
    } else if (toy) {
      Object.assign(want, POSES[toy.y < -150 ? 'reach' : 'crouch'])
      want.lx = want.gx = clamp((toy.x - want.hx) / 90, -1, 1); want.ly = want.gy = clamp((toy.y + 20 - want.hy) / 80, -1, 1)
      want.hr = want.lx * 7; want.bx = want.lx * 10; want.hx = want.lx * 14
      if (bat && !act) {
        const left = bat.side < 0, reach = bat.t < .2 ? 1 : 0, sx = want.bx + bat.side * 20, sy = -want.bh * .55
        const dx = toy.x - sx, dy = toy.y + 28 - sy, d = Math.hypot(dx, dy) || 1, r = min(d, 92)
        if (reach) { want[left ? 'plx' : 'prx'] = sx + dx / d * r; want[left ? 'ply' : 'pry'] = min(0, sy + dy / d * r + 10); want.pads = 1 }
      }
    } else if (game) {
      const at = game.look ?? game // what there is to watch
      if (!game.home) Object.assign(want, POSES[at.y < 400 ? 'sit' : 'crouch'])
      want.lx = want.gx = clamp((at.x - here.x) / 120, -1, 1); want.ly = want.gy = clamp((at.y - here.y + 150 * here.scale) / 130, -1, 1); want.pupil = 1; want.wag = 20
      if (inside === 'pool') want.happy = game.wait > 1 ? 1 : 0
    } else if (mouse && cfg.rest !== 'curl') {
      want.lx = want.gx = clamp((mouse.x - here.x) / 110, -1, 1); want.ly = want.gy = .4; want.pupil = 1; want.el = want.er = -8; want.ta -= 20; want.wag = 16
    } else if (look && cfg.rest !== 'curl') { want.lx = look.x * .75; want.ly = look.y * .7; want.gx = look.x; want.gy = look.y; want.pupil = .75 }
    if (act && !waiting()) {
      let key = {}
      for (const [at, k] of act.keys) if (act.t >= at) key = k
      const { base, ...rest } = key
      Object.assign(want, POSES[base ?? act.base ?? (cfg.rest === 'curl' ? 'sit' : cfg.rest)])
      for (const k in rest) k[0] === '+' ? want[k.slice(1)] += rest[k] : want[k] = rest[k]
      if (act.watch?.(act.t) && act.spot) { want.lx = want.gx = clamp((act.spot[0] - want.hx) / 90, -1, 1); want.ly = want.gy = clamp((act.spot[1] - want.hy) / 90, -1, 1) }
      if (toy && act.name === 'pounce') want.lx = want.gx = clamp(toy.x / 90, -1, 1)
      act.move?.(act.t, want)
      if (act.t < act.side) { for (const k of ['hx', 'hr', 'lx', 'gx']) want[k] *= heading; want.hy = lerp(-124, want.hy, abs(heading)) }
    } else if (petting > 0) {
      want.happy = cfg.rest === 'curl' ? .6 : 1; want.open = 0; want.blush = 1; want.gx = want.gy = 0
      if (look) { want.hx += look.x * 13; want.hr += look.x * 11; want.hy -= cfg.rest === 'sit' ? 5 : 2; want.lx = look.x * .5; want.ly = look.y * .3 }
      want.el += 12; want.er += 12
    }
    // getting up, or not yet sitting down: the head stays with the body
    if (!way && !(act?.t < act?.side) && pos.up > 0) { want.hy = lerp(want.hy, -124, pos.up); want.hx = lerp(want.hx, heading * 62, pos.up); want.lx = lerp(want.lx, heading * .85, pos.up); want.hr *= 1 - pos.up }
    if (inside === 'cardboard') want.tl = .1 // tail in
    if (inside === 'tunnel') { want.hy += 24 * pos.duck; want.el -= 16 * pos.duck; want.er -= 16 * pos.duck }
    const slow = cfg.rest === 'curl' && !act, breath = sin(t * (slow ? 1.7 : 2.6)) * (slow ? 2.4 : 1.5)
    want.bh += breath; want.hy -= breath * (slow ? .4 : 1)
    return want
  }
  function step(dt) {
    time += dt
    if (!act && pos.roll > 180) pos.roll -= 360
    pos.air = -1; pos.grip = act?.grip?.(act.t) ?? null
    let low = 0, turn = 0, going = 0
    turnTo(dt)
    if (landed > 0) { landed -= dt; low = 15 }
    if (trip && (faced() || trip.step.by === 'drop' && trip.t > 0)) {
      const { from, step: to } = trip
      if (trip.ready > 0) { trip.ready -= dt; low = 16; pos.beat += dt * 9 } // gathers itself to jump
      else {
        trip.t = min(1, trip.t + dt / trip.time)
        const k = to.by === 'drop' ? trip.t ** 2 : trip.ease ? trip.ease(trip.t) : trip.t, x = here.x, y = here.y, at = a => from[a] + (to[a] - from[a]) * k
        if (to.by?.startsWith('flap')) through(to, from, k)
        else { here.x = at('x'); here.scale = at('scale'); if (to.by === 'drop') goIn(game?.id) }
        if (!to.by?.startsWith('flap')) here.y = at('y') - (to.by === 'leap' ? 4 * k * (1 - k) * trip.high : 0)
        if (to.by === 'leap') { pos.air = k; turn = clamp(Math.atan2(here.y - y, abs(here.x - x) + 1) * 180 / PI, -50, 40) * trip.dir }
        else if (to.by === 'drop') pos.up = 1 - k
        else if (!to.by?.startsWith('flap')) { going = 1; pos.stride += Math.hypot(here.x - x, here.y - y) / (88 * here.scale); if (to.by === 'climb') turn = -90 * trip.dir }
        if (trip.t === 1) { if (to.by === 'leap' || to.by === 'drop') landed = .13; arrive() }
      }
    } else if (trip) { /* turning to go */
    } else if (cfg.places && !toy && !game && !act && petting <= 0 && !down && (wander -= dt) < 0) {
      const names = Object.keys(cfg.places).filter(k => k !== place && !cfg.places[k].quiet)
      if (names.length) go(pick(names))
    }
    if (game && drive(dt)) going = 1
    const soon = min(1, dt * 14), squeezing = trip?.step.by?.startsWith('flap') || inside && inside !== 'pool' ? 1 : 0
    pos.tuck += (squeezing - pos.tuck) * min(1, dt * 7) // wings fold to fit
    pos.low += (low - pos.low) * soon; pos.going += (going - pos.going) * soon
    here.turn += ((trip || game?.run ? turn : act?.t < act?.side - .4 ? act.turn ?? 0 : 0) - here.turn) * min(1, dt * 10); pos.tilt = abs(here.turn)
    if (trip || game?.run) { /* busy */ } else if (act) {
      const was = act.t; if (!waiting()) act.t += dt
      for (const [at, kind] of act.fx ?? []) if (was <= at && act.t > at) { if (kind === 'splash') { for (const side of [-1, 1]) { puff(kind, side * (44 + random() * 30), -44); puff(kind, side * (50 + random() * 40), -40) } continue }
        if (kind === 'sand') { for (const side of [-1, 1]) puff(kind, side * (46 + random() * 18), -16); continue }
        if (kind === 'magic') {
          const m = coatOf(cfg.look).magic ?? 'star', above = MOTION[m] && !['bubble', 'flutter'].includes(m)
          puff(m, spread(260) + (m === 'comet' ? 70 : 0), above ? -290 + spread(50) : -40 - random() * 190); continue
        }
        if (act.name === 'scratch') { puff(kind, 54 + random() * 10, -120); continue }
        if (kind === 'kiss') { puff(kind, 66, -140); continue }
        if (kind === 'burst') { puff(kind, pos.hx, pos.hy + 26); continue }
        if (kind === 'whiff') { puff(kind, 74 + random() * 20, -40); continue }
        const low = kind === 'crumb' || kind === 'drop'; puff(kind, ...crown(low ? (random() - .5) * 40 : (random() - .5) * 90, low ? 34 : -50)) }
      if (act.t >= act.len) { const { after } = act; act = null; actorLayer.setAttribute('visibility', 'hidden'); next = 2 + random() * 3; if (queue.length) play([...queue], true); else if (after && place !== after) go(after) }
    } else if (toy) {
      if (bat) { bat.t += dt; if (bat.t > .5) bat = null }
      else if ((next -= dt) < 0) { next = .25 + random() * .6; if (toy.y < -120 && random() < .22) play('pounce'); else bat = { t: 0, side: toy.x < pos.hx ? -1 : 1 } }
    } else if (game) { /* drive decides what it does */
    } else if (petting <= 0 && (next -= dt) < 0) {
      next = 3 + random() * 4
      if (coatOf(cfg.look).twinkle) { puff('star', ...crown(-60, -30)); puff('star', ...crown(64, 40)) }
      if (cfg.only) play(pick(cfg.only), true)
      else if (cfg.rest === 'curl') random() < .3 ? play('dream', true) : puff('zed', ...crown(-20, -46))
      else if (cfg.shy) play(pick(['glance', 'tilt', 'slowBlink', 'twitch']), true)
      else if (cfg.rest === 'sit') play(random() < .3 ? 'twitch' : random() < .25 ? pick(['sneeze', 'peekaboo', 'dance', 'butterfly', 'nuzzle', 'somersault', 'kiss', 'juggle', 'hiccup', 'magic', 'magic'].slice(0, coatOf(cfg.look).magic ? 11 : 9)) : pick(coatOf(cfg.look).habits ?? ['glance', 'tilt', 'slowBlink', 'wash']), true)
      else play(pick(['glance', 'tilt', 'slowBlink', 'twitch', 'yawn']), true)
    }
    if (petting > 0) {
      petting -= dt
      if ((heartIn -= dt) < 0) { heartIn = .7; puff('heart', ...crown((random() - .5) * 100)) }
    }
    if (act?.actor) {
      act.spot = act.at(act.t, [pos.hx + pos.lx * 12, pos.hy + pos.ly * 9 + 14])
      actorLayer.setAttribute('transform', `translate(${n(act.spot[0])} ${n(act.spot[1])})`)
      actorLayer.setAttribute('visibility', 'visible')
      act.stage?.(actorLayer, act.t)
      actorLayer.querySelector('[data-wings]')?.setAttribute('transform', `scale(${n(abs(cos(act.t * (act.t > 3 && act.t < 5.3 ? 3 : 15))) * 70 + 30) / 100} 1)`)
    }
    const want = aim(time)
    if (calm) Object.assign(pos, want)
    else for (const k of KEYS) {
      const [s, d] = SPRING[k] ?? LOOSE
      // small steps keep the springs steady when a slow device drops frames
      const count = dt > .02 ? 3 : 2, h = dt / count
      let v = vel[k] ?? 0, x = pos[k]
      for (let i = 0; i < count; i++) { v += ((want[k] - x) * s - v * d) * h; x += v * h }
      vel[k] = v; pos[k] = x
    }
    pos.sway = calm ? 0 : pos.wag * (toy ? 1.6 : 1); pos.beat = time * (toy ? 6 : 2.1)
    const real = { open: pos.open, hx: pos.hx }
    if ((blinkAt -= dt) < 0) blinkAt = 2.5 + random() * 3.5
    if (blinkAt < .14 && !calm) pos.open = 0
    purr += ((petting > 0 || act?.purr ? 1 : 0) - purr) * min(1, dt * 5)
    if (!calm) pos.hx += sin(time * 75) * purr * .8
    draw(); Object.assign(pos, real); stand(); swingFlap(dt); if (game) showToy(dt); else scurry(dt)
    for (const b of bits) { b.t += dt; b.vy += b.g * dt; b.x += (b.vx + b.drift * sin(b.t * 4 + b.size * 9)) * dt; b.y += b.vy * dt; const k = b.t / b.life; b.el.setAttribute('transform', `translate(${n(b.x)} ${n(b.y)})scale(${n(b.size * min(1, k * 6) * 100) / 100})`); b.el.setAttribute('opacity', n(min(1, (1 - k) * 3))); if (k >= 1) b.el.remove() }
    bits = bits.filter(b => b.t < b.life)
    if (toy) {
      if (!toy.held) { toy.x = sin(time * 1.3) * 95; toy.y = -130 + sin(time * 2.1) * 75 }
      $('[data-string]').setAttribute('d', `M${n(toy.x * .5 + 90)} -330Q${n(toy.x * .7 + 60)} ${n(toy.y - 60)} ${n(toy.x)} ${n(toy.y)}`)
      $('[data-feather]').setAttribute('transform', `translate(${n(toy.x)} ${n(toy.y)})rotate(${n(sin(time * 5) * 14)})`)
    }
  }
  // Which way to face: facing is where the cat is turning to, and pos.yaw is how far it has got.
  // It stands up first, turns with small steps, and only then sits down again.
  function turnTo(dt) {
    const run = game?.run, by = trip?.step.by, acting = act?.side > act?.t, standing = !!(trip || run || acting)
    const side = trip ? trip.dir : run ? run.dir : acting ? act.dir ?? 1 : 0
    facing = !standing || by === 'toward' || by === 'flapin' || by === 'drop' ? 0 : by === 'away' || by === 'flapout' ? 180 * (abs(pos.yaw) > 5 ? Math.sign(pos.yaw) : side) : side * 90
    if (calm) { pos.up = standing ? 1 : 0; pos.yaw = facing; return }
    if (facing - pos.yaw > 185) pos.yaw += 360; else if (facing - pos.yaw < -185) pos.yaw -= 360
    if (pos.up < 1 && standing && by !== 'drop') pos.up = min(1, pos.up + dt / .15)
    else if (pos.yaw !== facing) {
      const gap = facing - pos.yaw, move = clamp(gap * 11, -430, 430) * dt
      pos.yaw = abs(gap) < 1.5 ? facing : pos.yaw + move
      if (abs(gap) > 12) { pos.stride += abs(move) / 260; pos.going = max(pos.going, .55) }
    }
    if (!standing && pos.up > 0 && abs(facing - pos.yaw) < 9) pos.up = max(0, pos.up - dt / .22)
  }
  // In the box or the tunnel, only what would show from outside is drawn. Nothing sticks out through the sides.
  const inLayer = $('[data-in]')
  function goIn(what) {
    if (what === inside) return
    inside = what; pos.duck = 0
    what ? inLayer.setAttribute('clip-path', `url(#${ID}${what})`) : inLayer.removeAttribute('clip-path')
  }
  const faced = () => pos.up >= 1 && abs(facing - pos.yaw) < 22
  const waiting = () => act.t === 0 && !act.side && pos.up > .3 // sits down before it starts
  function stand() {
    const s = `translate(${n(here.x)} ${n(here.y)})scale(${n(here.scale * pos.z * 1000) / 1000})`
    if (s !== moved) holder.setAttribute('transform', moved = s)
    const lean = abs(here.turn) < .5 ? '' : `rotate(${n(here.turn)} ${trip ? 0 : -46} 0)` // reared up, it turns about its back feet
    if (lean !== leant) body.setAttribute('transform', leant = lean)
    if (near !== (near = pos.z > 1.15)) area.classList.toggle('close', near) // whatever is in front steps aside
  }
  // Walk to one of its places, then do something there. A place can have a way in and a way out:
  // steps to take, each by walking, a leap, a climb or the cat flap.
  function go(name, then) {
    const to = cfg.places?.[name]; if (!to) return false
    setToy(false)
    if (trip && !trip.free) { trip.after = [name, then]; return true } // part way up something: finish that first
    act = null; queue = []; petting = 0; actorLayer.setAttribute('visibility', 'hidden'); wander = 14 + random() * 14
    if (name === place && !trip) { cfg.rest = to.rest ?? 'sit'; if (then ?? to.act) play(then ?? to.act, true); return true }
    const leave = trip ? [] : cfg.places[place]?.out ?? []
    place = name
    if (calm) { seeThrough(to.outside ? 'g' : ''); here = { turn: 0, ...to }; cfg.rest = to.rest ?? 'sit'; Object.assign(pos, still(cfg.rest)); draw(); stand(); if (then) play(then); return true }
    const way = to.way?.(cfg.places) ?? []
    trip = { then, steps: [...leave, ...way, to], left: way.length, leaving: leave.length, to }
    setOff()
    return true
  }
  // Through the cat flap. Out: a push with the head, then in, and the flap drops behind. In: the same, face first.
  function through(to, from, k) {
    const ease = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v) }, mix = (a, b, v) => a + (b - a) * v
    if (!flap.on) setFlap(true)
    if (to.by === 'flapout') {
      const near = ease(k / .45), gone = ease((k - .5) / .3)
      here.x = mix(from.x, to.x, near); here.y = mix(from.y, to.y + 4, near) - gone * 8; here.scale = mix(from.scale, to.scale, near) * (1 - gone * .12)
      pos.going = near < 1 || gone > 0 ? 1 : 0; seeThrough(k > .45 ? 'h' : '')
      flap.push = k < .3 ? 0 : k < .66 ? 1.35 : null
    } else {
      const push = ease(k / .25), out = ease((k - .35) / .65)
      here.x = mix(from.x, to.x, out); here.y = mix(mix(to.y, from.y, 1) - 6, from.y + 4, push) + (to.y - from.y - 4) * out; here.scale = mix(from.scale * mix(.9, 1, push), to.scale, out)
      seeThrough(k < .36 ? 'h' : ''); flap.push = k < .55 ? 1.35 : null
    }
    pos.stride += .016
  }
  function setOff() {
    const step = trip.steps.shift(), from = { ...here, by: trip.step?.by, walking: !!trip.step, dir: trip.dir }, far = Math.hypot(step.x - here.x, step.y - here.y)
    trip.gone = trip.leaving-- <= 0
    const dir = step.dir ?? (abs(step.x - here.x) < 6 ? trip.dir ?? 1 : Math.sign(step.x - here.x)), leap = step.by === 'leap'
    Object.assign(trip, {
      step, from, t: 0, dir, high: leap ? max(40, 50 + (here.y - step.y) * .2) : 0, ready: leap && (trip.done || step.y < here.y - 60) ? .5 : 0,
      ease: null, time: step.by === 'drop' ? .32 : step.by === 'flapout' ? 2 : step.by === 'flapin' ? 1.7 : FACING.includes(step.by) ? 1.5 : leap ? .42 + far / 900 : step.by === 'climb' ? .1 + far / 95 : step.by ? .4 : .05 + far / (165 * (here.scale + step.scale) / 2),
      free: !step.by && trip.gone && trip.steps.length >= trip.left // still on the floor, so it can change its mind
    })
    if (!step.by) { // sets off and pulls up gently, but doesn't stop at the corners
      const ramp = min(.45, .2 / trip.time), next = trip.steps[0], start = from.walking && !from.by && from.dir === dir ? 0 : ramp, stop = next && !next.by && (next.x - step.x) * dir > 0 ? 0 : ramp, all = 1 - (start + stop) / 2
      trip.time /= all
      const a = start * all, b = stop * all, v = 1 / (1 - (a + b) / 2)
      trip.ease = t => t >= 1 ? 1 : t < a ? v * t * t / a / 2 : t > 1 - b ? 1 - v * (1 - t) ** 2 / b / 2 : v * (t - a / 2)
    }
    if (['flapin', 'away', 'toward'].includes(step.by)) seeThrough(step.by === 'flapin' ? 'h' : 'g')
    else if (step.by !== 'flapout') seeThrough('')
  }
  function arrive() {
    if (trip.steps.length) return setOff()
    const trip0 = trip, { to, after } = trip, then = trip.then ?? to.act
    here = { ...here, x: to.x, y: to.y, scale: to.scale }; cfg.rest = to.rest ?? 'sit'; trip = null; next = 2
    if (trip0.done) trip0.done()
    else if (after) go(...after)
    else if (then) play(then, true)
  }
// Give it a toy by name, or take it away with false
  // worn: true for one that has run down, which the cat is puzzled by
  function setToy(name, worn) {
    if (name === true) name = 'feather'
    if (game) { if (calm && game.home) { here = { turn: 0, ...cfg.places?.rug ?? cfg.at }; place = 'rug'; pos.tuck = 0; Object.assign(pos, POSES.sit); draw(); stand() } game = null; goIn(''); if (trip?.boxed) { const down = { x: here.x, y: 536, scale: floorScale(522), by: 'leap' }, up = trip.step.by; trip = null; if (up) { trip = { steps: [down], left: 0, leaving: 9, to: down }; setOff() } } /* hops down */ behind.innerHTML = before_.innerHTML = ''; if (act?.name === 'peepbox' || act?.name === 'splash') act = null } // no hiding without a box
    if (toy) { toy = null; $('[data-toy]').setAttribute('visibility', 'hidden') }
    down = null
    if (!TOYS[name]) return
    bat = null; act = null; queue = []; petting = 0
    if (place && place !== 'rug' && cfg.places?.rug && !trip) go('rug')
    else cfg.rest = 'sit'
    worn = worn === true && !!TOY_WORN[name]
    if (name === 'feather' && !worn) { if (!calm) { toy = { x: 60, y: -150, held: false }; $('[data-toy]').setAttribute('visibility', 'visible') } return }
    const home = !worn && ['cardboard', 'tunnel', 'pool'].includes(name)
    game = { id: name, home, worn, lean: 0, push: 0, turn: 0, pace: 1.6, x: home ? 400 : here.x < 400 ? 600 : 200, y: home ? 540 : 535, vx: 0, vy: 0, t: 0, wait: .8, spin: 0, trail: [], bubbles: [], score: 0 }
    behind.innerHTML = !worn && (name === 'laser' || name === 'bubbles') ? '' : `<g data-thing><ellipse rx="${{ cardboard: 100, tunnel: 168, pool: 146 }[name] ?? 30}" ry="8" fill="#2B2440" opacity=".16"/><g data-flip>${worn ? TOY_WORN[name] : TOY_ART[name] + (TOY_FRONT[name] ?? '')}</g></g>`
    before_.innerHTML = name === 'laser' && !worn ? '<g data-thing><circle r="20" fill="#FF4F6D" opacity=".25"/><circle r="9" fill="#FF4F6D"/><circle r="4" fill="#fff"/></g>'
      : name === 'pool' ? `<g data-float><g transform="scale(.5)">${TOY_ART.duck}</g></g><g data-ripple fill="none" stroke="#fff" stroke-width="3" opacity="0"><ellipse rx="86" ry="9"/></g>`
      : name === 'whirly' ? `<g data-fly><path data-wire fill="none" stroke="#8C86A8" stroke-width="3"/><g data-wing>${FLUTTER}</g></g>` : ''
    if (name === 'whirly') Object.assign(game, calm ? { x: 262, y: 528, turn: 2.6 } : { x: 400, y: 528 })
    if (name === 'yarn') behind.insertAdjacentHTML('afterbegin', '<path data-thread fill="none" stroke="#B48CF0" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>')
    showToy(0)
    if (calm) { game.still = true
      if (home) { here = { turn: 0, x: name === 'tunnel' ? 690 : 400, y: name === 'tunnel' ? 522 : 536, scale: floorScale(522) }; if (name !== 'tunnel') goIn(name) }
      Object.assign(pos, still('sit', { happy: 1, blush: 1, tuck: inside === 'cardboard' ? 1 : 0, ...inside === 'cardboard' && { tl: .1 } })); draw(); stand()
    }
  }
  const behind = $('[data-behind]'), before_ = $('[data-before]')
  const turning = dir => pos.up >= 1 && abs(dir * 90 - pos.yaw) < 30
  const floorScale = y => 1.2 + (y - 522) / 260
  // Walks towards x, y on the floor. True while it is on its way.
  function chase(x, y, dt, near = 84) {
    const dx = clamp(x, 110, 690) - here.x, dy = clamp(y, 480, 560) - here.y, far = Math.hypot(dx, dy)
    if (far < near * here.scale) { game.run = null; return false }
    const dir = abs(dx) < 8 ? game.run?.dir ?? 1 : Math.sign(dx)
    game.run ??= { step: {}, ready: 0 }; game.run.dir = dir
    if (!turning(dir)) return false
    const go = min(far, (190 + min(120, far * .4)) * dt)
    here.x = clamp(here.x + dx / far * go, 110, 690); here.y += dy / far * go; here.scale = floorScale(here.y); place = null
    pos.stride += go / (88 * here.scale)
    return true
  }
  // One leap onto something, then what to do there
  function spring(x, y, done) {
    const land = { x: clamp(x, 110, 690), y: clamp(y, 480, 560) }; land.scale = floorScale(land.y)
    game.run = null; place = null
    trip = { steps: [{ ...land, by: 'leap' }], left: 0, leaving: 9, to: land, done }; setOff()
  }
  const dart = () => { const x = here.x < 400 ? 520 + random() * 180 : 100 + random() * 180; game.aim = { x, y: 490 + random() * 65 } }
  // Moves the toy, and decides what the cat does about it. True while the cat is walking.
  function drive(dt) {
    const g = game; if (g.still) return false
    g.t += dt; g.wait -= dt
    if (g.worn) return rundown(dt)
    if (g.home) return house(dt)
    if (SPRINGY[g.id]) return SPRINGY[g.id](dt)
    if (g.id === 'bubbles') return bubbles(dt)
    const free = !act && !trip && g.wait < 0, pinned = act && g.caught
    if (g.id === 'ball' || g.id === 'yarn') {
      if (g.held) { g.vx = (g.held.x - g.x) / .12; g.vy = 0; g.x += (g.held.x - g.x) * min(1, dt * 14); g.y += (clamp(g.held.y, 490, 570) - g.y) * min(1, dt * 14) }
      else { g.x += g.vx * dt; g.vx *= Math.exp(-dt * .7); if (g.x < 60 || g.x > 740) { g.x = clamp(g.x, 60, 740); g.vx *= -.75 } }
      if (free && !chase(g.x, g.y, dt) && !g.run) {
        g.score++; g.wait = .7
        if (g.id === 'yarn' && g.score % 4 === 0) { g.trail = []; g.vx = 0; play('tangled'); return false }
        play('swat', true); act.dir = g.x < here.x ? -1 : 1; cfg.onact('bat')
        g.vx = (g.x < 230 ? 1 : g.x > 570 ? -1 : act.dir) * (330 + random() * 260); g.hop = .5
      }
      g.hop = max(0, (g.hop ?? 0) - dt)
      return !!g.run && faced()
    }
    // mouse, fish and laser: run about, and get pounced on
    if (g.held) { g.caught = false; const quick = min(1, dt * (g.id === 'laser' ? 30 : 9)); const x = g.held.x - g.x; if (abs(x) > 4) g.way = Math.sign(x); g.x += x * quick; g.y += ((g.id === 'laser' ? g.held.y : clamp(g.held.y, 490, 565)) - g.y) * quick; g.fast = abs(x) > 8 }
    else if (pinned || (trip?.done && !g.slip)) g.fast = false // being pounced on
    else {
      if (g.caught) { g.caught = false; dart() }
      if (!g.aim || (g.rest = (g.rest ?? 1) - dt) < 0 && !g.fast) { g.rest = .8 + random() * 1.4; g.aim = g.id === 'laser' && random() < .35 ? { x: 150 + random() * 500, y: 230 + random() * 120 } : { x: 90 + random() * 620, y: 490 + random() * 65 } }
      const dx = g.aim.x - g.x, dy = g.aim.y - g.y, far = Math.hypot(dx, dy), go = { mouse: 270, laser: 620, fish: 150 }[g.id] * dt
      g.fast = far > 4; if (g.fast) { g.x += dx / far * min(far, go); g.y += dy / far * min(far, go); if (abs(dx) > 3) g.way = Math.sign(dx) }
    }
    if (!free) return false
    if (g.y < 440) { // high on the wall
      if (!chase(g.x, 500, dt, 40) && !g.run) { play('swipe', true); g.wait = 1.1 }
    } else if (!chase(g.x, g.y, dt, 165) && !g.run) {
      g.wait = .4; g.slip = random() < .25 // now and then it gets away
      spring(g.x, g.y + 4, () => {
        if (game !== g) return
        if (Math.hypot(g.x - here.x, g.y - here.y) > 90) { play('puzzled', true); g.wait = .2; return } // it got away
        if (g.id === 'laser') { play('puzzled', true); g.rest = .9; g.aim = { x: g.x, y: g.y } }
        else { g.caught = true; g.x = here.x + (g.id === 'fish' ? 14 : 0); g.y = here.y + 6; g.score++; play(g.id === 'fish' ? 'bunnykick' : 'catch', true); cfg.onact('caught') }
      })
    }
    return !!g.run && faced()
  }
  // It goes to see, has a good look, gives it a pat and wonders what is the matter with it
  function rundown(dt) {
    const g = game
    sway(dt, 90, 7)
    if (g.held) { g.x += (g.held.x - g.x) * min(1, dt * 9); g.y += (clamp(g.held.y, 490, 560) - g.y) * min(1, dt * 9) }
    if (act || trip || g.wait > 0) return false
    if (!chase(g.x, g.y, dt, 104) && !g.run) {
      g.wait = 1.2 + random() * 1.6; g.score++
      if (g.score % 3 === 2) { g.push += swat() * 130 } else play(pick(['sniff', 'puzzled', 'tilt']), true)
    }
    return !!g.run && faced()
  }
  // Something that leans and rocks back: push sets it going
  function sway(dt, stiff, soft) { const g = game; for (let i = 0; i < 2; i++) { g.push += (-stiff * g.lean - soft * g.push) * dt / 2; g.lean = clamp(g.lean + g.push * dt / 2, -62, 62) } }
  // A pat with a paw, towards the toy. Which way it went: -1 or 1.
  function swat() { const way = game.x < here.x ? -1 : 1; play('swat', true); act.dir = way; cfg.onact('bat'); return way }
  const BIG = { daffodil: 1.4, egg: 1.4, duck: 1.3, whirly: 1.45 }
  const SPRINGY = {
    // hugged, kicked, and sent flying
    catnip(dt) {
      const g = game
      if (g.held) { g.caught = false; g.vx = (g.held.x - g.x) / .12; g.x += (g.held.x - g.x) * min(1, dt * 14); g.y += (clamp(g.held.y, 490, 560) - g.y) * min(1, dt * 14) }
      else if (!g.caught) { g.x += g.vx * dt; g.vx *= Math.exp(-dt * 2.4); if (g.x < 60 || g.x > 740) { g.x = clamp(g.x, 60, 740); g.vx *= -.6 } }
      g.hop = max(0, (g.hop ?? 0) - dt)
      if (act || trip) return false
      if (g.caught) { g.caught = false; g.vx = (here.x < 400 ? 1 : -1) * (380 + random() * 200); g.hop = .5; g.wait = 1 }
      if (g.wait > 0 || g.held) return false
      if (!chase(g.x, g.y, dt, 62) && !g.run) { g.caught = true; g.vx = 0; g.x = here.x + 14 * here.scale; g.y = here.y + 6; play('bunnykick', true); cfg.onact('caught') }
      return !!g.run && faced()
    },
    // boings back, and now and then bops the cat on the nose
    daffodil(dt) {
      const g = game
      sway(dt, 120, 2.2); g.look = { x: g.x + g.lean * 1.6, y: g.y - 60 }
      if (g.held) { g.push = clamp((g.held.x - g.x) * 5, -420, 420); g.held = null }
      if (g.hit && act?.t > .28) { g.push += g.hit * 420; g.hit = 0 }
      if (act || trip || g.wait > 0) return false
      if (!chase(g.x, g.y, dt, 98) && !g.run) {
        g.score++; g.wait = .5 + random()
        if (g.score % 4 === 0) { g.push += (here.x < g.x ? -1 : 1) * 460; play('boop', true) } else g.hit = swat()
      }
      return !!g.run && faced()
    },
    // rocks when patted, and after three there is somebody inside
    egg(dt) {
      const g = game
      sway(dt, 150, 3)
      if (g.open > 0) { g.open -= dt; if (g.open <= 0) g.wait = 1.4 }
      if (g.held) { g.push += 190; g.held = null; if (!(g.open > 0)) { g.score++; hatch() } }
      if (g.hit && act?.t > .28) { g.push += g.hit * 260; g.hit = 0; g.score++; hatch() }
      if (act || trip || g.wait > 0) return false
      if (g.open > 0) { play(pick(['kiss', 'tilt', 'nuzzle']), true); g.wait = 1; return false }
      if (!chase(g.x, g.y, dt, 90) && !g.run) { g.wait = .7 + random() * .6; g.hit = swat() }
      return !!g.run && faced()
    },
    // waddles to and fro, with the cat following on behind
    duck(dt) {
      const g = game
      g.turn += (g.fast ? 260 : 20) * g.pace * dt; g.pace += (1 - g.pace) * min(1, dt * .5)
      if (g.held) { g.pace = 2.6; g.rest = 0; g.held = null }
      g.goal ??= g.x < 400 ? 660 : 140
      if ((g.rest = (g.rest ?? .6) - dt) > 0) g.fast = false
      else {
        const dx = g.goal - g.x, go = 88 * g.pace * dt
        g.fast = true; g.way = Math.sign(dx); g.x += g.way * min(abs(dx), go); g.y += (530 - g.y) * min(1, dt)
        if (abs(dx) < go) { g.goal = g.goal > 400 ? 120 + random() * 120 : 560 + random() * 120; g.rest = 2.6; g.tell = true }
        else if (random() < dt * .12) { g.rest = 2.4; g.tell = true }
      }
      if (act || trip || g.wait > 0) return false
      if (!g.fast && g.tell) { g.tell = false; play(pick(['kiss', 'tilt', 'hello', 'joy', 'nuzzle']), true); return false }
      // keeps its distance, at the duck's own speed
      const dx = clamp(g.x - g.way * 150, 110, 690) - here.x, dir = abs(dx) < 20 ? g.way : Math.sign(dx)
      if (!g.fast || abs(dx) < 3) { g.run = null; return false }
      g.run ??= { step: {}, ready: 0 }; g.run.dir = dir
      if (!turning(dir)) return false
      const go = Math.sign(dx) * min(abs(dx), clamp(abs(dx) * 2.4, 60, 260) * dt)
      here.x += go; here.y += (g.y - 8 - here.y) * min(1, dt * 2); here.scale = floorScale(here.y); place = null
      pos.stride += abs(go) / (88 * here.scale)
      return true
    },
    // round and round on its wire, and the cat jumps for it as it comes past
    whirly(dt) {
      const g = game
      g.turn += g.pace * dt; g.pace += (1.6 - g.pace) * min(1, dt * .45)
      if (g.held) { g.pace = min(7, g.pace + 2.4); g.held = null }
      g.look = { x: g.x + cos(g.turn) * 128, y: g.y - 268 + sin(g.turn) * 26 }
      if (act?.name === 'swipe' && act.t > .2 && !g.hit && abs(g.look.x - here.x) < 80) { g.hit = true; g.pace = min(7, g.pace + 2.6); puff('star', (g.look.x - here.x) / here.scale, (g.look.y - here.y) / here.scale); cfg.onact('bat') }
      if (act || trip || g.wait > 0) return false
      const side = g.side ??= here.x < 400 ? -1 : 1
      if (!chase(g.x + side * 122, 536, dt, 16) && !g.run && abs(g.look.x - here.x) < 64) { g.hit = false; g.score++; g.wait = 1 + random() * 1.4; if (g.score % 4 === 0) g.side = -side; play('swipe', true) }
      return !!g.run && faced()
    }
  }
  function hatch() { const g = game; if (g.score % 3) return; g.open = 5; puff('star', (g.x - here.x) / here.scale, (g.y - 90 - here.y) / here.scale); queue = []; play('eek', true); cfg.onact('hatch') }
  function bubbles(dt) {
    const g = game
    if ((g.more = (g.more ?? 0) - dt) < 0 && g.bubbles.length < 5) { g.more = 1.1; blow(here.x + spread(420), 470) }
    for (const b of g.bubbles) { b.t += dt; b.y -= (34 + b.size * 12) * dt; b.x += sin(b.t * 2 + b.size * 9) * 26 * dt; if (b.y < 30) b.gone = true }
    const low = g.bubbles.filter(b => b.y > 190 && b.t > .7).sort((a, b) => abs(a.x - here.x) - abs(b.x - here.x))[0]
    if (low) { g.x = low.x; g.y = low.y }
    if (act?.name === 'swipe' && act.t > .2 && act.t < .6) for (const b of g.bubbles) if (abs(b.x - here.x) < 90 && b.y > here.y - 330 * here.scale) pop(b)
    if (!low || act || trip || g.wait > 0) return false
    if (!chase(low.x, 520, dt, 46) && !g.run) { play('swipe', true); g.wait = 1 }
    return !!g.run && faced()
  }
  function blow(x, y) {
    if (calm || game.bubbles.length > 11) return
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'g'), size = .9 + random() * 1.5
    el.innerHTML = FX.bubble; before_.append(el); game.bubbles.push({ el, x: clamp(x, 60, 740), y, size: size * 1.7, t: 0 })
  }
  function pop(b) { if (b.gone) return; b.gone = true; game.score++; puff('star', (b.x - here.x) / here.scale, (b.y - here.y) / here.scale); cfg.onact('pop') }
  // The cardboard box and the tunnel stay where they are, and the cat goes in
  function house(dt) {
    const g = game; if (act || trip) return false
    if (g.id !== 'tunnel') {
      const wet = g.id === 'pool'
      if (!g.in) { // round to the side, up over the edge, and down in
        if (g.wait > 0) return false
        const s = floorScale(522), drop = { x: 400, y: wet ? 530 : 536, scale: s, by: 'drop' }
        g.in = true; place = null
        trip = { steps: [{ x: here.x > 400 ? (wet ? 680 : 636) : wet ? 120 : 164, y: 556, scale: floorScale(556) }, { x: 400, y: wet ? 480 : 416, scale: s, by: 'leap' }, drop], left: 0, leaving: 9, to: drop, boxed: true, done: () => { if (game === g) { g.wait = wet ? .1 : .5; cfg.onact(wet ? 'pool' : 'inbox') } } }
        setOff()
        return false
      }
      if (g.wait < 0) { g.wait = 3 + random() * 3; play(wet ? pick(['splash', 'splash', 'splash', 'joy', 'wash']) : 'peepbox', true) }
      return false
    }
    // through the tunnel and out of the other end
    if (g.wait > 0 && !g.run) return false
    // first round to one end, in front of it
    const end = g.goal ??= here.x > 400 ? 690 : 110
    if (!g.lined) {
      if (chase(end, g.around ? 522 : 556, dt, 6) || g.run) return faced()
      if (g.around) { g.lined = true; g.goal = 800 - end; goIn('tunnel') }
      g.around = true
      return false
    }
    const on = chase(end, 522, dt, 12)
    // gets down low to fit, tail out behind, until it is well clear of the other end
    const ducking = g.run && ((here.x - 400) * g.run.dir < 0 || abs(here.x - 400) < 235) ? 1 : 0
    pos.duck += (ducking - pos.duck) * min(1, dt * 8)
    here.scale = floorScale(here.y) * (1 - .34 * pos.duck)
    if (!on && !g.run) { g.goal = 800 - end; g.wait = 1.4 + random() * 2; cfg.onact('tunnel'); play(pick(['hello', 'joy', 'glance']), true) }
    return !!g.run && faced()
  }
  function showToy(dt) {
    const g = game, thing = svg.querySelector('[data-thing]')
    for (const b of g.bubbles) { if (b.gone) b.el.remove(); else b.el.setAttribute('transform', `translate(${n(b.x)} ${n(b.y)})scale(${n(b.size * min(1, b.t * 3) * 100) / 100})`) }
    g.bubbles = g.bubbles.filter(b => !b.gone)
    if (!thing) return
    if (!g.home && (g.worn || g.id !== 'laser') && !calm) { const layer = g.caught || g.y > here.y ? before_ : behind; if (thing.parentNode !== layer) layer.append(thing) }
    const size = g.id === 'laser' && !g.worn ? 1 : g.home ? 1.2 : floorScale(g.y) * .85 * (!g.worn && BIG[g.id] || 1), hop = (g.hop > 0 ? sin(g.hop / .5 * PI) * 46 : 0) + (g.id === 'fish' && (g.fast || g.caught) ? abs(sin(g.t * 9)) * 18 : 0)
    const wiggle = g.id === 'tunnel' && g.run && inside && abs(here.x - 400) < 150 ? sin(g.t * 16) * .02 : 0
    thing.setAttribute('transform', `translate(${n(g.x)} ${n(g.y)})scale(${n(size * 100) / 100} ${n((size + wiggle) * 100) / 100})`)
    const flip = svg.querySelector('[data-flip]'), place = (q, t) => svg.querySelector(q)?.setAttribute('transform', t)
    if (g.id === 'pool') {
      const duck = svg.querySelector('[data-float]'), layer = inside ? before_ : behind
      if (duck && duck.parentNode !== layer) layer.append(duck)
      place('[data-float]', `translate(${n(292 + sin(g.t * .7) * 8)} ${n(500 + sin(g.t * 2.3) * 3)})rotate(${n(sin(g.t * 2.3) * 5)})`)
      const ring = svg.querySelector('[data-ripple]'), k = g.t * .8 % 1
      if (ring) { ring.setAttribute('transform', `translate(400 498)scale(${n((.85 + k * .55) * 100) / 100})`); ring.setAttribute('opacity', inside ? n((1 - k) * .8) : 0) }
    }
    if (!flip || g.home) return
    if (g.worn || g.id === 'daffodil' || g.id === 'egg') {
      if (g.id === 'daffodil') place('[data-bend]', `rotate(${n(g.lean)} 0 -24)`)
      else flip.setAttribute('transform', `rotate(${n(g.lean * (g.worn ? .5 : .6))})`)
      if (g.id === 'egg') {
        const up = clamp(min((5 - (g.open ?? 0)) * 5, (g.open ?? 0) * 3), 0, 1), cheep = up * (-26 - abs(sin(g.t * 7)) * 5)
        svg.querySelector('[data-chick]').setAttribute('visibility', up > 0 ? 'visible' : 'hidden')
        place('[data-chick]', `translate(0 ${n(cheep + (1 - up) * 8)})`); place('[data-lid]', `translate(0 ${n(cheep * 1.35)})rotate(${n(up * 9)})`)
      }
      return
    }
    if (g.id === 'whirly') {
      const a = g.turn, x = g.x + cos(a) * 128, y = g.y - 268 + sin(a) * 26, top = [g.x, g.y - 140 * size], fly = svg.querySelector('[data-fly]'), layer = sin(a) > 0 ? before_ : behind
      if (fly.parentNode !== layer) sin(a) > 0 ? layer.append(fly) : layer.prepend(fly)
      svg.querySelector('[data-wire]').setAttribute('d', `M${n(top[0])} ${n(top[1])}Q${n((top[0] + x) / 2)} ${n(top[1] - 44)} ${n(x)} ${n(y)}`)
      place('[data-wing]', `translate(${n(x)} ${n(y)})rotate(${n(-sin(a) * 12)})scale(${n((1.15 + sin(a) * .15) * 100) / 100})`)
      place('[data-flap]', `scale(${n((.35 + abs(cos(g.t * 11)) * .65) * 100) / 100} 1)`)
      return
    }
    if (g.id === 'duck') {
      flip.setAttribute('transform', `scale(${g.way < 0 ? -1 : 1} 1)rotate(${n(g.fast ? sin(g.t * 9 * min(1.6, g.pace)) * 7 : 0)})translate(0 ${n(g.fast ? -abs(sin(g.t * 9 * min(1.6, g.pace))) * 4 : 0)})`)
      place('[data-key]', `scale(${n(cos(g.turn * PI / 180) * 100) / 100} 1)`)
      return
    }
    const wobble = g.id === 'fish' ? sin(g.t * 9) * (g.fast || g.caught ? 16 : 3) : g.fast ? sin(g.t * 40) * 3 : 0
    flip.setAttribute('transform', `translate(0 ${n(-hop)})scale(${g.way < 0 ? -1 : 1} 1)rotate(${n(wobble)})`)
    const spin = flip.querySelector('[data-spin]')
    if (spin) { g.spin += (g.x - (g.was ?? g.x)) / (24 * size) * 57; g.was = g.x; spin.setAttribute('transform', `rotate(${n(g.spin)})`) }
    if (g.id === 'yarn') {
      const end = g.trail.at(-1); if (!end || Math.hypot(end[0] - g.x, end[1] - g.y) > 16) { g.trail.push([g.x, g.y - 3 + sin(g.x * .05) * 7]); if (g.trail.length > 40) g.trail.shift() }
      svg.querySelector('[data-thread]').setAttribute('d', 'M' + g.trail.map(p => p.map(n).join(' ')).join('L'))
    }
  }
  function tick(now) {
    if (!svg.isConnected) return stop()
    frame = requestAnimationFrame(tick)
    // a resting cat is drawn on every other frame, to save the battery
    const resting = !mouse && !trip && !act && !toy && !game && petting <= 0 && !bits.length
    if ((resting || cfg.light) && (odd = !odd)) return
    const dt = min(.05, (now - before) / 1000); before = now
    if (dt > 0) step(dt)
  }
  // A list of names is played one after another
  function play(name, quiet) {
    queue = Array.isArray(name) ? name.slice(1) : []
    if (Array.isArray(name)) name = name[0]
    if (!ACTS[name]) return
    const { spot } = ACTS[name]
    if (cfg.places?.[spot] && (place !== spot || trip)) return go(spot, [name, ...queue]) // it has to walk there first
    if (calm) { if (quiet) return; const k = ACTS[name].keys.at(-2)?.[1] ?? {}; Object.assign(pos, POSES[k.base ?? ACTS[name].base ?? 'sit'], Object.fromEntries(Object.entries(k).filter(([p]) => p in SIT)), { side: ACTS[name].side ? 1 : 0, dir: 1 }); draw(); clearTimeout(play.t); play.t = setTimeout(() => { Object.assign(pos, still(cfg.rest)); draw() }, 1500); return }
    const coat = coatOf(cfg.look)
    if (name === 'magic' && !coat.magic) name = 'dance'
    if (pos.roll > 180) pos.roll -= 360
    if (game) game.run = null // stops walking to do it
    act = { ...ACTS[name], name, t: 0 }; petting = 0; actorLayer.setAttribute('visibility', 'hidden')
    if (name === 'magic' && coat.show) Object.assign(act, { actor: coat.show, ...SHOWS[coat.show] })
    if (name === 'magic' && coat.wings) act.keys = act.keys.map(([t, k]) => t === .35 ? [t, { ...k, y: -76 }] : [t, k])
    if (act.actor) actorLayer.innerHTML = ACTOR[act.actor]
    if (!quiet) cfg.onact(name)
  }

  // ---- Touch ----
  let down = null, boops = 0, boopAt = -9
  const where = e => { const r = (down?.box ?? svg.getBoundingClientRect()), v = svg.viewBox.baseVal, k = min(r.width / v.width, r.height / v.height); return [((e.clientX - r.left - (r.width - v.width * k) / 2) / k + v.x - here.x) / here.scale, ((e.clientY - r.top - (r.height - v.height * k) / 2) / k + v.y - here.y) / here.scale] }
  const watch = (x, y) => { look = { x: clamp((x - pos.hx) / 110, -1, 1), y: clamp((y - pos.hy) / 110, -1, 1) } }
  // A finger on the toy, in room measurements
  function touch(e, start) {
    const box = (down ??= { box: svg.getBoundingClientRect() }, where(e)), x = here.x + box[0] * here.scale, y = here.y + box[1] * here.scale, g = game
    if (g.still) return
    if (g.id === 'cardboard') { if (g.in && !act && !trip) { g.wait = 4; play('peepbox', true) } else g.wait = min(g.wait, 0) }
    else if (g.id === 'pool') { if (start && inside && (!act || act.t > .8)) { g.wait = 3; play('splash', true) } else if (!g.in) g.wait = min(g.wait, 0) }
    else if (g.id === 'tunnel') g.wait = 0
    else if (g.id === 'bubbles' && !g.worn) { if (!start) return; const hit = g.bubbles.find(b => Math.hypot(b.x - x, b.y - y) < b.size * 10 + 14); if (hit) pop(hit); else for (const d of [-26, 4, 30]) blow(x + d, y + d * .4) }
    else if (['daffodil', 'egg', 'duck', 'whirly'].includes(g.id)) { if (start) g.held = { x, y } }
    else { if (start) area.setPointerCapture(e.pointerId); g.held = { x: clamp(x, 50, 750), y: clamp(y, 60, 575) } }
  }
  const on = {
    pointerdown(e) {
      if (e.target.closest('button, [data-act]')) return
      if (game) return touch(e, true)
      if (trip) return
      wander = max(wander, 10)
      if (mouse && e.target.closest('[data-mouse]')) { mouse.hop = .5; mouse.fast = 2.6; cfg.onact('mouse'); if (!toy && cfg.rest === 'sit') play('eek', true); return }
      const box = svg.getBoundingClientRect(); down = { box }
      const [x, y] = where(e), hit = !!e.target.closest('[data-body]')
      Object.assign(down, { x, y, hit, tail: !!e.target.closest('[data-p^=tail]'), moved: 0 }); stroked = 0
      if (hit || toy) area.setPointerCapture(e.pointerId)
      if (toy) Object.assign(toy, { held: true, x, y }); else watch(x, y)
    },
    pointermove(e) {
      if (game) { if (game.held || (e.pointerType === 'mouse' && game.id === 'laser')) touch(e); return }
      const [x, y] = where(e)
      if (toy) { if (down || e.pointerType === 'mouse') Object.assign(toy, { held: true, x, y }); return }
      if (down || e.pointerType === 'mouse') watch(x, y)
      if (!down?.hit) return
      const far = Math.hypot(x - down.x, y - down.y); down.moved += far; down.x = x; down.y = y
      if (down.moved < 14) return
      if (calm) return
      if (act && act.name !== 'tummy') act = null
      if (!act) { petting = .7; if (!stroked) cfg.onact('stroke') }
      stroked += far
      if (stroked > 2600 && cfg.rest === 'sit' && !act) { stroked = 1; play('melt') }
      else if (stroked > 500 && y > pos.hy + 55 && cfg.rest === 'sit' && !act) play('tummy')
    },
    pointerup() {
      if (game) { down = null; game.held = null; game.wait = min(game.wait, .3); return }
      if (!down) return
      const { x, y, hit, tail, moved } = down; down = null
      if (toy) { toy.held = false; return }
      if (hit && moved < 14) {
        const nx = x - pos.hx, ny = y - pos.hy
        if (cfg.dozy) { petting = 1.6; cfg.onact('stroke') }
        else if (cfg.rest === 'curl') { play('wake'); cfg.rest = 'sit' }
        else if (cfg.shy) { play(pick(['tilt', 'slowBlink']), true); cfg.onact('stroke') }
        else if (tail && cfg.rest === 'sit') play('eek')
        else if (abs(nx) < 17 && ny > 2 && ny < 36) { boops = time - boopAt < 2.5 ? boops + 1 : 1; boopAt = time; play(boops > 2 && cfg.rest === 'sit' ? 'megasneeze' : 'boop'); if (boops > 2) boops = 0 }
        else if (y > pos.hy + 60) play(pick(['knead', 'tummy']))
        else play(pick(coatOf(cfg.look).magic ? ['meow', 'tilt', 'magic'] : ['meow', 'tilt', 'slowBlink', 'kiss']))
      }
      setTimeout(() => { if (!down) look = null }, 900)
    },
    pointercancel() { down = null; look = null; if (game) game.held = null; if (toy) toy.held = false },
    pointerleave(e) { if (e.pointerType === 'mouse' && !down) { look = null; if (game) game.held = null; if (toy) toy.held = false } }
  }
  for (const k in on) area.addEventListener(k, on[k])
  const wake = () => { cancelAnimationFrame(frame); if (!document.hidden && !calm) { before = performance.now(); frame = requestAnimationFrame(tick) } }
  document.addEventListener('visibilitychange', wake)
  const stop = () => { cancelAnimationFrame(frame); document.removeEventListener('visibilitychange', wake); for (const k in on) area.removeEventListener(k, on[k]) }
  dress(); if (cfg.places?.[place]?.outside) seeThrough('g'); wake()

  return {
    play, go, mouse: sendMouse,
    rest(name) { cfg.rest = name; act = null; next = 1.5; if (toy || game) setToy(false); if (calm) { Object.assign(pos, POSES[name]); draw() } },
    toy: setToy,
    // what it wears, or { look, wear } to change both
    wear(change) { Object.assign(cfg, Array.isArray(change) ? { wear: change } : change); dress() },
    get resting() { return cfg.rest }, get playing() { return toy ? 'feather' : game?.id ?? null }, get place() { return place },
    step, // for tests: move on by hand
    stop
  }
}
