// Scenes: 42 images for events, story and the three endings, art/szenen/<id>.png (1500 × 700).
//   node tools/oedland/szenen.mjs                    all
//   node tools/oedland/szenen.mjs haus lager         single ones
//   … --mass 0.6 --ziel ordner                       test at a small size into another folder
// Components: szenenbau.mjs, maschinen.mjs. Motifs: szenen-innen.mjs, szenen-aussen.mjs, szenen-enden.mjs, szenen-kunst.mjs, szenen-geschichte.mjs, szenen-neu-a to -d.mjs. Calm background: ruhe.mjs
import { existsSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { rastern } from "./bildwerk.mjs"
import { packen } from "./packen.mjs"
import { ruhig } from "./ruhe.mjs"
import { blatt, korn } from "./stift.mjs"
import { W, H } from "./szenenbau.mjs"

export const SZENEN = ["strasse", "haus", "keller", "lager", "haendler", "funkmast", "bruecke", "tresor", "labor", "schrein", "wasser", "werkhalle", "wald", "verletzt", "kinder", "sturm", "grab", "zug", "gipfel", "schlafsaal", "pylon", "ende_still", "ende_licht", "ende_ton", "tod", "kolonne", "konzerthaus", "bahnhof", "dorf", "vorgarten", "salz", "fort", "glas", "posten", "amt", "hotel", "abgelegt", "wasserturm", "nadeln", "automat", "klavier", "kontrolle"]
const HIER = new URL(".", import.meta.url), motive = {}
for (const datei of ["szenen-innen.mjs", "szenen-aussen.mjs", "szenen-enden.mjs", "szenen-kunst.mjs", "szenen-geschichte.mjs", "szenen-neu-a.mjs", "szenen-neu-b.mjs", "szenen-neu-c.mjs", "szenen-neu-d.mjs"]) if (existsSync(fileURLToPath(new URL(datei, HIER)))) Object.assign(motive, await import(new URL(datei, HIER).href))
// The blotch counter in stift.mjs keeps running across all images. Rewind to the start before every scene, then drawn on its own it looks the same as in the full run
const anfang = () => { for (let i = 0; i < 1024 && !korn("", "wash", 1, "x").includes(` x="0" y="0"`); i++); }
const ZIEL = fileURLToPath(new URL("../../modules/ch.paperhub.oedland/art/szenen", import.meta.url))

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const arg = process.argv.slice(2), wert = n => { const i = arg.indexOf(n); return i < 0 ? null : arg.splice(i, 2)[1] }
    const mass = Number(wert("--mass") || 1), ziel = wert("--ziel") || ZIEL, ids = arg.length ? arg : SZENEN
    for (const id of ids) if (!SZENEN.includes(id) || !motive[id]) throw new Error("Unknown scene: " + id)
    for (let i = 0; i < ids.length; i += 4) {
        rastern(ids.slice(i, i + 4).map(id => ({ svg: ruhig(blatt(W, H, (anfang(), motive[id]()), { voll: true, saat: 3 + SZENEN.indexOf(id) })), png: join(ziel, id + ".png"), w: Math.round(W * mass), h: Math.round(H * mass), farben: 80 })))
        for (const id of ids.slice(i, i + 4)) packen(join(ziel, id + ".png"))
        console.log(ids.slice(i, i + 4).join(" "))
    }
}
