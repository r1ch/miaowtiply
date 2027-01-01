// The cat. One drawing made of moving parts, described by a pose: a flat set of numbers.
// An animation only says which numbers to aim for, and springs carry every part there,
// so ears flop and the tail follows through without being drawn frame by frame.
import { COATS, finish } from './coats.js'

const { sin, cos, PI, max, min, abs, random } = Math
const n = v => Math.round(v * 10) / 10
const clamp = (v, a, b) => max(a, min(b, v))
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
  trot: { ...SIT, bh: 100, bw: 58, sw: 42, hy: -118, pupil: .8, tx: 40, ty: -40, ta: -70, tc: -30, wag: 12 },
  eat: { ...SIT, bh: 92, bw: 66, sw: 48, hx: 48, hy: -14, ly: 1, open: 0, happy: 1, plx: -24, prx: 4, tx: 46, ty: -26, ta: -40, tc: -70, wag: 10, el: 10, er: 10 },
  drink: { ...SIT, bh: 92, bw: 66, sw: 48, hx: -34, hy: -14, ly: 1, open: 0, happy: .5, plx: 0, prx: 24, tx: 46, ty: -26, ta: -40, tc: -70, wag: 10, el: 10, er: 10 }
}

// ---- Animations. keys: [seconds, what to change from the base pose], where '+hy' adds to it.
// actor: something else in the scene, and where it is. move: small repeated motion on top. ----
const both = v => ({ el: v, er: v })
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
    base: 'eat', len: 5, keys: [[0, {}], [4.4, { base: 'sit', tongue: .9, happy: 1 }]], fx: [[.9, 'crumb'], [1.3, 'crumb'], [1.8, 'crumb'], [2.3, 'crumb'], [2.9, 'crumb'], [3.5, 'crumb'], [4.5, 'heart']],
    move: (t, p) => { if (t > .6 && t < 4.3) { const s = sin(t * 10); p.hy += s * 5; p.mo += .3 + s * .3; p.el += s * 4; p.er -= s * 4 } }
  },
  drink: {
    base: 'drink', len: 4.4, keys: [[0, {}], [3.9, { base: 'sit', tongue: .8 }]], fx: [[1, 'drop'], [1.7, 'drop'], [2.4, 'drop'], [3.1, 'drop']],
    move: (t, p) => { if (t > .6 && t < 3.8) { const s = sin(t * 14); p.tongue += .7 + s * .5; p.hy += s * 2 } }
  },
  hello: {
    base: 'reach', len: 3.2, keys: [[0, { happy: 0, pupil: 1, blush: 1, plx: -34, ply: -70, prx: 62, pry: -150, pads: 1, mo: .5, el: 0, er: 0 }], [1.3, { happy: 1, blush: 1, plx: -34, ply: -70, prx: 62, pry: -150, pads: 1, hr: -8 }], [2.7, { base: 'sit' }]], fx: [[.3, 'heart'], [1.4, 'heart']],
    move: (t, p) => { if (t > .2 && t < 2.6) { p.prx += sin(t * 11) * 13; p.hr += sin(t * 5.5) * 5 } }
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
    base: 'reach', len: 3.8, keys: [[0, { bx: 20, hx: 16, hy: -158, lx: .6, gx: .6, happy: 1, ta: -50, tc: -60 }], [3.4, { base: 'sit' }]], fx: [[.7, 'crumb'], [1.2, 'crumb'], [1.7, 'crumb'], [2.2, 'crumb'], [2.8, 'crumb']],
    move: (t, p) => { if (t > 3.3) return; const s = sin(t * 12); p.plx = 88; p.prx = 102; p.ply = -126 + s * 24; p.pry = -126 - s * 24; p.hr += s * 3; p.bx += s * 3 }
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
  pounce: { base: 'crouch', len: 1.5, keys: [[0, { sq: .9 }], [.55, { base: 'reach', y: -46, sq: 1.1, plx: -62, ply: -172, prx: 62, pry: -172, pads: 1 }], [.95, { sq: .88 }], [1.2, {}]], move: (t, p) => { if (t < .55) { p.bx += sin(t * 34) * 5; p.ta += sin(t * 34) * 8 } } }
}
export const ACT_NAMES = Object.keys(ACTS)

// Springs: [stiffness, damping]. Ears and tail are loose, eyes are quick.
const SPRING = { open: [700, 50], happy: [500, 42], gx: [420, 36], gy: [420, 36], mo: [420, 34], tongue: [420, 34], el: [320, 15], er: [320, 15], lx: [130, 18], ly: [130, 18], plx: [260, 24], ply: [260, 24], prx: [260, 24], pry: [260, 24], ta: [60, 9], tc: [60, 9], hr: [130, 14], y: [240, 24], sq: [380, 22], legs: [300, 34], feet: [300, 34], wrap: [300, 34], pads: [300, 34], z: [90, 17] }
const LOOSE = [120, 17]

// ---- The drawing ----
const HEAD = 'M0-50C36-50 61-31 64-1C67 30 40 49 0 49C-40 49-67 30-64-1C-61-31-36-50 0-50Z'
const FLUFF = 'M0-50C36-50 58-34 63-8L76-2L67 9L75 22L60 24C48 42 26 49 0 49C-26 49-48 42-60 24L-75 22L-67 9L-76-2L-63-8C-58-34-36-50 0-50Z'
const EAR = 'M-25 8C-19-16-4-41 7-45C18-41 25-12 21 18Z'

