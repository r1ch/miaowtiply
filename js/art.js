// All the artwork, drawn here as inline SVG.
import { COATS } from './coats.js'

// Knees under a blanket, for a cat on your lap
const LAP = `<g transform="translate(400 530)"><path d="M-190 70c0-70 50-92 100-88 34 2 60 14 90 14s56-12 90-14c50-4 100 18 100 88v400h-380z" fill="#5B6FA8"/>
  <path d="M0-4v474M-120-14l-14 84v400M120-14l14 84v400" stroke="#4A5C90" stroke-width="5"/><path d="M-170 32h340" stroke="#F2C14B" stroke-width="7" stroke-dasharray="16 12"/></g>`

const ITEMS = {
  garden: `<rect x="28" y="84" width="258" height="354" rx="8" fill="#fff"/><rect x="40" y="96" width="234" height="342" fill="#9AD8F4"/><circle cx="88" cy="134" r="18" fill="#FFE07A"/><g fill="#fff"><ellipse cx="206" cy="132" rx="28" ry="10"/><ellipse cx="190" cy="124" rx="16" ry="10"/></g>
    <path d="M40 250q60-44 120-12 60-34 114 4v196H40z" fill="#8CCB74"/><path d="M40 300q110-38 234 0v138H40z" fill="#6FB65C"/>
    <path d="M206 250h12v-54h-12z" fill="#8F5B34"/><circle cx="212" cy="184" r="30" fill="#4E9A55"/><circle cx="192" cy="196" r="18" fill="#4E9A55"/><g fill="#E2655A"><circle cx="200" cy="182" r="5"/><circle cx="222" cy="174" r="5"/><circle cx="220" cy="198" r="5"/></g>
    <path d="M62 290v-34M82 290v-42M102 290v-32" stroke="#4E9A55" stroke-width="5"/><circle cx="62" cy="252" r="10" fill="#F08AB0"/><circle cx="82" cy="242" r="10" fill="#FFD25E"/><circle cx="102" cy="254" r="10" fill="#9484C6"/><g fill="#fff"><circle cx="62" cy="252" r="3.5"/><circle cx="82" cy="242" r="3.5"/><circle cx="102" cy="254" r="3.5"/></g>
    <path d="M150 262q8-14 18-3 11-10 16 4-2 12-17 15-15-3-17-16z" fill="#fff" opacity=".9"/>
    <g class="night-sky"><path d="M40 96h234v342H40z" fill="#1E2860" opacity=".66"/><path d="M96 112a24 24 0 1 0 14 38a19 19 0 0 1-14-38z" fill="#FFF1BF"/><path d="M196 112l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5zM246 138l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM132 150l2 4 4 2-4 2-2 4-2-4-4-2 4-2zM178 158l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill="#fff"/></g><rect data-act="sky" x="46" y="100" width="84" height="70" fill="transparent"/>
    <path d="M152 96h10v342h-10z" fill="#fff"/><path d="M162 340h112v98H162z" fill="#fff"/><rect x="240" y="352" width="42" height="60" rx="14" fill="#7C6BB0"/><path class="sway" d="M246 362q0-4 15-4t15 4v38h-30z" fill="#DCEBFA"/>`,
  certificate: `<path d="M578 62l-34 20M578 62l34 20" stroke="#6B5B4B" stroke-width="3"/><circle cx="578" cy="62" r="4" fill="#6B5B4B"/><rect x="526" y="80" width="104" height="74" rx="5" fill="#D99F26"/><rect x="534" y="88" width="88" height="58" fill="#FFFBEF"/><path d="M546 100h64M554 110h48" stroke="#4A5C90" stroke-width="5" stroke-linecap="round"/><g fill="#BF3F63"><ellipse cx="562" cy="134" rx="7" ry="5.5"/><circle cx="553" cy="128" r="3"/><circle cx="559" cy="122" r="3"/><circle cx="566" cy="122" r="3"/><circle cx="571" cy="128" r="3"/></g><path d="M596 132l-5 16 7-4 7 4-5-16z" fill="#24785A"/><circle cx="598" cy="128" r="9" fill="#2F9A73"/>`,
  perch: `<path d="M292 262h216v20H292z" fill="#B77B4B"/><path d="M304 244h192q12 0 12 18H292q0-18 12-18z" fill="#F08A7B"/><path d="M322 282v22l-14-22M478 282v22l14-22" fill="#8F5B34"/>`,
  tree: `<path d="M676 158h22v292h-22zM728 262h20v188h-20z" fill="#D9BE94"/><path d="M676 180h22M676 200h22M676 220h22M676 240h22M676 300h22M676 320h22M676 340h22M728 290h20M728 310h20M728 400h20" stroke="#B7976A" stroke-width="5"/><rect x="636" y="144" width="98" height="20" rx="10" fill="#7C6BB0"/><rect x="690" y="248" width="96" height="20" rx="10" fill="#7C6BB0"/><rect x="630" y="356" width="130" height="78" rx="12" fill="#9484C6"/><circle cx="676" cy="398" r="26" fill="#43386B"/><rect x="624" y="434" width="162" height="20" rx="8" fill="#7C6BB0"/>`,
  post: `<rect x="560" y="290" width="30" height="156" fill="#D9BE94"/><path d="M560 308h30M560 326h30M560 344h30M560 362h30M560 380h30M560 398h30M560 416h30" stroke="#B7976A" stroke-width="5"/><rect x="546" y="276" width="58" height="20" rx="10" fill="#E2655A"/><rect x="524" y="440" width="102" height="18" rx="8" fill="#E2655A"/><path d="M604 290v40" stroke="#6B5B4B" stroke-width="3"/><circle cx="604" cy="338" r="10" fill="#F2C14B"/>`,
  carrier: `<path d="M92 300q0-26 46-26t46 26" fill="none" stroke="#3F6E75" stroke-width="12"/><rect x="36" y="298" width="204" height="142" rx="26" fill="#58979F"/><rect x="36" y="362" width="204" height="12" fill="#3F6E75"/><rect x="70" y="316" width="136" height="110" rx="18" fill="#1F3338"/>`,
  bed: `<ellipse cx="170" cy="512" rx="124" ry="44" fill="#C9576B"/><ellipse cx="170" cy="500" rx="98" ry="28" fill="#F6D9CF"/><path d="M48 506c0 62 244 62 244 0-20 30-224 30-244 0z" fill="#E27386"/>`,
  litter: `<path d="M570 500h200l-18 62H588z" fill="#5FA777"/><path d="M584 500h172l-6 16H590z" fill="#E9DFC9"/><rect x="560" y="490" width="220" height="14" rx="7" fill="#48895F"/><path d="M736 486l26-44" stroke="#F2C14B" stroke-width="8" stroke-linecap="round"/>`,
  bowls: `<path d="M322 548h82l-12 32h-58z" fill="#3F86C6"/><path d="M424 548h82l-12 32h-58z" fill="#E4793E"/><ellipse cx="363" cy="548" rx="41" ry="9" fill="#2F6797"/><ellipse cx="465" cy="548" rx="41" ry="9" fill="#B75B2A"/>`,
  food: `<path d="M482 372h62l8 88h-78z" fill="#F2C14B"/><path d="M482 372l-4-14 12 6 11-8 12 8 11-8 12 8 12-6-4 14z" fill="#D99F26"/><ellipse cx="513" cy="420" rx="23" ry="21" fill="#fff"/><path d="M500 420q10-14 22 0l8-7v14l-8-7q-12 14-22 0z" fill="#3F86C6"/>`,
  feather: `<g transform="translate(-92 8)"><path d="M286 568l74-92" stroke="#8F5B34" stroke-width="7" stroke-linecap="round"/><g class="sway"><path d="M360 476q20-4 24 16" fill="none" stroke="#6B5B4B" stroke-width="3"/><path d="M384 490c-20 10-20 32-8 44 14-10 18-28 8-44z" fill="#D0519A"/><path d="M384 490c16 10 22 26 16 40-14-4-22-22-16-40z" fill="#4FB0C6"/></g></g>`
}
// The near side of the tray again, in front of a cat standing in it
const TRAY_FRONT = '<path d="M574.6 516h190.8l-13.4 46H588z" fill="#5FA777"/>'
const FULL = {
  water: '<ellipse cx="363" cy="547" rx="34" ry="6" fill="#9FD8F2"/>',
  feed: '<path d="M434 547q8-15 18-9 10-11 22 0 16-4 22 9z" fill="#8A5A38"/>'
}
const DRAW_ORDER = ['garden', 'certificate', 'perch', 'tree', 'post', 'carrier', 'food', 'bed', 'litter', 'feather', 'bowls']

