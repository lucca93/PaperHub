// Pen: shared drawing helpers for all images of WASTELAND.
// Style: ink drawing with gouache on rough paper. Dark outline with varying width, flat colour areas,
// shadows as hatching (never as a soft gradient), rust and dirt as blotches, light from the top left.
// Points are [x, y] or [x, y, 1]. The 1 turns the point into a corner, otherwise the line runs through it softly.

export const F = {
    tinte: "#1C1815", braun: "#4A3426", leder: "#7A5233", holz: "#9A6A3C", rost: "#B5522A", rosthell: "#D27A42", ocker: "#D9A33C", ockerhell: "#EBC76E",
    sand: "#D9C59A", papier: "#F1E7CE", knochen: "#FAF4E3", oliv: "#7D8542", moos: "#52602F", tanne: "#33432B", schilf: "#A9AE6B",
    stahl: "#7F8E94", stahlhell: "#B4C0C2", stahldunkel: "#46555D", nacht: "#26323A", beton: "#A8A294", betonhell: "#CFC9B8", betondunkel: "#6E695E",
    himmel: "#C6D3CB", dunst: "#DDDCC6", rot: "#B8301F", gift: "#A9C22E", funke: "#2E9C9A", funkehell: "#8FD6CC", violett: "#6E3F86", haut: "#D8A67C", hauthell: "#EBC6A0", hautdunkel: "#9A6442"
}
// Rarity 0–5: colour. The shape of the symbol is in the UI.
export const SELTEN = ["#857F72", "#4C8B34", "#2A6CB0", "#7B3AA3", "#DB7712", "#B3201A"]

export function zufall(seed) {
    let a = seed >>> 0
    const r = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
    r.um = d => (r() - 0.5) * 2 * d
    r.von = (a, b) => a + r() * (b - a)
    r.aus = list => list[Math.floor(r() * list.length)]
    return r
}
// Soft noise from -1 to 1, usable one-dimensionally with y = 0
export function rauschen(seed) {
    const h = (x, y) => { let v = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1274126177); v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 2147483648 - 1 }
    return (x, y = 0) => { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v); return (h(a, b) * (1 - s) + h(a + 1, b) * s) * (1 - t) + (h(a, b + 1) * (1 - s) + h(a + 1, b + 1) * s) * t }
}

// ---- Colours

const hex = f => [1, 3, 5].map(i => parseInt(f.slice(i, i + 2), 16))
export function misch(a, b, t) { const x = hex(a), y = hex(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("") }
export const dunkler = (f, t = 0.25) => misch(f, "#1a1512", t)
export const heller = (f, t = 0.25) => misch(f, "#fff4dc", t)

// ---- Paths

const n1 = v => { const s = (Math.round(v * 10) / 10).toString(); return s === "-0" ? "0" : s }
const pt = p => n1(p[0]) + " " + n1(p[1])
export function kurve(pts, zu) {
    const n = pts.length
    if (n < 2) return ""
    const g = i => zu ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]
    let d = "M" + pt(pts[0])
    for (let i = 0; i < (zu ? n : n - 1); i++) {
        const b = g(i), c = g(i + 1), a = b[2] ? b : g(i - 1), e = c[2] ? c : g(i + 2)
        if (b[2] && c[2]) { d += "L" + pt(c); continue }
        d += "C" + pt([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6]) + " " + pt([c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6]) + " " + pt(c)
    }
    return d + (zu ? "Z" : "")
}
export const eckig = (pts, zu = true) => "M" + pts.map(pt).join("L") + (zu ? "Z" : "")
export const kreisPfad = (x, y, r, ry = r) => `M${n1(x - r)} ${n1(y)}a${n1(r)} ${n1(ry)} 0 1 0 ${n1(2 * r)} 0a${n1(r)} ${n1(ry)} 0 1 0 ${n1(-2 * r)} 0Z`
// Rectangle with chamfered (r > 0) corners
export const kasten = (x, y, w, h, r = 0) => r ? `M${n1(x + r)} ${n1(y)}H${n1(x + w - r)}Q${n1(x + w)} ${n1(y)} ${n1(x + w)} ${n1(y + r)}V${n1(y + h - r)}Q${n1(x + w)} ${n1(y + h)} ${n1(x + w - r)} ${n1(y + h)}H${n1(x + r)}Q${n1(x)} ${n1(y + h)} ${n1(x)} ${n1(y + h - r)}V${n1(y + r)}Q${n1(x)} ${n1(y)} ${n1(x + r)} ${n1(y)}Z` : `M${n1(x)} ${n1(y)}h${n1(w)}v${n1(h)}h${n1(-w)}Z`
const deck = o => o === undefined || o === 1 ? "" : ` opacity="${o}"`
export const form = (d, fill, o) => `<path d="${d}" fill="${fill}"${deck(o)}/>`
export const linie = (d, w = 3, farbe = F.tinte, o) => `<path d="${d}" fill="none" stroke="${farbe}" stroke-width="${n1(w)}" stroke-linecap="round" stroke-linejoin="round"${deck(o)}/>`
export const gruppe = (inhalt, t, mehr = "") => `<g${t ? ` transform="${t}"` : ""}${mehr ? " " + mehr : ""}>${Array.isArray(inhalt) ? inhalt.flat(9).join("") : inhalt}</g>`

