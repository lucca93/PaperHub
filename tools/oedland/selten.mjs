// Symbols of the six rarities as SVG: node tools/oedland/selten.mjs <zielordner>
import { writeFileSync } from "node:fs"
const aus = process.argv[2], f = ["#6F6A60", "#3F7A2A", "#1F5FA3", "#6F2F98", "#C4600A", "#A81C16"], T = "#1C1815"
const eck = (n, r, dreh, x = 32, y = 32, r2) => { const p = []; for (let i = 0; i < n * (r2 ? 2 : 1); i++) { const a = dreh + i * Math.PI / n * (r2 ? 1 : 2), q = r2 && i % 2 ? r2 : r; p.push((x + q * Math.cos(a)).toFixed(1) + "," + (y + q * Math.sin(a)).toFixed(1)) } return p.join(" ") }
const oben = -Math.PI / 2
const form = [
    `<circle cx="32" cy="32" r="19" fill="${f[0]}"/>`, `<polygon points="${eck(3, 29, oben, 32, 38)}" fill="${f[1]}"/>`, `<polygon points="${eck(4, 28, oben)}" fill="${f[2]}"/>`,
    `<polygon points="${eck(5, 27, oben, 32, 34)}" fill="${f[3]}"/>`, `<polygon points="${eck(5, 30, oben, 32, 34, 13)}" fill="${f[4]}"/>`, `<polygon points="${eck(10, 30, oben, 32, 32, 19)}" fill="${f[5]}"/><circle cx="32" cy="32" r="9" fill="#F8F2E0" stroke="${T}" stroke-width="4"/>`
]
form.forEach((g, i) => writeFileSync(`${aus}/selten-${i}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g stroke="${T}" stroke-width="5" stroke-linejoin="round">${g}</g></svg>\n`))
