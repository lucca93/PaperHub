// Weapon parts: additional drawing parts for energy, melee, improvised and experimental weapons, building on waffenbau.mjs.
// Glowing and glassy things are always drawn opaque and with hard edges, never as a gradient.
import * as B from "./waffenbau.mjs"
const { F, M, bahn, clip, dunkler, eckig, feder, federn, form, glatt, gruppe, heller, istFein, kasten, kreisPfad, kurve, linie, mit, nurFein, rohr, saum, schraube, strang, teil, wurf, zufall } = B

export const G = { glas: "#CFE3DC", glut: "#2E9C9A", gluthell: "#8FD6CC", gluttief: "#1D6468", messing: M.messing, porzellan: "#EFE8D6", eis: "#A6D5E6", eistief: "#5E93A8", violett: "#7A4C97", violetthell: "#B98FCB", violetttief: "#4B2C63" }
const n1 = v => String(Math.round(v * 10) / 10)

// Glass: light area with content, dark hem bottom right, white hem top left and shine strokes
//   glanz: list of point sequences for the shine strokes
export const glas = (d, farbe = G.glas, { innen = [], glanz = [], w = 3.4, rand = 4, schatten = 7, dick = 6 } = {}) =>
    teil(d, farbe, { w, licht: 0, schatten: 0, schmutz: 0, wash: 0.5, innen: [innen, saum(d, schatten * 0.5, schatten, dunkler(farbe, 0.45), 0.5), saum(d, -rand * 0.6, -rand, "#FFFFFF", 0.7), ...glanz.map(p => feder(p, dick, { farbe: "#FFFFFF", o: 0.92 }))] })

