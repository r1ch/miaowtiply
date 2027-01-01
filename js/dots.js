// Young mode: a question as rows of dots to count. 3 × 4 is 3 rows of 4. 12 ÷ 3 is 12 dots in rows of 3.
// Rows go dark, light, dark, light, so neighbours differ by brightness as well as colour.
export const ROW_COLOURS = [['#1F4484', '#1F4484'], ['#F5A623', '#A86400'], ['#7A1F5C', '#7A1F5C'], ['#6CC3F0', '#2A7FB0'], ['#0F5B4A', '#0F5B4A'], ['#F58FB5', '#B8487A']]

const PITCH = 10, GAP = 3, LEFT = 11, RIGHT = 17
const along = i => i * PITCH + Math.floor(i / 5) * GAP // a gap after every 5

// counts: also write the running total by each row, which gives the answer away
export function dots({ rows, each, division }, counts = false) {
  const width = LEFT + along(each - 1) + PITCH + RIGHT, height = along(rows - 1) + PITCH
  const label = division ? `${rows * each} dots, in rows of ${each}` : `${rows} ${rows === 1 ? 'row' : 'rows'} of ${each} dots`
  const line = (_, r) => {
    const [fill, edge] = ROW_COLOURS[r % ROW_COLOURS.length], y = along(r) + PITCH / 2
    return `<g class="dot-row" data-act="dot-row"><rect x="${LEFT - 1}" y="${y - 5}" width="${along(each - 1) + PITCH + 2}" height="10" rx="4"/><g fill="${fill}" stroke="${edge}">${
      Array.from({ length: each }, (_, i) => `<circle cx="${LEFT + along(i) + PITCH / 2}" cy="${y}" r="3.9"/>`).join('')}</g>${
      counts ? `<text x="${width - RIGHT + 3}" y="${y + 2.6}">${(r + 1) * each}</text>${division ? `<text class="row-number" x="${LEFT - 3}" y="${y + 2.6}">${r + 1}</text>` : ''}` : ''}</g>`
  }
  return `<svg viewBox="0 0 ${width} ${height}" style="max-width:${width * 6}px;max-height:${height * 6}px" role="img" aria-label="${label}">${Array.from({ length: rows }, line).join('')}</svg>`
}
