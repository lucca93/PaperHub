// Generates backgrounds and selection images for IRON WALL. Decorations on the terrain are drawn by parts/FieldDecor.mjs.
// Usage: node landschaften.mjs [land | thumb | bau | wetter | <kennung> …], without arguments everything.
// Same call, same files: all irregularities come from fixed seeds.
//   landschaften-tusche.mjs   lines, hatching, mountain ranges, clouds
//   landschaften-motive.mjs   hut, mill, ship, lander …
//   landschaften-szenen.mjs   the eight backgrounds
//   landschaften-klein.mjs    selection images
//   landschaften-kampagne.mjs backgrounds and selection images for forest and ruined city
//   landschaften-bauten.mjs   buildings of the campaign to art/campaign/build-*.svg
//   landschaften-wetter.mjs   weather icons to art/campaign/weather-*.svg
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { SCENES as DUEL } from "./landschaften-szenen.mjs"
import { THUMBS as SMALL } from "./landschaften-klein.mjs"
import * as Campaign from "./landschaften-kampagne.mjs"
import { buildings } from "./landschaften-bauten.mjs"
import { weathers } from "./landschaften-wetter.mjs"

const SCENES = Object.assign({}, DUEL, Campaign.SCENES), THUMBS = Object.assign({}, SMALL, Campaign.THUMBS)

const here = path.dirname(fileURLToPath(import.meta.url))
const art = path.join(here, "..", "..", "modules", "ch.paperhub.panzerschlacht", "art")
const want = process.argv.slice(2), all = !want.length
fs.mkdirSync(path.join(art, "campaign"), { recursive: true })

// Only elements that Qt SVG draws reliably
const ALLOWED = /^(svg|path|rect|circle|ellipse|line|polyline|polygon|g)$/
function save(name, svg, limit) {
    const faults = [], size = Buffer.byteLength(svg)
    const bad = [...svg.matchAll(/<([a-zA-Z]+)/g)].map(m => m[1]).filter(t => !ALLOWED.test(t))
    if (bad.length) faults.push("not allowed: " + [...new Set(bad)].join(", "))
    if (/NaN|undefined|Infinity/.test(svg)) faults.push("invalid number")
    if (size > limit * 1024) faults.push("too large")
    console.log(`${name.padEnd(26)} ${(size / 1024).toFixed(1).padStart(5)} KB  ${faults.join("; ")}`)
    if (faults.length) { process.exitCode = 1; return }
    fs.writeFileSync(path.join(art, name), svg)
}
for (const id of Object.keys(SCENES)) if (all || want.includes("land") || want.includes(id)) save(`land-${id}.svg`, SCENES[id]().svg(3), 60)
for (const id of Object.keys(THUMBS)) if (all || want.includes("thumb") || want.includes(id)) save(`thumb-${id}.svg`, THUMBS[id]().svg(), 20)
for (const [kind, list, limit] of [["bau", buildings(), 20], ["wetter", weathers(), 9]]) {
    for (const id of Object.keys(list)) if (all || want.includes(kind) || want.includes(id)) save("campaign/" + id + ".svg", list[id], limit)
}
