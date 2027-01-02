// How a cat looks. Animations never mention colours, so any coat works with every animation.
// A coat: fur, marks, pale, eye, pattern, plus optional ears, paws, tail, tip, a, b (patch colours), fluffy, habits.

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
export const mix = (a, b, t) => '#' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('')
const light = h => { const [r, g, b] = rgb(h); return (r * 3 + g * 6 + b) / 2550 }

// The six cats in the game. The ids are in saved games: never rename one.
export const COATS = {
  ginger: { fur: '#F0A057', marks: '#CF7030', pale: '#FFEBD2', eye: '#62B04A', pattern: 'tabby', bib: true, habits: ['lick', 'meow', 'tilt', 'glance'] },
  black: { fur: '#45435A', marks: '#2F2D40', pale: '#5A5872', eye: '#FFD055', pattern: 'plain', habits: ['slowBlink', 'slowBlink', 'glance', 'wash'] },
  grey: { fur: '#9DACC0', marks: '#74849A', pale: '#E6ECF3', eye: '#F0A13C', pattern: 'plain', bib: true, fluffy: true, habits: ['yawn', 'yawn', 'slowBlink', 'wash'] },
  calico: { fur: '#FFFAF2', marks: '#D9CDBD', pale: '#FFFFFF', eye: '#67B583', pattern: 'patches', a: '#EFA053', b: '#564D62', habits: ['meow', 'tilt', 'glance', 'wash'] },
  cream: { fur: '#F7E9D2', marks: '#7A5A48', pale: '#FFF7E9', eye: '#4FA3E8', pattern: 'points', ears: '#7A5A48', paws: '#7A5A48', tail: '#7A5A48', habits: ['meow', 'meow', 'glance', 'tilt'] },
  tuxedo: { fur: '#3F4D6B', marks: '#2A3650', pale: '#FFFFFF', eye: '#A5D65A', pattern: 'tuxedo', bib: true, paws: '#FFFFFF', tip: '#FFFFFF', habits: ['glance', 'glance', 'tilt', 'lick'] },

  // Special cats, to save up for. top and low blend the fur from head to toe. rings colour the tail,
  // and magic is what fills the air when they show off.
  snowdrop: { fur: '#F7F5FF', top: '#FFFFFF', low: '#DDE4FB', marks: '#C9D2F0', pale: '#FFFFFF', eye: '#49A8F0', eye2: '#FFC93F', pattern: 'plain', fluffy: true, ruff: true, plume: true, lashes: true, twinkle: true, magic: 'flake', habits: ['slowBlink', 'wash', 'tilt', 'yawn'] },
  golden: { fur: '#F5B94E', top: '#FFD981', low: '#F2A93B', marks: '#8A4B1E', a: '#DB8A2E', pale: '#FFF3D6', eye: '#2FBF9B', pattern: 'rosettes', bib: true, lashes: true, twinkle: true, magic: 'star', paws: '#FFF3D6', tip: '#8A4B1E', habits: ['glance', 'lick', 'tilt', 'meow'] },
  moonlight: { fur: '#4B4396', top: '#2E2A68', low: '#8A6FD0', marks: '#2E2A68', a: '#FFE38A', b: '#DCD6FF', pale: '#B7A4F0', eye: '#7FE3F5', pattern: 'stars', fluffy: true, plume: true, lashes: true, twinkle: true, magic: 'comet', ears: '#2E2A68', tail: '#6A58B8', tip: '#FFE38A', habits: ['slowBlink', 'glance', 'tilt', 'yawn'] },
  candyfloss: { fur: '#FFC4DC', top: '#D9C2FF', low: '#BDE6F7', marks: '#E58FB6', a: '#F0679B', pale: '#FFF2F8', eye: '#8E6BE8', pattern: 'heart', fluffy: true, ruff: true, plume: true, lashes: true, twinkle: true, magic: 'heart', ears: '#D9C2FF', tail: '#FFC4DC', tip: '#BDE6F7', habits: ['tilt', 'slowBlink', 'meow', 'lick'] },
  rainbow: { fur: '#FFFDF8', top: '#FFFFFF', low: '#EFE9FF', marks: '#E7DDF7', pale: '#FFFFFF', eye: '#3FA0EE', pattern: 'rainbow', fluffy: true, lashes: true, twinkle: true, magic: 'dot', show: 'arch', rings: ['#FF7A8A', '#FFB35C', '#FFE36B', '#7BD88F', '#6FB8F5', '#B48CF0'], habits: ['tilt', 'glance', 'kiss', 'lick'] },
  mermaid: { fur: '#86DCD2', top: '#BFF3E6', low: '#58AEE0', marks: '#2F8FB8', pale: '#E9FFF9', eye: '#A66BE8', pattern: 'scales', bib: true, lashes: true, twinkle: true, magic: 'bubble', fin: '#F58FBF', crown: 'sea', tail: '#58AEE0', habits: ['slowBlink', 'wash', 'glance', 'kiss'] },
  unicorn: { fur: '#FFF6FD', top: '#FFFFFF', low: '#E6D6FF', marks: '#D9C2FF', pale: '#FFFFFF', eye: '#A86BE8', pattern: 'plain', fluffy: true, plume: true, lashes: true, twinkle: true, magic: 'star', horn: true, rings: ['#FF9CC4', '#FFC9E0', '#C9A6FF', '#A9C8FF', '#9FE8E0'], habits: ['glance', 'tilt', 'slowBlink', 'kiss'] },
  fairy: { fur: '#D3F4C4', top: '#F0FCE0', low: '#9FDFB6', marks: '#6FBF8F', a: '#FF9CC4', b: '#FFE36B', pale: '#FBFFF3', eye: '#E0559F', pattern: 'petals', bib: true, lashes: true, twinkle: true, magic: 'petal', wings: true, crown: 'flowers', habits: ['tilt', 'slowBlink', 'glance', 'kiss'] },
  milkyway: { fur: '#2B2A5E', top: '#17173A', low: '#3A2A78', marks: '#5B4BB0', a: '#F08AD0', b: '#7FD8F5', pale: '#FFE9FA', eye: '#F58AD2', eye2: '#7FE3F5', pattern: 'galaxy', fluffy: true, plume: true, lashes: true, twinkle: true, magic: 'star', show: 'planets', ears: '#17173A', paws: '#4A379A', rings: ['#2B2A5E', '#4B3A9A', '#8A55CC', '#E07AC8', '#FFB3DF', '#9FE8F7'], habits: ['slowBlink', 'glance', 'tilt', 'kiss'] },
  lightning: { fur: '#33303F', top: '#24222E', low: '#3B3550', marks: '#FFE02E', a: '#FFE02E', b: '#FF5FA8', pale: '#5A5570', eye: '#FFB52E', eye2: '#B98AF5', pattern: 'bolt', fluffy: true, lashes: true, twinkle: true, magic: 'zap', show: 'storm', ears: '#24222E', paws: '#282533', tip: '#FFE02E', habits: ['glance', 'tilt', 'slowBlink', 'lick'] },
  aurora: { fur: '#1F3A4D', top: '#14263A', low: '#1F5A60', marks: '#2F6F78', a: '#6FF0B0', b: '#B98AF5', pale: '#D9FFF0', eye: '#7DF5B5', pattern: 'aurora', fluffy: true, ruff: false, plume: true, lashes: true, twinkle: true, magic: 'star', show: 'lights', ears: '#14263A', rings: ['#1F3A4D', '#2A6A70', '#3FB08F', '#6FF0B0', '#8AD0F0', '#B98AF5'], habits: ['glance', 'slowBlink', 'yawn', 'tilt'] },
  nightwing: { fur: '#34304A', top: '#221F33', low: '#40386A', marks: '#4FC3F7', a: '#4FC3F7', b: '#B3ECFF', pale: '#5A5482', eye: '#5FD4FF', pattern: 'glow', lashes: true, twinkle: true, magic: 'flutter', wings: ['#2F7FE0', '#7FE0FF', '#14284F', '#E8FBFF'], ears: '#221F33', paws: '#2B2740', tip: '#4FC3F7', habits: ['tilt', 'slowBlink', 'glance', 'wash'] }
}
// What the cat wears today: a few dates each year, and the same day each month as it was adopted
export function festive(day, adopted) {
  const date = day.slice(5)
  if (date === '10-31') return 'witch'
  if (['12-24', '12-25', '12-26'].includes(date)) return 'santa'
  return date === '01-01' || (adopted && day > adopted && day.slice(8) === adopted.slice(8)) ? 'party' : 'none'
}
export const SPECIAL = ['golden', 'snowdrop', 'moonlight', 'candyfloss', 'milkyway', 'lightning', 'aurora', 'nightwing', 'rainbow', 'mermaid', 'unicorn', 'fairy']

