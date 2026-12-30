// Battlefield: grounds, obstacles and zones in top view. Output to art/kampf/.
//   node tools/oedland/kampffeld.mjs                      everything
//   node tools/oedland/kampffeld.mjs boden-wald fass zone  single images or whole groups (the start of the name is enough)
//   node tools/oedland/kampffeld.mjs --pruefen            check IDs from rules/ against files and dimensions
// Grounds 1512 × 1512 (kampfboden.mjs), obstacles 168 × 210 (kampfhindernis.mjs), zones 168 × 168 (kampfzone.mjs).
// The small images are rendered at double size on shared sheets, cut out and scaled down: smooth lines, little memory.
import { existsSync, mkdirSync, rmSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { ausschnitt, pngLesen, pngPalette, rastern, verkleinern } from "./bildwerk.mjs"
import { blatt, F } from "./stift.mjs"
import { packen } from "./packen.mjs"
import { ruhig } from "./ruhe.mjs"
import { GRUPPEN, OBJEKTE, hindernis } from "./kampfhindernis.mjs"

const HIER = dirname(fileURLToPath(import.meta.url))
export const ZIEL = join(HIER, "../../modules/ch.paperhub.oedland/art/kampf")
const RAND = `<filter id="rand" x="-10%" y="-10%" width="120%" height="120%"><feMorphology in="SourceAlpha" operator="dilate" radius="1.1" result="d"/><feFlood flood-color="${F.tinte}"/><feComposite in2="d" operator="in" result="f"/><feMerge><feMergeNode in="f"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`

// Remove unused textures from the image: each weighs more than a megabyte
export const schlank = svg => ["wash", "schmutz", "rost1", "rost2", "rost3"].reduce((s, t) => s.includes(`href="#${t}"`) ? s : s.replace(new RegExp(`<image id="${t}0"[^>]*/><g id="${t}">.*?</g>`), ""), svg)

// Draw small images w × h on sheets. liste: [{ name, inhalt }]
function boegen(liste, w, h, farben, je = 11) {
    const auftraege = [], teile = [], G = 14, spalten = 6
    for (let i = 0; i < liste.length; i += je) {
        const stueck = liste.slice(i, i + je), W = spalten * (w + G) + G, H = Math.ceil(stueck.length / spalten) * (h + G) + G, png = join(ZIEL, `_bogen-${process.pid}-${i}.png`)
        const orte = stueck.map((s, k) => [G + (k % spalten) * (w + G), G + Math.floor(k / spalten) * (h + G)])
        const bild = stueck.map((s, k) => `<g transform="translate(${orte[k].join(" ")})"><g clip-path="url(#feld)">${s.inhalt}</g></g>`).join("")
        auftraege.push({ svg: schlank(blatt(W, H, bild, { massstab: 0.5, defs: RAND + `<clipPath id="feld"><rect x="-2" y="-2" width="${w + 4}" height="${h + 4}"/></clipPath>` })), png, w: W * 2, h: H * 2, farben: 255, dither: 0 })
        teile.push({ png, stueck, orte })
    }
    rastern(auftraege)
    for (const { png, stueck, orte } of teile) {
        const b = pngLesen(png)
        stueck.forEach((s, k) => pngPalette(join(ZIEL, s.name + ".png"), verkleinern(ausschnitt(b, { x: orte[k][0] * 2, y: orte[k][1] * 2, w: w * 2, h: h * 2 }), w, h), farben, 0))
        rmSync(png)
    }
}

export async function namen() {
    const { BOEDEN } = await import("./kampfboden.mjs"), { ZONEN } = await import("./kampfzone.mjs")
    return { boden: Object.keys(BOEDEN).map(g => "boden-" + g), hindernis: OBJEKTE.flatMap(o => GRUPPEN.map(g => o + "-" + g)), zone: Object.keys(ZONEN).map(z => "zone-" + z) }
}

// Everything the rules know needs an image of the right size
async function pruefen() {
    const { GROUNDS } = await import("../../modules/ch.paperhub.oedland/rules/kampfkarte.mjs"), { OBJECTS, ZONES } = await import("../../modules/ch.paperhub.oedland/rules/data/faehigkeiten.mjs")
    const soll = [...Object.keys(GROUNDS).map(g => ["boden-" + g, 1512, 1512]), ...OBJECTS.flatMap(o => [...new Set(Object.values(GROUNDS).map(g => g.group))].map(g => [o.id + "-" + g, 168, 210])), ...ZONES.map(z => z.id).concat("treffer", "gefahr").map(z => ["zone-" + z, 168, 168])]
    const falsch = soll.filter(([name, w, h]) => { const datei = join(ZIEL, name + ".png"); if (!existsSync(datei)) return true; const b = pngLesen(datei); return b.w !== w || b.h !== h }).map(s => s[0])
    console.log(`${soll.length} required images, ${falsch.length} missing or of the wrong size${falsch.length ? ": " + falsch.join(", ") : ""}`)
    return falsch.length
}

const direkt = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]
if (direkt && process.argv[2] === "--pruefen") process.exitCode = await pruefen() ? 1 : 0
else if (direkt) {
    const wahl = process.argv.slice(2), will = n => !wahl.length || wahl.some(w => n === w || n.startsWith(w + "-") || n.endsWith("-" + w)), t0 = Date.now()
    mkdirSync(ZIEL, { recursive: true })
    const alle = await namen(), dinge = alle.hindernis.filter(will), zonen = alle.zone.filter(will), boeden = alle.boden.filter(will)
    if (dinge.length) boegen(dinge.map(name => ({ name, inhalt: hindernis(...name.split("-")) })), 168, 210, 80)
    if (zonen.length) { const { zone } = await import("./kampfzone.mjs"); boegen(zonen.map(name => ({ name, inhalt: zone(name.slice(5)) })), 168, 168, 64) }
    if (boeden.length) { const { boden } = await import("./kampfboden.mjs"); for (let i = 0; i < boeden.length; i += 4) rastern(boeden.slice(i, i + 4).map(name => ({ svg: ruhig(schlank(boden(name.slice(6)))), png: join(ZIEL, name + ".png"), w: 1512, h: 1512, farben: 48, dither: 0.3 }))); for (const name of boeden) packen(join(ZIEL, name + ".png")) }
    console.log(`${dinge.length + zonen.length + boeden.length} images in ${Math.round((Date.now() - t0) / 1000)} s`)
}