// Tightly wound coil, lying. neig: slant of the turns
export function wickel(x1, x2, y, r, n, farbe = M.kupfer, { neig = 5, saat = 1 } = {}) {
    if (!istFein()) n = Math.max(3, Math.round(n * 0.55))
    const s = (x2 - x1) / n, l = [], h = [], d = kasten(x1, y - r, x2 - x1, r * 2), z = zufall(saat)
    for (let i = 0; i < n; i++) { const x = x1 + (i + 0.5) * s; l.push(`M${n1(x + neig)} ${n1(y - r)}C${n1(x + neig + 3)} ${n1(y - r * 0.4)} ${n1(x - neig + 3)} ${n1(y + r * 0.4)} ${n1(x - neig)} ${n1(y + r)}`); h.push([[x + neig * 0.7 - s * 0.2, y - r * 0.78], [x + neig * 0.5 - s * 0.2 + 1, y - r * (0.4 + z() * 0.2)], [x - s * 0.2, y - r * 0.1]]) }
    B.umriss(d, 0, 2)
    return form(d, F.tinte) + strang(l.join(""), Math.max(2, s - 2.4), farbe, { glanz: 0 }) + clip(kasten(x1 - 8, y - r - 8, x2 - x1 + 16, r * 2 + 16), [
        form(eckig([[x1 - 8, y + r * 0.34], [x2 + 8, y + r * 0.34], [x2 + 8, y + r + 8], [x1 - 8, y + r + 8]]), dunkler(farbe, 0.6), 0.45), nurFein(() => form(eckig([[x1 - 8, y + r * 0.34], [x2 + 8, y + r * 0.34], [x2 + 8, y + r + 8], [x1 - 8, y + r + 8]]), "url(#s)", 0.5)), federn(h, s * 0.42, { farbe: heller(farbe, 0.75), o: 0.95 })])
}
// Cable with cloth braiding (farbe2) or smooth, along points
export function kabel(pts, w, farbe, farbe2, { teilung = 9 } = {}) {
    const f = bahn(glatt(pts)), n = Math.round(f.lang / teilung), l = [], u = strang(kurve(pts), w, farbe)
    if (!farbe2 || !istFein()) return u
    for (let i = 1; i < n; i++) { const p = f(i / n), q = f(Math.min(1, (i + 0.55) / n)), b = w * 0.36; l.push(`M${n1(p[0] - p[2] * b)} ${n1(p[1] - p[3] * b)}L${n1(q[0] + q[2] * b)} ${n1(q[1] + q[3] * b)}`) }
    return u + linie(l.join(""), Math.max(1.6, w * 0.24), farbe2, 0.95)
}
// Electric arc: jagged path with a dark petrol edge, light halo and white core. Branches included
export function blitz(von, nach, { w = 5, zack = 12, n = 7, bauch = 0, saat = 1, aeste = 1, farben = [G.gluttief, G.gluthell, "#FFFFFF"] } = {}) {
    const z = zufall(saat), dx = nach[0] - von[0], dy = nach[1] - von[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, pts = [], zw = []
    for (let i = 0; i <= n; i++) { const t = i / n, q = Math.sin(t * Math.PI) * bauch + (i && i < n ? (i % 2 ? 1 : -1) * zack * z.von(0.45, 1) : 0), s = t + (i && i < n ? z.um(0.035) : 0); pts.push([von[0] + dx * s + nx * q, von[1] + dy * s + ny * q, 1]) }
    for (let i = 0; i < aeste; i++) { const k = 2 + Math.floor(z() * (n - 3)), a = pts[k], r = z.von(16, 30), g = Math.sign(bauch || 1), e = z.um(0.6); zw.push(eckig([a, [a[0] + nx * r * g * 0.5 + dx / l * r * e, a[1] + ny * r * g * 0.5 + 6], [a[0] + nx * r * g + dx / l * r * (e + 0.5), a[1] + ny * r * g]], false)) }
    const d = eckig(pts, false), st = (p, b, f) => `<path d="${p}" fill="none" stroke="${f}" stroke-width="${n1(b)}" stroke-linejoin="miter" stroke-linecap="round"/>`
    return st(zw.join("") || d, w * 1.5, farben[0]) + st(d, w * 2.4, farben[0]) + st(zw.join("") || d, w * 0.6, farben[1]) + st(d, w * 1.35, farben[1]) + st(d, w * 0.5, farben[2])
}
// Spark: four-pointed star with a core
export const funke = (x, y, r, farben = [G.gluttief, "#FFFFFF"], winkel = 0) => { const s = q => eckig(Array.from({ length: 8 }, (_, i) => { const a = winkel + i * Math.PI / 4, k = i % 2 ? r * 0.26 * q : r * q * (i % 4 ? 0.72 : 1); return [x + Math.cos(a) * k, y + Math.sin(a) * k] })); return form(s(1), farben[0]) + form(s(0.62), farben[1]) }
// Needle gauge. winkel: needle in degrees, 0 points to the right. feld: coloured range [from, to] in degrees
export function skala(x, y, r, { winkel = -40, rand = M.messing, feld = [-50, 20], feldfarbe = M.rotlack, blatt = "#F3EAD0", striche = 9 } = {}) {
    const p = (a, q) => [x + Math.cos(a * Math.PI / 180) * r * q, y + Math.sin(a * Math.PI / 180) * r * q], bogen = (a, b, q1, q2) => { const o = []; for (let i = 0; i <= 8; i++) o.push(p(a + (b - a) * i / 8, q1)); for (let i = 8; i >= 0; i--) o.push(p(a + (b - a) * i / 8, q2)); return eckig(o) }
    const l = []; for (let i = 0; i < striche; i++) { const a = -210 + 240 * i / (striche - 1), u = p(a, 0.66), v = p(a, i % 2 ? 0.56 : 0.48); l.push(`M${n1(u[0])} ${n1(u[1])}L${n1(v[0])} ${n1(v[1])}`) }
    return [wurf(kreisPfad(x + 3, y + 5, r * 1.02), 0.35), teil(kreisPfad(x, y, r), rand, { schatten: r * 0.2, licht: r * 0.09, schmutz: 0.1 }), teil(kreisPfad(x, y, r * 0.78), blatt, { schatten: 0, licht: 0, w: 2.6, schmutz: 0.3, innen: [form(bogen(feld[0], feld[1], 0.7, 0.5), feldfarbe), nurFein(() => linie(l.join(""), 2.2)), form(kasten(x - r * 0.24, y + r * 0.36, r * 0.48, r * 0.12), F.tinte, 0.55), saum(kreisPfad(x, y, r * 0.78), -3, -5, F.tinte, 0.32)] }),
        feder([p(winkel + 180, 0.2), p(winkel, 0.2), p(winkel, 0.64)], Math.max(4, r * 0.13), { an: 0.9, ab: 0.2, mitte: 0.1 }), form(kreisPfad(x, y, r * 0.11), F.tinte), nurFein(() => feder([p(-165, 0.6), p(-130, 0.62), p(-100, 0.6)], r * 0.12, { farbe: "#FFFFFF", o: 0.9 }))].join("")
}
// Stacked porcelain discs, lying
export function isolator(x1, x2, y, r, n, farbe = G.porzellan) {
    const s = (x2 - x1) / n, o = [rohr(x1, x2, y, r * 0.5, dunkler(farbe, 0.2), { schmutz: 0.1 })]
    for (let i = 0; i < n; i++) { const x = x1 + i * s, b = s * 0.66, d = kurve([[x + b * 0.2, y - r * 0.94, 1], [x + b * 0.6, y - r], [x + b, y - r * 0.8], [x + b * 1.02, y, 1], [x + b, y + r * 0.8], [x + b * 0.6, y + r], [x + b * 0.2, y + r * 0.94, 1], [x, y, 1]], true); o.push(teil(d, farbe, { schatten: r * 0.24, licht: 2.6, schmutz: 0.1, innen: [form(eckig([[x - 2, y + r * 0.35], [x + b + 4, y + r * 0.35], [x + b + 4, y + r + 4], [x - 2, y + r + 4]]), dunkler(farbe, 0.45), 0.42), feder([[x + b * 0.42, y - r * 0.8], [x + b * 0.36, y - r * 0.45], [x + b * 0.4, y - r * 0.05]], b * 0.3, { farbe: "#FFFFFF" })] })) }
    return o.join("")
}
// Energy cell, upright: brass caps, glass cylinder with a glowing core. (x, y) is the centre of the top edge
export function zelle(x, y, w, h, { kern = G.glut, hell = G.gluthell, kappe = M.messing, stand = 0.7 } = {}) {
    const k = Math.min(24, h * 0.18), a = x - w / 2, g = kasten(a + 3, y + k - 3, w - 6, h - 2 * k + 6), oben = y + k + (h - 2 * k) * (1 - stand)
    return [glas(g, "#D8E6DC", { schatten: 5, innen: [form(kasten(a, oben, w, h), kern), form(kasten(a, oben, w, 5), hell), form(kasten(x - w * 0.13, y + k, w * 0.26, h), hell), form(kasten(x - w * 0.05, y + k, w * 0.1, h), "#FFFFFF"), nurFein(() => [[0.3, 0.3], [-0.3, 0.55], [0.26, 0.75], [-0.26, 0.86]].map(([p, q]) => form(kreisPfad(x + w * p, y + k + (h - 2 * k) * q, 2.6), hell)).join(""))], glanz: [[[a + w * 0.2, y + k + 4], [a + w * 0.17, y + h / 2], [a + w * 0.2, y + h - k - 6]]], dick: 4.4 }),
        teil(kasten(a - 2, y, w + 4, k, 4), kappe, { schatten: 6, licht: 3, w: 2.8, innen: nurFein(() => linie(`M${n1(a)} ${n1(y + k * 0.5)}H${n1(a + w)}`, 2, dunkler(kappe, 0.5))) }), teil(kasten(a - 2, y + h - k, w + 4, k, 4), kappe, { schatten: 6, licht: 3, w: 2.8, innen: nurFein(() => linie(`M${n1(a)} ${n1(y + h - k * 0.5)}H${n1(a + w)}`, 2, dunkler(kappe, 0.5))) }), teil(kasten(x - w * 0.2, y + h - 1, w * 0.4, 8, 2), M.stahl, { schatten: 2, licht: 1.6, w: 2.4 })].join("")
}
// Crystal splinter from the root a to the tip b, width w. knick: position of the shoulder, schief: position of the ridge
export function kristall(a, b, w, farbe, { knick = 0.72, schief = 0.12, w0 = 0.72, licht = 1 } = {}) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, p = (t, q) => [a[0] + dx * t - uy * q * w / 2, a[1] + dy * t + ux * q * w / 2]
    const la = p(0, -w0), ls = p(knick, -1), sp = b, rs = p(knick * 0.88, 1), ra = p(0, w0), g0 = p(0.02, schief - 0.1), g1 = p(knick * 0.8, schief), oben = ux >= 0 ? 1 : -1
    const d = eckig([la, ls, sp, rs, ra]), hell = heller(farbe, 0.5 * licht), tief = dunkler(farbe, 0.36)
    return teil(d, farbe, { schatten: 0, licht: 0, schmutz: 0, wash: 0.4, innen: [form(eckig([la, ls, g1, g0]), oben > 0 ? hell : tief), form(eckig([g0, g1, rs, ra]), oben > 0 ? tief : hell), form(eckig([ls, sp, g1]), oben > 0 ? heller(farbe, 0.8 * licht) : farbe), nurFein(() => form(eckig([g0, g1, rs, ra]), "url(#s)", 0.45)), linie(eckig([g0, g1, sp], false) + eckig([ls, g1, rs], false), 2, dunkler(farbe, 0.6), 0.8), nurFein(() => feder([p(0.16, -0.62), p(0.4, -0.7), p(knick * 0.86, -0.78)], w * 0.14, { farbe: "#FFFFFF", o: 0.95 }))] })
}
// Flame of three tongues inside each other, foot at (x, y), tip upwards. neig: wind
export function flamme(x, y, h, b, { neig = 0, saat = 1, farben = [M.rotlack, "#E98A2F", "#F7D25A"] } = {}) {
    const z = zufall(saat), f = q => { const H = h * q, W = b * q, n = neig * q, u = z.um(0.06) * W; return kurve([[x - W * 0.26, y, 1], [x - W * 0.5, y - H * 0.24], [x - W * 0.38 + n * 0.3, y - H * 0.5], [x - W * 0.42 + n * 0.55, y - H * 0.72, 1], [x - W * 0.16 + n * 0.5, y - H * 0.6], [x + u + n, y - H, 1], [x + W * 0.2 + n * 0.6, y - H * 0.62], [x + W * 0.42 + n * 0.5, y - H * 0.66, 1], [x + W * 0.4 + n * 0.2, y - H * 0.4], [x + W * 0.5, y - H * 0.18], [x + W * 0.24, y, 1]], true) }
    return teil(f(1), farben[0], { schatten: 0, licht: 0, schmutz: 0 }) + form(f(0.74), farben[1]) + form(f(0.44), farben[2])
}
// Hose clamp: perforated band across a lying pipe, screw head on top
export const schelle = (x, y1, y2, w = 20, farbe = M.blank, oben = true) => [teil(kurve([[x, y1 - 4, 1], [x + w, y1 - 4, 1], [x + w + 3, (y1 + y2) / 2], [x + w, y2 + 4, 1], [x, y2 + 4, 1], [x + 3, (y1 + y2) / 2]], true), farbe, { schatten: 6, licht: 3, w: 2.8, innen: nurFein(() => linie(Array.from({ length: Math.floor((y2 - y1) / 9) }, (_, i) => `M${n1(x + w * 0.4)} ${n1(y1 + 6 + i * 9)}h${n1(w * 0.4)}`).join(""), 2.4, dunkler(farbe, 0.6))) }), teil(kasten(x - 5, oben ? y1 - 18 : y2 + 2, w + 10, 16, 4), farbe, { schatten: 5, licht: 2.4, w: 2.8 }), schraube(x + w + 10, oben ? y1 - 10 : y2 + 10, 8, { winkel: 90 })].join("")
// Ring seen at an angle (mount), open inside or filled with glass
export const reif = (x, y, rx, ry, w, farbe = M.messing, o = {}) => teil(kreisPfad(x, y, rx, ry) + kreisPfad(x, y, Math.max(2, rx - w * 0.62), ry - w), farbe, Object.assign({ schatten: w * 0.5, licht: w * 0.24 }, o))
// Gear with spoke holes, placed on top (no outline of its own)
export const zahnrad = (x, y, r, n, farbe, dreh = 0, { naben = 5, aussen = false } = {}) => { const p = []; for (let i = 0; i < n; i++) { const a = dreh + i / n * Math.PI * 2, s = Math.PI * 2 / n; for (const [q, u] of [[0.84, -0.3], [1.04, -0.17], [1.04, 0.17], [0.84, 0.3]]) p.push([x + Math.cos(a + s * u) * r * q, y + Math.sin(a + s * u) * r * q]) } return [teil(eckig(p), farbe, { aussen, schatten: r * 0.16, licht: 3, innen: [linie(kreisPfad(x, y, r * 0.7), 2.4, dunkler(farbe, 0.5)), nurFein(() => linie(kreisPfad(x + 1.5, y + 1.8, r * 0.68), 1.6, heller(farbe, 0.6)))] }), r > 26 && naben ? B.loecher(Array.from({ length: naben }, (_, i) => { const a = dreh + i / naben * 6.283; return [x + Math.cos(a) * r * 0.46, y + Math.sin(a) * r * 0.46] }), r * 0.13, farbe) : "", schraube(x, y, Math.max(5, r * 0.2))].join("") }
// Frost and ice: light, jagged layer along a top edge, icicles downwards
export function reifrand(pts, tiefe, saat = 1, farbe = "#F4FAF8") { const f = bahn(glatt(pts)), z = zufall(saat), n = Math.max(5, Math.round(f.lang / 13)), a = [], b = []; for (let i = 0; i <= n; i++) { const p = f(i / n); a.push([p[0] - p[2] * 2, p[1] - p[3] * 2]); const q = tiefe * z.von(0.25, 1); b.push([p[0] + p[2] * q, p[1] + p[3] * q]) } return form(kurve([...a, ...b.reverse()].map((p, i) => i === 0 || i === n || i === n + 1 || i === 2 * n + 1 ? [...p, 1] : p), true), farbe) + nurFein(() => linie(kurve(b), 1.8, G.eistief, 0.8)) }
export const zapfen = (x, y, l, b, saat = 1) => { const z = zufall(saat), u = z.um(2); return teil(kurve([[x - b / 2, y - 4, 1], [x - b * 0.36, y + l * 0.3], [x - b * 0.18 + u, y + l * 0.6], [x + u, y + l, 1], [x + b * 0.2 + u, y + l * 0.55], [x + b * 0.38, y + l * 0.26], [x + b / 2, y - 4, 1]], true), G.eis, { schatten: b * 0.2, licht: 2, schmutz: 0, w: 2.6, innen: feder([[x - b * 0.14, y], [x - b * 0.1, y + l * 0.35], [x + u * 0.6, y + l * 0.7]], b * 0.24, { farbe: "#FFFFFF" }) }) }
// Key on a ring, hangs from (x, y), dreh in degrees
export const schluessel = (x, y, l, farbe = M.messing, dreh = 0) => mit(`rotate(${n1(dreh)} ${n1(x)} ${n1(y)})`, () => [teil(kreisPfad(x, y + l * 0.16, l * 0.17) + kreisPfad(x, y + l * 0.15, l * 0.08), farbe, { schatten: 4, licht: 2, w: 2.6 }), teil(eckig([[x - l * 0.045, y + l * 0.31], [x + l * 0.045, y + l * 0.31], [x + l * 0.045, y + l * 0.7], [x + l * 0.2, y + l * 0.7], [x + l * 0.2, y + l * 0.78], [x + l * 0.12, y + l * 0.78], [x + l * 0.12, y + l * 0.84], [x + l * 0.2, y + l * 0.84], [x + l * 0.2, y + l * 0.93], [x + l * 0.045, y + l * 0.93], [x + l * 0.045, y + l], [x - l * 0.045, y + l]]), farbe, { schatten: 3, licht: 2, w: 2.6 })])
// Rod with varying thickness along a path, with edges like rolled hexagonal steel. breite(t) in drawing units, t from 0 to 1
//   zeichnen(at): additional drawing on the rod, at(t, q) returns the point at t, q from -1 (left of the running direction) to 1
export function stab(pts, breite, farbe, { je = 14, kanten = 0.34, zeichnen, ...o } = {}) {
    const f = bahn(glatt(pts, je)), n = Math.max(12, Math.round(f.lang / 22)), at = (t, q) => { const p = f(t), b = (typeof breite === "function" ? breite(t) : breite) / 2; return [p[0] + p[2] * b * q, p[1] + p[3] * b * q] }
    const seite = (q, r) => { const l = Array.from({ length: n + 1 }, (_, i) => at(i / n, q)); return r ? l.reverse() : l }, band = (a, b, c, op) => form(kurve(seite(a)) + "L" + kurve(seite(b, true)).slice(1) + "Z", c, op)
    const d = kurve(seite(-1)) + "L" + kurve(seite(1, true)).slice(1) + "Z"
    return teil(d, farbe, Object.assign({ schatten: 0, licht: 0 }, o, { innen: [band(-1.1, -kanten, heller(farbe, 0.34), 0.8), band(kanten, 1.1, dunkler(farbe, 0.45), 0.7), nurFein(() => band(kanten, 1.1, "url(#s)", 0.5)), linie(kurve(seite(-kanten)), 2, dunkler(farbe, 0.5), 0.6), linie(kurve(seite(kanten)), 2, dunkler(farbe, 0.6), 0.6), zeichnen ? zeichnen(at) : ""] }))
}
// Drop, hangs with its tip from (x, y)
export const tropfen = (x, y, h, farbe = "#8FC4D6") => teil(kurve([[x, y, 1], [x + h * 0.3, y + h * 0.55], [x + h * 0.24, y + h * 0.92], [x, y + h], [x - h * 0.24, y + h * 0.92], [x - h * 0.3, y + h * 0.55]], true), farbe, { schatten: 3, licht: 0, schmutz: 0, w: 2.4, innen: form(kreisPfad(x - h * 0.08, y + h * 0.66, h * 0.08), "#FFFFFF") })
// Leaf with a midrib from a to b
export const blattgruen = (a, b, w, farbe = "#6F8B45") => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l, p = (t, q) => [a[0] + dx * t + nx * w * q, a[1] + dy * t + ny * w * q]; return teil(kurve([[...a, 1], p(0.25, -0.42), p(0.55, -0.5), p(0.82, -0.26), [...b, 1], p(0.82, 0.26), p(0.55, 0.5), p(0.25, 0.42)], true), farbe, { schatten: w * 0.16, licht: 2, schmutz: 0.1, w: 2.6, innen: [feder([a, p(0.5, 0.03), p(0.94, 0)], 3), nurFein(() => linie([0.3, 0.5, 0.7].map(t => { const m = p(t, 0), u = p(t + 0.14, -0.34), v = p(t + 0.14, 0.34); return `M${n1(m[0])} ${n1(m[1])}L${n1(u[0])} ${n1(u[1])}M${n1(m[0])} ${n1(m[1])}L${n1(v[0])} ${n1(v[1])}` }).join(""), 1.6, dunkler(farbe, 0.5)))] }) }