export const FURS = { Ginger: '#F0A057', Honey: '#F3C77E', Cream: '#F7E9D2', Snow: '#FDFBF7', Silver: '#B9C4D2', Grey: '#8C9AAF', Cocoa: '#9A6B50', Midnight: '#45435A' }
export const PATTERNS = { plain: 'Plain', tabby: 'Stripes', spots: 'Spots', patches: 'Patches', points: 'Dark face', tuxedo: 'Smart' }
export const EYES = { Green: '#62B04A', Gold: '#FFD055', Amber: '#F0A13C', Blue: '#4FA3E8', Violet: '#A98BE0' }

// Any fur, pattern and eyes make a cat that holds together
export function blend({ fur, pattern, eye, fluffy }) {
  const dark = light(fur) < .4, point = mix(fur, '#4A3430', .68)
  const c = { fur, eye, pattern, fluffy, marks: mix(fur, dark ? '#15131F' : '#8A4A22', dark ? .4 : .42), pale: mix(fur, '#FFFFFF', dark ? .14 : .74), bib: pattern !== 'points' }
  if (pattern === 'points') Object.assign(c, { ears: point, paws: point, tail: point, marks: point })
  if (pattern === 'tuxedo') Object.assign(c, { paws: '#FFFFFF', tip: '#FFFFFF', pale: '#FFFFFF' })
  if (pattern === 'patches') Object.assign(c, light(fur) > .85 ? { a: '#EFA053', b: '#564D62' } : { a: mix(fur, '#FFFFFF', .8), b: c.marks })
  return c
}

