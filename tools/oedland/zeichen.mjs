// Symbols of the UI: art/zeichen/<name>.png (dark, for paper) and <name>-hell.png (for tin and coloured buttons), 72 × 72.
//   node tools/oedland/zeichen.mjs                    draw everything, then check
//   node tools/oedland/zeichen.mjs leben kann-mine    only these. A star at the end takes a group: platz-*
//   node tools/oedland/zeichen.mjs --pruefen          check IDs from rules/ against the files
//   node tools/oedland/zeichen.mjs --liste            all names
//   node tools/oedland/zeichen.mjs --bogen <ordner>   contact sheets: 44 pixels and original size, colour and greyscale
// Construction kit: zeichenstift.mjs. Drawings: zeichenbau-1.mjs to zeichenbau-3.mjs, rework and short names in zeichenbau-4.mjs. selten-0..5.svg belong to selten.mjs.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { ausschnitt, pngLesen, pngPalette, rahmen, rastern, verkleinern } from "./bildwerk.mjs"
import { FILTER, hand, stift } from "./zeichenstift.mjs"
import { BAU as EINS } from "./zeichenbau-1.mjs"
import { BAU as ZWEI } from "./zeichenbau-2.mjs"
import { BAU as DREI } from "./zeichenbau-3.mjs"
import { GLEICH, NEU } from "./zeichenbau-4.mjs"
import { RAD } from "./zeichenbau-5.mjs"

const HIER = dirname(fileURLToPath(import.meta.url)), MODUL = join(HIER, "../../modules/ch.paperhub.oedland"), ZIEL = join(MODUL, "art/zeichen")
const BAU = Object.assign({}, EINS, ZWEI, DREI, NEU, RAD)
for (const kurz of Object.keys(GLEICH)) BAU[kurz] = BAU[GLEICH[kurz]]
const ALLE = Object.keys(BAU)
const GROSS = 72, FEIN = 3, SPALTEN = 10, JE = 60      // draw at triple size, save scaled down. At most 60 symbols per sheet (memory)

