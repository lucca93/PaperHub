// Generates the paint commands of the campaign vehicles in parts/campaign/tankart: art/<kennung>.qml, mounts.mjs, camo.mjs.
// Usage: node tools/eisenwall-art/kampagne-panzer.mjs
//
// SETTING UP A VEHICLE
// 1. Write an entry like those in kampagne-panzer-fahrzeuge.mjs, best in its own file, and add it to SOURCES below.
//    Grid 288 × 176, facing right, ground = bottom edge, turret centre (144, 64). Bosses: choose a larger raster [w, h],
//    pivot [w / 2, 64 * h / 176], barrel { scale: w / 288, draw(s) } for an own barrel (otherwise the component applies).
//      wheels  [[x, y, r]…] all wheels from back to front, the track runs around the outside. road = numbers of the road wheels,
//              top = bottom edge of the hull above (suspension). track { t: thickness, step: link length }. track null = no track
//              Several running gears: track.groups [[numbers]…] per track, road likewise [[numbers]…]
//      roll    'nabe' | 'speiche' | 'scheibe'
//      extra(s), hull(s), turret(s)   drawing in this order. s.plate, s.disc, s.pipe, s.add(line(…), fill(…))
//              belong to the basic form. s.fine(…) only appears large (workshop): weld seams, small rivets.
//              s.slot('motor') assigns what follows to a component slot (highlight), the default is 'panzerung'.
//              Colours only as roles: p.base/light/dark (paint), STEEL, BRASS, CANVAS, INK, CREAM, GLASS, GLOW, RED, WARN …
//              Camouflage patterns appear on all plates with p.base.
//      badge   [x, y, r] emblem of the party
//      armor   zones for additional armour: cheek, glacis (polygons), skirt [x0, x1, y0, y1, panels], cage [[x0, y0, x1, y1, 'hull'?]…]
//      places  location of each component with spot(kennung, centre x, bottom y, width, layer, mirror). All IDs from the
//              existing entries must occur, the test checks this. Bosses carry fixed equipment: armor, places
//              and badge may be missing there; what is missing is not painted.
// 2. Run the generator and look at the result: in colour, as a plan ("style":"plan"), 144 pixels wide in grey, with many components.
//    qml.exe tools/shot.qml -- file:///…/parts/campaign/TankArt.qml bild.png 1000 611 '{"look":{"type":"luchs","paint":"oliv","mounts":{}}}'
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { reseed, rnd, sheet, chain, wheels, suspension, armor, at, n } from './kampagne-panzer-tusche.mjs'
import { mounts, BOXES } from './kampagne-panzer-teile.mjs'
import { FAHRZEUGE, PIVOT } from './kampagne-panzer-fahrzeuge.mjs'
import { ARTILLERIE } from './kampagne-panzer-artillerie.mjs'
import { VERSUCHE } from './kampagne-panzer-versuche.mjs'
import { BOSSE } from './kampagne-panzer-bosse.mjs'

const SOURCES = [FAHRZEUGE, ARTILLERIE, VERSUCHE, BOSSE]
// Second location for the test that checks whether the stored data matches the generator
const out = process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'modules', 'ch.paperhub.panzerschlacht', 'parts', 'campaign', 'tankart')

const bounds = list => { const x = list.map(q => q[0]), y = list.map(q => q[1]); return [Math.min(...x), Math.min(...y), Math.max(...x) - Math.min(...x), Math.max(...y) - Math.min(...y)] }

// Several running gears in a row: a separate track per group in a shared path
function belts(v) {
    const parts = (v.track.groups || [v.wheels.map((w, i) => i)]).map(g => chain(g.map(i => v.wheels[i]), v.track.t, v.track.step))
    return { path: parts.map(c => c.path).join(''), t: v.track.t, step: Math.round(1e4 * parts.reduce((sum, c) => sum + c.step, 0) / parts.length) / 1e4 }
}
function springs(v) {
    const groups = v.road && Array.isArray(v.road[0]) ? v.road : [v.road || []], out = {}
    for (const g of groups) for (const [id, ops] of Object.entries(suspension(g.map(i => v.wheels[i]), v.top || 0))) out[id] = (out[id] || []).concat(ops)
    return out
}