// Fills in everything the drawing needs
export function finish(c) {
  const dark = light(c.fur) < .45, face = c.pattern === 'points' ? c.marks : c.fur
  return {
    ears: c.fur, paws: c.low ?? c.fur, tail: c.fur, tip: c.tail ?? c.fur, a: c.marks, b: c.marks, low: c.fur, eye2: c.eye, ...c,
    line: mix(c.fur, dark ? '#0E0C18' : '#5A3326', dark ? .5 : .46),
    shade: mix(c.fur, dark ? '#0E0C18' : '#8A4A52', dark ? .3 : .2),
    lash: dark ? '#F6EBDD' : '#2B2440',
    mouth: c.pattern === 'tuxedo' || light(c.bib ? c.pale : face) > .5 ? '#4A2F3A' : '#F6EBDD',
    whisker: dark ? '#D8D2E6' : mix(c.fur, '#5A4A58', .55)
  }
}

// ---- Things to wear ----
// slot: one thing at a time in each. The ids are in saved games: never rename one.
export const OUTFITS = {
  flower: { name: 'Flower', slot: 'hat' }, party: { name: 'Party hat', slot: 'hat' }, beanie: { name: 'Woolly hat', slot: 'hat' }, beret: { name: 'Beret', slot: 'hat' },
  sunhat: { name: 'Sun hat', slot: 'hat' }, tophat: { name: 'Top hat', slot: 'hat' }, pirate: { name: 'Pirate hat', slot: 'hat' }, wizard: { name: 'Wizard hat', slot: 'hat' }, crown: { name: 'Crown', slot: 'hat' },
  glasses: { name: 'Glasses', slot: 'face' }, sunglasses: { name: 'Sunglasses', slot: 'face' }, hearts: { name: 'Heart glasses', slot: 'face' },
  collar: { name: 'Bell collar', slot: 'neck' }, bow: { name: 'Bow tie', slot: 'neck' }, bandana: { name: 'Bandana', slot: 'neck' }, scarf: { name: 'Woolly scarf', slot: 'neck' }, medal: { name: 'Gold medal', slot: 'neck' }, pearls: { name: 'Pearls', slot: 'neck' },
  jumper: { name: 'Stripy jumper', slot: 'body' }, tutu: { name: 'Ballet tutu', slot: 'body' }, cape: { name: 'Hero cape', slot: 'body' }
}

