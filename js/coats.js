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
  rainbow: { fur: '#FFFDF8', top: '#FFFFFF', low: '#EFE9FF', marks: '#E7DDF7', pale: '#FFFFFF', eye: '#3FA0EE', pattern: 'rainbow', fluffy: true, lashes: true, twinkle: true, magic: 'dot', arch: true, rings: ['#FF7A8A', '#FFB35C', '#FFE36B', '#7BD88F', '#6FB8F5', '#B48CF0'], habits: ['tilt', 'glance', 'kiss', 'lick'] },
  mermaid: { fur: '#86DCD2', top: '#BFF3E6', low: '#58AEE0', marks: '#2F8FB8', pale: '#E9FFF9', eye: '#A66BE8', pattern: 'scales', bib: true, lashes: true, twinkle: true, magic: 'bubble', fin: '#F58FBF', crown: 'sea', tail: '#58AEE0', habits: ['slowBlink', 'wash', 'glance', 'kiss'] },
  unicorn: { fur: '#FFF6FD', top: '#FFFFFF', low: '#E6D6FF', marks: '#D9C2FF', pale: '#FFFFFF', eye: '#A86BE8', pattern: 'plain', fluffy: true, plume: true, lashes: true, twinkle: true, magic: 'star', horn: true, rings: ['#FF9CC4', '#FFC9E0', '#C9A6FF', '#A9C8FF', '#9FE8E0'], habits: ['glance', 'tilt', 'slowBlink', 'kiss'] },
  fairy: { fur: '#D3F4C4', top: '#F0FCE0', low: '#9FDFB6', marks: '#6FBF8F', a: '#FF9CC4', b: '#FFE36B', pale: '#FBFFF3', eye: '#E0559F', pattern: 'petals', bib: true, lashes: true, twinkle: true, magic: 'petal', wings: true, crown: 'flowers', habits: ['tilt', 'slowBlink', 'glance', 'kiss'] }
}
// What the cat wears today: a few dates each year, and the same day each month as it was adopted
export function festive(day, adopted) {
  const date = day.slice(5)
  if (date === '10-31') return 'witch'
  if (['12-24', '12-25', '12-26'].includes(date)) return 'santa'
  return date === '01-01' || (adopted && day > adopted && day.slice(8) === adopted.slice(8)) ? 'party' : 'none'
}
export const SPECIAL = ['golden', 'snowdrop', 'moonlight', 'candyfloss', 'rainbow', 'mermaid', 'unicorn', 'fairy']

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
