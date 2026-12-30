// Drawing pen: building blocks for the small symbols of the UI (72 × 72). The symbols themselves are in zeichenbau-*.mjs.
// Every symbol exists dark (ink on paper) and light (bone colour on tin). The drawing therefore only names
// tones, no colours: T outline · H light body · S steel · D dark tin · R rust · O ochre · G olive · P petrol · B blood · L leather · Y poison
// W is always light, X always dark. Rule: outline 5, inner lines 4, never below 3. Content between 4 and 68.
import { kreisPfad, kurve } from "./stift.mjs"

// Tone: [area, shadow bottom right]
const DUNKEL = {
    T: ["#1C1815", "#1C1815"], H: ["#FFFBF0", "#D8CBA8"], S: ["#A9B9BE", "#71848C"], D: ["#566871", "#38464E"], R: ["#D46A35", "#9C4420"], O: ["#EDB23E", "#B9801E"],
    G: ["#97A64A", "#677433"], P: ["#46AEA9", "#227B78"], B: ["#CF3E2A", "#8F2417"], L: ["#BC8350", "#81532D"], Y: ["#C2D43C", "#8A9B1B"], W: ["#FFFBF0", "#D8CBA8"], X: ["#1C1815", "#1C1815"]
}
const HELL = {
    T: ["#FBF5E4", "#FBF5E4"], H: ["#1E2A31", "#141C21"], S: ["#6A8088", "#475A63"], D: ["#26343C", "#18232A"], R: ["#C4592A", "#8A3A1A"], O: ["#C98A1E", "#93621A"],
    G: ["#76853A", "#525F28"], P: ["#268A87", "#175E5C"], B: ["#C2321F", "#871F12"], L: ["#94633A", "#663F20"], Y: ["#92A424", "#667414"], W: ["#FBF5E4", "#D8CBA8"], X: ["#141C21", "#141C21"]
}

// Free coloured lines without an outline need more distance from the background than areas
const LINIE = { dunkel: { O: "#C98A1E", P: "#2C8E8B", G: "#77863A" }, hell: { R: "#EC8A55", O: "#F0BC4C", B: "#EE6650", P: "#6CCBC5", G: "#AEBD5E" } }

const n1 = v => String(Math.round(v * 10) / 10)
export const kreis = kreisPfad
export const viereck = (x, y, w, h, r = 0) => r
    ? `M${n1(x + r)} ${n1(y)}H${n1(x + w - r)}Q${n1(x + w)} ${n1(y)} ${n1(x + w)} ${n1(y + r)}V${n1(y + h - r)}Q${n1(x + w)} ${n1(y + h)} ${n1(x + w - r)} ${n1(y + h)}H${n1(x + r)}Q${n1(x)} ${n1(y + h)} ${n1(x)} ${n1(y + h - r)}V${n1(y + r)}Q${n1(x)} ${n1(y)} ${n1(x + r)} ${n1(y)}Z`
    : `M${n1(x)} ${n1(y)}h${n1(w)}v${n1(h)}h${n1(-w)}Z`