export const blossom = (x, y, s, petal, heart) => `<g transform="translate(${x} ${y})scale(${s})"><g fill="${petal}"><circle cy="-9" r="8"/><circle cx="8.5" cy="-3" r="8"/><circle cx="5.5" cy="7" r="8"/><circle cx="-5.5" cy="7" r="8"/><circle cx="-8.5" cy="-3" r="8"/></g><circle r="5.5" fill="${heart}"/></g>`
const star = (x, y, s, fill) => `<path transform="translate(${x} ${y})scale(${s})" d="M0-10l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="${fill}"/>`
const edge = (fill, line, w = 2.5) => `fill="${fill}" stroke="${line}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`

// Each piece sits on a part of the cat, so it moves with it in every pose: head and face on the head, neck under the chin,
// back behind the body, front on top of it, and side over the body when the cat walks.
// paint colours the fur (from the front and the side), and sleeves colours the legs.
export const PIECES = {
  santa: { head: `<path d="M-36-40C-30-82 4-96 30-84C46-78 52-62 50-50L38-58C36-48 36-44 36-40Z" ${edge('#D9364F', '#9E2238')}/><path d="M-38-38Q0-52 38-38" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round"/><circle cx="48" cy="-48" r="9" fill="#fff"/>` },
  witch: { head: `<path d="M-24-44C-16-70-8-88 14-104C12-94 16-92 24-92C18-80 22-58 26-44Z" ${edge('#51407F', '#33264F')}/><ellipse cy="-43" rx="48" ry="9" ${edge('#51407F', '#33264F')}/><path d="M-21-52Q2-44 24-52" fill="none" stroke="#FFB35C" stroke-width="7"/>` },
  flower: { head: `<g transform="translate(34 -42)">${blossom(0, 0, 1.1, '#FF8FB4', '#FFD25E')}</g>` },
  party: { head: `<path d="M-22-42L2-98 24-44Q0-34-22-42z" ${edge('#7C6BE0', '#5546AE')}/><path d="M-14-60l26-5M-7-76l13-3" stroke="#FFD25E" stroke-width="6"/><circle cx="2" cy="-98" r="8" fill="#FF8FB4"/>` },
  beanie: { head: `<path d="M-46-30C-46-92 46-92 46-30Q0-48-46-30Z" ${edge('#E2456B', '#9E2A48')}/><path d="M-36-62Q0-80 36-62" fill="none" stroke="#FFD25E" stroke-width="8"/><path d="M-46-32Q0-52 46-32" fill="none" stroke="#BFE3F7" stroke-width="15" stroke-linecap="round"/><path d="M-36-40v8M-22-45v9M-8-48v9M8-48v9M22-45v9M36-40v8" stroke="#6FA9D0" stroke-width="2.5" stroke-linecap="round"/><circle cy="-84" r="13" ${edge('#BFE3F7', '#6FA9D0')}/>` },
  beret: { head: `<path d="M-36-40C-66-50-46-86 4-84C52-82 62-52 36-42Q0-52-36-40Z" ${edge('#E2456B', '#9E2A48')}/><path d="M2-84q0-8 6-12" fill="none" stroke="#9E2A48" stroke-width="6" stroke-linecap="round"/><path d="M-36-60C-26-72-10-76 4-76" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="5" stroke-linecap="round"/>` },
  sunhat: { head: `<path d="M-34-44C-32-86 32-86 34-44Z" ${edge('#F7DE9C', '#C9A24E')}/><ellipse cy="-42" rx="66" ry="13" ${edge('#F7DE9C', '#C9A24E')}/><path d="M-35-50Q0-38 35-50L34-60Q0-50-34-60Z" fill="#E2456B"/><path d="M-56-42h20M-28-36h22M6-35h24M36-41h20" stroke="#DDBB6A" stroke-width="2.5" stroke-linecap="round"/>${blossom(26, -56, .8, '#FFFFFF', '#FFD25E')}` },
  tophat: { head: `<path d="M-30-46L-35-100Q0-110 35-100L30-46Z" ${edge('#3B3550', '#1F1B2E')}/><path d="M-32-62Q0-52 32-62L31-50Q0-40-31-50Z" fill="#B48CF0"/><ellipse cy="-44" rx="52" ry="10" ${edge('#3B3550', '#1F1B2E')}/><path d="M-24-92l3 24" stroke="#fff" stroke-opacity=".3" stroke-width="6" stroke-linecap="round"/>` },
  pirate: { head: `<path d="M-62-38C-66-62-40-58-28-72C-16-88 16-88 28-72C40-58 66-62 62-38Q0-58-62-38Z" ${edge('#3B3550', '#1F1B2E')}/><path d="M-60-40Q0-60 60-40" fill="none" stroke="#FFD25E" stroke-width="4.5" stroke-linecap="round"/><circle cy="-69" r="8.5" fill="#fff"/><rect x="-5" y="-64" width="10" height="6" rx="2" fill="#fff"/><path d="M-13-58l26 7M13-58l-26 7" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="-3" cy="-69" r="2.2" fill="#1F1B2E"/><circle cx="3.5" cy="-69" r="2.2" fill="#1F1B2E"/>` },
  wizard: { head: `<path d="M-30-44C-20-72-12-92-4-116C6-110 20-112 30-102C18-94 24-66 30-44Z" ${edge('#4B5FB8', '#303F82')}/><ellipse cy="-43" rx="56" ry="11" ${edge('#4B5FB8', '#303F82')}/><path d="M-27-52Q0-42 28-52" fill="none" stroke="#FFD25E" stroke-width="7"/>${star(0, -72, .9, '#FFE38A')}${star(12, -92, .6, '#FFE38A')}` },
  crown: { head: `<path d="M-34-40L-40-82L-19-62L0-92L19-62L40-82L34-40Q0-30-34-40Z" ${edge('#FFD25E', '#B97D12')}/><g stroke="#B97D12" stroke-width="1.5"><circle cx="-40" cy="-83" r="5" fill="#E2456B"/><circle cy="-93" r="6" fill="#5B9FE0"/><circle cx="40" cy="-83" r="5" fill="#E2456B"/><circle cy="-50" r="6" fill="#E2456B"/><circle cx="-20" cy="-49" r="4" fill="#5FBF8F"/><circle cx="20" cy="-49" r="4" fill="#5FBF8F"/></g>` },
  glasses: { face: `<g fill="#fff" fill-opacity=".16" stroke="#C23B5E" stroke-width="5"><circle cx="-27" cy="3" r="21"/><circle cx="27" cy="3" r="21"/><path d="M-6 1q6-5 12 0M-48-1l-14-5M48-1l14-5" fill="none"/></g>` },
  sunglasses: { face: `<path d="M-52-10H-5Q-3 20-27 21Q-52 20-52-10ZM52-10H5Q3 20 27 21Q52 20 52-10Z" ${edge('#3A3358', '#F0679B', 4.5)}/><path d="M-6-7q6-5 12 0M-52-8l-10-5M52-8l10-5" fill="none" stroke="#F0679B" stroke-width="5"/><path d="M-43-3l10 12M-34-4l7 9M14-3l10 12M23-4l7 9" stroke="#fff" stroke-opacity=".5" stroke-width="3.5" stroke-linecap="round"/>` },
  hearts: { face: `<g ${edge('#FF8FB4', '#C23B5E', 4)}><path d="M-27 24C-62 2-48-22-27-10C-6-22 8 2-27 24Z" fill-opacity=".45"/><path d="M27 24C-8 2 6-22 27-10C48-22 62 2 27 24Z" fill-opacity=".45"/><path d="M-49-6l-13-4M49-6l13-4" fill="none"/></g><path d="M-43-4l6 8M11-4l6 8" stroke="#fff" stroke-width="4" stroke-linecap="round"/>` },
  collar: { neck: `<path d="M-36-6Q0 18 36-6" fill="none" stroke="#E2456B" stroke-width="10" stroke-linecap="round"/><circle cy="15" r="9" fill="#FFD25E" stroke="#B97D12" stroke-width="2"/><path d="M-5 16h10M0 16v5" stroke="#8A5A0E" stroke-width="2.5" stroke-linecap="round"/>` },
  bow: { neck: `<path d="M0 12C-14-6-34-4-34 2v22c0 6 20 6 34-10zM0 12C14-6 34-4 34 2v22c0 6-20 6-34-10z" ${edge('#5B7FE0', '#3A58AB')}/><rect x="-7" y="4" width="14" height="17" rx="5" fill="#3A58AB"/>` },
  bandana: { neck: `<path d="M-40-10Q0 14 40-10L34 6 2 48q-2 2-4 0L-34 6z" ${edge('#F2744E', '#BE4B2B')}/><g fill="#FFE9C9"><circle cx="-14" cy="12" r="3.5"/><circle cx="13" cy="13" r="3.5"/><circle cy="26" r="3.5"/></g>` },
  scarf: { neck: `<path d="M12 4L30 54L8 58L-4 8Z" ${edge('#F2B33D', '#B97D12')}/><path d="M26 42l-21 5M22 30l-20 5" stroke="#E2456B" stroke-width="6"/><path d="M10 58l-1 9M17 57l0 9M24 56l2 9" stroke="#B97D12" stroke-width="3" stroke-linecap="round"/><path d="M-46-16Q0 12 46-16L46 2Q0 32-46 2Z" ${edge('#F2B33D', '#B97D12')}/><path d="M-30-6l-3 18M-10 1l-1 20M12 1l1 20M31-7l3 18" stroke="#E2456B" stroke-width="7"/>` },
  medal: { neck: `<path d="M-34-8L-4 34H4L34-8L24-12L0 20L-24-12Z" ${edge('#5B7FE0', '#3A58AB')}/><circle cy="42" r="17" ${edge('#FFD25E', '#B97D12')}/><circle cy="42" r="12" fill="none" stroke="#FFF0B8" stroke-width="2.5"/>${star(0, 43, .9, '#B97D12')}` },
  pearls: { neck: `<g fill="#FFF8F2" stroke="#CDB8CC" stroke-width="1.5">${[-4, -3, -2, -1, 0, 1, 2, 3, 4].map(i => `<circle cx="${i * 9.5}" cy="${16 - i * i * 1.5}" r="5.5"/>`).join('')}</g><path d="M0 22c-9-6-14 2-8 9l8 8 8-8c6-7 1-15-8-9z" ${edge('#F0679B', '#B83E6E', 2)}/>` },
  jumper: {
    sleeves: '#5B9FE0', neck: `<path d="M-38-12Q0 14 38-12L37 2Q0 28-37 2Z" ${edge('#3F7FC2', '#2C5F96')}/>`,
    paint: `<path d="M-80-130H80V-26H-80Z" fill="#5B9FE0"/><path d="M-80-92H80M-80-66H80M-80-40H80" stroke="#FFF3D6" stroke-width="10"/><path d="M-80-24H80" stroke="#3F7FC2" stroke-width="9"/>`,
    paintSide: `<path d="M-52-110H90V-20H-52Z" fill="#5B9FE0"/><path d="M-36-110v90M-12-110v90M12-110v90M36-110v90" stroke="#FFF3D6" stroke-width="9"/><path d="M-52-110v90" stroke="#3F7FC2" stroke-width="9"/>`
  },
  tutu: {
    paint: '<path d="M-80-130H80V-50H-80Z" fill="#F58FBF"/>', paintSide: '<path d="M-20-110H90V-20H-20Z" fill="#F58FBF"/>',
    front: `<path d="M-50-58C-84-52-100-40-98-28Q-84-20-74-26Q-58-14-44-22Q-24-10-8-19Q8-10 26-20Q44-12 58-23Q76-16 98-28C100-40 84-52 50-58Q0-46-50-58Z" ${edge('#FFD3E6', '#E58FB6')}/><path d="M-52-52L-76-28M-28-48L-42-24M0-46V-20M28-48L42-24M52-52L76-28" stroke="#F5A9CC" stroke-width="3" stroke-linecap="round"/><path d="M-50-58Q0-46 50-58" fill="none" stroke="#E0559F" stroke-width="6" stroke-linecap="round"/>`,
    side: `<path d="M-14-106C-36-116-62-112-70-96Q-60-88-64-78Q-52-70-56-58Q-44-52-46-40Q-30-34-24-22Q-12-24-6-34C4-60 2-90-14-106Z" ${edge('#FFD3E6', '#E58FB6')}/><path d="M-20-100L-54-92M-14-82L-50-70M-10-62L-40-46M-8-46L-24-30" stroke="#F5A9CC" stroke-width="3" stroke-linecap="round"/><path d="M-14-104Q4-70-6-36" fill="none" stroke="#E0559F" stroke-width="6" stroke-linecap="round"/>`
  },
  cape: {
    back: `<path d="M-26-112C-64-92-92-40-96-2Q-72 8-48 0Q0 10 48 0Q72 8 96-2C92-40 64-92 26-112Z" ${edge('#E2456B', '#9E2A48')}/>`,
    side: `<path d="M44-106C10-112-40-108-66-96C-84-82-98-58-104-30Q-84-24-68-34Q-44-26-22-36Q2-28 22-42C36-60 46-84 44-106Z" ${edge('#E2456B', '#9E2A48')}/>${star(-40, -68, 1.6, '#FFD25E')}`,
    neck: `<path d="M-38-10Q0 16 38-10L34 2Q0 26-34 2Z" ${edge('#E2456B', '#9E2A48')}/><circle cy="11" r="10" ${edge('#FFD25E', '#B97D12')}/>`
  }
}
// Everything being worn, as one set of pieces. Takes a list of ids, or a single one.
export function dressed(wear) {
  const on = {}
  for (const id of ['body', 'neck', 'face', 'hat', undefined].flatMap(slot => [wear].flat().filter(id => OUTFITS[id]?.slot === slot)))
    for (const [part, art] of Object.entries(PIECES[id] ?? {})) on[part] = part === 'sleeves' ? art : (on[part] ?? '') + art
  return on
}

