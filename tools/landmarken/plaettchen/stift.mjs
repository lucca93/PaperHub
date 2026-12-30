// Pen and brush: strokes of varying width and slightly shifted colour areas as SVG paths.
import { zufall, rauschen, kurve, teile, abstand, schraffen } from "./grundlagen.mjs"

export const TUSCHE = "#33231a"
let laufnummer = 0

const pfad = p => "M" + p.map(q => q[0].toFixed(2) + " " + q[1].toFixed(2)).join("L") + "Z"

export class Stift {
    constructor(start) { this.z = zufall(start); this.svg = []; this.keim = Math.floor(this.z() * 1e6) }

    // Colour area as if painted by hand: slightly inaccurate against the ink line
    flaeche(punkte, farbe, op = 1, ungenau = 0.35) {
        const k = this.keim++
        const p = ungenau ? punkte.map(q => [q[0] + rauschen(q[0] / 5, q[1] / 5, k) * ungenau, q[1] + rauschen(q[0] / 5, q[1] / 5, k + 77) * ungenau]) : punkte
        this.svg.push(`<path d="${pfad(p)}" fill="${farbe}"${op < 1 ? ` fill-opacity="${op}"` : ""}/>`)
        return this
    }

    // Colour area with vertical gradient: stufen = [[fraction, colour, opacity], …]
    verlauf(punkte, y1, y2, stufen) {
        const id = "v" + laufnummer++
        this.svg.push(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${y1.toFixed(1)}" x2="0" y2="${y2.toFixed(1)}">` +
            stufen.map(s => `<stop offset="${s[0]}" stop-color="${s[1]}" stop-opacity="${s[2]}"/>`).join("") + `</linearGradient><path d="${pfad(punkte)}" fill="url(#${id})"/>`)
        return this
    }

    // Pen stroke. spitz: ends taper off. zittern: unsteadiness of the hand
    strich(punkte, w = 1.2, { farbe = TUSCHE, op = 1, spitz = true, zittern = 0.35, rund = false, zu = false } = {}) {
        let p = rund ? kurve(punkte, zu, 2.5) : zu ? [...punkte, punkte[0]] : punkte
        p = teile(p, 2.6)
        const k = this.keim++, n = p.length, a = [], b = []
        if (n < 2) return this
        for (let i = 0; i < n; i++) {
            const v = p[Math.max(0, i - 1)], h = p[Math.min(n - 1, i + 1)], l = abstand(v, h) || 1
            const nx = -(h[1] - v[1]) / l, ny = (h[0] - v[0]) / l, t = i / (n - 1)
            const ende = spitz && !zu ? 0.3 + 0.7 * Math.min(1, Math.min(t, 1 - t) * 5) : 1
            const o = rauschen(i / 3.1, 1, k) * zittern, d = w / 2 * (1 + 0.32 * rauschen(i / 4.3, 5, k)) * ende
            a.push([p[i][0] + nx * (o + d), p[i][1] + ny * (o + d)])
            b.push([p[i][0] + nx * (o - d), p[i][1] + ny * (o - d)])
        }
        this.svg.push(`<path d="${pfad(a.concat(b.reverse()))}" fill="${farbe}"${op < 1 ? ` fill-opacity="${op}"` : ""}/>`)
        return this
    }

    // Short stroke, thick at the front and pointed at the back
    haar(a, b, w = 0.9, farbe = TUSCHE, op = 1) {
        const l = abstand(a, b) || 1, nx = -(b[1] - a[1]) / l * w / 2, ny = (b[0] - a[0]) / l * w / 2
        this.svg.push(`<path d="${pfad([[a[0] + nx, a[1] + ny], [b[0] + nx * 0.35, b[1] + ny * 0.35], [b[0] - nx * 0.35, b[1] - ny * 0.35], [a[0] - nx, a[1] - ny]])}" fill="${farbe}"${op < 1 ? ` fill-opacity="${op}"` : ""}/>`)
        return this
    }

    schraffur(poly, winkel, weite, w = 0.7, farbe = TUSCHE, op = 0.8, kuerzen = 0.25) {
        for (const [a, b] of schraffen(poly, winkel, weite, this.z.von(-0.3, 0.3))) {
            const s = this.z() * kuerzen * 0.4, t = 1 - this.z() * kuerzen
            const p = q => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q]
            this.haar(p(s), p(t), w, farbe, op)
        }
        return this
    }

    // Area including outline
    form(punkte, farbe, w = 1.1, rund = false) {
        const p = rund ? kurve(punkte, true, 2.5) : punkte
        return this.flaeche(p, farbe).strich(p, w, { zu: true })
    }

    punkt(x, y, r, farbe = TUSCHE) {
        this.svg.push(`<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${r}" fill="${farbe}"/>`)
        return this
    }

    toString() { return this.svg.join("") }
}
