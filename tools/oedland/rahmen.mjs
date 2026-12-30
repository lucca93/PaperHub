// Frame work of the UI: paper, tin strip, wavy line of the Long Tone, workbench, tabs.
//   node tools/oedland/rahmen.mjs [names…]
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { rastern } from "./bildwerk.mjs"
import { packen } from "./packen.mjs"
import { ruhig } from "./ruhe.mjs"
import { F, blatt, eckig, feder, flaeche, form, gruppe, kasten, koerper, korn, kreisPfad, kurve, linie, rauschen, zufall } from "./stift.mjs"

const ZIEL = join(dirname(fileURLToPath(import.meta.url)), "../../modules/ch.paperhub.oedland/art/rahmen")
const PAPIER = "#EFE5CB"

const niete = (x, y, r = 9) => koerper(kreisPfad(x, y, r), F.stahl, { w: 3, schatten: 2, schmutz: 0.1, licht: 0.8 })

// Page background: light, old paper. Calm in the middle, wear only at the edge.
function papier() {
    const r = zufall(41), teile = [`<rect width="1620" height="2160" fill="${PAPIER}"/>`, korn(kasten(0, 0, 1620, 2160), "wash", 0.14)]
    for (const [x, y, s] of [[1500, 2050, 120], [90, 300, 70], [1560, 640, 60]]) teile.push(`<path d="${kreisPfad(x, y, s, s * 0.93)}" fill="none" stroke="#B9A273" stroke-width="7" opacity="0.28"/>`, `<path d="${kreisPfad(x + 3, y + 2, s - 9, s * 0.93 - 9)}" fill="none" stroke="#B9A273" stroke-width="3" opacity="0.2"/>`)
    for (let i = 0; i < 26; i++) { const seite = i % 2 ? r.von(4, 40) : r.von(1580, 1616), y = r.von(130, 2150); teile.push(form(kreisPfad(seite, y, r.von(2, 6), r.von(2, 5)), "#A88C5A", 0.35)) }
    return { svg: blatt(1620, 2160, teile, { tusche: false }), w: 1620, h: 2160, farben: 20, dither: 0.1 }
}
// Tin strip at the top of every page
function kopf() {
    const r = zufall(7), teile = [koerper(kasten(-10, -14, 1640, 126), "#31434D", { w: 6, schatten: 1, seite: [0, 0.4, 0, 1.3], schmutz: 0.2, licht: 0.5 })]
    // Rust only at the ends and at the bottom edge, scratches only in the strip above and below the lettering: behind the day, one looked like a strike-through
    for (const [x, y, b, h] of [[0, 78, 300, 34], [1404, 84, 216, 28], [0, 0, 34, 110], [1590, 0, 34, 110], [620, 96, 240, 16]]) teile.push(korn(kasten(x, y, b, h), "rost1"))
    for (let i = 0; i < 26; i++) { const x = r.von(20, 1600), y = i % 2 ? r.von(8, 20) : r.von(97, 104), l = r.von(12, 60); teile.push(linie(`M${x} ${y}l${l} ${r.um(5)}`, r.von(1, 2.4), F.stahlhell, 0.35)) }
    for (const x of [22, 1598]) teile.push(niete(x, 24), niete(x, 84))
    return { svg: blatt(1620, 120, teile, {}), w: 1620, h: 120, farben: 32 }
}
// Wavy line of the tone: level 0 (almost silent) to 7 (everything vibrates)
function ton(stufe) {
    const n = rauschen(90 + stufe), hub = [1.2, 3, 5, 7.5, 10, 13, 16, 19][stufe], pts = []
    for (let x = -10; x <= 1630; x += 6) {
        const huelle = 0.25 + 0.75 * Math.pow(Math.abs(n(x / 190, 3)), 0.8), schlag = Math.max(0, 1 - Math.abs(((x + stufe * 131) % 540) - 270) / 70)
        pts.push([x, 22 + (Math.sin(x / (9 - stufe * 0.35)) * huelle + Math.sin(x / 3.4) * 0.45 * schlag * (0.4 + stufe / 7)) * hub * (0.55 + 0.8 * schlag)])
    }
    return { svg: blatt(1620, 44, linie(kurve(pts), 4.5, "#C98A1E"), { tusche: false }), w: 1620, h: 44, farben: 16 }
}
// Workbench: background of the weapon view, squared drawing paper on wood with clips
function werkbank() {
    const r = zufall(19), teile = [flaeche(kasten(-10, -10, 1560, 800), F.holz)]
    for (let i = 0; i < 7; i++) teile.push(koerper(kasten(-12, i * 116 - 8, 1564, 116), i % 2 ? "#8B5F35" : "#96683B", { w: 4, schatten: 1, seite: [0, 0.6, 0, 1.2], schmutz: 0.3, licht: 0.3, dicht: 0.5 }))
    for (let i = 0; i < 40; i++) { const x = r.von(0, 1500), y = r.von(8, 770); teile.push(feder([[x, y], [x + r.von(60, 190), y + r.um(4)], [x + r.von(200, 340), y + r.um(7)]], r.von(2, 4), { farbe: "#5E3D20", o: 0.6 })) }
    const bogen = eckig([[34, 40], [1508, 30], [1514, 744], [28, 752]])
    teile.push(form(bogen, "#000", 0.25), gruppe([koerper(bogen, "#F6EFDC", { w: 4, schatten: 0, schmutz: 0, licht: 0 }), `<path d="${bogen}" fill="#F6EFDC" opacity="0.72"/>`], "translate(-5 -8)"))
    let gitter = ""
    for (let x = 80; x < 1500; x += 48) gitter += `M${x} 44V726`
    for (let y = 80; y < 730; y += 48) gitter += `M44 ${y}H1494`
    teile.push(linie(gitter, 1.6, "#9DB1AC", 0.55))
    for (const [x, y] of [[110, 26], [1420, 18]]) teile.push(koerper(kasten(x - 46, y - 20, 92, 34, 6), F.stahldunkel, { w: 4, schatten: 2 }), koerper(kasten(x - 20, y - 34, 40, 24, 8), F.stahl, { w: 4, schatten: 1 }))
    return { svg: blatt(1540, 780, teile, { voll: true }), w: 1540, h: 780, farben: 40 }
}
// Tabs at the foot, active and inactive: index tabs made of cardboard
function reiter(aktiv) {
    const d = eckig(aktiv ? [[6, 156], [6, 22], [26, 6], [244, 6], [264, 22], [264, 156]] : [[6, 156], [6, 34], [26, 20], [244, 20], [264, 34], [264, 156]])
    return { svg: blatt(270, 150, koerper(d, aktiv ? "#31434D" : "#D8C79E", { w: 5, schatten: aktiv ? 0 : 1, seite: [0, 0.75, 0, 1.4], schmutz: 0.08, licht: 0.5 }), {}), w: 270, h: 150, farben: 24 }
}
const ALLE = { papier, kopf, werkbank, "reiter-an": () => reiter(true), reiter: () => reiter(false) }
for (let i = 0; i < 8; i++) ALLE["ton-" + i] = () => ton(i)
const wahl = process.argv.slice(2)
// There is text on the frames: blotches only hinted at, otherwise they look like ghost images on e-ink
const namen = Object.keys(ALLE).filter(n => !wahl.length || wahl.includes(n))
rastern(namen.map(n => { const q = ALLE[n](); return Object.assign({ png: join(ZIEL, n + ".png") }, q, { svg: ruhig(q.svg, { wash: 0.3, schmutz: 0.3 }) }) }))
for (const n of namen) packen(join(ZIEL, n + ".png"), 5)