const HEAD_MARKS = {
  tabby: c => `<path d="M0-56v30M-16-54l4 22M16-54l-4 22M-72 2l20 4M-70 18l19 1M72 2l-20 4M70 18l-19 1" stroke="${c.marks}" stroke-width="7.5" stroke-linecap="round"/>`,
  spots: c => `<g fill="${c.marks}"><ellipse cx="-12" cy="-36" rx="6" ry="8"/><ellipse cx="12" cy="-36" rx="6" ry="8"/><circle cy="-22" r="4.5"/><circle cx="-56" cy="6" r="5"/><circle cx="-54" cy="20" r="4"/><circle cx="56" cy="6" r="5"/><circle cx="54" cy="20" r="4"/></g>`,
  patches: c => `<path d="M-4-60C-50-62-80-30-74 8c22 12 50 8 58-10 6-16 4-32 16-48z" fill="${c.a}"/><path d="M16-60c40 0 62 30 58 64-20 6-40-4-46-20-4-14-4-28-16-38z" fill="${c.b}"/>`,
  points: c => `<ellipse cy="18" rx="45" ry="33" fill="${c.marks}" opacity=".35"/><ellipse cy="22" rx="33" ry="27" fill="${c.marks}"/>`,
  rosettes: c => `<path d="M-9-52l3 15M9-52l-3 15" stroke="${c.marks}" stroke-width="5" stroke-linecap="round"/><g fill="${c.a}" stroke="${c.marks}" stroke-width="4" stroke-dasharray="11 4"><circle cx="-24" cy="-36" r="6"/><circle cx="24" cy="-36" r="6"/><circle cx="-55" cy="6" r="5"/><circle cx="55" cy="6" r="5"/><circle cx="-52" cy="23" r="4"/><circle cx="52" cy="23" r="4"/></g>`,
  stars: c => `<path d="M9-41A13 13 0 1 0 9-19A10 10 0 1 1 9-41Z" fill="${c.a}"/><g fill="${c.b}"><circle cx="-34" cy="-30" r="2.2"/><circle cx="30" cy="-34" r="2.6"/><circle cx="-52" cy="-8" r="2"/><circle cx="52" cy="-10" r="2"/><circle cx="-54" cy="20" r="2.4"/><circle cx="55" cy="18" r="2.4"/></g>`,
  heart: c => `<path d="M0-16C-24-32-11-46 0-35C11-46 24-32 0-16Z" fill="${c.a}"/>`,
  tuxedo: c => `<path d="M0-38C3-8 8 8 22 19C48 30 38 62 0 62S-48 30-22 19C-8 8-3-8 0-38Z" fill="${c.pale}"/>`
}
// Drawn for a sitting body, and stretched with it
const BODY_MARKS = {
  tabby: c => `<path d="M-66-88l26 8M-70-64l26 6M-72-40l24 3M66-88l-26 8M70-64l-26 6M72-40l-24 3" stroke="${c.marks}" stroke-width="9" stroke-linecap="round"/>`,
  spots: c => `<g fill="${c.marks}"><circle cx="-40" cy="-78" r="6"/><circle cx="-50" cy="-54" r="7"/><circle cx="-38" cy="-34" r="5.5"/><circle cx="40" cy="-78" r="6"/><circle cx="50" cy="-54" r="7"/><circle cx="38" cy="-34" r="5.5"/></g>`,
  rosettes: c => `<g fill="${c.a}" stroke="${c.marks}" stroke-width="4.5" stroke-dasharray="13 5"><circle cx="-36" cy="-84" r="7"/><circle cx="-50" cy="-60" r="8"/><circle cx="-38" cy="-36" r="7"/><circle cx="36" cy="-84" r="7"/><circle cx="50" cy="-60" r="8"/><circle cx="38" cy="-36" r="7"/><circle cx="-58" cy="-30" r="5"/><circle cx="58" cy="-30" r="5"/></g>`,
  stars: c => `<g fill="${c.a}"><path d="M-42-74l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5z"/><path d="M44-60l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/><path d="M-46-36l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></g><g fill="${c.b}"><circle cx="-28" cy="-52" r="2.2"/><circle cx="34" cy="-84" r="2.2"/><circle cx="36" cy="-32" r="2.5"/><circle cx="-54" cy="-54" r="2"/></g>`,
  patches: c => `<path d="M14-130c50 8 62 50 56 84-26 4-42-12-44-34-2-18-2-36-12-50z" fill="${c.a}"/><path d="M-74-66c22-2 34 10 32 30-2 16-16 26-34 24z" fill="${c.b}"/>`
}
const NECK = {
  collar: `<path d="M-36-6Q0 18 36-6" fill="none" stroke="#E2456B" stroke-width="10" stroke-linecap="round"/><circle cy="15" r="9" fill="#FFD25E" stroke="#B97D12" stroke-width="2"/><path d="M-5 16h10M0 16v5" stroke="#8A5A0E" stroke-width="2.5" stroke-linecap="round"/>`,
  bow: `<path d="M0 12C-14-6-34-4-34 2v22c0 6 20 6 34-10zM0 12C14-6 34-4 34 2v22c0 6-20 6-34-10z" fill="#5B7FE0" stroke="#3A58AB" stroke-width="2.5" stroke-linejoin="round"/><rect x="-7" y="4" width="14" height="17" rx="5" fill="#3A58AB"/>`,
  bandana: `<path d="M-40-10Q0 14 40-10L34 6 2 48q-2 2-4 0L-34 6z" fill="#F2744E" stroke="#BE4B2B" stroke-width="2.5" stroke-linejoin="round"/><g fill="#FFE9C9"><circle cx="-14" cy="12" r="3.5"/><circle cx="13" cy="13" r="3.5"/><circle cy="26" r="3.5"/></g>`
}
const HAT = {
  flower: `<g transform="translate(34 -42)"><g fill="#FF8FB4" stroke="#D65A86" stroke-width="1.5"><circle cy="-10" r="8"/><circle cx="9.5" cy="-3" r="8"/><circle cx="6" cy="8" r="8"/><circle cx="-6" cy="8" r="8"/><circle cx="-9.5" cy="-3" r="8"/></g><circle r="6.5" fill="#FFD25E"/></g>`,
  party: `<path d="M-22-42L2-98 24-44Q0-34-22-42z" fill="#7C6BE0" stroke="#5546AE" stroke-width="2.5" stroke-linejoin="round"/><path d="M-14-60l26-5M-7-76l13-3" stroke="#FFD25E" stroke-width="6"/><circle cx="2" cy="-98" r="8" fill="#FF8FB4"/>`
}
const GLASSES = `<g fill="#fff" fill-opacity=".16" stroke="#C23B5E" stroke-width="5"><circle cx="-27" cy="3" r="21"/><circle cx="27" cy="3" r="21"/><path d="M-6 1q6-5 12 0M-48-1l-14-5M48-1l14-5" fill="none"/></g>`
export const WEAR = { none: 'Nothing', collar: 'Bell collar', bow: 'Bow tie', bandana: 'Bandana', flower: 'Flower', party: 'Party hat', glasses: 'Glasses' }

