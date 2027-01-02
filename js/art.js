// All the artwork, drawn here as inline SVG.
import { COATS, PIECES } from './coats.js'

// Knees under a blanket, for a cat on your lap
const LAP = `<g transform="translate(400 530)"><path d="M-190 70c0-70 50-92 100-88 34 2 60 14 90 14s56-12 90-14c50-4 100 18 100 88v400h-380z" fill="#5B6FA8"/>
  <path d="M0-4v474M-120-14l-14 84v400M120-14l14 84v400" stroke="#4A5C90" stroke-width="5"/><path d="M-170 32h340" stroke="#F2C14B" stroke-width="7" stroke-dasharray="16 12"/></g>`

// The cat flap, hung from y = 0. The living cat draws its own copy on top while it goes through.
export const FLAP = {
  x: 236, y: 350, tall: 84,
  frame: '<path d="M-37 88V12Q-37-7-18-7H18Q37-7 37 12V88Z" fill="#7C6BB0"/>',
  hole: '<path d="M-29 88V12Q-29 1-18 1H18Q29 1 29 12V88Z" fill="#6FB65C"/><path d="M-29 30V12Q-29 1-18 1H18Q29 1 29 12V30Z" fill="#4E9A55"/>',
  clip: 'M-29 92V12Q-29 1-18 1H18Q29 1 29 12V92Z',
  door: '<path d="M-27 84V12Q-27 2-17 2H17Q27 2 27 12V84Z" fill="#DCEBFA" stroke="#B9CDE6" stroke-width="2.5"/><path d="M-16 20L8 8M-16 36L16 18" stroke="#fff" stroke-width="5" stroke-linecap="round"/><g fill="#9DB6D6"><ellipse cy="62" rx="8" ry="6.5"/><circle cx="-10" cy="53" r="3.2"/><circle cx="-4" cy="48" r="3.2"/><circle cx="4" cy="48" r="3.2"/><circle cx="10" cy="53" r="3.2"/></g>'
}
// Panes of the garden door, for seeing the cat through
export const GLASS = 'M40 96h112v342h-112zM162 96h112v244h-112z'
const ITEMS = {
  garden: `<rect x="28" y="84" width="258" height="354" rx="8" fill="#fff"/><rect x="40" y="96" width="234" height="342" fill="#9AD8F4"/><circle cx="88" cy="134" r="18" fill="#FFE07A"/><g fill="#fff"><ellipse cx="206" cy="132" rx="28" ry="10"/><ellipse cx="190" cy="124" rx="16" ry="10"/></g>
    <path d="M40 250q60-44 120-12 60-34 114 4v196H40z" fill="#8CCB74"/><path d="M40 300q110-38 234 0v138H40z" fill="#6FB65C"/>
    <path d="M206 250h12v-54h-12z" fill="#8F5B34"/><circle cx="212" cy="184" r="30" fill="#4E9A55"/><circle cx="192" cy="196" r="18" fill="#4E9A55"/><g fill="#E2655A"><circle cx="200" cy="182" r="5"/><circle cx="222" cy="174" r="5"/><circle cx="220" cy="198" r="5"/></g>
    <path d="M62 290v-34M82 290v-42M102 290v-32" stroke="#4E9A55" stroke-width="5"/><circle cx="62" cy="252" r="10" fill="#F08AB0"/><circle cx="82" cy="242" r="10" fill="#FFD25E"/><circle cx="102" cy="254" r="10" fill="#9484C6"/><g fill="#fff"><circle cx="62" cy="252" r="3.5"/><circle cx="82" cy="242" r="3.5"/><circle cx="102" cy="254" r="3.5"/></g>
    <path d="M150 262q8-14 18-3 11-10 16 4-2 12-17 15-15-3-17-16z" fill="#fff" opacity=".9"/>
    <g class="night-sky"><path d="M40 96h234v342H40z" fill="#1E2860" opacity=".66"/><path d="M96 112a24 24 0 1 0 14 38a19 19 0 0 1-14-38z" fill="#FFF1BF"/><path d="M196 112l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5zM246 138l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM132 150l2 4 4 2-4 2-2 4-2-4-4-2 4-2zM178 158l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill="#fff"/></g><rect data-act="sky" x="46" y="100" width="84" height="70" fill="transparent"/>
    <path d="M152 96h10v342h-10z" fill="#fff"/><path d="M162 340h112v98H162z" fill="#fff"/><path d="M172 350h18v78h-18z" fill="none" stroke="#DCD6EA" stroke-width="3"/><g transform="translate(236 350)">${FLAP.frame}${FLAP.door}</g>`,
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
// The scratching post after a lot of scratching: the rope has come loose
const ITEMS_WORN = {
  post: '<rect x="560" y="290" width="30" height="156" fill="#D9BE94"/><path d="M560 308h30M560 326h30M560 398h30M560 416h30" stroke="#B7976A" stroke-width="5"/><path d="M563 340h24v42h-24z" fill="#EFE0C4"/><path d="M566 346v30M573 343v36M580 346v32" stroke="#D0B488" stroke-width="2.5" stroke-linecap="round"/><g fill="none" stroke="#B7976A" stroke-width="4.500" stroke-linecap="round"><path d="M560 338q-16 4-14 18t-10 18M590 342q12 2 12 14M560 384q-12 4-16 16M590 386q14 6 10 20t8 18"/></g><g stroke="#B7976A" stroke-width="2.500" stroke-linecap="round"><path d="M536 374l-6 7M536 374l0 9M536 374l5 7M602 356l-4 7M602 356l5 6M544 400l-6 5M544 400l1 8M608 424l-5 6M608 424l4 7"/></g><rect x="546" y="276" width="58" height="20" rx="10" fill="#E2655A"/><path d="M552 277l-5-7M558 275l-1-8M598 277l6-6" stroke="#E2655A" stroke-width="3" stroke-linecap="round"/><rect x="524" y="440" width="102" height="18" rx="8" fill="#E2655A"/><path d="M604 290q10 20 0 40t4 32" fill="none" stroke="#6B5B4B" stroke-width="3"/><circle cx="608" cy="370" r="10" fill="#F2C14B"/><g transform="translate(575 328)rotate(-16)"><rect x="-17" y="-7" width="34" height="14" rx="7" fill="#F7D2B0" stroke="#C99468" stroke-width="2"/><path d="M-4-2h.1M4-2h.1M-4 3h.1M4 3h.1" stroke="#C99468" stroke-width="2.500" stroke-linecap="round"/></g>'
}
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
  // out through the cat flap, up the garden, and back again
  garden: {
    x: 218, y: 300, scale: .38, act: 'butterfly', by: 'away', outside: true,
    way: () => [{ x: 288, y: 470, scale: .86 }, { x: 236, y: 438, scale: .45, by: 'flapout' }],
    out: [{ x: 236, y: 438, scale: .45, by: 'toward' }, { x: 282, y: 474, scale: .86, by: 'flapin' }]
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
export function room({ items, justBought, cat, done = {}, clumps = 0, pour, worn = [], label }) {
  const has = id => items.includes(id), hiding = cat?.level === 'hiding', out = cat && !hiding && cat.level !== 'peeking'
  const drawn = DRAW_ORDER.filter(has).map(id => `<g class="${id === justBought ? 'arrive' : ''}" ${out && !cat.lap && PLACES[id] && !PLACES[id].quiet ? `data-act="use" data-id="${id}"` : id === 'certificate' ? 'data-act="bow"' : ''}>${id === 'carrier' && out && has('garden') ? `<g transform="translate(12 198)scale(.55)">${ITEMS.carrier}</g>` : worn.includes(id) && ITEMS_WORN[id] || ITEMS[id]}</g>`).join('')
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
export const itemIcon = (id, worn) => `<svg viewBox="${BOX[id]}" aria-hidden="true">${worn === true && ITEMS_WORN[id] || ITEMS[id]}</svg>`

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

// ---- Shop cards for things to wear, drawn without the cat ----
const CARD = { flower: '4 -222 60 60', party: '-44 -262 88 78', beanie: '-62 -254 124 82', beret: '-66 -256 132 74', sunhat: '-80 -242 160 78', tophat: '-62 -264 124 82', pirate: '-74 -240 148 62', wizard: '-66 -274 132 94', crown: '-54 -256 108 74', glasses: '-74 -182 148 62', sunglasses: '-74 -182 148 62', hearts: '-70 -176 140 60', collar: '-50 -122 100 50', bow: '-50 -120 100 66', bandana: '-56 -126 112 84', scarf: '-62 -132 124 106', medal: '-46 -126 92 88', pearls: '-62 -124 124 84', jumper: '-80 -134 160 124', tutu: '-110 -124 220 120', cape: '-106 -126 212 136' }
export function outfitPicture(id) {
  const o = PIECES[id], clip = `shop-${id}`
  return `<svg viewBox="${CARD[id]}" aria-hidden="true">${o.back ?? ''}${o.paint ? `<clipPath id="${clip}"><path d="M0-112C40-112 59-70 60-31C61-3 42 0 0 0C-42 0-61-3-60-31C-59-70-40-112 0-112Z"/></clipPath><g clip-path="url(#${clip})">${o.paint}</g>` : ''}${o.front ?? ''}<g transform="translate(0 -105)">${o.neck ?? ''}</g><g transform="translate(0 -150)">${o.face ?? ''}${o.head ?? ''}</g></svg>`
}

// ---- Toys. Each stands on y = 0, with front for the part that hides the cat. ----
const ball = (fill, line, more) => `<g data-spin><circle r="24" fill="${fill}" stroke="${line}" stroke-width="2.5"/>${more}</g>`
export const TOY_ART = {
  feather: '<path d="M46-96L-20-6" stroke="#8F5B34" stroke-width="6" stroke-linecap="round"/><path d="M46-96Q66-80 52-56" fill="none" stroke="#6B5B4B" stroke-width="2.5"/><g transform="translate(52 -56)"><path d="M0 0C-20 8-26 30-15 48C-2 40 8 20 0 0Z" fill="#E0559F"/><path d="M0 0C18 8 27 26 20 44C4 38-4 20 0 0Z" fill="#4FB0C6"/><path d="M0 0C-5 16-3 36 2 54C10 38 10 16 0 0Z" fill="#FFD25E"/><circle r="5" fill="#6B5B4B"/></g>',
  mouse: '<path data-tail d="M-30-12C-56-16-52-36-72-30" fill="none" stroke="#E2456B" stroke-width="4.5" stroke-linecap="round"/><path d="M-34-3C-40-40 4-50 26-30C40-20 48-10 48-6C44 0 34 0 24 0H-28Z" fill="#9FC6EE" stroke="#4E7FB5" stroke-width="2.5" stroke-linejoin="round"/><circle cx="10" cy="-36" r="13" fill="#F4B9C2" stroke="#4E7FB5" stroke-width="2.5"/><circle cx="31" cy="-18" r="3.5" fill="#1D1830"/><circle cx="48" cy="-8" r="4.5" fill="#E2456B"/><path d="M-22-12l10-8M-22-20l10 8M-8-8l10-8M-8-16l10 8" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
  ball: `<g transform="translate(0 -24)">${ball('#FFD25E', '#B97D12', '<path d="M-24 0Q0-12 24 0Q0 12-24 0Z" fill="#E2456B"/><path d="M0-24Q-12 0 0 24" fill="none" stroke="#B97D12" stroke-width="2.5"/><circle r="6" fill="#fff" stroke="#B97D12" stroke-width="2"/><circle cx="-9" cy="-14" r="4" fill="#fff" opacity=".8"/>')}</g>`,
  yarn: `<g transform="translate(0 -24)">${ball('#B48CF0', '#7B55B8', '<path d="M-20-12Q0 4 20-14M-23-2Q0 14 23-3M-18 14Q0 24 18 12M-12-21Q12 0-4 24M4-24Q24 0 10 22" fill="none" stroke="#DCC6FF" stroke-width="3" stroke-linecap="round"/>')}</g>`,
  bubbles: '<path d="M-26 0V-44Q-26-52-16-52H16Q26-52 26-44V0Z" fill="#7FCBEA" stroke="#3F86B0" stroke-width="2.5" stroke-linejoin="round"/><rect x="-18" y="-64" width="36" height="14" rx="4" fill="#F0679B"/><path d="M-14-32a14 14 0 1 0 28 0a14 14 0 1 0-28 0" fill="#fff" opacity=".85"/><circle cx="0" cy="-32" r="8" fill="#BDEBFA"/><path d="M0-64V-86" stroke="#F0679B" stroke-width="5"/><circle cy="-97" r="11" fill="none" stroke="#F0679B" stroke-width="5"/><g fill="#BDEBFA" fill-opacity=".6" stroke="#5FB4DC" stroke-width="2"><circle cx="34" cy="-92" r="10"/><circle cx="50" cy="-68" r="6"/><circle cx="-34" cy="-80" r="7"/></g>',
  laser: '<g transform="rotate(-32 0 -40)"><rect x="-46" y="-50" width="70" height="22" rx="8" fill="#5B6FA8" stroke="#35446F" stroke-width="2.5"/><rect x="22" y="-46" width="12" height="14" rx="3" fill="#C9D3EE" stroke="#35446F" stroke-width="2"/><rect x="-20" y="-56" width="18" height="8" rx="4" fill="#FFD25E"/><path d="M36-39H62" stroke="#FF4F6D" stroke-width="5" stroke-linecap="round" stroke-dasharray="7 8"/></g><circle cx="58" cy="-76" r="14" fill="#FF4F6D" opacity=".3"/><circle cx="58" cy="-76" r="7" fill="#FF4F6D"/>',
  cardboard: '<path d="M-92-96L-76-122H76L92-96Z" fill="#8F6238" stroke="#7A4F2A" stroke-width="2.5" stroke-linejoin="round"/>',
  tunnel: '<path d="M-128-134C-170-134-170 2-128 2H128C170 2 170-134 128-134Z" fill="#3E3260"/>',
  fish: '<path data-tail d="M-38-22L-74-46Q-66-22-74 2Z" fill="#F2744E" stroke="#B84E2C" stroke-width="2.5" stroke-linejoin="round"/><path d="M-46-22C-26-56 30-54 54-22C30 8-26 10-46-22Z" fill="#FF9F5A" stroke="#B84E2C" stroke-width="2.5"/><path d="M-20-44Q-8-22-20 0M0-48Q12-22 0 4" fill="none" stroke="#fff" stroke-width="6" opacity=".8"/><path d="M-6-46L8-64L20-44Z" fill="#F2744E" stroke="#B84E2C" stroke-width="2.5" stroke-linejoin="round"/><circle cx="33" cy="-27" r="7.5" fill="#fff"/><circle cx="35" cy="-27" r="4.5" fill="#1D1830"/><path d="M40-12q6 0 9-4" fill="none" stroke="#B84E2C" stroke-width="3" stroke-linecap="round"/>',
  catnip: '<path d="M0 0C-58-32-50-78-20-76C-8-75 0-66 0-58C0-66 8-75 20-76C50-78 58-32 0 0Z" fill="#F0679B" stroke="#B83E6E" stroke-width="2.5" stroke-linejoin="round"/><path d="M0-9C-43-34-38-68-19-67C-8-66 0-56 0-48C0-56 8-66 19-67C38-68 43-34 0-9Z" fill="none" stroke="#FFD3E6" stroke-width="2.5" stroke-dasharray="6 5" stroke-linecap="round"/><path d="M0-24C-18-26-20-44-16-48C-8-46-4-42 0-34C4-42 8-46 16-48C20-44 18-26 0-24ZM0-24V-16" fill="#7BC47F" stroke="#3E8A52" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>',
  daffodil: `<g data-bend><path d="M0-24q-9-4 0-8t0-8t0-8t0-8t0-8t0-8" fill="none" stroke="#4E9A55" stroke-width="5" stroke-linecap="round"/><path d="M-2-30C-26-34-34-50-32-62C-16-58-6-46-2-30ZM3-34C22-38 32-50 32-60C18-58 8-48 3-34Z" fill="#6FB65C" stroke="#3E8A52" stroke-width="2"/><g transform="translate(0 -94)"><g fill="#FFE36B" stroke="#D9A21E" stroke-width="2">${[0, 60, 120, 180, 240, 300].map(a => `<path transform="rotate(${a})" d="M0-8C-15-16-11-35 0-38C11-35 15-16 0-8Z"/>`).join('')}</g><circle r="16" fill="#FF9F3D" stroke="#C96F16" stroke-width="2.5"/><g fill="#4A2F3A"><circle cx="-5.5" cy="-3" r="2.4"/><circle cx="5.5" cy="-3" r="2.4"/></g><path d="M-5 4q5 5 10 0" fill="none" stroke="#4A2F3A" stroke-width="2.5" stroke-linecap="round"/></g></g><path d="M-26-26H26L19 0H-19Z" fill="#5B9FE0" stroke="#2C5F96" stroke-width="2.5" stroke-linejoin="round"/><rect x="-30" y="-33" width="60" height="11" rx="5" fill="#7FB8EE" stroke="#2C5F96" stroke-width="2.5"/>`,
  egg: '<g data-chick visibility="hidden"><circle cy="-44" r="22" fill="#FFE36B" stroke="#D9A21E" stroke-width="2.5"/><path d="M-4-65q-3-10 4-10q-1 6 5 4q0 5-3 7" fill="#FFE36B" stroke="#D9A21E" stroke-width="2.5" stroke-linejoin="round"/><circle cx="-8" cy="-48" r="3.2" fill="#2B2440"/><circle cx="8" cy="-48" r="3.2" fill="#2B2440"/><path d="M-6-42H6L0-34Z" fill="#FF9F3D" stroke="#C96F16" stroke-width="2" stroke-linejoin="round"/><path d="M-22-42q-12-2-14-12q10 0 15 5M22-42q12-2 14-12q-10 0-15 5" fill="#FFE36B" stroke="#D9A21E" stroke-width="2.5" stroke-linejoin="round"/></g><path d="M-32-38L-22-46L-12-36L0-46L12-36L22-46L32-38C34-12 18 0 0 0S-34-12-32-38Z" fill="#9FE0F0" stroke="#4E9DB5" stroke-width="2.5" stroke-linejoin="round"/><path d="M-30-20q7.500-8 15 0t15 0t15 0t15 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><g data-lid><path d="M-32-38L-22-46L-12-36L0-46L12-36L22-46L32-38C32-62 16-84 0-84S-32-62-32-38Z" fill="#FFB8D6" stroke="#C9679A" stroke-width="2.5" stroke-linejoin="round"/><g fill="#FFF3B8"><circle cx="-13" cy="-58" r="5"/><circle cx="3" cy="-66" r="5"/><circle cx="16" cy="-54" r="5"/></g></g>',
  duck: '<path d="M-22-6l-9 6h20zM12-6l-9 6h20z" fill="#FF9F3D" stroke="#C96F16" stroke-width="2" stroke-linejoin="round"/><g transform="translate(-14 -44)"><g data-key><path d="M0 2V-18" stroke="#8C86A8" stroke-width="5"/><path d="M0-18C-20-10-20-36 0-26C20-36 20-10 0-18Z" fill="none" stroke="#8C86A8" stroke-width="5"/></g></g><path d="M-46-36C-34-30-26-44-8-44C0-44 4-48 6-54H34C40-20 24-4-2-4C-30-4-44-16-46-36Z" fill="#FFD94F" stroke="#C99A1E" stroke-width="2.5" stroke-linejoin="round"/><circle cx="20" cy="-58" r="20" fill="#FFD94F" stroke="#C99A1E" stroke-width="2.5"/><path d="M7-46Q18-38 33-44" fill="none" stroke="#FFD94F" stroke-width="7"/><path d="M36-62Q56-62 54-54Q46-48 36-52Z" fill="#FF9F3D" stroke="#C96F16" stroke-width="2.500" stroke-linejoin="round"/><circle cx="25" cy="-64" r="4" fill="#2B2440"/><circle cx="26.500" cy="-65.500" r="1.500" fill="#fff"/><path d="M-26-26Q-12-38 4-28Q0-12-14-13Q-24-14-26-26Z" fill="#FFC22E" stroke="#C99A1E" stroke-width="2.5" stroke-linejoin="round"/>',
  whirly: '<path d="M0-16V-138" stroke="#8C7BEA" stroke-width="6" stroke-linecap="round"/><path d="M-36 0C-36-26 36-26 36 0Z" fill="#8C7BEA" stroke="#5546AE" stroke-width="2.5" stroke-linejoin="round"/><path d="M-20-9Q0-20 20-9" fill="none" stroke="#C9BFFF" stroke-width="4" stroke-linecap="round"/><circle cy="-140" r="7" fill="#FFD25E" stroke="#B97D12" stroke-width="2.5"/>',
  pool: '<ellipse cy="-46" rx="140" ry="25" fill="#F0679B" stroke="#B83E6E" stroke-width="2.5"/><ellipse cy="-44" rx="126" ry="18" fill="#7FD3F2"/><path d="M-84-46q10-6 20 0t20 0M28-52q10-6 20 0t20 0M-20-34q10-6 20 0t20 0" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="3.5" stroke-linecap="round"/>'
}
const FLY = '<path d="M0-2C-8-26-36-24-31-8C-29 0-12 2 0-1C-16 3-24 18-12 21C-4 21-1 8 0 2Z" fill="#FF8FB4" stroke="#C23B6E" stroke-width="2"/><path d="M0-2C8-26 36-24 31-8C29 0 12 2 0-1C16 3 24 18 12 21C4 21 1 8 0 2Z" fill="#FF8FB4" stroke="#C23B6E" stroke-width="2"/><g fill="#FFF3B8"><circle cx="-20" cy="-11" r="4"/><circle cx="20" cy="-11" r="4"/></g>'
export const FLUTTER = `<g data-flap>${FLY}</g><path d="M0-10V14M0-10l-5-8M0-10l5-8" stroke="#4B3A5E" stroke-width="4" stroke-linecap="round"/>`
// Run down, used up or well loved. Nothing is ever broken, only having a rest.
const flat = (x, y) => `<g transform="translate(${x} ${y})"><rect x="-17" y="-9" width="32" height="18" rx="4" fill="#fff" stroke="#645D7C" stroke-width="3"/><rect x="16" y="-4" width="5" height="8" rx="2" fill="#645D7C"/><rect x="-13" y="-5" width="6" height="10" rx="1.500" fill="#E2456B"/></g>`
const zeds = (x, y) => `<g transform="translate(${x} ${y})" fill="none" stroke="#6F7FC0" stroke-linecap="round" stroke-linejoin="round"><path d="M0 0h9l-9 11h9" stroke-width="3.5"/><path d="M15-15h11l-11 13h11" stroke-width="4"/></g>`
const plaster = (x, y, turn) => `<g transform="translate(${x} ${y})rotate(${turn})"><rect x="-15" y="-6" width="30" height="12" rx="6" fill="#F7D2B0" stroke="#C99468" stroke-width="2"/><path d="M-4-2h.1M4-2h.1M-4 2h.1M4 2h.1" stroke="#C99468" stroke-width="2.500" stroke-linecap="round"/></g>`
export const TOY_WORN = {
  bubbles: '<path d="M-26 0V-44Q-26-52-16-52H16Q26-52 26-44V0Z" fill="#E4F5FB" stroke="#3F86B0" stroke-width="2.5" stroke-linejoin="round"/><path d="M-25-1V-7Q0-11 25-7V-1Z" fill="#7FCBEA"/><rect x="-18" y="-64" width="36" height="14" rx="4" fill="#F0679B"/><path d="M-16-31q5 5 10 0M6-31q5 5 10 0" fill="none" stroke="#3F86B0" stroke-width="3" stroke-linecap="round"/><path d="M-4-20q4 3 8 0" fill="none" stroke="#3F86B0" stroke-width="3" stroke-linecap="round"/><path d="M38-3H62" stroke="#F0679B" stroke-width="5" stroke-linecap="round"/><circle cx="73" cy="-8" r="10" fill="none" stroke="#F0679B" stroke-width="5"/><circle cx="22" cy="-80" r="6" fill="#BDEBFA" fill-opacity=".6" stroke="#5FB4DC" stroke-width="2"/>',
  laser: `<rect x="-46" y="-24" width="70" height="22" rx="8" fill="#8C98BD" stroke="#35446F" stroke-width="2.5"/><rect x="22" y="-20" width="12" height="14" rx="3" fill="#C9D3EE" stroke="#35446F" stroke-width="2"/><rect x="-20" y="-30" width="18" height="8" rx="4" fill="#FFD25E"/><path d="M-34-13q4 4 8 0M-18-13q4 4 8 0" fill="none" stroke="#35446F" stroke-width="3" stroke-linecap="round"/><path d="M40-12q10 0 12 8" fill="none" stroke="#FF4F6D" stroke-opacity=".6" stroke-width="5" stroke-linecap="round" stroke-dasharray="3 8"/>${flat(-10, -54)}${zeds(24, -44)}`,
  fish: `<path d="M-38-22L-74-40Q-64-20-74 4Z" fill="#E88A6A" stroke="#B84E2C" stroke-width="2.5" stroke-linejoin="round"/><path d="M-46-22C-26-56 30-54 54-22C30 8-26 10-46-22Z" fill="#FFB988" stroke="#B84E2C" stroke-width="2.5"/><path d="M-20-44Q-8-22-20 0M0-48Q12-22 0 4" fill="none" stroke="#fff" stroke-width="6" opacity=".8"/><path d="M26-28q7 7 14 0" fill="none" stroke="#1D1830" stroke-width="3.5" stroke-linecap="round"/><path d="M38-13q5 3 9-1" fill="none" stroke="#B84E2C" stroke-width="3" stroke-linecap="round"/><path d="M-4-47Q4-58 16-54L20-44Z" fill="#E88A6A" stroke="#B84E2C" stroke-width="2.5" stroke-linejoin="round"/>${flat(-22, -68)}${zeds(36, -60)}`,
  feather: `<path d="M46-96L-20-6" stroke="#8F5B34" stroke-width="6" stroke-linecap="round"/><path d="M46-96Q72-84 50-70T54-50" fill="none" stroke="#6B5B4B" stroke-width="2.5"/><g transform="translate(54 -50)"><path d="M0 0C-16 6-24 20-18 30L-10 24L-16 40L-6 32L-8 46C0 34 6 18 0 0Z" fill="#E894BF" stroke="#E0559F" stroke-width="1.500" stroke-linejoin="round"/><path d="M0 0C12 6 20 16 20 26L12 22L16 34C6 30-2 16 0 0Z" fill="#8CCAD8" stroke="#4FB0C6" stroke-width="1.500" stroke-linejoin="round"/><path d="M2 4L4 50" stroke="#E5B93C" stroke-width="2.500" stroke-linecap="round"/><path d="M3 38l6-5M3.500 44l7-3M3 42l-5-4" stroke="#E5B93C" stroke-width="2" stroke-linecap="round"/><circle r="5" fill="#6B5B4B"/></g><path d="M-2 2C-12-2-18 2-24-1C-16-8-6-6-2 2Z" fill="#E0559F"/>${plaster(13, -51, -54)}`
}
// What can be seen of a cat in the box (above its rim) or in the tunnel (at either end), in the play room
export const INSIDE = {
  cardboard: 'M-900-600H1700V425H-900Z',
  pool: 'M-900-600H1700V485H552Q540 498 520 500H280Q260 498 248 485H-900Z',
  tunnel: 'M-900-600H246V394C270 394 270 528 246 528V1200H-900ZM1700-600H554V394C530 394 530 528 554 528V1200H1700Z'
}
export const TOY_FRONT = {
  pool: '<path d="M-140-46C-140-34-90-21 0-21S140-34 140-46C146-20 142 2 128 6C90 16-90 16-128 6C-142 2-146-20-140-46Z" fill="#F0679B" stroke="#B83E6E" stroke-width="2.5" stroke-linejoin="round"/><path d="M-141-26C-120-8-70-2 0-2S120-8 141-26C142-20 141-14 139-9C110 8 60 12 0 12S-110 8-139-9C-141-14-142-20-141-26Z" fill="#FFD25E"/><g fill="#fff"><circle cx="-92" cy="-20" r="5"/><circle cx="-46" cy="-13" r="5"/><circle cx="0" cy="-11" r="5"/><circle cx="46" cy="-13" r="5"/><circle cx="92" cy="-20" r="5"/></g>',
  cardboard: '<path d="M-92-96H92L84 6H-84Z" fill="#D9A566" stroke="#9A6B3A" stroke-width="2.5" stroke-linejoin="round"/><path d="M-92-96L-122-70L-112-62L-90-80ZM92-96L122-70L112-62L90-80Z" fill="#C48F52" stroke="#9A6B3A" stroke-width="2.5" stroke-linejoin="round"/><path d="M-12-96H12L11 6H-11Z" fill="#EBC58F" opacity=".8"/><g fill="#9A6B3A"><ellipse cx="46" cy="-38" rx="11" ry="9"/><circle cx="32" cy="-52" r="5"/><circle cx="41" cy="-60" r="5"/><circle cx="52" cy="-60" r="5"/><circle cx="61" cy="-52" r="5"/></g>',
  tunnel: '<path d="M-128 8V-140H128V8Z" fill="#4FB0C6"/><path d="M-128-140H-92V8H-128ZM-40-140H-4V8H-40ZM48-140H84V8H48Z" fill="#FFD25E"/><path d="M-128-140C-176-140-176 8-128 8C-100 8-100-140-128-140ZM-128-122C-108-122-108-10-128-10C-160-10-160-122-128-122Z" fill="#E2456B" fill-rule="evenodd"/><path d="M128-140C176-140 176 8 128 8C100 8 100-140 128-140ZM128-122C108-122 108-10 128-10C160-10 160-122 128-122Z" fill="#E2456B" fill-rule="evenodd"/>'
}
const TOY_CARD = { cardboard: '-126 -128 252 140', tunnel: '-170 -146 340 160', feather: '-30 -106 108 110', mouse: '-82 -56 136 60', ball: '-32 -54 64 60', yarn: '-32 -54 64 60', bubbles: '-48 -114 110 118', laser: '-56 -98 134 100', fish: '-80 -70 140 76', catnip: '-50 -82 100 88', daffodil: '-46 -138 92 144', egg: '-40 -90 80 96', duck: '-54 -84 114 90', whirly: '-50 -152 130 158', pool: '-150 -78 300 98' }
const WORN_CARD = { bubbles: '-34 -92 124 98', laser: '-54 -72 112 76', fish: '-80 -84 148 92', feather: '-38 -106 122 116' }
// As it sits on a shelf or a card. worn: true for one that has run down.
const toyDrawn = (id, worn) => worn === true && TOY_WORN[id] || TOY_ART[id] + (id === 'whirly' ? `<path d="M0-140Q30-142 42-112" fill="none" stroke="#8C86A8" stroke-width="2.5"/><g transform="translate(42 -98)rotate(14)">${FLUTTER}</g>` : '') + (TOY_FRONT[id] ?? '')
export const toyPicture = (id, worn) => `<svg viewBox="${worn === true && WORN_CARD[id] || TOY_CARD[id]}" aria-hidden="true">${toyDrawn(id, worn)}</svg>`

// The two boxes that open a room each
const chest = (fill, dark, line, inside, badge) => `<path d="M-84-70L-74-112H74L84-70Z" fill="${dark}" stroke="${line}" stroke-width="3" stroke-linejoin="round"/>${inside}<rect x="-88" y="-72" width="176" height="76" rx="8" fill="${fill}" stroke="${line}" stroke-width="3"/><path d="M-88-50H88" stroke="${line}" stroke-width="3" opacity=".5"/><path d="M-66-72V4M66-72V4" stroke="${dark}" stroke-width="10"/>${badge}`
const BOXES = {
  toybox: chest('#5B9FE0', '#3F7FC2', '#2C5F96', `<g transform="translate(-38 -66)">${TOY_ART.ball}</g><g transform="translate(34 -62)scale(.9)">${TOY_ART.yarn}</g><g transform="translate(-4 -62)scale(.62)">${TOY_ART.feather}</g>`, '<g transform="translate(0 -24)scale(1.5)" fill="#FFF3D6"><ellipse cy="5" rx="8" ry="6"/><circle cx="-9" cy="-3" r="3"/><circle cx="-3.5" cy="-7" r="3"/><circle cx="3.5" cy="-7" r="3"/><circle cx="9" cy="-3" r="3"/></g>'),
  dressingbox: chest('#F58FBF', '#D96BA3', '#A8457A', `<g transform="translate(-38 -26)rotate(-10)">${PIECES.wizard.head}</g><g transform="translate(36 -30)rotate(9)scale(.9)">${PIECES.crown.head}</g><path d="M-20-72q6 30-4 44l20-4q8-20 2-40z" fill="#B48CF0" stroke="#7B55B8" stroke-width="2.5"/>`, '<path transform="translate(0 -20)scale(1.7)" d="M0-10l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#FFF3D6"/>')
}
export const boxPicture = id => `<svg viewBox="-98 -150 196 160" aria-hidden="true">${BOXES[id]}</svg>`

// ---- The play room and the dressing room. Same size as the room, with a layer for the cat. ----
const PLAY_FLOOR = { x: 400, y: 520, scale: 1.2 }
export const playPlaces = { rug: PLAY_FLOOR }, dressingPlaces = { rug: { x: 400, y: 528, scale: 1.45 } }
const shell = (wall, stripe, floor, board, body, label) => `<svg class="room" viewBox="0 0 800 600" role="img" aria-label="${label}"><rect x="-900" y="-600" width="2600" height="1050" fill="${wall}"/>${stripe}<rect x="-900" y="436" width="2600" height="900" fill="${floor}"/><path d="M-900 482h2600M-900 534h2600" stroke="${board}" stroke-width="3"/><rect x="-900" y="428" width="2600" height="14" fill="#fff"/>${body}</svg><svg class="over" id="cat" viewBox="0 0 800 600" role="img" aria-label="Your cat"></svg>`
const dots = (fill, list) => `<g fill="${fill}">${list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`
// toys: the ids she owns, which sit on the shelves
const max3 = n => Math.max(3, Math.ceil(n / 3))
export function playRoom({ toys = [], worn = [], label = 'The play room' } = {}) {
  // three to a board, closer together once there are more than nine
  const each = max3(toys.length), boards = [[56, 158], [56, 268], [456, 158]], SMALL = { tunnel: .4, cardboard: .57, pool: .46, whirly: .72, daffodil: .8 }
  const shelf = toys.slice(0, each * 3).map((id, i) => { const [x, y] = boards[i / each | 0], size = .6 * 3 / each * (SMALL[id] ?? 1); return `<g transform="translate(${Math.round(x + 290 * (i % each + .5) / each)} ${y + 8})scale(${Math.round(size * 100) / 100})">${toyDrawn(id, worn.includes(id))}</g>` }).join('')
  const board = (x, y) => `<path d="M${x} ${y}h290v12h-290z" fill="#B77B4B"/><path d="M${x + 24} ${y + 12}v18l16-18M${x + 266} ${y + 12}v18l-16-18" fill="#8F5B34"/>`
  return shell('#FFE9C9', dots('#FBD9A6', [[30, 60, 9], [390, 40, 9], [420, 180, 9], [60, 340, 9], [380, 320, 9], [470, 260, 9], [760, 60, 9], [740, 250, 9], [-120, 120, 9], [920, 160, 9], [-60, 280, 9], [860, 330, 9]]), '#E0B283', '#CC9A68', `
    <path d="M0 0Q200 54 400 8Q600 54 800 0" fill="none" stroke="#C98E5A" stroke-width="3"/>${[60, 150, 250, 340, 460, 550, 650, 740].map((x, i) => `<path d="M${x - 20} ${[16, 27, 25, 15, 15, 25, 27, 16][i]}h40l-20 34z" fill="${['#E2456B', '#5B9FE0', '#FFD25E', '#5FBF8F'][i % 4]}"/>`).join('')}
    ${board(56, 166)}${board(56, 276)}${board(456, 166)}${shelf}
    <g transform="translate(606 424)"><path d="M-110 4V-70Q-110-150 0-150T110-70V4Z" fill="#9FD8C4" stroke="#5FA58C" stroke-width="3"/><path d="M-56 4V-44Q-56-94 0-94T56-44V4Z" fill="#3E5F57"/><path d="M-34-124l7 14 15 2-11 11 3 15-14-7" fill="none"/></g>
    <ellipse cx="400" cy="524" rx="300" ry="54" fill="#8FD0C0"/><ellipse cx="400" cy="524" rx="256" ry="42" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="4 16" stroke-linecap="round"/>`, label)
}
// worn: the ids of everything she owns, which hang on the rail and sit on the shelf
export function dressingRoom({ outfits = [], label = 'The dressing room' } = {}) {
  const hang = outfits.filter(id => ['jumper', 'tutu', 'cape'].includes(id)), rest = outfits.filter(id => !hang.includes(id)).slice(0, 8)
  const small = (id, i) => { const o = PIECES[id], x = [586, 642, 698, 754][i % 4], y = i < 4 ? 170 : 262; return `<g transform="translate(${x} ${y})scale(.44)">${o.head ? `<g transform="translate(0 40)">${o.head}</g>` : o.face ? `<g transform="translate(0 -22)">${o.face}</g>` : `<g transform="translate(0 -50)">${o.neck}</g>`}</g>` }
  return shell('#F7D9EA', `<path d="M${Array.from({ length: 27 }, (_, i) => `${-900 + i * 100} -600V430`).join('M')}" stroke="#F2C8DF" stroke-width="30"/>`, '#D8A8BC', '#C48FA8', `
    <path d="M34 110H226M48 110V428M212 110V428M28 428h40M192 428h40" stroke="#B97D12" stroke-width="8" stroke-linecap="round"/>
    ${hang.map((id, i) => `<g transform="translate(${[76, 130, 184][i]} 116)"><path d="M0-6v10M-22 20L0 6L22 20" fill="none" stroke="#8F5B34" stroke-width="4" stroke-linecap="round"/><g transform="translate(0 ${id === 'tutu' ? 76 : 78})scale(.5)">${PIECES[id].back ?? ''}${PIECES[id].paint ? `<clipPath id="rail-${id}"><path d="M0-112C40-112 59-70 60-31C61-3 42 0 0 0C-42 0-61-3-60-31C-59-70-40-112 0-112Z"/></clipPath><g clip-path="url(#rail-${id})">${PIECES[id].paint}</g>` : ''}${PIECES[id].front ?? ''}</g></g>`).join('')}
    <path d="M280 430V190Q280 62 400 62T520 190V430Z" fill="#FFD25E" stroke="#B97D12" stroke-width="3"/><path d="M296 430V192Q296 78 400 78T504 192V430Z" fill="#D5EEF7"/><path d="M322 330L470 130M352 380L490 196" stroke="#fff" stroke-width="16" stroke-linecap="round" opacity=".6"/>
    ${[[280, 200], [280, 290], [280, 380], [520, 200], [520, 290], [520, 380], [314, 110], [486, 110], [400, 66]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="#FFF8DC" stroke="#F2C14B" stroke-width="3"/>`).join('')}
    <path d="M556 172h226v12h-226zM556 264h226v12h-226z" fill="#B77B4B"/>${rest.map(small).join('')}
    <g transform="translate(670 430)scale(.9)">${BOXES.dressingbox}</g>
    <ellipse cx="400" cy="526" rx="210" ry="46" fill="#B48CF0"/><ellipse cx="400" cy="526" rx="176" ry="35" fill="none" stroke="#F0E4FF" stroke-width="5" stroke-dasharray="18 12"/>`, label)
}