// Where the living cat goes, for each level of trust. Hiding has no cat to animate, only eyes in the carrier.
export const spot = ({ level, lap }) => level === 'hiding' ? null
  : level === 'peeking' ? { rest: 'peek', shy: true, at: { x: 138, y: 424, scale: .62 } }
  : lap ? { rest: 'curl', dozy: true, at: { x: 404, y: 530, scale: 1.1 } }
  : { rest: 'sit', at: PLACES.rug }

// Places a cat that is out and about can go, once they are in the home
// way: how it gets there from the floor, out: how it gets back down
const FLOOR = { x: 585, y: 500, scale: 1.1 }
const PLACES = {
  rug: { x: 405, y: 522, scale: 1.3 },
  bed: { x: 172, y: 520, scale: 1.02, rest: 'curl' },
  post: { x: 548, y: 466, scale: 1.05, act: 'scratch' },
  perch: {
    x: 400, y: 252, scale: .8, rest: 'loaf', by: 'leap', out: [{ x: 430, y: 500, scale: 1.2, by: 'leap' }],
    // by way of the scratching post, if there is one
    way: has => has.post ? [{ x: 510, y: 474, scale: 1.05 }, { x: 575, y: 282, scale: .85, by: 'leap' }] : [{ x: 560, y: 480, scale: 1.1 }]
  },
  tree: {
    x: 685, y: 150, scale: .68, rest: 'loaf', by: 'leap', out: [{ x: 650, y: 360, scale: .74, by: 'leap' }, { ...FLOOR, by: 'leap' }],
    way: () => [FLOOR, { x: 656, y: 362, scale: .74, by: 'leap' }, { x: 676, y: 322, scale: .68, by: 'climb', dir: 1 }, { x: 676, y: 236, scale: .68, by: 'climb', dir: 1 }]
  },
  // out through the cat flap, to sit on the grass
  garden: {
    x: 218, y: 296, scale: .38, act: 'butterfly', way: () => [{ x: 300, y: 462, scale: .9 }, { x: 262, y: 414, scale: .4, by: 'flap' }, { x: 256, y: 300, scale: .36, by: 'hidden' }],
    out: [{ x: 256, y: 300, scale: .36 }, { x: 262, y: 414, scale: .4, by: 'flap' }, { x: 300, y: 462, scale: .9 }]
  },
  eating: { x: 366, y: 534, scale: 1.12, quiet: true },     // beside each bowl
  drinking: { x: 264, y: 534, scale: 1.12, quiet: true },
  litter: { x: 668, y: 514, scale: .92, quiet: true, act: 'dig', by: 'leap', way: () => [{ x: 520, y: 528, scale: 1.1 }], out: [{ x: 520, y: 528, scale: 1.1, by: 'leap' }] },   // in the tray
  tray: { x: 478, y: 528, scale: 1.15, quiet: true, act: 'mess' }    // beside it, for a look
}
const NEEDS = { tray: 'litter', eating: 'bowls', drinking: 'bowls' }
export const places = items => Object.fromEntries(Object.entries(PLACES).filter(([id]) => id === 'rug' || items.includes(NEEDS[id] ?? id)))

