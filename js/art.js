// All the artwork, drawn here as inline SVG.
import { CATS } from './config.js'

const INK = '#2B2440'
const catById = id => CATS.find(c => c.id === id)

// Head centred on 0,0 and about 110 wide
function head(c, mood = 'awake') {
  const ears = c.pattern === 'points' || c.pattern === 'tabby' ? c.dark : c.fur
  const cheeks = c.pattern === 'fluffy' ? `<path d="M-50 2l-16 10 14 4-10 13 20-3zM50 2l16 10-14 4 10 13-20-3z" fill="${c.fur}"/>` : ''
  const marks = {
    tabby: `<path d="M0-44v20M-14-42l3 16M14-42l-3 16M-54 2l16 4M-52 15l15 0M54 2l-16 4M52 15l-15 0" stroke="${c.dark}" stroke-width="6" stroke-linecap="round"/>`,
    patches: `<path d="M-4-45C-34-46-56-24-55 2c14 6 34 2 40-12 5-12 4-24 11-35z" fill="#E59A52"/><path d="M14-44c22 4 38 20 41 42-12 4-26-2-31-13-4-10-4-20-10-29z" fill="#4A4254"/>`,
    points: `<ellipse cy="12" rx="32" ry="27" fill="${c.dark}" opacity=".8"/>`,
    tuxedo: `<path d="M0-22c5 14 10 20 24 27 8 20-8 37-24 37S-32 25-24 5C-10-2-5-8 0-22z" fill="${c.pale}"/>`
  }[c.pattern] ?? ''
  const muzzle = ['tabby', 'fluffy', 'plain'].includes(c.pattern) ? `<ellipse cy="21" rx="23" ry="16" fill="${c.pale}"/>` : ''
  const eye = x => mood === 'happy' || mood === 'asleep'
    ? `<path d="M${x - 11} ${mood === 'happy' ? 3 : -2}q11 ${mood === 'happy' ? -13 : 11} 22 0" fill="none" stroke="${['black', 'tuxedo'].includes(c.id) ? '#F4EEDD' : INK}" stroke-width="4.5" stroke-linecap="round"/>`
    : `<g class="blink"><ellipse cx="${x}" cy="-2" rx="11" ry="12.5" fill="${c.eye}"/><ellipse cx="${x}" cy="-2" rx="5" ry="10" fill="${INK}"/><circle cx="${x + 3.5}" cy="-7" r="3" fill="#fff"/></g>`
  const light = ['plain', 'points'].includes(c.pattern)
  return `<g>
    <path d="M-50-14L-48-64-14-42zM50-14L48-64 14-42z" fill="${ears}" stroke="${ears}" stroke-width="6" stroke-linejoin="round"/>
    <path d="M-43-26l1-24 17 13zM43-26l-1-24-17 13z" fill="#EFA7A7"/>
    ${cheeks}<ellipse rx="56" ry="46" fill="${c.fur}"/>${marks}${muzzle}
    ${eye(-24)}${eye(24)}
    <path d="M-6 11h12l-6 7z" fill="#E98B8F" stroke="#E98B8F" stroke-width="3" stroke-linejoin="round"/>
    <path d="M0 18v4q-7 9-13 2M0 22q7 9 13 2" fill="none" stroke="${light ? '#E9DDD5' : INK}" stroke-width="3" stroke-linecap="round"/>
    <path d="M-34 16l-34-5M-34 23l-33 5M34 16l34-5M34 23l33 5" stroke="${light ? '#CFC6D6' : '#8C8296'}" stroke-width="2" stroke-linecap="round"/>
  </g>`
}

