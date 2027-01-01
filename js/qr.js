// A small QR code maker: one fixed size (version 5, level L), for links up to 106 bytes.
const SIZE = 37, DATA = 108, CHECK = 26

const EXP = [], LOG = []
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x = x << 1 ^ (x & 128 ? 285 : 0) }
const times = (a, b) => a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0

function checkWords(data) {
  let gen = [1]
  for (let i = 0; i < CHECK; i++) gen = [...gen, 0].map((c, j) => c ^ times(gen[j - 1] ?? 0, EXP[i]))
  const rest = [...data, ...Array(CHECK).fill(0)]
  for (let i = 0; i < data.length; i++) { const lead = rest[i]; gen.forEach((g, j) => rest[i + j] ^= times(g, lead)) }
  return rest.slice(data.length)
}

// Rows of true (dark) and false
export function qr(text) {
  const bytes = [...new TextEncoder().encode(text)]
  if (bytes.length > DATA - 2) throw new Error('Too long for this QR code')
  const bits = [], put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push(v >> i & 1) }
  put(4, 4); put(bytes.length, 8); bytes.forEach(b => put(b, 8)); put(0, 4)
  const words = []
  for (let i = 0; i < bits.length; i += 8) words.push(parseInt(bits.slice(i, i + 8).join('').padEnd(8, '0'), 2))
  for (let i = 0; words.length < DATA; i++) words.push(i % 2 ? 17 : 236)
  const stream = [...words, ...checkWords(words)].flatMap(w => [7, 6, 5, 4, 3, 2, 1, 0].map(i => w >> i & 1))

  const grid = Array.from({ length: SIZE }, () => Array(SIZE).fill(null))
  const ring = (r, c, reach, dark) => {
    for (let y = -reach; y <= reach; y++) for (let x = -reach; x <= reach; x++) {
      if (grid[r + y]?.[c + x] !== undefined) grid[r + y][c + x] = dark(Math.max(Math.abs(x), Math.abs(y)))
    }
  }
  for (const [r, c] of [[3, 3], [3, SIZE - 4], [SIZE - 4, 3]]) ring(r, c, 4, d => d !== 2 && d !== 4)
  ring(30, 30, 2, d => d !== 1)
  for (let i = 8; i < SIZE - 8; i++) grid[6][i] = grid[i][6] = i % 2 === 0
  // Level L with pattern 0
  let format = 8 << 10
  for (let i = 14; i >= 10; i--) if (format >> i & 1) format ^= 0x537 << (i - 10)
  format = (8 << 10 | format) ^ 0x5412
  for (let i = 0; i < 15; i++) {
    const on = !!(format >> i & 1)
    grid[i < 6 ? i : i < 8 ? i + 1 : SIZE - 15 + i][8] = on
    grid[8][i < 8 ? SIZE - 1 - i : i === 8 ? 7 : 14 - i] = on
  }
  grid[SIZE - 8][8] = true

  let n = 0, up = true
  for (let right = SIZE - 1; right > 0; right -= 2, up = !up) {
    if (right === 6) right--
    for (let i = 0; i < SIZE; i++) {
      const r = up ? SIZE - 1 - i : i
      for (const c of [right, right - 1]) if (grid[r][c] === null) grid[r][c] = !!(stream[n++] ?? 0) !== ((r + c) % 2 === 0)
    }
  }
  return grid
}

export const qrSvg = text => `<svg class="qr" viewBox="-4 -4 ${SIZE + 8} ${SIZE + 8}" role="img" aria-label="QR code" shape-rendering="crispEdges"><rect x="-4" y="-4" width="${SIZE + 8}" height="${SIZE + 8}" fill="#fff"/><path d="${
  qr(text).flatMap((row, r) => row.map((on, c) => on ? `M${c} ${r}h1v1h-1z` : '')).join('')}"/></svg>`