// ---- Food and litter ----

// A bag with a window that shows how much is left
const BAGS = { food: ['#F2C14B', '#D99F26', '#8A5A38', '<path d="M28 34q12-15 24 0l8-7v14l-8-7q-12 15-24 0z" fill="#3F86C6"/>'], litter: ['#7FA8D9', '#4F7DB5', '#E9DFC9', '<g fill="#4F7DB5"><ellipse cx="40" cy="39" rx="7" ry="5.5"/><circle cx="31" cy="33" r="3"/><circle cx="37" cy="27" r="3"/><circle cx="43" cy="27" r="3"/><circle cx="49" cy="33" r="3"/></g>'] }
export function bagPicture(kind, { of, left }) {
  const [main, dark, inside, badge] = BAGS[kind], h = 36 * left / of
  return `<svg class="bag" viewBox="0 0 80 110" aria-hidden="true"><path d="M8 12h64l6 92q1 4-4 4H6q-5 0-4-4z" fill="${main}"/><path d="M8 12L5 2l11 5 12-6 12 6 12-6 12 6 11-5-3 10z" fill="${dark}"/><ellipse cx="40" cy="34" rx="25" ry="18" fill="#fff"/>${badge}<rect x="14" y="60" width="52" height="40" rx="7" fill="#fff" stroke="${dark}" stroke-width="3"/><rect x="16" y="${98 - h}" width="48" height="${h}" rx="5" fill="${inside}"/></svg>`
}
const clump = (x, y, s = 1) => `<path transform="translate(${x} ${y})scale(${s})" d="M-15 7q-4-10 6-12 3-9 12-5 12-1 11 8 5 8-5 10h-19q-5 0-5-1z" fill="#8A6A48" stroke="#6B4F33" stroke-width="2"/>`
export const clumpPicture = `<svg viewBox="-22 -18 44 32" aria-hidden="true">${clump(0, 0)}</svg>`
export const trayPicture = '<svg viewBox="0 0 320 170" preserveAspectRatio="none" aria-hidden="true"><rect x="2" y="2" width="316" height="166" rx="26" fill="#48895F"/><rect x="14" y="13" width="292" height="144" rx="18" fill="#E9DFC9"/><path d="M40 36h10M92 130h12M150 24h10M210 138h12M270 40h10M288 104h8M26 92h8M180 84h8M118 62h8" stroke="#CDBF9F" stroke-width="5" stroke-linecap="round"/></svg>'
export const bowlPicture = '<svg viewBox="0 0 160 100" aria-hidden="true"><path d="M4 30h152l-22 64q-1 4-6 4H32q-5 0-6-4z" fill="#E4793E"/><ellipse cx="80" cy="30" rx="76" ry="20" fill="#B75B2A"/><ellipse cx="80" cy="32" rx="62" ry="13" fill="#9C4A20"/></svg>'
// Food falling into the bowl in the room, while the cat watches
const POUR = `<g class="pour"><g transform="translate(560 420)rotate(-112)scale(.95)"><path d="M-36-48h72l6 96h-84z" fill="#F2C14B"/><path d="M-36-48l-3-10 11 5 12-6 12 6 12-6 12 6 11-5-3 10z" fill="#D99F26"/><ellipse cy="4" rx="24" ry="20" fill="#fff"/></g><g fill="#8A5A38">${[0, 1, 2, 3, 4, 5].map(i => `<circle class="bit" style="animation-delay:${.5 + i * .18}s" cx="${460 + i * 7 % 24}" cy="430" r="6"/>`).join('')}</g></g>`

