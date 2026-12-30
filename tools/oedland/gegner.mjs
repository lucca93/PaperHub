// Enemies: 34 enemies and bosses, plus hero, turret and mercenary for the battlefield.
//   node tools/oedland/gegner.mjs [kennung …]        kennung-k draws only the small image, kennung-g only the large one
//   art/gegner/<id>.png 640 × 640, transparent · art/gegner/k/<id>.png 168 × 168 with a light rim for the battlefield
// For trying out: OEDLAND_GROB=1 (half sampling), OEDLAND_ZIEL=folder, OEDLAND_GROSS=1 (960 pixels),
// OEDLAND_MERK=folder (keep shapes as long as only colours and strokes change).
// Construction kit: gegnerbau.mjs, spatial shapes: plastik.mjs, heads: kopf.mjs.
import { mkdirSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { rastern } from "./bildwerk.mjs"
import { ruhig } from "./ruhe.mjs"
import { zeichne } from "./gegnerbau.mjs"
import { ASCHE } from "./gegner-asche.mjs"
import { BANDE } from "./gegner-bande.mjs"
import { BOSSE } from "./gegner-bosse.mjs"
import { HERREN } from "./gegner-bosse2.mjs"
import { KRIEGER } from "./gegner-krieger.mjs"
import { MASCHINEN } from "./gegner-maschinen.mjs"
import { MENSCHEN } from "./gegner-menschen.mjs"
import { WILD } from "./gegner-wild.mjs"
import { TIERE } from "./gegner-tiere.mjs"

const ZIEL = process.env.OEDLAND_ZIEL || join(dirname(fileURLToPath(import.meta.url)), "../../modules/ch.paperhub.oedland/art/gegner")
// Fixed order: the number is also the seed, so an image stays the same when others are added
export const REIHE = ["aschhund", "borkenkeiler", "spuckkroete", "krallenlaeufer", "motten", "moosmutter", "glashirsch", "pluenderer", "rostschuetzin", "brandwerfer", "tuersteher", "fernblick", "kettenboss", "deserteur", "kehrdrohne", "wachgeschuetz", "schreiter", "flickspinne", "rollbombe", "aschekind", "tonrufer", "gluttraeger", "b_zahn", "b_borke", "b_schaffner", "b_witwe", "b_schmelz", "b_vael", "b_rhun", "b_glas", "b_winter", "b_null", "b_hausm", "b_nadel", "held", "geschuetz", "soeldner"]
const NUR_KLEIN = ["held", "geschuetz", "soeldner"]
export const FIGUREN = Object.assign({}, TIERE, MENSCHEN, BANDE, MASCHINEN, WILD, KRIEGER, ASCHE, BOSSE, HERREN)

function lauf(wahl) {
    mkdirSync(join(ZIEL, "k"), { recursive: true })
    let auftraege = []
    const raus = () => { if (!auftraege.length) return; const t = performance.now(); rastern(auftraege); console.log(auftraege.length, "images", Math.round((performance.now() - t) / 1000), "s"); auftraege = [] }
    for (const wort of wahl) {
        const nur = wort.endsWith("-k") ? "k" : wort.endsWith("-g") ? "g" : "", id = nur ? wort.slice(0, -2) : wort, c = FIGUREN[id]
        if (!c) { console.error("Unknown: " + id); process.exitCode = 1; continue }
        c.id = id
        const nr = REIHE.indexOf(id) + 1, t0 = performance.now(), still = svg => c.ruhe ? ruhig(svg) : svg // ruhe: 1 dampens the speckle tiles (ruhe.mjs)
        if (nur !== "k" && !NUR_KLEIN.includes(id)) { const a = zeichne(c, nr, false), g = process.env.OEDLAND_GROSS ? 960 : a.w; auftraege.push({ svg: still(a.svg), png: join(ZIEL, id + ".png"), w: g, h: g, farben: 80, dither: 0.3 }) }
        if (nur !== "g") { const a = zeichne(c, nr, true), g = process.env.OEDLAND_GROSS ? 504 : a.w; auftraege.push({ svg: still(a.svg), png: join(ZIEL, "k", id + ".png"), w: g, h: g, farben: 64, dither: 0.2 }) }
        console.log(id, Math.round((performance.now() - t0) / 1000), "s")
        if (auftraege.length >= 6) raus()
    }
    raus()
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) { const ids = process.argv.slice(2); lauf(ids.length ? ids : REIHE.filter(id => FIGUREN[id])) }