export const eck = (punkte, zu = true) => "M" + punkte.map(p => n1(p[0]) + " " + n1(p[1])).join("L") + (zu ? "Z" : "")
export const bogen = (punkte, zu = true) => kurve(punkte, zu)
// Polygon or star: n points, r outer, r2 inner, dreh in degrees (0 = point up)
export function stern(x, y, r, r2, n, dreh = 0) {
    const p = []
    for (let i = 0; i < n * 2; i++) { const a = (dreh - 90 + i * 180 / n) * Math.PI / 180, q = i % 2 ? r2 : r; p.push([x + q * Math.cos(a), y + q * Math.sin(a)]) }
    return eck(p)
}
export function vieleck(x, y, r, n, dreh = 0) { const p = []; for (let i = 0; i < n; i++) { const a = (dreh - 90 + i * 360 / n) * Math.PI / 180; p.push([x + r * Math.cos(a), y + r * Math.sin(a)]) } return eck(p) }
// Gear with n teeth, r outer, r2 at the tooth root
export function zahnrad(x, y, r, r2, n, dreh = 0) {
    const p = [], s = 360 / n
    for (let i = 0; i < n; i++) for (const [a, q] of [[-0.3, r2], [-0.21, r], [0.21, r], [0.3, r2]]) { const w = (dreh - 90 + (i + a) * s) * Math.PI / 180; p.push([x + q * Math.cos(w), y + q * Math.sin(w)]) }
    return eck(p)
}
export const tropfen = (x, y, r, h = r * 2.1) => `M${n1(x)} ${n1(y - h)}C${n1(x + r * 0.35)} ${n1(y - r * 1.25)} ${n1(x + r)} ${n1(y - r * 0.65)} ${n1(x + r)} ${n1(y)}A${n1(r)} ${n1(r)} 0 1 1 ${n1(x - r)} ${n1(y)}C${n1(x - r)} ${n1(y - r * 0.65)} ${n1(x - r * 0.35)} ${n1(y - r * 1.25)} ${n1(x)} ${n1(y - h)}Z`
export const HERZ = "M36 64C13 47 5 35 6 23.5C7 10 24 5 36 20.5C48 5 65 10 66 23.5C67 35 59 47 36 64Z"

let nr = 0
export function stift(hell) {
    const F = hell ? HELL : DUNKEL, ton = f => F[f] || [f, f]
    const strich = (d, w, f) => `<path d="${d}" fill="none" stroke="${ton(f)[0]}" stroke-width="${n1(w * 1.06)}" stroke-linecap="round" stroke-linejoin="round"/>`
    const Z = {
        hell,
        // Body: area, shadow edge bottom right, outline
        k(d, f = "H", w = 5, s = 4) {
            const id = "z" + (++nr), [a, b] = ton(f)
            return (s && a !== b ? `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${b}"/><g clip-path="url(#${id})"><path d="${d}" fill="${a}" transform="translate(${-s} ${-s})"/></g>` : `<path d="${d}" fill="${a}"/>`)
                + (w ? strich(d, w, "T") : "")
        },
        // Area without an outline · line · mass in the outline colour · rod: line with outline and coloured core
        f: (d, f) => `<path d="${d}" fill="${ton(f)[0]}"/>`,
        l: (d, w = 5, f = "T") => strich(d, w, LINIE[hell ? "hell" : "dunkel"][f] || f),
        m: (d, w = 3) => `<path d="${d}" fill="${F.T[0]}" stroke="${F.T[0]}" stroke-width="${w}" stroke-linejoin="round"/>`,
        stab: (d, f = "H", w = 14, kern = w - 8.5) => strich(d, w, "T") + strich(d, kern, f),
        // Outline of the opposite colour around something, so that overlapping things separate
        aus(inhalt, d, w = 6, flaeche = false) { const id = "z" + (++nr); return `<mask id="${id}" maskUnits="userSpaceOnUse" x="-20" y="-20" width="112" height="112"><rect x="-20" y="-20" width="112" height="112" fill="#fff"/><path d="${d}" fill="${flaeche ? "#000" : "none"}" stroke="#000" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/></mask><g mask="url(#${id})">${inhalt}</g>` },
        g: (t, ...inhalt) => `<g transform="${t}">${inhalt.flat(9).join("")}</g>`,
        dreh: (grad, ...inhalt) => `<g transform="rotate(${grad} 36 36)">${inhalt.flat(9).join("")}</g>`,
        spiegel: (...inhalt) => `<g transform="translate(72 0) scale(-1 1)">${inhalt.flat(9).join("")}</g>`,
        punkt: (x, y, r = 3, f = "T") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${ton(f)[0]}"/>`
    }
    return Z
}
// Slightly jittered stroke, per symbol one of six fixed seeds
export const FILTER = [1, 2, 3, 4, 5, 6].map(i => `<filter id="hand${i}" x="-8" y="-8" width="88" height="88" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.055" numOctaves="2" seed="${i * 7}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3.4" xChannelSelector="R" yChannelSelector="G"/></filter>`).join("")
export const hand = name => { let n = 7; for (const c of name) n = (n * 31 + c.charCodeAt(0)) >>> 0; return "hand" + (1 + n % 6) }