// cat: { look, level, lap, shiny } or null. The cat gets a layer of its own, so the room is not redrawn as it moves.
export function room({ items, justBought, cat, done = {}, clumps = 0, pour, label }) {
  const has = id => items.includes(id), hiding = cat?.level === 'hiding', out = cat && !hiding && cat.level !== 'peeking'
  const drawn = DRAW_ORDER.filter(has).map(id => `<g class="${id === justBought ? 'arrive' : ''}" ${out && !cat.lap && PLACES[id] && !PLACES[id].quiet ? `data-act="use" data-id="${id}"` : id === 'certificate' ? 'data-act="bow"' : ''}>${ITEMS[id]}</g>`).join('')
  const mess = has('litter') ? `<g class="mess">${[626, 690, 656, 722, 598].slice(0, clumps).map((x, i) => clump(x, 499 + i % 2 * 4, .8)).join('')}</g>` : ''
  const eye = x => `<circle cx="${x}" cy="374" r="12" fill="${COATS[cat.look].eye}"/><ellipse cx="${x}" cy="374" rx="5" ry="10" fill="#111"/><circle cx="${x - 4}" cy="369" r="3" fill="#fff"/>`
  const inCarrier = hiding ? `<g class="cat" data-act="pet"><rect x="70" y="316" width="136" height="110" rx="18" fill="transparent"/><g class="blink">${eye(119)}${eye(157)}</g></g>` : ''
  const bowls = has('bowls') && !cat?.lap ? (out ? ITEMS.bowls : '') + (done.water ? FULL.water : '') + (done.feed ? FULL.feed : '') : ''
  const sparkle = out && cat.shiny ? '<g class="sparkle" fill="#FFE07A"><path d="M270 300l6 14 14 6-14 6-6 14-6-14-14-6 14-6zM540 270l5 12 12 5-12 5-5 12-5-12-12-5 12-5zM530 400l4 9 9 4-9 4-4 9-4-9-9-4 9-4z"/></g>' : ''
  return `<svg class="room" viewBox="0 0 800 600" role="img" aria-label="${label}">
    <rect x="-900" y="-600" width="2600" height="1050" fill="#BFE0DA"/><path d="M-900 60h2600M-900 180h2600M-900 300h2600" stroke="#B2D6CF" stroke-width="26"/>
    <rect x="-900" y="436" width="2600" height="900" fill="#D8A673"/><path d="M-900 482h2600M-900 534h2600" stroke="#C48F5C" stroke-width="3"/><rect x="-900" y="428" width="2600" height="14" fill="#fff"/>
    <rect x="300" y="66" width="200" height="180" rx="8" fill="#fff"/><rect x="314" y="80" width="172" height="152" fill="#8FD0F0"/><path d="M314 232v-34q40-34 84-8 40-28 88-2v44z" fill="#7DBB6B"/>${has('garden') ? '<path d="M424 120q4-14 18-10 10-12 20 0 14-2 14 10z" fill="#fff"/>' : '<circle cx="452" cy="112" r="17" fill="#FFE07A"/>'}
    <g class="night-sky"><rect x="314" y="80" width="172" height="152" fill="#28336B"/><path d="M314 232v-34q40-34 84-8 40-28 88-2v44z" fill="#2F5A52"/>${has('garden') ? '' : '<path d="M456 92a21 21 0 1 0 12 33a17 17 0 0 1-12-33z" fill="#FFF1BF"/>'}<path d="M336 100l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5zM376 122l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM420 172l2 4 4 2-4 2-2 4-2-4-4-2 4-2zM350 168l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z" fill="#fff"/></g>
    <path d="M400 80v152M314 156h172" stroke="#fff" stroke-width="9"/><rect data-act="sky" x="408" y="80" width="78" height="72" fill="transparent"/>
    <path d="M254 430v-14a14 14 0 0 1 28 0v14zM486 430v-14a14 14 0 0 1 28 0v14z" fill="#54433F"/>
    <g transform="translate(${has('garden') ? '580 -66' : '0 0'})"><g data-act="picture"><rect x="70" y="90" width="130" height="96" rx="6" fill="#B77B4B"/><rect x="82" y="102" width="106" height="72" fill="#FBF0D9"/><g fill="#E2655A"><circle cx="135" cy="146" r="14"/><circle cx="113" cy="132" r="7"/><circle cx="128" cy="121" r="7"/><circle cx="143" cy="121" r="7"/><circle cx="158" cy="132" r="7"/></g></g></g>
    <ellipse cx="400" cy="516" rx="220" ry="50" fill="#7C9CCB"/><ellipse cx="400" cy="516" rx="184" ry="38" fill="none" stroke="#DCE8F7" stroke-width="5" stroke-dasharray="18 12"/>
    ${drawn}${mess}${inCarrier}${cat?.lap ? LAP : ''}${cat && !hiding ? '' : bowls}
  </svg>${cat && !hiding ? `<svg class="over" id="cat" viewBox="0 0 800 600" role="img" aria-label="Your cat"></svg><svg class="over front" viewBox="0 0 800 600" aria-hidden="true">${out && !cat.lap && has('litter') ? TRAY_FRONT : ''}${bowls}${pour && !cat.lap ? POUR : ''}${sparkle}</svg>` : ''}`
}