function build(id, v) {
    reseed(id)
    const raster = v.raster || [288, 176], pivot = v.pivot || PIVOT
    const roll = sheet().slot('fahrwerk'), hull = sheet().slot('panzerung'), turret = sheet().slot('panzerung')
    if (v.wheels) wheels(roll, v.wheels.map(w => [w[0], w[1], w[2] - 1]), v.roll || 'nabe', v.bolts || 5)
    if (v.extra) v.extra(roll)
    v.hull(hull)
    v.turret(turret)
    const zones = v.armor || {}, plating = armor(zones), barrel = { scale: v.barrel && v.barrel.scale || 1 }
    if (v.barrel && v.barrel.draw) { const s = sheet().slot('kanone'); v.barrel.draw(s); barrel.ops = s.ops }
    const boxOf = key => ((v.places || {})[key] || [[0, 0, 0, 0]])[0].slice(0, 4), k = raster[0] / 288
    const wide = v.wheels ? bounds(v.wheels.flatMap(w => [[w[0] - w[2], w[1] - w[2]], [w[0] + w[2], w[1] + w[2]]])) : [0, 0, 0, 0]
    return {
        raster, pivot, badge: v.badge || null, barrel,
        hull: (v.extra ? roll.shell() : '') + hull.shell() + turret.shell(),
        track: v.track ? belts(v) : null,
        ops: { wheels: roll.ops, hull: hull.ops, turret: turret.ops },
        fahrwerk: springs(v), armor: plating, places: v.places || {},
        // Box per slot for touch areas and leader lines
        mounts: {
            kanone: [pivot[0] + 56 * k, pivot[1] - 40 * k, 84 * k, 40 * k].map(q => Math.round(q)),
            panzerung: (zones.cheek ? bounds(zones.cheek[0]) : zones.glacis ? bounds(zones.glacis[0]) : [0, 0, raster[0], raster[1]]).map(q => Math.round(q)),
            fahrwerk: [wide[0], wide[1], wide[2] / 2, wide[3]].map(q => Math.round(q)),
            ketten: [wide[0] + wide[2] / 2, wide[1], wide[2] / 2, wide[3] + 9].map(q => Math.round(q)),
            motor: boxOf('motor'), lager: boxOf('lager'), tank: boxOf('tank'), ziel: boxOf('ziel'), neben: boxOf('neben'),
            schutz: boxOf('nebel'), modul: boxOf('batterie')
        }
    }
}