const FX = {
  heart: '<path d="M0 8C-22-8-10-22 0-11C10-22 22-8 0 8Z" fill="#F0537F"/>',
  star: '<path d="M0-12l3.5 8.5 8.5 3.5-8.5 3.5L0 12l-3.5-8.5L-12 0l8.5-3.5z" fill="#FFD25E"/>',
  note: '<path d="M-3 7V-10l11-3V4" fill="none" stroke="#7C6BE0" stroke-width="3"/><g fill="#7C6BE0"><ellipse cx="-6" cy="7" rx="5" ry="4"/><ellipse cx="5" cy="4" rx="5" ry="4"/></g>',
  zed: '<path d="M-7-8H7L-7 8H7" fill="none" stroke="#6F7FC0" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
  sand: '<circle r="5" fill="#EFE3C6" stroke="#B99F6B" stroke-width="2"/>',
  whiff: '<path d="M-3 14q-7-7 0-14t0-14M8 12q-6-6 0-12t0-12" fill="none" stroke="#8FAF4E" stroke-width="4" stroke-linecap="round"/>',
  crumb: '<circle r="3.5" fill="#9A6440"/>',
  drop: '<path d="M0-7C6 1 5 6 0 6S-6 1 0-7Z" fill="#6CC3F0"/>'
}
const ACTOR = {
  butterfly: '<path d="M0 1V-9" stroke="#4B3A5E" stroke-width="3.5" stroke-linecap="round"/><path d="M0-9l-4-6M0-9l4-6" stroke="#4B3A5E" stroke-width="1.5"/><g data-wings><path d="M0-4C-6-20-23-18-20-7C-19-1-8 0 0-3C-12 0-16 11-8 12C-3 12-1 4 0-1Z" fill="#8C7BEA"/><path d="M0-4C6-20 23-18 20-7C19-1 8 0 0-3C12 0 16 11 8 12C3 12 1 4 0-1Z" fill="#8C7BEA"/><circle cx="-12" cy="-9" r="3" fill="#FFD25E"/><circle cx="12" cy="-9" r="3" fill="#FFD25E"/></g>',
  brush: '<g transform="rotate(68)"><rect x="-26" y="-9" width="52" height="15" rx="7" fill="#7C6BB0"/><rect x="24" y="-6" width="44" height="10" rx="5" fill="#9484C6"/><path d="M-20 6v9M-12 6v9M-4 6v9M4 6v9M12 6v9M20 6v9" stroke="#43386B" stroke-width="3" stroke-linecap="round"/></g>'
}
const FEATHER = '<path d="M0 0C-20 8-26 30-15 48C-2 40 8 20 0 0Z" fill="#E0559F"/><path d="M0 0C18 8 27 26 20 44C4 38-4 20 0 0Z" fill="#4FB0C6"/><path d="M0 0C-5 16-3 36 2 54C10 38 10 16 0 0Z" fill="#FFD25E"/><circle r="5" fill="#6B5B4B"/>'