// Little picture of one item for the shop
const BOX = { garden: '20 78 274 366', certificate: '520 56 116 104', perch: '284 232 232 84', tree: '616 136 180 326', post: '516 268 120 198', carrier: '28 260 220 190', bed: '40 446 260 116', litter: '552 434 236 136', bowls: '314 530 200 58', food: '466 348 94 120', feather: '186 474 130 110' }
export const itemIcon = id => `<svg viewBox="${BOX[id]}" aria-hidden="true">${ITEMS[id]}</svg>`

export const coin = '<svg class="coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#D99F26"/><circle cx="12" cy="12" r="8.5" fill="#FFD25E"/><g fill="#B97D12"><ellipse cx="12" cy="14.5" rx="3.6" ry="2.8"/><circle cx="7.6" cy="11.4" r="1.5"/><circle cx="10.4" cy="8.8" r="1.5"/><circle cx="13.6" cy="8.8" r="1.5"/><circle cx="16.4" cy="11.4" r="1.5"/></g></svg>'
export const paw = '<svg class="paw" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><ellipse cx="12" cy="16" rx="6" ry="4.8"/><circle cx="4.8" cy="10.8" r="2.5"/><circle cx="9.3" cy="6.4" r="2.5"/><circle cx="14.7" cy="6.4" r="2.5"/><circle cx="19.2" cy="10.8" r="2.5"/></svg>'