function normalen(pts, zu) {
    const n = pts.length
    return pts.map((p, i) => { const a = zu ? pts[(i - 1 + n) % n] : pts[Math.max(0, i - 1)], b = zu ? pts[(i + 1) % n] : pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l] })
}
// Pen stroke with swelling and fading width
export function federPfad(pts, w, { an = 0.15, ab = 0.1, mitte = 0.45 } = {}) {
    if (pts.length === 2) return federPfad([pts[0], [(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2], pts[1]], w, { an, ab, mitte })
    const nn = normalen(pts); let sum = 0
    const len = pts.map((p, i) => i ? (sum += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1])) : 0)
    const breit = t => t < mitte ? an + (1 - an) * Math.sin(t / mitte * Math.PI / 2) : ab + (1 - ab) * Math.sin((1 - t) / (1 - mitte) * Math.PI / 2)
    const seite = s => pts.map((p, i) => { const b = w / 2 * breit(sum ? len[i] / sum : 0) * s; return [p[0] + nn[i][0] * b, p[1] + nn[i][1] * b, p[2]] })
    return kurve(seite(1)) + "L" + kurve(seite(-1).reverse()).slice(1) + "Z"
}
export const feder = (pts, w, mehr = {}) => form(federPfad(pts, w, mehr), mehr.farbe || F.tinte, mehr.o)
export const federn = (liste, w, mehr = {}) => liste.length ? form(liste.map(p => federPfad(p, w, mehr)).join(""), mehr.farbe || F.tinte, mehr.o) : ""

// ---- Components: the three most important calls

let nr = 0
// Precomputed tile (wash, schmutz, rost1–3) on a shape, each time at a different place so that blotches do not repeat
export function korn(d, art, o, clip) {
    const id = clip || "u" + (++nr); nr++
    return `${clip ? "" : `<clipPath id="${id}"><path d="${d}"/></clipPath>`}<g clip-path="url(#${id})"${deck(o)}><use href="#${art}" x="${nr * 397 % 1024}" y="${nr * 631 % 1024}"/></g>`
}
// Body: area with colour grain, shadow hatching bottom right, light edge top left and strong outline.
//   d       path (kurve, eckig, kasten, kreisPfad or your own)
//   schatten  0 = none, 1 = light (single hatching), 2 = strong (double), 3 = cross-hatching
//   seite   where the shadow lies: [x1, y1, x2, y2] as fractions of the shape, default bottom
//   rost    0 to 1: share of rust blotches; schmutz likewise
export function koerper(d, farbe, { w = 5, schatten = 1, seite = [0, 0.3, 0, 1], winkel = 45, licht = 0.45, rost = 0, schmutz = 0.25, kontur = F.tinte, dicht = 1, o } = {}) {
    const id = "k" + (++nr), teile = [`<clipPath id="c${id}"><path d="${d}"/></clipPath>`]
    const verlauf = `<linearGradient id="v${id}" x1="${seite[0]}" y1="${seite[1]}" x2="${seite[2]}" y2="${seite[3]}"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="m${id}" maskContentUnits="userSpaceOnUse"><path d="${d}" fill="url(#v${id})"/></mask>`
    teile.push(`<path d="${d}" fill="${farbe}"/>`, korn(d, "wash", 1, "c" + id))
    if (schmutz) teile.push(korn(d, "schmutz", Math.min(1, schmutz * 0.9), "c" + id))
    if (rost) teile.push(korn(d, "rost" + (rost > 0.6 ? 3 : rost > 0.3 ? 2 : 1), 1, "c" + id))
    if (schatten) {
        const p = `${winkel < 0 ? "g" : "s"}${dicht > 1 ? "d" : dicht < 1 ? "l" : ""}`
        teile.push(verlauf)
        teile.push(`<g mask="url(#m${id})"><path d="${d}" fill="${dunkler(farbe, 0.5)}" opacity="${0.22 + 0.13 * schatten}"/><path d="${d}" fill="url(#${p})"/>${schatten > 2 ? `<path d="${d}" fill="url(#${winkel < 0 ? "s" : "g"})"/>` : ""}</g>`)
        if (schatten > 1) teile.push(`<g mask="url(#m${id})"><path d="${d}" fill="url(#${p})" transform="translate(3 2)"/></g>`)
    }
    if (licht) teile.push(`<g clip-path="url(#c${id})"><path d="${d}" fill="none" stroke="${heller(farbe, 0.75)}" stroke-width="${n1(w * 1.5)}" opacity="${licht}" transform="translate(${n1(w * 0.75)} ${n1(w * 0.8)})"/></g>`)
    if (w) teile.push(`<path d="${d}" fill="none" stroke="${kontur}" stroke-width="${n1(w)}" stroke-linejoin="round" stroke-linecap="round"/>`)
    return `<g${deck(o)}>${teile.join("")}</g>`
}
// Area without an outline (background, distance)
export const flaeche = (d, farbe, o) => `<g${deck(o)}><path d="${d}" fill="${farbe}"/>${korn(d, "wash")}</g>`
// Hatching on a shape, without an area. art: s (45°), g (−45°), sd (dense), sl (loose), q (horizontal), h (vertical), p (dots)
export const schraffur = (d, art = "s", o = 1) => `<path d="${d}" fill="url(#${art})"${deck(o)}/>`

