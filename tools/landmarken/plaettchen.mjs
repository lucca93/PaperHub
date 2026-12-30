// Redraws the landscape tiles of LANDMARKS.
//   node tools/landmarken/plaettchen.mjs [--nur id,id] [--ziel folder] [--arbeit folder] [--prozesse 3]
// The path to the tools folder with Qt is in $env:PAPERHUB_TC. The result depends only on the program, not on chance.
// Process: wash (PNG) and ink drawing (SVG) are created in Node, Qt lays them on top of each other at triple size,
// then they are downscaled and reduced to a common palette.
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawn } from "node:child_process"
import { fileURLToPath, pathToFileURL } from "node:url"
import { TILES, plainRotation } from "../../modules/ch.paperhub.landmarken/rules/tiles.mjs"
import { gelaende, lavierung } from "./plaettchen/gelaende.mjs"
import { zeichne } from "./plaettchen/szene.mjs"
import { schreibeRgb, schreibePalette, liesPng, verkleinere, bildePalette, zuPalette } from "./plaettchen/png.mjs"

const FEIN = 3, FARBEN = 240
const hier = path.dirname(fileURLToPath(import.meta.url))
const wert = (name, sonst) => { const i = process.argv.indexOf("--" + name); return i < 0 ? sonst : process.argv[i + 1] }
const arbeit = path.resolve(wert("arbeit", path.join(os.tmpdir(), "landmarken-plaettchen")))
const ziel = path.resolve(wert("ziel", path.join(hier, "../../modules/ch.paperhub.landmarken/art/tiles")))
const nur = wert("nur", "").split(",").filter(Boolean)
const auswahl = TILES.filter(t => !nur.length || nur.includes(t.id))
const bilderVon = t => [0, 1, 2, 3].filter(r => plainRotation(t, r) === r).map(r => `${t.id}-${r}`)

function lauf(programm, argumente, env) {
    return new Promise((gut, schlecht) => {
        const p = spawn(programm, argumente, { stdio: "inherit", env: { ...process.env, ...env } })
        p.on("error", schlecht)
        p.on("exit", code => code ? schlecht(new Error(`${path.basename(programm)} exited with ${code}`)) : gut())
    })
}

async function teil(nr, anzahl) {
    const bilder = []
    for (const [i, tile] of auswahl.entries()) if (i % anzahl === nr) {
        const land = gelaende(tile)
        for (const name of bilderVon(tile)) {
            const r = Number(name.slice(-1)), g = lavierung(land, r, FEIN), datei = e => path.join(arbeit, name + e)
            fs.writeFileSync(datei(".grund.png"), schreibeRgb(g.rgb, g.breite, g.hoehe, 1))
            fs.writeFileSync(datei(".svg"), zeichne(land, r))
            bilder.push({ name, grund: pathToFileURL(datei(".grund.png")).href, svg: pathToFileURL(datei(".svg")).href, aus: datei(".gross.png") })
        }
    }
    if (!bilder.length) return
    const liste = path.join(arbeit, `auftrag-${nr}.json`)
    fs.writeFileSync(liste, JSON.stringify({ breite: 270 * FEIN, bilder }))
    if (!process.env.PAPERHUB_TC) throw new Error("PAPERHUB_TC is missing")
    const qt = path.join(process.env.PAPERHUB_TC, "qt-win/6.10.3"), bin = path.join(qt, fs.readdirSync(qt)[0], "bin")
    await lauf(path.join(bin, "qml.exe"), [path.join(hier, "plaettchen/bild.qml"), "--", pathToFileURL(liste).href], {
        PATH: bin + ";" + process.env.PATH, QT_QPA_PLATFORM: "offscreen", QT_QUICK_BACKEND: "software", QT_SCALE_FACTOR: "1",
        QML_XHR_ALLOW_FILE_READ: "1", QML_DISABLE_DISK_CACHE: "1", QT_FORCE_STDERR_LOGGING: "1", QT_QPA_FONTDIR: path.join(hier, "../../tests/fonts")
    })
    for (const b of bilder) {
        const k = verkleinere(liesPng(fs.readFileSync(b.aus)), FEIN)
        fs.writeFileSync(path.join(arbeit, b.name + ".klein.png"), schreibeRgb(k.rgb, k.breite, k.hoehe))
        fs.rmSync(b.aus); fs.rmSync(path.join(arbeit, b.name + ".grund.png"))
    }
}

fs.mkdirSync(arbeit, { recursive: true })
if (wert("teil")) await teil(Number(wert("teil")), Number(wert("prozesse")))
else {
    const beginn = Date.now(), prozesse = Math.min(Number(wert("prozesse", 3)), auswahl.length)
    await Promise.all(Array.from({ length: prozesse }, (_, i) =>
        lauf(process.execPath, [fileURLToPath(import.meta.url), "--teil", String(i), "--prozesse", String(prozesse), "--arbeit", arbeit, "--nur", nur.join(",")])))
    const namen = auswahl.flatMap(bilderVon), bilder = namen.map(n => liesPng(fs.readFileSync(path.join(arbeit, n + ".klein.png"))))
    const palette = bildePalette(bilder, FARBEN), merker = new Map()
    fs.mkdirSync(ziel, { recursive: true })
    let summe = 0
    bilder.forEach((b, i) => { const d = schreibePalette(zuPalette(b.rgb, palette, merker), palette, b.breite, b.hoehe); summe += d.length; fs.writeFileSync(path.join(ziel, namen[i] + ".png"), d) })
    console.log(`${namen.length} images, ${(summe / 1048576).toFixed(2)} MB, ${((Date.now() - beginn) / 1000).toFixed(0)} s → ${ziel}`)
}