// Jo from the adoption centre, with a kitten who came along
const eyeOf = x => `<ellipse cx="${x}" cy="114" rx="10" ry="12.5" fill="#2B2440"/><circle cx="${x - 3}" cy="109" r="4.2" fill="#fff"/><circle cx="${x + 3.5}" cy="118" r="1.8" fill="#fff"/>`
const jo = { skin: '#E8AE87', line: '#8A5039', hair: '#5B3A34', dark: '#3E2625', top: '#3E9C8A', seam: '#27695D', kit: '#F0A057', kitLine: '#A35F32' }
export const visitor = `<svg viewBox="0 0 240 300" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">
  <g transform="translate(0 9)" fill="${jo.hair}" stroke="${jo.dark}" stroke-width="3"><circle cx="120" cy="30" r="25"/><path d="M120 34C70 34 48 72 50 112C51 140 42 158 52 172C66 186 174 186 188 172C198 158 189 140 190 112C192 72 170 34 120 34Z"/></g>
  <path transform="translate(0 9)" d="M100 26q16-14 34-4" fill="none" stroke="#7B5148" stroke-width="5"/>
  <path d="M22 302C22 234 48 200 92 194h56c44 6 70 40 70 108z" fill="${jo.top}" stroke="${jo.seam}" stroke-width="3"/>
  <path d="M107 160h26v36q-13 16-26 0z" fill="#D2936D" stroke="${jo.line}" stroke-width="3"/><path d="M90 194q30 34 60 0l8 8q-38 46-76 0z" fill="#FFF3DF" stroke="${jo.seam}" stroke-width="3"/>
  <g transform="translate(0 9)"><g fill="${jo.skin}" stroke="${jo.line}" stroke-width="3"><circle cx="63" cy="120" r="10"/><circle cx="177" cy="120" r="10"/><path d="M120 54C156 54 176 78 175 112C174 150 148 172 120 172S66 150 65 112C64 78 84 54 120 54Z"/></g>
  <circle cx="62" cy="135" r="4.5" fill="#FFD25E"/><circle cx="178" cy="135" r="4.5" fill="#FFD25E"/>
  <path d="M63 108C60 66 86 44 122 44C158 44 180 66 177 108C168 98 160 86 156 74C138 88 112 92 92 86C84 92 72 98 63 108Z" fill="${jo.hair}" stroke="${jo.dark}" stroke-width="3"/><path d="M88 66q20-14 46-10" fill="none" stroke="#7B5148" stroke-width="5"/>
  <g class="blink">${eyeOf(98)}${eyeOf(142)}</g><path d="M90 106l-8-5M150 106l8-5" stroke="#2B2440" stroke-width="3"/>
  <path d="M86 94q9-9 20-4M134 90q11-5 20 4" fill="none" stroke="${jo.dark}" stroke-width="3.5"/>
  <g fill="#F0788A" opacity=".5"><ellipse cx="82" cy="134" rx="10" ry="6.5"/><ellipse cx="158" cy="134" rx="10" ry="6.5"/></g>
  <path d="M116 127q4 4 8 0" fill="none" stroke="${jo.line}" stroke-width="3"/><path d="M101 138Q120 146 139 138Q136 160 120 160T101 138Z" fill="#8E2F47" stroke="${jo.line}" stroke-width="2.5"/><path d="M106 141Q120 146 134 141L132 147Q120 150 108 147Z" fill="#fff"/><path d="M111 156q9-7 18 0q-9 6-18 0z" fill="#F58A9B"/></g>
  <g fill="${jo.kit}" stroke="${jo.kitLine}" stroke-width="2.5"><path d="M84 302c-4-34 12-50 36-50s40 16 36 50z"/><path d="M92 226l0-28 22 14zM148 226l0-28-22 14z"/><path d="M120 206c24 0 38 12 38 28s-14 28-38 28-38-12-38-28 14-28 38-28z"/></g>
  <path d="M96 219l0-13 10 7zM144 219l0-13-10 7z" fill="#F4A9AE"/><path d="M120 208v11M111 209l2 8M129 209l-2 8" stroke="#CF7030" stroke-width="4"/>
  <ellipse cx="120" cy="247" rx="15" ry="10" fill="#FFEBD2"/><path d="M98 237q7-9 14 0M128 237q7-9 14 0" fill="none" stroke="#2B2440" stroke-width="3.5"/>
  <path d="M116 241h8l-4 5z" fill="#EE7F8E" stroke="#EE7F8E" stroke-width="2"/><path d="M120 246q-4 6-8 1M120 246q4 6 8 1" fill="none" stroke="#4A2F3A" stroke-width="2.5"/>
  <g fill="${jo.top}" stroke="${jo.seam}" stroke-width="3"><path d="M26 286C34 256 62 262 94 272L90 302H24z"/><path d="M214 286C206 256 178 262 146 272L150 302h66z"/></g>
  <g fill="${jo.skin}" stroke="${jo.line}" stroke-width="3"><path d="M152 272C138 264 122 268 117 276C113 284 120 294 132 294L154 297z"/><path d="M88 272C102 264 120 268 126 277C130 286 122 296 110 295L86 298z"/></g><path d="M125 281q-7 1-12-2M122 289q-6 0-11-2" fill="none" stroke="${jo.line}" stroke-width="2.5"/>
  <circle cx="62" cy="234" r="15" fill="#FFD25E" stroke="#B97D12" stroke-width="2.5"/><g fill="#B97D12"><ellipse cx="62" cy="238" rx="6" ry="4.5"/><circle cx="54" cy="232" r="2.5"/><circle cx="59" cy="227" r="2.5"/><circle cx="65" cy="227" r="2.5"/><circle cx="70" cy="232" r="2.5"/></g></svg>`

export const discoBall = '<svg viewBox="-40 -90 80 130"><path d="M0-90V-28" stroke="#8C86A8" stroke-width="3"/><circle r="30" fill="#C9D3EE"/><path d="M-30 0H30M-26-14H26M-26 14H26M0-30V30M-14-27Q-24 0-14 27M14-27Q24 0 14 27" fill="none" stroke="#8C9AC8" stroke-width="2.5"/><path d="M-14-22l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#fff"/></svg>'