// ---- Sheet

const muster = (id, abstand, w, winkel, farbe = F.tinte, o = 0.75) => `<pattern id="${id}" width="${abstand}" height="${abstand * 9}" patternUnits="userSpaceOnUse" patternTransform="rotate(${winkel})"><path d="M${abstand / 2} 0q${w * 0.7} ${abstand * 2.2} 0 ${abstand * 4.5}t0 ${abstand * 4.5}" fill="none" stroke="${farbe}" stroke-width="${w}" opacity="${o}"/></pattern>`
// Texture grid from −2048 to beyond the sheet edge; only what lies inside the clipped shape is drawn
const kachel = (id, m, weit) => { const s = 1024 * m; let g = ""; for (let y = -2048; y < weit; y += s) for (let x = -2048; x < weit; x += s) g += `<use href="#${id}0" x="${n1(x)}" y="${n1(y)}"/>`; return `<image id="${id}0" href="textur:${id}" width="${s}" height="${s}"/><g id="${id}">${g}</g>` }
export function gemeinsam(massstab = 1, saat = 3, weit = 2200) {
    const f = v => (v / massstab).toFixed(4)
    return `<filter id="tusche" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency="${f(0.03)}" numOctaves="2" seed="${saat}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="${(4.6 * massstab).toFixed(1)}" xChannelSelector="R" yChannelSelector="G"/></filter>`
        + `<filter id="tusche2" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency="${f(0.02)}" numOctaves="3" seed="${saat + 5}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="${(11 * massstab).toFixed(1)}" xChannelSelector="R" yChannelSelector="G"/></filter>`
        + ["wash", "schmutz", "rost1", "rost2", "rost3"].map(t => kachel(t, massstab, weit)).join("")
        + muster("s", 9 * massstab, 2 * massstab, 45) + muster("g", 9 * massstab, 2 * massstab, -45) + muster("sd", 6 * massstab, 1.8 * massstab, 45) + muster("gd", 6 * massstab, 1.8 * massstab, -45) + muster("sl", 14 * massstab, 2 * massstab, 45) + muster("gl", 14 * massstab, 2 * massstab, -45)
        + muster("q", 8 * massstab, 1.9 * massstab, 90) + muster("h", 8 * massstab, 1.9 * massstab, 0) + muster("qh", 9 * massstab, 2 * massstab, 90, F.knochen, 0.8)
        + `<pattern id="p" width="${11 * massstab}" height="${11 * massstab}" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><circle cx="${3 * massstab}" cy="${3 * massstab}" r="${1.5 * massstab}" fill="${F.tinte}" opacity="0.7"/><circle cx="${8.5 * massstab}" cy="${8 * massstab}" r="${1.1 * massstab}" fill="${F.tinte}" opacity="0.6"/></pattern>`
}
// Whole image. massstab > 1 makes grain and hatching coarser (for large images that appear scaled down).
// voll: the image reaches the edge (landscape). It is enlarged slightly so that the jittered edge is not visible.
export function blatt(w, h, inhalt, { massstab = 1, defs = "", tusche = true, saat = 3, voll = false } = {}) {
    const innen = Array.isArray(inhalt) ? inhalt.flat(9).join("") : inhalt
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${gemeinsam(massstab, saat, Math.max(w, h))}${defs}</defs>${tusche ? `<g filter="url(#tusche)"${voll ? ` transform="translate(${w / 2} ${h / 2}) scale(1.02) translate(${-w / 2} ${-h / 2})"` : ""}>${innen}</g>` : innen}</svg>`
}