// Sitting, facing us. Feet on y = 0, about 215 tall.
function sitting(c, mood) {
  const stripes = c.pattern === 'tabby' ? `<path d="M-48-62l20 5M-52-42l20 3M48-62l-20 5M52-42l-20 3" stroke="${c.dark}" stroke-width="7" stroke-linecap="round"/>` : ''
  const patch = c.pattern === 'patches' ? `<path d="M20-104c26 14 36 44 34 66-20 4-34-10-36-28-2-16 2-26 2-38z" fill="#E59A52"/>` : ''
  const paws = c.pattern === 'points' ? c.dark : ['tuxedo', 'patches'].includes(c.pattern) ? c.pale : c.fur
  return `<g>
    <path class="tail" d="M42-16C92-8 104-50 84-78" fill="none" stroke="${c.pattern === 'plain' ? c.fur : c.dark}" stroke-width="19" stroke-linecap="round"/>
    <path d="M0-124c36 0 62 62 60 98C58-4 40 0 0 0s-58-4-60-26C-62-62-36-124 0-124z" fill="${c.fur}"/>${stripes}${patch}
    <ellipse cy="-62" rx="25" ry="38" fill="${c.pale}"/>
    <path d="M-20-44v34M20-44v34" stroke="${c.dark}" stroke-width="3" opacity=".45" stroke-linecap="round"/>
    <ellipse cx="-21" cy="-8" rx="20" ry="11" fill="${paws}" stroke="${c.dark}" stroke-opacity=".4" stroke-width="2"/>
    <ellipse cx="21" cy="-8" rx="20" ry="11" fill="${paws}" stroke="${c.dark}" stroke-opacity=".4" stroke-width="2"/>
    <g transform="translate(0 -146)">${head(c, mood)}</g></g>`
}

// Curled up on a lap: knees under a blanket at the front of the room
function onLap(c) {
  return `<g>
    <path d="M-190 70c0-70 50-92 100-88 34 2 60 14 90 14s56-12 90-14c50-4 100 18 100 88z" fill="#5B6FA8"/>
    <path d="M0-4v74M-120-14l-14 84M120-14l14 84" stroke="#4A5C90" stroke-width="5"/>
    <path d="M-170 32h340" stroke="#F2C14B" stroke-width="7" stroke-dasharray="16 12"/>
    <ellipse cx="14" cy="-38" rx="98" ry="48" fill="${c.fur}"/>
    ${c.pattern === 'tabby' ? `<path d="M10-82v22M36-80l-3 20M62-70l-7 18" stroke="${c.dark}" stroke-width="7" stroke-linecap="round"/>` : ''}
    ${c.pattern === 'patches' ? '<ellipse cx="52" cy="-54" rx="34" ry="22" fill="#E59A52"/>' : ''}
    <path class="tail" d="M104-28C100 14 30 12-14 4" fill="none" stroke="${c.pattern === 'plain' ? c.pale : c.dark}" stroke-width="19" stroke-linecap="round"/>
    <g transform="translate(-58 -46) rotate(-7)">${head(c, 'asleep')}</g></g>`
}

export const catPortrait = (id, mood) =>
  `<svg viewBox="-110 -222 220 230" aria-hidden="true">${sitting(catById(id), mood)}</svg>`