function zeichne(namen) {
    mkdirSync(ZIEL, { recursive: true })
    const liste = namen.flatMap(name => [[name, false], [name, true]]), zelle = GROSS * FEIN, ab = process.env.OEDLAND_TMP || tmpdir()
    const boegen = []
    for (let i = 0; i < liste.length; i += JE) boegen.push(liste.slice(i, i + JE))
    const auftraege = boegen.map((bogen, b) => {
        const w = Math.min(SPALTEN, bogen.length) * zelle, h = Math.ceil(bogen.length / SPALTEN) * zelle
        const teile = bogen.map(([name, hell], i) => `<svg x="${i % SPALTEN * zelle}" y="${Math.floor(i / SPALTEN) * zelle}" width="${zelle}" height="${zelle}" viewBox="-2 -2 76 76" overflow="hidden"><g filter="url(#${hand(GLEICH[name] || name)})">${[BAU[name](stift(hell))].flat(9).join("")}</g></svg>`)
        return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${FILTER}</defs>${teile.join("")}</svg>`, png: join(ab, `zeichen-${process.pid}-${b}.png`), w, h, farben: 250, dither: 0 }
    })
    rastern(auftraege)
    const eng = []
    auftraege.forEach((a, b) => {
        const blatt = pngLesen(a.png)
        boegen[b].forEach(([name, hell], i) => {
            const bild = ausschnitt(blatt, { x: i % SPALTEN * zelle, y: Math.floor(i / SPALTEN) * zelle, w: zelle, h: zelle }), r = rahmen(bild)
            if (!hell && (r.x < 1 || r.y < 1 || r.x + r.w > zelle - 1 || r.y + r.h > zelle - 1)) eng.push(name)
            pngPalette(join(ZIEL, name + (hell ? "-hell" : "") + ".png"), verkleinern(bild, GROSS, GROSS), 48, 0)
        })
        rmSync(a.png, { force: true })
    })
    if (eng.length) console.log("Touching the edge: " + eng.join(", "))
    console.log(namen.length + " symbols, each dark and light")
}

// ---- Check: everything the data knows needs a symbol
const FEST = {
    oberflaeche: "marken tag pause zurueck weiter hoch runter schloss offen liebling liebling-leer plus minus info warnung haken kreuz sortieren tausch gewicht haltbar kaputt stufe speichern papierkorb buch uhr hilfe drehen auge geschenk zeit leben strahlung ap ruestung erfahrung",
    reiter: "basis charakter ausruestung werkstatt karte journal",
    plaetze: "platz-helm platz-koerper platz-hose platz-hand platz-schuh platz-ruck platz-prim platz-sek platz-nah platz-zub",
    zustaende: "zustand-blut zustand-brand zustand-gift zustand-schock zustand-frost zustand-fessel zustand-blind zustand-mark zustand-eisen zustand-adler zustand-zorn zustand-regen zustand-verborgen",
    absichten: "absicht-nah absicht-schuss absicht-bewegen absicht-warten",
    orte: "ort-kampf ort-elite ort-fund ort-ereignis ort-raetsel ort-haendler ort-rast ort-versteck ort-boss ort-ziel ort-unbekannt ort-start",
    fraktionen: "fraktion-gilde fraktion-ziegel fraktion-lampe fraktion-wacht fraktion-rost fraktion-asche",
    taten: "tat-bewegen tat-angriff tat-nachladen tat-deckung tat-wechsel tat-mittel tat-faehigkeit tat-flucht tat-ende",
    auftraege: "auftrag-jagd auftrag-sammeln auftrag-bergen auftrag-schutz auftrag-erobern auftrag-retten auftrag-daten auftrag-haupt"
}
async function laden(datei) { try { return await import(pathToFileURL(join(MODUL, "rules", datei)).href) } catch (e) { return { fehler: `${datei}: ${e.code === "ERR_MODULE_NOT_FOUND" ? "missing" : e.message}` } } }
export async function kennungen() {
    const soll = {}, hinweise = [], dazu = (gruppe, namen) => { soll[gruppe] = [...new Set([...(soll[gruppe] || []), ...namen])] }
    for (const gruppe of Object.keys(FEST)) dazu(gruppe, FEST[gruppe].split(" "))
    const aus = async (gruppe, vor, datei, lies) => {
        const m = await laden(datei)
        if (m.fehler) return hinweise.push(m.fehler)
        const ids = lies(m)
        if (!ids || !ids.length) return hinweise.push(`${datei}: no IDs found for ${vor}…`)
        dazu(gruppe, ids.map(id => vor + id))
    }
    const id = liste => (liste || []).map(one => one.id), art = liste => [...new Set(liste.map(one => one.kind))].filter(Boolean)
    await aus("attribute", "attr-", "werte.mjs", m => id(m.ATTRIBUTES))
    await aus("baeume", "baum-", "data/talente.mjs", m => id(m.TREES))
    await aus("waffenarten", "art-", "data/waffen.mjs", m => id(m.CLASSES))
    await aus("module", "modul-", "data/module.mjs", m => id(m.SLOTS))
    await aus("plaetze", "platz-", "data/ausruestung.mjs", m => [...new Set([...id(m.GEAR_SLOTS), ...m.EQUIP.map(one => one.replace(/\d+$/, ""))])])
    await aus("zustaende", "zustand-", "data/faehigkeiten.mjs", m => id(m.STATUS))
    await aus("faehigkeiten", "kann-", "data/faehigkeiten.mjs", m => id(m.ABILITIES))
    await aus("faehigkeiten", "kann-", "balance/kampf.mjs", m => Object.keys(m.ABILITY))
    await aus("absichten", "absicht-", "data/gegner.mjs", m => art(m.FOES.flatMap(one => one.skills)))
    await aus("absichten", "absicht-", "data/gegner.mjs", m => [...new Set(m.FOES.concat(m.BOSSES || []).flatMap(one => one.skills || []).map(one => one.kind))].filter(Boolean))
    await aus("orte", "ort-", "balance/tour.mjs", m => Object.keys(m.WAY_KINDS).concat(["boss"]))
    await aus("fraktionen", "fraktion-", "data/fraktionen.mjs", m => id(m.FACTIONS))
    await aus("herkuenfte", "herkunft-", "data/herkunft.mjs", m => id(m.ORIGINS))
    await aus("auftraege", "auftrag-", "data/auftraege.mjs", m => m.KINDS ? (Array.isArray(m.KINDS) ? m.KINDS.map(one => one.id || one) : Object.keys(m.KINDS)) : art(m.TEMPLATES || m.QUESTS || []))
    // Intentions that rules set as text: intent: { kind: "…" } or sign: "absicht-…"
    for (const datei of ["rules", "rules/data", "screens", "parts", "."].flatMap(o => existsSync(join(MODUL, o)) ? readdirSync(join(MODUL, o)).filter(f => /\.(mjs|qml)$/.test(f)).map(f => join(MODUL, o, f)) : [])) {
        const text = readFileSync(datei, "utf8"), kurz = datei.slice(MODUL.length + 1).replace(/\\/g, "/")
        if (/gegnerzug|kampf/.test(kurz)) dazu("absichten", [...text.matchAll(/"(absicht-[a-z]+)"/g)].map(m => m[1])), dazu("absichten", [...text.matchAll(/intent\s*[:=]\s*\{[^}]*?\b(?:kind|sign|art):\s*"([a-zäöü]+)"/g)].map(m => "absicht-" + m[1]))
        for (const m of text.matchAll(/(?:\bsign:\s*|\bSign\s*\{[^}\n]*?\bname:\s*|\bsign\(\s*|zeichen\/)"([a-z][a-z0-9-]*)(?:\.png)?"/g)) if (!/besonderes|faehigkeiten/.test(kurz)) if (!m[1].endsWith("-")) dazu("used in " + kurz, [m[1]])
    }
    return { soll, hinweise }
}
async function pruefen() {
    const { soll, hinweise } = await kennungen(); let fehlt = 0, zahl = new Set()
    for (const gruppe of Object.keys(soll)) {
        const weg = soll[gruppe].filter(name => { zahl.add(name); return !existsSync(join(ZIEL, name + ".png")) || !existsSync(join(ZIEL, name + "-hell.png")) })
        if (weg.length) { fehlt += weg.length; console.log(`MISSING ${gruppe}: ${weg.join(", ")}`) }
    }
    const fremd = readdirSync(ZIEL).filter(f => f.endsWith(".png")).map(f => f.replace(/(-hell)?\.png$/, "")).filter(name => !BAU[name])
    if (fremd.length) console.log("Without a drawing: " + [...new Set(fremd)].join(", "))
    for (const h of hinweise) console.log("Note: " + h)
    console.log(`${zahl.size} required IDs, ${ALLE.length} drawn, ${fehlt} missing`)
    return fehlt
}

// ---- Contact sheets for viewing
function boegen(ordner, namen) {
    mkdirSync(ordner, { recursive: true })
    const bild = (name, hell) => "data:image/png;base64," + readFileSync(join(ZIEL, name + (hell ? "-hell" : "") + ".png")).toString("base64")
    const satz = (liste, gross, grau, ziel) => {
        const cw = gross * 2 + 36, ch = gross + 34, sp = Math.floor(1500 / cw), w = sp * cw, h = Math.ceil(liste.length / sp) * ch
        const teile = liste.map((name, i) => { const x = i % sp * cw, y = Math.floor(i / sp) * ch; return `<rect x="${x + gross + 18}" y="${y + 2}" width="${gross + 12}" height="${gross + 12}" fill="#31434D"/><image href="${bild(name)}" x="${x + 6}" y="${y + 8}" width="${gross}" height="${gross}"/><image href="${bild(name, true)}" x="${x + gross + 24}" y="${y + 8}" width="${gross}" height="${gross}"/><text x="${x + cw / 2}" y="${y + gross + 28}" font-size="12.5" font-family="Segoe UI" text-anchor="middle" fill="#222">${name}</text>` })
        rastern([{ svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"${grau ? ' style="filter:grayscale(1)"' : ""}><rect width="100%" height="100%" fill="#F8F2E0"/>${teile.join("")}</svg>`, png: ziel, w, h, farben: 250, dither: 0 }])
    }
    satz(namen, 44, false, join(ordner, "44-farbe.png")); satz(namen, 44, true, join(ordner, "44-grau.png"))
    for (let i = 0, n = 1; i < namen.length; i += 64, n++) satz(namen.slice(i, i + 64), 72, false, join(ordner, `72-${n}.png`))
    console.log("Contact sheets in " + ordner)
}

const wahl = process.argv.slice(2), muster = liste => [...new Set(liste.flatMap(m => { const treffer = m.endsWith("*") ? ALLE.filter(n => n.startsWith(m.slice(0, -1))) : ALLE.filter(n => n === m); if (!treffer.length) throw new Error("Unknown symbol: " + m); return treffer }))]
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
    if (wahl[0] === "--pruefen") process.exitCode = await pruefen() ? 1 : 0
    else if (wahl[0] === "--liste") console.log(ALLE.join("\n"))
    else if (wahl[0] === "--bogen") boegen(wahl[1], wahl.length > 2 ? muster(wahl.slice(2)) : ALLE)
    else { zeichne(wahl.length ? muster(wahl) : ALLE); if (!wahl.length) process.exitCode = await pruefen() ? 1 : 0 }
}
