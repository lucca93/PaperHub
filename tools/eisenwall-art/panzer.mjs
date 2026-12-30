// Generates tanks, barrels, wreck, crests, icons and title image of IRON WALL.
// Usage: node tools/eisenwall-art/panzer.mjs
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { svg } from './panzer-tusche.mjs'
import { COLORS, TYPES, tank, barrel, wreck } from './panzer-fahrzeuge.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const out = join(here, '..', '..', 'modules', 'ch.paperhub.panzerschlacht', 'art')
mkdirSync(out, { recursive: true })

let total = 0, count = 0
// margin: side margin outside the drawing so that wide outlines are not cut off
function save(name, w, h, body, limit = 20000, margin = 0) {
    const text = svg(w + 2 * margin, h, body).replace(`viewBox="0 0`, `viewBox="${-margin} 0`)
    if (/NaN|undefined|Infinity/.test(text)) throw new Error('Calculation error in ' + name)
    if (/<(?!\/?(svg|path|rect|circle|ellipse|line|polyline|polygon|g)\b)/.test(text)) throw new Error('Disallowed element in ' + name)
    if (text.length > limit) throw new Error(`${name} is too large at ${text.length} bytes`)
    writeFileSync(join(out, name), text)
    total += text.length; ++count
}

for (const type of TYPES) {
    for (const color of Object.keys(COLORS)) save(`tank-${type}-${color}.svg`, 288, 176, tank(type, color), 20000, 8)
    save(`barrel-${type}.svg`, 136, 32, barrel(type))
}
save('wreck.svg', 288, 176, wreck(), 20000, 8)

for (const extra of ['./panzer-symbole.mjs', './panzer-titel.mjs']) {
    const m = await import(extra)
    m.draw(save)
}
console.log(`${count} files, ${Math.round(total / 1000)} KB`)
