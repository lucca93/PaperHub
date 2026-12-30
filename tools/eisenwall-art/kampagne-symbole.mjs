// Generates the campaign icons to art/campaign/, 96 × 96.
// Usage: node tools/eisenwall-art/kampagne-symbole.mjs
//   kampagne-symbole-teile.mjs       colours and building blocks (small tank, lightning, crown …)
//   kampagne-symbole-kampf.mjs       projectiles, abilities
//   kampagne-symbole-technik.mjs     component slots, skill branches
//   kampagne-symbole-missionen.mjs   objectives, mission types, rewards
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { svg } from './panzer-tusche.mjs'
import { icon } from './kampagne-symbole-teile.mjs'
import { SHELLS, ABILITIES } from './kampagne-symbole-kampf.mjs'
import { SLOTS, BRANCHES } from './kampagne-symbole-technik.mjs'
import { GOALS, TYPES, ITEMS } from './kampagne-symbole-missionen.mjs'

const art = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'modules', 'ch.paperhub.panzerschlacht', 'art')
const out = join(art, 'campaign')
mkdirSync(out, { recursive: true })

let total = 0, count = 0
for (const [group, list] of Object.entries({ shell: SHELLS, ability: ABILITIES, slot: SLOTS, branch: BRANCHES, goal: GOALS, type: TYPES, item: ITEMS })) {
    for (const [id, paint] of Object.entries(list)) {
        const name = `${group}-${id}.svg`, text = svg(96, 96, icon('k' + group + id, paint))
        if (/NaN|undefined|Infinity/.test(text)) throw new Error('Calculation error in ' + name)
        if (/<(?!\/?(svg|path|circle|g)\b)/.test(text)) throw new Error('Disallowed element in ' + name)
        if (text.length > 9000) throw new Error(`${name} is too large at ${text.length} bytes`)
        writeFileSync(join(out, name), text)
        total += text.length; ++count
    }
}

// What the duel already has is available under the same naming pattern
const KNOWN = { shell: ['ammo', ['standard', 'spreng', 'mehrfach', 'abprall', 'bohr', 'gelaende', 'streu', 'rauch']],
    ability: ['skill', ['reparatur', 'schild', 'treibstoff', 'verlegung', 'verstaerkung']] }
for (const [group, [from, ids]] of Object.entries(KNOWN)) for (const id of ids) copyFileSync(join(art, `${from}-${id}.svg`), join(out, `${group}-${id}.svg`))

console.log(`${count} new symbols, ${Math.round(total / 1000)} KB, plus 13 copies`)