function tailPath(p, from = 0) {
  const parts = 10, pts = []
  let x = p.tx, y = p.ty
  for (let i = 0; i <= parts; i++) {
    pts.push([x, y])
    const a = (p.ta + p.tc * i / parts + p.sway * sin(p.beat - i * .45) * i / parts) * PI / 180, step = 12.5 * p.tl
    x += cos(a) * step; y += sin(a) * step
  }
  const q = pts.slice(from)
  let d = `M${n(q[0][0])} ${n(q[0][1])}`
  for (let i = 1; i < q.length - 1; i++) d += `Q${n(q[i][0])} ${n(q[i][1])} ${n((q[i][0] + q[i + 1][0]) / 2)} ${n((q[i][1] + q[i + 1][1]) / 2)}`
  return d + `L${n(q.at(-1)[0])} ${n(q.at(-1)[1])}`
}
function leg(p, side) {
  const x = side < 0 ? p.plx : p.prx, y = (side < 0 ? p.ply : p.pry) - 10
  const sx = p.bx + side * p.sw * .5, sy = -p.bh * .55, kx = (sx + x) / 2 + side * (y < sy ? 16 : 3), ky = (sy + y) / 2 + (y < sy ? 14 : 0)
  const q = (t, a, b, c) => n((1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c)
  // the outline starts part way down, so the top of the leg melts into the chest
  const t = .45, mx = kx + (x - kx) * t, my = ky + (y - ky) * t
  return { fur: `M${n(sx)} ${n(sy)}Q${n(kx)} ${n(ky)} ${n(x)} ${n(y)}`, line: `M${q(t, sx, kx, x)} ${q(t, sy, ky, y)}Q${n(mx)} ${n(my)} ${n(x)} ${n(y)}`, x, y }
}

// Every moving part: pose in, attributes out
function parts(p) {
  const o = {}, w = p.bw, h = p.bh, s = p.sw, b = p.bx
  o.all = { transform: `translate(${n(p.x)} ${n(p.y)})rotate(${n(p.roll)} 0 -40)scale(${n(1000 / p.sq) / 1000} ${n(p.sq * 1000) / 1000})` }
  o.shadow = { rx: n(max(w, abs(p.roll) * 1.3) * 1.16 * (1 + min(0, p.y + abs(p.roll) * .6) / 160)), cx: n(p.x + p.roll * .75) }
  const body = `M${n(b)} ${n(-h)}C${n(b + s * 1.1)} ${n(-h)} ${n(w * .98)} ${n(-h * .56)} ${n(w)} ${n(-h * .25)}C${n(w * 1.02)} -3 ${n(w * .7)} 0 0 0C${n(-w * .7)} 0 ${n(-w * 1.02)} -3 ${n(-w)} ${n(-h * .25)}C${n(-w * .98)} ${n(-h * .56)} ${n(b - s * 1.1)} ${n(-h)} ${n(b)} ${n(-h)}Z`
  o.clip = o.fill = o.edge = { d: body }
  o.marks = { transform: `scale(${n(w / .6) / 100} ${n(h / 1.26) / 100})` }
  o.bib = { cx: n(b * .6), cy: n(-h * .52), rx: n(s * .62 + 4), ry: n(h * .33), opacity: n(clamp((96 - w) / 10, 0, 1)) }
  const tail = tailPath(p), tip = tailPath(p, 7), front = p.wrap > .5
  for (const k of ['B', 'F']) {
    const on = (k === 'F') === front
    o['tail' + k] = { visibility: on ? 'visible' : 'hidden' }
    if (on) { o['tl' + k] = o['tc' + k] = o['tr' + k] = { d: tail }; o['tt' + k] = { d: tip } }
  }
  o.footL = { transform: `translate(${n(-w * .7)} -9)`, opacity: n(p.feet) }
  o.footR = { transform: `translate(${n(w * .7)} -9)`, opacity: n(p.feet) }
  for (const [k, side] of [['L', -1], ['R', 1]]) {
    const l = leg(p, side), up = clamp(-l.y / 50 - .4, 0, 1)
    o['leg' + k] = { opacity: n(p.legs), visibility: p.legs < .06 ? 'hidden' : 'visible' }
    o['ll' + k] = { d: l.line }; o['lf' + k] = { d: l.fur }
    o['paw' + k] = { transform: `translate(${n(l.x)} ${n(l.y)})scale(1 ${n((1 + up * .35) * 100) / 100})` }
    o['pad' + k] = { opacity: n(p.pads * up) }; o['toe' + k] = { opacity: n(1 - p.pads * up) }
  }
  o.neck = { transform: `translate(${n(p.hx * .75 + b * .25)} ${n(p.hy + 45)})rotate(${n(p.hr * .4)})`, opacity: n(clamp((-60 - p.hy) / 20, 0, 1)) }
  o.head = { transform: `translate(${n(p.hx)} ${n(p.hy)})rotate(${n(p.hr)})` }
  o.earL = { transform: `translate(${n(-38 - p.lx * 4)} ${n(-35 - p.ly * 3)})rotate(${n(-p.el)})scale(${n((1 + p.lx * .1) * 100) / -100} 1)` }
  o.earR = { transform: `translate(${n(38 - p.lx * 4)} ${n(-35 - p.ly * 3)})rotate(${n(p.er)})scale(${n((1 - p.lx * .1) * 100) / 100} 1)` }
  o.hmarks = { transform: `translate(${n(p.lx * 8)} ${n(p.ly * 6)})` }
  o.face = { transform: `translate(${n(p.lx * 12)} ${n(p.ly * 9)})` }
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
function markup(coat, wear, p) {
  const c = finish(coat), fancy = !!c.top, id = `cat${++made}`, o = parts(p)
  const at = (k, more = '') => `data-p="${k}"${Object.entries(o[k] ?? {}).map(([a, v]) => ` ${a}="${v}"`).join('')}${more}`
  const fill = k => fancy ? `url(#${id}${k})` : c.fur, blend = (k, from, to, box) => fancy ? `<linearGradient id="${id}${k}" gradientUnits="userSpaceOnUse" x1="0" x2="0" ${box}><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>` : ''
  const thick = c.plume ? 38 : c.fluffy ? 30 : 20, head = c.fluffy ? FLUFF : HEAD
  const tail = k => `<g ${at('tail' + k)} fill="none" stroke-linecap="round" stroke-linejoin="round"><path ${at('tl' + k)} stroke="${c.line}" stroke-width="${thick + 5}"/><path ${at('tc' + k)} stroke="${c.tail}" stroke-width="${thick}"/>${c.pattern === 'tabby' ? `<path ${at('tr' + k)} stroke="${c.marks}" stroke-width="${thick}" stroke-linecap="butt" stroke-dasharray="8 15" stroke-dashoffset="-22"/>` : ''}${c.tip !== c.tail ? `<path ${at('tt' + k)} stroke="${c.tip}" stroke-width="${thick}"/>` : ''}</g>`
  const foot = k => `<g ${at('foot' + k)}><ellipse rx="21" ry="12" fill="${c.paws}" stroke="${c.line}" stroke-width="2.5"/><path d="M-6 2v7M6 2v7" stroke="${c.line}" stroke-width="2.5" stroke-linecap="round"/></g>`
  const limb = k => `<g ${at('leg' + k)}><path ${at('ll' + k)} fill="none" stroke="${c.line}" stroke-width="31" stroke-linecap="round"/><path ${at('lf' + k)} fill="none" stroke="${fill('g')}" stroke-width="26" stroke-linecap="round"/>
    <g ${at('paw' + k)}><ellipse rx="17" ry="12" fill="${c.paws}" stroke="${c.line}" stroke-width="2.5"/><path ${at('toe' + k)} d="M-5 3v6M5 3v6" stroke="${c.line}" stroke-width="2.5" stroke-linecap="round"/><g ${at('pad' + k)} fill="#F2949F"><ellipse cy="3" rx="7" ry="5"/><circle cx="-9" cy="-3" r="2.8"/><circle cx="-3" cy="-6.5" r="2.8"/><circle cx="3" cy="-6.5" r="2.8"/><circle cx="9" cy="-3" r="2.8"/></g></g></g>`
  const ear = k => `<g ${at('ear' + k)}><path d="${EAR}" fill="${k === 'L' && c.pattern === 'patches' ? c.a : k === 'R' && c.pattern === 'patches' ? c.b : c.ears}" stroke="${c.line}" stroke-width="2.5" stroke-linejoin="round"/><path d="${EAR}" transform="translate(1 2)scale(.58)" fill="#F4A9AE"/></g>`
  const eye = k => `<g ${at('eye' + k)}><ellipse rx="16" ry="18" fill="${c.lash === '#2B2440' ? c.line : '#15131F'}"/><ellipse rx="14" ry="16" fill="${k === 'R' ? c.eye2 : c.eye}"/><ellipse ${at('pupil' + k)} ry="13" fill="#1D1830"/><g ${at('glint' + k)} fill="#fff"><circle cx="-5" cy="-7" r="4.8"/><circle cx="5" cy="6" r="2.4"/></g>${c.lashes ? `<path d="${k === 'L' ? 'M-14-8l-9-6M-10-14l-6-9' : 'M14-8l9-6M10-14l6-9'}" stroke="${c.lash}" stroke-width="3.5" stroke-linecap="round"/>` : ''}</g><path ${at('shut' + k)} fill="none" stroke="${c.lash}" stroke-width="4.5" stroke-linecap="round"/>`
  return `<defs><clipPath id="${id}b"><path ${at('clip')}/></clipPath><clipPath id="${id}h"><path d="${head}"/></clipPath>${blend('f', c.top, c.fur, 'y1="-50" y2="40"')}${blend('g', c.fur, c.low, 'y1="-110" y2="-8"')}</defs>
    <ellipse ${at('shadow')} cy="0" ry="11" fill="#2B2440" opacity=".16"/>
    <g ${at('all')}>${tail('B')}
      <g clip-path="url(#${id}b)"><path ${at('fill')} fill="${fill('g')}"/><g ${at('marks')}>${BODY_MARKS[c.pattern]?.(c) ?? ''}<path d="M62-130V4H-60C10 0 46-34 40-130z" fill="${c.shade}" opacity=".35"/></g>${c.bib ? `<ellipse ${at('bib')} fill="${c.pale}"/>` : ''}</g>
      <path ${at('edge')} fill="none" stroke="${c.line}" stroke-width="2.5"/>
      ${foot('L')}${foot('R')}<g data-p="legsBack">${limb('L')}${limb('R')}</g>${tail('F')}
      <g ${at('neck')}>${c.ruff ? `<path d="M-44-22Q-60-8-54 4L-42 4L-46 21L-29 19L-23 36L-9 28L0 42L9 28L23 36L29 19L46 21L42 4L54 4Q60-8 44-22Z" fill="${c.pale}" stroke="${c.line}" stroke-width="2.5" stroke-linejoin="round"/>` : ''}${NECK[wear] ?? ''}</g>
      <g ${at('head')}>${ear('L')}${ear('R')}
        <g clip-path="url(#${id}h)"><path d="${head}" fill="${fill('f')}"/><path d="M70-50V60H-50C30 50 56 20 44-50z" fill="${c.shade}" opacity=".3"/><g ${at('hmarks')}>${HEAD_MARKS[c.pattern]?.(c) ?? ''}</g></g>
        <path d="${head}" fill="none" stroke="${c.line}" stroke-width="2.5" stroke-linejoin="round"/>
        <g ${at('face')}>${c.bib && c.pattern !== 'tuxedo' ? `<path d="M0 17C12 10 27 17 26 29C25 40 10 43 0 40C-10 43-25 40-26 29C-27 17-12 10 0 17Z" fill="${c.pale}"/>` : ''}
          <g ${at('blushes')} fill="#F4788C"><ellipse cx="-46" cy="23" rx="9" ry="5.5"/><ellipse cx="46" cy="23" rx="9" ry="5.5"/></g>
          <path d="M-38 24l-38-7M-38 30l-37 3M38 24l38-7M38 30l37 3" stroke="${c.whisker}" stroke-width="2" stroke-linecap="round"/>
          ${eye('L')}${eye('R')}<path ${at('open')} fill="#8E2F47"/><path ${at('tongue')} fill="#F58A9B"/>
          <path d="M0 21v4.5q-7 8-13 1M0 25.5q7 8 13 1" fill="none" stroke="${c.mouth}" stroke-width="3" stroke-linecap="round"/>
          <path d="M-7 15Q0 12 7 15Q6 21 0 23Q-6 21-7 15Z" fill="#EE7F8E"/>${wear === 'glasses' ? GLASSES : ''}</g>
        ${HAT[wear] ?? ''}</g>
      <g data-p="legsFront"></g></g>`
}
const still = (base, more) => ({ ...POSES[base], sway: 0, beat: 0, ...more })
const coatOf = look => typeof look === 'string' ? COATS[look] : look

// A still picture, for cards and headings
export const MOODS = { awake: ['sit'], face: ['sit', { tl: .3 }], happy: ['sit', { happy: 1, blush: 1 }], asleep: ['curl'], loaf: ['loaf'] }
export const catPicture = (look, mood = 'awake', wear = 'none') =>
  `<svg viewBox="${mood === 'asleep' ? '-124 -140 248 164' : mood === 'face' ? '-82 -240 164 142' : '-120 -240 240 254'}" aria-hidden="true">${markup(coatOf(look), wear, still(...MOODS[mood]))}</svg>`

// ---- A living cat ----
// svg: an empty <svg> with its viewBox set. It stops by itself when the svg leaves the page.
// Options: look, wear, rest ('sit', 'loaf', 'curl' or 'peek'), at: { x, y, scale }, onact(name),
// places: { name: { x, y, scale, rest, act, quiet } } it may wander between (but not to a quiet one), and place: where it starts,
// only: the one list of things it does by itself, wait: seconds before the first, light: fewer frames, for many cats at once,
// shy (only small, quiet moves) and dozy (purrs in its sleep instead of waking when tapped)
export function liveCat(svg, options) {
  const cfg = { look: 'ginger', wear: 'none', rest: 'sit', at: { x: 0, y: 0, scale: 1 }, only: null, wait: 3, light: false, shy: false, dozy: false, onact() {}, ...options }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  svg.innerHTML = `<g data-cat transform="translate(${cfg.at.x} ${cfg.at.y})scale(${cfg.at.scale})"><g data-body></g><g data-toy visibility="hidden"><path data-string fill="none" stroke="#6B5B4B" stroke-width="2.5"/><g data-feather>${FEATHER}</g></g><g data-actor visibility="hidden"></g><g data-fx></g></g>`
  const area = svg.parentNode // touches anywhere near the cat are noticed
  const $ = s => svg.querySelector(s), body = $('[data-body]'), fxLayer = $('[data-fx]'), holder = $('[data-cat]'), actorLayer = $('[data-actor]')
  const pos = still(cfg.rest), vel = {}, KEYS = Object.keys(SIT)
  let nodes, last, cache, act = null, time = 0, next = cfg.wait, blinkAt = 2, purr = 0, petting = 0, stroked = 0, heartIn = 0
  let queue = [], here = { ...cfg.at }, place = cfg.place ?? null, trip = null, wander = 16, moved = '', near = false
  let look = null, toy = null, bat = null, frame = 0, before = 0, odd = made % 2 > 0, // cats side by side draw on different frames
     bits = []

  function dress() {
    body.innerHTML = markup(coatOf(cfg.look), cfg.wear, pos)
    nodes = {}; cache = {}; last = { L: false, R: false }
    body.querySelectorAll('[data-p]').forEach(e => { nodes[e.dataset.p] = e })
    draw()
  }
  function draw() {
    const o = parts(pos)
    for (const k in o) {
      const e = nodes[k]; if (!e) continue
      const was = cache[k] ??= {}
      for (const a in o[k]) if (was[a] !== o[k][a]) e.setAttribute(a, was[a] = o[k][a])
    }
    // a lifted paw passes in front of the face
    for (const [k, y] of [['L', pos.ply], ['R', pos.pry]]) { const up = y < -62; if (up !== last[k]) { last[k] = up; nodes[up ? 'legsFront' : 'legsBack'].append(nodes['leg' + k]) } }
  }
  function puff(kind, x, y) {
    if (calm || bits.length > 13) return
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'g')
    el.innerHTML = FX[kind]; fxLayer.append(el)
    const falls = ['crumb', 'drop', 'sand'].includes(kind)
    bits.push({ el, x, y, t: 0, life: kind === 'sand' ? 1.2 : falls ? .7 : kind === 'zed' ? 2.6 : 1.5, vx: kind === 'sand' ? Math.sign(x) * (30 + random() * 90) : (random() - .5) * (falls ? 90 : 46) + (kind === 'zed' ? 16 : 0), vy: kind === 'sand' ? -190 - random() * 60 : falls ? -60 : kind === 'zed' ? -26 : -52, g: falls ? 320 : 0, size: .8 + random() * .5 })
  }
  // Where the top of the head is now, allowing for a rolled over cat
  const crown = (dx = 0, dy = -48) => { const a = pos.roll * PI / 180, x = pos.hx + dx, y = pos.hy + dy + 40; return [pos.x + x * cos(a) - y * sin(a), pos.y - 40 + x * sin(a) + y * cos(a)] }

  function aim(t) {
    const want = { ...POSES[cfg.rest] }
    if (trip) {
      const s = sin(t * 15)
      Object.assign(want, POSES.trot, { lx: trip.dir * .9, gx: trip.dir * .6, hx: trip.dir * 12, hr: trip.dir * 3 })
      if (trip.leap) Object.assign(want, { sq: 1.1, plx: -34, ply: -52, prx: 34, pry: -52 })
      else { want.ply -= max(0, s) * 26; want.pry -= max(0, -s) * 26; want.bx += s * 3; want.sq += cos(t * 30) * .03 }
    } else if (toy) {
      Object.assign(want, POSES[toy.y < -150 ? 'reach' : 'crouch'])
      want.lx = want.gx = clamp((toy.x - want.hx) / 90, -1, 1); want.ly = want.gy = clamp((toy.y + 20 - want.hy) / 80, -1, 1)
      want.hr = want.lx * 7; want.bx = want.lx * 10; want.hx = want.lx * 14
      if (bat && !act) {
        const left = bat.side < 0, reach = bat.t < .2 ? 1 : 0, sx = want.bx + bat.side * 20, sy = -want.bh * .55
        const dx = toy.x - sx, dy = toy.y + 28 - sy, d = Math.hypot(dx, dy) || 1, r = min(d, 92)
        if (reach) { want[left ? 'plx' : 'prx'] = sx + dx / d * r; want[left ? 'ply' : 'pry'] = min(0, sy + dy / d * r + 10); want.pads = 1 }
      }
    } else if (look && cfg.rest !== 'curl') { want.lx = look.x * .75; want.ly = look.y * .7; want.gx = look.x; want.gy = look.y; want.pupil = .75 }
    if (act) {
      let key = {}
      for (const [at, k] of act.keys) if (act.t >= at) key = k
      const { base, ...rest } = key
      Object.assign(want, POSES[base ?? act.base ?? (cfg.rest === 'curl' ? 'sit' : cfg.rest)])
      for (const k in rest) k[0] === '+' ? want[k.slice(1)] += rest[k] : want[k] = rest[k]
      if (act.watch?.(act.t) && act.spot) { want.lx = want.gx = clamp((act.spot[0] - want.hx) / 90, -1, 1); want.ly = want.gy = clamp((act.spot[1] - want.hy) / 90, -1, 1) }
      if (toy && act.name === 'pounce') want.lx = want.gx = clamp(toy.x / 90, -1, 1)
      act.move?.(act.t, want)
    } else if (petting > 0) {
      want.happy = cfg.rest === 'curl' ? .6 : 1; want.open = 0; want.blush = 1; want.gx = want.gy = 0
      if (look) { want.hx += look.x * 13; want.hr += look.x * 11; want.hy -= cfg.rest === 'sit' ? 5 : 2; want.lx = look.x * .5; want.ly = look.y * .3 }
      want.el += 12; want.er += 12
    }
    const slow = cfg.rest === 'curl' && !act, breath = sin(t * (slow ? 1.7 : 2.6)) * (slow ? 2.4 : 1.5)
    want.bh += breath; want.hy -= breath * (slow ? .4 : 1)
    return want
  }
  function step(dt) {
    time += dt
    if (trip) {
      trip.t = min(1, trip.t + dt / trip.time)
      const k = trip.t, e = k * k * (3 - 2 * k), { from, to } = trip
      here = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e - (trip.leap ? sin(k * PI) * 70 : abs(sin(time * 15)) * 7), scale: from.scale + (to.scale - from.scale) * e }
      if (k === 1) { here = { ...to }; cfg.rest = to.rest ?? 'sit'; const then = trip.then ?? to.act; trip = null; next = 2; if (then) play(then, true) }
    } else if (cfg.places && !toy && !act && petting <= 0 && !down && (wander -= dt) < 0) {
      const names = Object.keys(cfg.places).filter(k => k !== place && !cfg.places[k].quiet)
      if (names.length) go(pick(names))
    }
    if (trip) { /* busy */ } else if (act) {
      const was = act.t; act.t += dt
      for (const [at, kind] of act.fx ?? []) if (was <= at && act.t > at) { if (kind === 'sand') { for (const side of [-1, 1]) puff(kind, side * (46 + random() * 18), -16); continue }
        if (kind === 'whiff') { puff(kind, 74 + random() * 20, -40); continue }
        const low = kind === 'crumb' || kind === 'drop'; puff(kind, ...crown(low ? (random() - .5) * 40 : (random() - .5) * 90, low ? 34 : -50)) }
      if (act.t >= act.len) { const { after } = act; act = null; actorLayer.setAttribute('visibility', 'hidden'); next = 2 + random() * 3; if (queue.length) play([...queue], true); else if (after && place !== after) go(after) }
    } else if (toy) {
      if (bat) { bat.t += dt; if (bat.t > .5) bat = null }
      else if ((next -= dt) < 0) { next = .25 + random() * .6; if (toy.y < -120 && random() < .22) play('pounce'); else bat = { t: 0, side: toy.x < pos.hx ? -1 : 1 } }
    } else if (petting <= 0 && (next -= dt) < 0) {
      next = 3 + random() * 4
      if (coatOf(cfg.look).twinkle) { puff('star', ...crown(-60, -30)); puff('star', ...crown(64, 40)) }
      if (cfg.only) play(pick(cfg.only), true)
      else if (cfg.rest === 'curl') puff('zed', ...crown(-20, -46))
      else if (cfg.shy) play(pick(['glance', 'tilt', 'slowBlink', 'twitch']), true)
      else if (cfg.rest === 'sit') play(random() < .3 ? 'twitch' : random() < .25 ? pick(['sneeze', 'peekaboo', 'dance', 'butterfly', 'nuzzle']) : pick(coatOf(cfg.look).habits ?? ['glance', 'tilt', 'slowBlink', 'wash']), true)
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
    draw(); Object.assign(pos, real); stand()
    for (const b of bits) { b.t += dt; b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; const k = b.t / b.life; b.el.setAttribute('transform', `translate(${n(b.x)} ${n(b.y)})scale(${n(b.size * min(1, k * 6) * 100) / 100})`); b.el.setAttribute('opacity', n(min(1, (1 - k) * 3))); if (k >= 1) b.el.remove() }
    bits = bits.filter(b => b.t < b.life)
    if (toy) {
      if (!toy.held) { toy.x = sin(time * 1.3) * 95; toy.y = -130 + sin(time * 2.1) * 75 }
      $('[data-string]').setAttribute('d', `M${n(toy.x * .5 + 90)} -330Q${n(toy.x * .7 + 60)} ${n(toy.y - 60)} ${n(toy.x)} ${n(toy.y)}`)
      $('[data-feather]').setAttribute('transform', `translate(${n(toy.x)} ${n(toy.y)})rotate(${n(sin(time * 5) * 14)})`)
    }
  }
  function stand() {
    const s = `translate(${n(here.x)} ${n(here.y)})scale(${n(here.scale * pos.z * 1000) / 1000})`
    if (s !== moved) holder.setAttribute('transform', moved = s)
    if (near !== (near = pos.z > 1.15)) area.classList.toggle('close', near) // whatever is in front steps aside
  }
  // Trot or jump to one of its places, then do something there
  function go(name, then) {
    const to = cfg.places?.[name]; if (!to) return false
    if (toy) setToy(false)
    act = null; queue = []; petting = 0; actorLayer.setAttribute('visibility', 'hidden'); wander = 14 + random() * 14
    if (name === place && !trip) { cfg.rest = to.rest ?? 'sit'; if (then ?? to.act) play(then ?? to.act, true); return true }
    place = name
    if (calm) { here = { ...to }; cfg.rest = to.rest ?? 'sit'; Object.assign(pos, POSES[cfg.rest]); draw(); stand(); return true }
    const far = Math.hypot(to.x - here.x, to.y - here.y)
    trip = { from: { ...here }, to, t: 0, then, dir: Math.sign(to.x - here.x), leap: abs(to.y - here.y) > 90, time: .35 + far / 330 }
    return true
  }
  function setToy(on) { toy = on && !calm ? { x: 60, y: -150, held: false } : null; bat = null; act = null; $('[data-toy]').setAttribute('visibility', toy ? 'visible' : 'hidden') }
  function tick(now) {
    if (!svg.isConnected) return stop()
    frame = requestAnimationFrame(tick)
    // a resting cat is drawn on every other frame, to save the battery
    const resting = !trip && !act && !toy && petting <= 0 && !bits.length
    if ((resting || cfg.light) && (odd = !odd)) return
    const dt = min(.05, (now - before) / 1000); before = now
    if (dt > 0) step(dt)
  }
  // A list of names is played one after another
  function play(name, quiet) {
    queue = Array.isArray(name) ? name.slice(1) : []
    if (Array.isArray(name)) name = name[0]
    if (!ACTS[name]) return
    if (calm) { if (quiet) return; const k = ACTS[name].keys.at(-2)?.[1] ?? {}; Object.assign(pos, POSES[k.base ?? ACTS[name].base ?? 'sit'], Object.fromEntries(Object.entries(k).filter(([p]) => p in SIT))); draw(); clearTimeout(play.t); play.t = setTimeout(() => { Object.assign(pos, POSES[cfg.rest]); draw() }, 1500); return }
    act = { ...ACTS[name], name, t: 0 }; petting = 0; actorLayer.setAttribute('visibility', 'hidden')
    if (act.actor) actorLayer.innerHTML = ACTOR[act.actor]
    if (!quiet) cfg.onact(name)
  }

  // ---- Touch ----
  let down = null
  const where = e => { const r = (down?.box ?? svg.getBoundingClientRect()), v = svg.viewBox.baseVal, k = min(r.width / v.width, r.height / v.height); return [((e.clientX - r.left - (r.width - v.width * k) / 2) / k + v.x - here.x) / here.scale, ((e.clientY - r.top - (r.height - v.height * k) / 2) / k + v.y - here.y) / here.scale] }
  const watch = (x, y) => { look = { x: clamp((x - pos.hx) / 110, -1, 1), y: clamp((y - pos.hy) / 110, -1, 1) } }
  const on = {
    pointerdown(e) {
      if (e.target.closest('button, [data-act]') || trip) return
      wander = max(wander, 10)
      const box = svg.getBoundingClientRect(); down = { box }
      const [x, y] = where(e), hit = !!e.target.closest('[data-body]')
      Object.assign(down, { x, y, hit, moved: 0 }); stroked = 0
      if (hit || toy) area.setPointerCapture(e.pointerId)
      if (toy) Object.assign(toy, { held: true, x, y }); else watch(x, y)
    },
    pointermove(e) {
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
      if (stroked > 500 && y > pos.hy + 55 && cfg.rest === 'sit' && !act) play('tummy')
    },
    pointerup() {
      if (!down) return
      const { x, y, hit, moved } = down; down = null
      if (toy) { toy.held = false; return }
      if (hit && moved < 14) {
        const nx = x - pos.hx, ny = y - pos.hy
        if (cfg.dozy) { petting = 1.6; cfg.onact('stroke') }
        else if (cfg.rest === 'curl') { play('wake'); cfg.rest = 'sit' }
        else if (cfg.shy) { play(pick(['tilt', 'slowBlink']), true); cfg.onact('stroke') }
        else if (abs(nx) < 17 && ny > 2 && ny < 36) play('boop')
        else if (y > pos.hy + 60) play(pick(['knead', 'tummy']))
        else play(pick(['meow', 'tilt', 'slowBlink']))
      }
      setTimeout(() => { if (!down) look = null }, 900)
    },
    pointercancel() { down = null; look = null; if (toy) toy.held = false },
    pointerleave(e) { if (e.pointerType === 'mouse' && !down) { look = null; if (toy) toy.held = false } }
  }
  for (const k in on) area.addEventListener(k, on[k])
  const wake = () => { cancelAnimationFrame(frame); if (!document.hidden && !calm) { before = performance.now(); frame = requestAnimationFrame(tick) } }
  document.addEventListener('visibilitychange', wake)
  const stop = () => { cancelAnimationFrame(frame); document.removeEventListener('visibilitychange', wake); for (const k in on) area.removeEventListener(k, on[k]) }
  dress(); wake()

  return {
    play, go,
    rest(name) { cfg.rest = name; act = null; next = 1.5; if (toy) setToy(false); if (calm) { Object.assign(pos, POSES[name]); draw() } },
    toy: setToy,
    wear(change) { Object.assign(cfg, change); dress() },
    get resting() { return cfg.rest }, get playing() { return !!toy }, get place() { return place },
    step, // for tests: move on by hand
    stop
  }
}
