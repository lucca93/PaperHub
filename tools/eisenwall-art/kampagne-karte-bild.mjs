// From paint ground to finished file: compute the base colours at double size, have Qt draw ink (SVG) on top,
// average down to half, map to a palette. This keeps the images small and the tablet only has to
// unpack them. Needs qml.exe on the search path (see docs/BUILD.md), no display required.
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { spawnSync } from "node:child_process"
import { schreibeRgb, liesPng, verkleinere, bildePalette, zuPalette, schreibePalette } from "../landmarken/plaettchen/png.mjs"

export const ART = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "modules", "ch.paperhub.panzerschlacht", "art", "campaign")
export const S = 2

const LAY = `import QtQuick
import QtQuick.Window
Window {
    width: 100; height: 100; visible: true
    Item { id: sheet; width: W; height: H
        Image { id: ground; anchors.fill: parent; smooth: false; cache: false; source: "GROUND" }
        Image { id: ink; anchors.fill: parent; sourceSize: Qt.size(W, H); cache: false; source: "INK" } }
    Timer { interval: 60; running: true; onTriggered: {
        if (ground.status !== Image.Ready || ink.status !== Image.Ready) { console.error("Image missing"); Qt.exit(2); return }
        sheet.grabToImage(r => Qt.exit(r.saveToFile("OUT") ? 0 : 3)) } }
}`

const mean = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))

// Large areas keep exactly their colour: the most frequent tones replace the nearest mean in the palette
function exact(rgb, palette) {
    const count = new Map()
    for (let i = 0; i < rgb.length; i += 9) { const c = rgb[i] << 16 | rgb[i + 1] << 8 | rgb[i + 2]; count.set(c, (count.get(c) || 0) + 1) }
    const top = [...count].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, palette.length >> 1), left = palette.map((_, i) => i)
    for (const [c] of top) {
        const q = [c >> 16, c >> 8 & 255, c & 255], far = i => palette[i].reduce((s, v, k) => s + (v - q[k]) ** 2, 0)
        const i = left.reduce((a, b) => far(b) < far(a) ? b : a)
        palette[i] = q; left.splice(left.indexOf(i), 1)
    }
    return palette
}

// base: colour or Uint8Array (rgb, S times the size), ink: SVG text, colors: palette size
export function print(name, w, h, base, ink, colors = 64) {
    if (/NaN|undefined|Infinity/.test(ink)) throw new Error("Calculation error in " + name)
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "karte-")), at = f => path.join(dir, f), url = f => pathToFileURL(at(f)).href
    try {
        let rgb = base
        if (typeof base === "string") {
            const c = mean(base)
            rgb = new Uint8Array(w * h * S * S * 3)
            for (let i = 0; i < rgb.length; i += 3) { rgb[i] = c[0]; rgb[i + 1] = c[1]; rgb[i + 2] = c[2] }
        }
        fs.writeFileSync(at("grund.png"), schreibeRgb(rgb, w * S, h * S, 1))
        fs.writeFileSync(at("tusche.svg"), ink)
        fs.writeFileSync(at("legen.qml"), LAY.replace(/\bW\b/g, w * S).replace(/\bH\b/g, h * S)
            .replace("GROUND", url("grund.png")).replace("INK", url("tusche.svg")).replace("OUT", at("aus.png").replace(/\\/g, "/")))
        const run = spawnSync("qml.exe", [at("legen.qml")], { encoding: "utf8", timeout: 120000 })
        if (run.status !== 0) throw new Error("Qt fails to draw: " + (run.error || run.stderr))
        const small = verkleinere(liesPng(fs.readFileSync(at("aus.png"))), S)
        const palette = exact(small.rgb, bildePalette([small], colors)), file = schreibePalette(zuPalette(small.rgb, palette, new Map()), palette, w, h)
        fs.mkdirSync(ART, { recursive: true })
        fs.writeFileSync(path.join(ART, name), file)
        console.log(`${name.padEnd(24)} ${w} × ${h}  ${Math.round(file.length / 1024)} KB, ink ${Math.round(ink.length / 1024)} KB`)
    } finally { fs.rmSync(dir, { recursive: true, force: true }) }
}
