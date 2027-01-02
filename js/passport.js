// The cat passport: one A4 page with everything needed to get a game back. Drawn here on the device as a picture, and never sent anywhere.
const WIDE = 794, HIGH = 1123 // A4 at 96 to the inch
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)

// Four at a time, as on a bank card. They can be typed back in with or without the gaps.
export const inGroups = id => id.replaceAll('-', '').match(/.{4}/g)

// picture and qr are whole <svg> pictures. They are put at x, y to fit a box.
const fit = (svg, x, y, width, height) => svg.replace(/^<svg /, `<svg x="${x}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="xMidYMid meet" `)
const lines = (list, x, y, step, size, more = '') => list.map((l, i) => `<text x="${x}" y="${y + i * step}" font-size="${size}" ${more}>${l}</text>`).join('')

export function passportSvg({ picture, name, kind, id, qr, address, on }) {
  const groups = inGroups(id), big = Math.min(44, 560 / Math.max(name.length, 1))
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDE} ${HIGH}" width="${WIDE}" height="${HIGH}" font-family="'Arial Rounded MT Bold', 'Amazon Ember', Arial, sans-serif" font-weight="600" fill="#1d1830">
<rect width="${WIDE}" height="${HIGH}" fill="#fff"/>
<rect x="36" y="36" width="${WIDE - 72}" height="${HIGH - 72}" rx="28" fill="none" stroke="#1d1830" stroke-width="4"/><rect x="46" y="46" width="${WIDE - 92}" height="${HIGH - 92}" rx="20" fill="none" stroke="#1d1830" stroke-width="1.5"/>
<text x="397" y="118" font-size="52" text-anchor="middle">Cat passport</text><text x="397" y="150" font-size="20" text-anchor="middle">Miaowtiply</text>
<rect x="84" y="184" width="300" height="330" rx="18" fill="#fff" stroke="#1d1830" stroke-width="3"/>${fit(picture, 98, 198, 272, 302)}
${fit(qr, 424, 178, 290, 290)}<text x="569" y="496" font-size="20" text-anchor="middle">Scan me to get this game back</text>
<text x="397" y="572" font-size="${big}" text-anchor="middle">${esc(name)}</text><text x="397" y="604" font-size="20" text-anchor="middle">${esc(kind)}</text>
<rect x="84" y="630" width="626" height="142" rx="18" fill="none" stroke="#1d1830" stroke-width="2" stroke-dasharray="8 6"/><text x="397" y="660" font-size="18" text-anchor="middle">Player ID (only numbers, and letters from a to f)</text>
${[0, 4].map((from, row) => `<text x="397" y="${706 + row * 44}" font-size="36" text-anchor="middle" font-family="Menlo, 'Courier New', monospace" xml:space="preserve">${groups.slice(from, from + 4).join('  ')}</text>`).join('')}
<text x="84" y="818" font-size="24">To get your game back</text>
${lines(['1.', '2.', '', '', '3.'], 84, 850, 27, 18)}${lines(['Point a camera at the square pattern, and open the link.', `No camera? Go to ${esc(address)}`, 'Tap the button at the top right, hold to open the settings,', 'and type the player ID under "Play on another device".', 'If that device already has a game, it shows you both. Choose this.'], 110, 850, 27, 18)}
<rect x="84" y="986" width="626" height="58" rx="14" fill="#fff" stroke="#1d1830" stroke-width="3"/>${lines(['Please keep this page somewhere safe.', 'Anyone who has it can open this game and play it.'], 397, 1010, 23, 18, 'text-anchor="middle"')}
<text x="397" y="1066" font-size="14" text-anchor="middle">Made on ${esc(on)}</text></svg>`
}

// The page as a PNG, at twice the size so that it prints sharply
export async function toPicture(svg, scale = 2) {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
  try {
    const image = new Image()
    await new Promise((done, failed) => { image.onload = done; image.onerror = () => failed(new Error('The passport could not be drawn')); image.src = url })
    const canvas = Object.assign(document.createElement('canvas'), { width: WIDE * scale, height: HIGH * scale })
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
    return await new Promise((done, failed) => canvas.toBlob(b => b ? done(b) : failed(new Error('The passport could not be drawn')), 'image/png'))
  } finally { URL.revokeObjectURL(url) }
}