const ITEMS = {
  garden: `<rect x="28" y="84" width="258" height="354" rx="8" fill="#fff"/><rect x="40" y="96" width="234" height="342" fill="#9AD8F4"/><circle cx="88" cy="134" r="18" fill="#FFE07A"/><g fill="#fff"><ellipse cx="206" cy="132" rx="28" ry="10"/><ellipse cx="190" cy="124" rx="16" ry="10"/></g>
    <path d="M40 250q60-44 120-12 60-34 114 4v196H40z" fill="#8CCB74"/><path d="M40 300q110-38 234 0v138H40z" fill="#6FB65C"/>
    <path d="M206 250h12v-54h-12z" fill="#8F5B34"/><circle cx="212" cy="184" r="30" fill="#4E9A55"/><circle cx="192" cy="196" r="18" fill="#4E9A55"/><g fill="#E2655A"><circle cx="200" cy="182" r="5"/><circle cx="222" cy="174" r="5"/><circle cx="220" cy="198" r="5"/></g>
    <path d="M62 290v-34M82 290v-42M102 290v-32" stroke="#4E9A55" stroke-width="5"/><circle cx="62" cy="252" r="10" fill="#F08AB0"/><circle cx="82" cy="242" r="10" fill="#FFD25E"/><circle cx="102" cy="254" r="10" fill="#9484C6"/><g fill="#fff"><circle cx="62" cy="252" r="3.5"/><circle cx="82" cy="242" r="3.5"/><circle cx="102" cy="254" r="3.5"/></g>
    <path d="M150 262q8-14 18-3 11-10 16 4-2 12-17 15-15-3-17-16z" fill="#fff" opacity=".9"/>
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
const FULL = {
  water: '<ellipse cx="363" cy="547" rx="34" ry="6" fill="#9FD8F2"/>',
  feed: '<path d="M434 547q8-15 18-9 10-11 22 0 16-4 22 9z" fill="#8A5A38"/>'
}
const DRAW_ORDER = ['garden', 'certificate', 'perch', 'tree', 'post', 'carrier', 'food', 'bed', 'litter', 'feather', 'bowls']

// cat: { look, level, mood, lap, shiny, hungry } or null
export function room({ items, justBought, cat, done = {}, label }) {
  const c = cat && catById(cat.look)
  const has = id => items.includes(id)
  const drawn = DRAW_ORDER.filter(has).map(id => `<g class="${id === justBought ? 'arrive' : ''}">${ITEMS[id]}</g>`).join('')
  const inCarrier = c && cat.level === 'hiding' &&
    `<g class="cat" data-act="pet"><rect x="70" y="316" width="136" height="110" rx="18" fill="transparent"/><g class="blink"><circle cx="120" cy="374" r="11" fill="${c.eye}"/><circle cx="156" cy="374" r="11" fill="${c.eye}"/><ellipse cx="120" cy="374" rx="4" ry="9" fill="#111"/><ellipse cx="156" cy="374" rx="4" ry="9" fill="#111"/></g></g>`
  const peeking = c && cat.level === 'peeking' &&
    `<g class="cat" data-act="pet" transform="translate(138 380)">${head(c)}</g>`
  const out = c && !inCarrier && !peeking && (cat.lap
    ? `<g class="cat" data-act="pet" transform="translate(400 530)">${onLap(c)}</g>`
    : `<g class="cat" data-act="pet" transform="translate(405 512)">${sitting(c, cat.mood)}</g>`)
  const sparkle = out && cat.shiny ? '<g class="sparkle" fill="#FFE07A"><path d="M300 330l6 14 14 6-14 6-6 14-6-14-14-6 14-6zM520 300l5 12 12 5-12 5-5 12-5-12-12-5 12-5zM500 400l4 9 9 4-9 4-4 9-4-9-9-4 9-4z"/></g>' : ''
  const purr = out && ['purring', 'lap'].includes(cat.level) && !cat.hungry ? '<g class="hearts" fill="#E2557A"><path d="M490 300c-8-14-28-4-20 12l20 20 20-20c8-16-12-26-20-12z"/></g>' : ''
  return `<svg class="room" viewBox="0 0 800 600" role="img" aria-label="${label}">
    <rect x="-900" y="-600" width="2600" height="1050" fill="#BFE0DA"/><path d="M-900 60h2600M-900 180h2600M-900 300h2600" stroke="#B2D6CF" stroke-width="26"/>
    <rect x="-900" y="436" width="2600" height="900" fill="#D8A673"/><path d="M-900 482h2600M-900 534h2600" stroke="#C48F5C" stroke-width="3"/><rect x="-900" y="428" width="2600" height="14" fill="#fff"/>
    <rect x="300" y="66" width="200" height="180" rx="8" fill="#fff"/><rect x="314" y="80" width="172" height="152" fill="#8FD0F0"/><path d="M314 232v-34q40-34 84-8 40-28 88-2v44z" fill="#7DBB6B"/><circle cx="452" cy="112" r="17" fill="#FFE07A"/><path d="M400 80v152M314 156h172" stroke="#fff" stroke-width="9"/>
    <rect x="70" y="90" width="130" height="96" rx="6" fill="#B77B4B"/><rect x="82" y="102" width="106" height="72" fill="#FBF0D9"/><g fill="#E2655A"><circle cx="135" cy="146" r="14"/><circle cx="113" cy="132" r="7"/><circle cx="128" cy="121" r="7"/><circle cx="143" cy="121" r="7"/><circle cx="158" cy="132" r="7"/></g>
    <ellipse cx="400" cy="516" rx="220" ry="50" fill="#7C9CCB"/><ellipse cx="400" cy="516" rx="184" ry="38" fill="none" stroke="#DCE8F7" stroke-width="5" stroke-dasharray="18 12"/>
    ${drawn}${inCarrier || peeking || out || ''}
    ${has('bowls') && !cat?.lap ? (out ? ITEMS.bowls : '') + (done.water ? FULL.water : '') + (done.feed ? FULL.feed : '') : ''}${sparkle}${purr}
  </svg>`
}

// Little picture of one item for the shop
const BOX = { garden: '20 78 274 366', certificate: '520 56 116 104', perch: '284 232 232 84', tree: '616 136 180 326', post: '516 268 120 198', carrier: '28 260 220 190', bed: '40 446 260 116', litter: '552 434 236 136', bowls: '314 530 200 58', food: '466 348 94 120', feather: '186 474 130 110' }
export const itemIcon = id => `<svg viewBox="${BOX[id]}" aria-hidden="true">${ITEMS[id]}</svg>`

export const coin = '<svg class="coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#D99F26"/><circle cx="12" cy="12" r="8.5" fill="#FFD25E"/><g fill="#B97D12"><ellipse cx="12" cy="14.5" rx="3.6" ry="2.8"/><circle cx="7.6" cy="11.4" r="1.5"/><circle cx="10.4" cy="8.8" r="1.5"/><circle cx="13.6" cy="8.8" r="1.5"/><circle cx="16.4" cy="11.4" r="1.5"/></g></svg>'
export const paw = '<svg class="paw" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><ellipse cx="12" cy="16" rx="6" ry="4.8"/><circle cx="4.8" cy="10.8" r="2.5"/><circle cx="9.3" cy="6.4" r="2.5"/><circle cx="14.7" cy="6.4" r="2.5"/><circle cx="19.2" cy="10.8" r="2.5"/></svg>'

export const visitor = `<svg viewBox="0 0 240 300" aria-hidden="true">
  <path d="M30 300c0-84 34-122 90-122s90 38 90 122z" fill="#3E8E7E"/><path d="M96 176h48v20q-24 22-48 0z" fill="#B97A56"/>
  <path d="M58 104c-10-64 30-90 64-90s72 26 60 92c6 40-4 66-14 72H72c-12-8-20-34-14-74z" fill="#3A2A2A"/>
  <ellipse cx="120" cy="116" rx="48" ry="56" fill="#CC8C66"/><path d="M70 106c4-44 40-50 54-50 22 0 46 14 46 50-22-4-44-14-54-30-8 16-24 28-46 30z" fill="#3A2A2A"/>
  <circle cx="102" cy="118" r="5.5" fill="#2B2440"/><circle cx="138" cy="118" r="5.5" fill="#2B2440"/><path d="M102 140q18 17 36 0" fill="none" stroke="#2B2440" stroke-width="4" stroke-linecap="round"/>
  <rect x="136" y="214" width="66" height="82" rx="6" fill="#B77B4B" transform="rotate(8 169 255)"/><rect x="144" y="226" width="50" height="62" fill="#fff" transform="rotate(8 169 255)"/><path d="M152 242l6 6 10-12M150 262l6 6 10-12" fill="none" stroke="#3E8E7E" stroke-width="4"/>
  <circle cx="76" cy="236" r="15" fill="#FFD25E"/><g fill="#B97D12"><ellipse cx="76" cy="240" rx="6" ry="4.5"/><circle cx="68" cy="234" r="2.5"/><circle cx="73" cy="229" r="2.5"/><circle cx="79" cy="229" r="2.5"/><circle cx="84" cy="234" r="2.5"/></g></svg>`