// ---- Things to play with ----
// The ids are in saved games: never rename one.
export const TOYS = {
  cardboard: { name: 'Cardboard box', hint: 'Tap the box!' }, mouse: { name: 'Toy mouse', hint: 'Drag the mouse about' }, ball: { name: 'Jingle ball', hint: 'Roll the ball with your finger' },
  feather: { name: 'Feather toy', hint: 'Drag the feather about' }, yarn: { name: 'Ball of wool', hint: 'Roll the wool with your finger' }, bubbles: { name: 'Bubbles', hint: 'Tap to blow bubbles' },
  laser: { name: 'Laser pointer', hint: 'Point with your finger' }, tunnel: { name: 'Tunnel', hint: 'Tap the tunnel' }, fish: { name: 'Robot fish', hint: 'Tap the fish to wake it up' },
  catnip: { name: 'Catnip heart', hint: 'Slide the heart about' }, daffodil: { name: 'Springy daffodil', hint: 'Tap the flower to make it boing' }, egg: { name: 'Surprise egg', hint: 'Tap the egg' },
  duck: { name: 'Clockwork duck', hint: 'Tap the duck to wind it up' }, whirly: { name: 'Whirling butterfly', hint: 'Tap to make it whirl' }, pool: { name: 'Paddling pool', hint: 'Tap to splash' }
}
// Toys and things that can wear out, each with a picture for it: toyPicture(id, true), or itemIcon for the post
export const WEARS = ['bubbles', 'laser', 'fish', 'feather', 'post']