// ---- Camouflage patterns: two colour layers per pattern, large enough for the bosses -------------------------------
const W = 440, H = 270, X = -20, Y = -20
const soft = pts => {       // closed soft line through the points
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
    let d = 'M' + at(...mid(pts[pts.length - 1], pts[0]))
    pts.forEach((q, i) => { d += 'Q' + at(q[0], q[1]) + ' ' + at(...mid(q, pts[(i + 1) % pts.length])) })
    return d + 'Z'
}
const blob = (x, y, rx, ry, k, rough, tilt = 0) => soft(Array.from({ length: k }, (_, i) => {
    const a = i / k * 2 * Math.PI, r = 1 + (rnd() * 2 - 1) * rough, u = rx * r * Math.cos(a), w = ry * r * Math.sin(a)
    return [x + u * Math.cos(tilt) - w * Math.sin(tilt), y + u * Math.sin(tilt) + w * Math.cos(tilt)]
}))
const scatter = (dx, dy, draw) => { let d = '', row = 0; for (let y = Y; y < Y + H; y += dy, ++row) for (let x = X + (row % 2) * dx / 2; x < X + W; x += dx) d += draw(x + (rnd() - .5) * dx * .35, y + (rnd() - .5) * dy * .35, row); return d }
const PATTERNS = {
    flecken: () => [scatter(66, 44, (x, y) => blob(x, y, 25, 15, 9, .32, rnd() - .5)), scatter(66, 44, (x, y) => blob(x + 33, y + 5, 12, 8, 7, .3, rnd()))],
    streifen: () => [0, 1].map(k => {
        let d = ''
        for (let x = X - 160 + k * 27; x < X + W; x += 54) {
            const left = [], right = []
            for (let i = 0; i <= 8; ++i) { const y = Y + i * H / 8, w = (k ? 3.5 : 9) + rnd() * 3, c = x + (Y + H - y) * .55 + (i % 2 ? 7 : -7); left.push([c - w, y]); right.unshift([c + w, y]) }
            d += soft(left.concat(right))
        }
        return d
    }),
    splitter: () => {
        const shard = r => (x, y) => { const a = rnd() * 6.28, k = rnd() < .5 ? 3 : 4; return 'M' + Array.from({ length: k }, (_, i) => { const q = a + (i + (rnd() - .5) * .5) / k * 6.28, l = r * (.75 + rnd() * .5); return at(x + l * 1.25 * Math.cos(q), y + l * .8 * Math.sin(q)) }).join('L') + 'Z' }
        return [scatter(62, 42, shard(29)), scatter(62, 42, (x, y) => shard(15)(x + 31, y + 4))]
    },
    wolken: () => {         // light cloud with three puffs and a flat base, its shadow dark underneath
        const cloud = (x, y, k) => 'M' + at(x - 25 * k, y + 9 * k) + [[1, 10, -16, 9], [19, 14, -9, 13], [21, 11, 6, 11], [8, 10, 19, 9.5]].map(([u, rx, w, ry]) => `a${n(rx * k)} ${n(ry * k)} 0 0 1 ${at(u * k, w * k)}`).join('') + 'Z'
        const spots = []
        scatter(52, 27, (x, y) => { spots.push([x, y, .5 + rnd() * .2]); return '' })
        return [spots.map(([x, y, k]) => cloud(x + 3, y + 5, k * 1.2)).join(''), spots.map(([x, y, k]) => cloud(x, y, k)).join('')]
    },
    raster: () => [0, 1].map(k => {
        const c = 9, cells = []
        for (let y = Y; y < Y + H; y += c) for (let x = X; x < X + W; x += c) {
            const u = x + 13 * k, w = y + 31 * k, f = Math.sin(u * .1 + w * .05) + Math.sin(u * .037 - w * .13 + 1.7) + (rnd() - .5) * .7
            if (f > (k ? 1.1 : .5)) cells.push([x, y])
        }
        let d = '', run = null
        for (const [x, y] of cells.concat([[1e6, 1e6]])) {
            if (run && run[1] === y && run[2] === x) { run[2] = x + c; continue }
            if (run) d += `M${run[0]} ${run[1]}H${run[2]}V${run[1] + c}H${run[0]}Z`
            run = [x, y, x + c]
        }
        return d
    })
}

// ---- Writing -----------------------------------------------------------------------------------------------------------
// One small QML file with a JSON string per vehicle: paint.mjs only opens what is needed. A shared module
// would have to be compiled entirely by Qt before the first tank appears. QML, because this is the only way an .mjs can load other files.
const note = '// Generated by tools/eisenwall-art/kampagne-panzer.mjs, do not edit by hand.\n'
function save(name, text) {
    if (/NaN|undefined|Infinity/.test(text)) throw new Error('Calculation error in ' + name)
    writeFileSync(join(out, name), note + text)
    return text.length
}
function quoted(value, where) {
    const text = JSON.stringify(value)
    if (/['\\]/.test(text)) throw new Error('Disallowed character in ' + where)
    return "'" + text + "'"
}
mkdirSync(join(out, 'art'), { recursive: true })
const drawings = SOURCES.flatMap(s => Object.entries(s)), kinds = mounts()
let sum = 0
for (const [id, v] of drawings) sum += save('art/' + id + '.qml', `import QtQuick\nQtObject { readonly property string art: ${quoted(build(id, v), id)} }\n`)
console.log(drawings.length + ' drawings', Math.round(sum / 1000) + ' KB')
sum = save('mounts.mjs', `// One JSON text { ops, shell } per component, only read on first painting.
export const TYPES = ${JSON.stringify(drawings.map(d => d[0]))}
export const BOXES = ${JSON.stringify(BOXES)}
export const MOUNTS = {
${Object.keys(kinds).map(slot => `    ${slot}: {\n` + Object.keys(kinds[slot]).map(id => `        ${id}: ${quoted(kinds[slot][id], id)}`).join(',\n') + '\n    }').join(',\n')}
}
`)
console.log('mounts.mjs', Math.round(sum / 1000) + ' KB')
sum = save('camo.mjs', `export const CAMO = {\n    keine: null,\n${Object.keys(PATTERNS).map(id => { reseed('tarn' + id); return `    ${id}: ${JSON.stringify(PATTERNS[id]())}` }).join(',\n')}\n}\n`)
console.log('camo.mjs', Math.round(sum / 1000) + ' KB')
