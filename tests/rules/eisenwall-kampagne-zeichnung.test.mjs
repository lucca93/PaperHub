// Drawings of the campaign vehicles: complete, valid, and the painter copes with every combination.
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { MOUNTS, BOXES, TYPES } from '../../modules/ch.paperhub.panzerschlacht/parts/campaign/tankart/mounts.mjs'
import { CAMO } from '../../modules/ch.paperhub.panzerschlacht/parts/campaign/tankart/camo.mjs'
import { PAINTS, FIXED, TINTS } from '../../modules/ch.paperhub.panzerschlacht/parts/campaign/tankart/colors.mjs'
import { artOf, hasArt, paintTank, paintPart, paintOnce, readWith, zonesOf, TRACKS } from '../../modules/ch.paperhub.panzerschlacht/parts/campaign/tankart/paint.mjs'

const root = fileURLToPath(new URL('../../', import.meta.url))
const words = text => text.split(' ')
const TANKART = join(root, 'modules/ch.paperhub.panzerschlacht/parts/campaign/tankart')
// In Qt the painter opens the file itself. Here the reader counts along.
const opened = []
readWith(id => { opened.push(id); return readFileSync(join(TANKART, 'art', id + '.qml'), 'utf8').match(/^QtObject \{ readonly property string art: '([^'\\]*)' \}$/m)[1] })

// Fixed IDs from the design, section 15
const ALL = words('luchs hermelin sperber keiler gams hirsch wisent auerochs findling kranich reiher rohrdommel maulwurf salamander molch ' +
    'polarlicht quecksilber gewitter nachtfalter graubart donnerkeil torwart duenenfuerst waldschrat hochofen ruinenkoenig eiskoloss korvin')
const LOOKS = {
    kanone: words('kurz lang schwer haubitze zwilling spule'), neben: words('mg werfer flamme rakete'), panzerung: words('blank platten schuerzen keramik kaefig'),
    motor: words('diesel doppelauspuff turbine reaktor'), fahrwerk: words('feder balken hydraulik'), ketten: words('normal breit stollen leise'),
    ziel: words('visier periskop optik radar'), lager: words('kiste magazin trommel'), tank: words('intern faesser panzertank'),
    schutz: words('nebel aktiv schild loescher'), modul: words('funk kran drohne spaten batterie ersatz stuetzen')
}
const DRAWN = TYPES.filter(id => id !== 'muster')
const BOSSES = ALL.slice(-7)            // carry fixed equipment instead of components
const FITTED = DRAWN.filter(id => !BOSSES.includes(id))
const missing = ALL.filter(id => !hasArt(id))

// Stand-in for the canvas: demands valid values and counts
const PATTERN = { pattern: true }
function recorder(size) {
    const seen = { copies: 0, path: 0, fill: 0, stroke: 0, colors: new Set(), depth: 0 }
    const color = value => { if (value === PATTERN) return; assert.match(String(value), /^(#[0-9A-Fa-f]{6}|rgba\(\d+,\d+,\d+,[\d.]+\))$/); seen.colors.add(value) }
    const finite = (...values) => values.forEach(v => assert.ok(Number.isFinite(v), 'keine Zahl: ' + v))
    return Object.defineProperties({
        seen, save() { ++seen.depth }, restore() { assert.ok(--seen.depth >= 0) },
        translate: finite, scale(x, y) { finite(x, y); assert.ok(x !== 0 && y !== 0) }, rotate: finite,
        fill() { ++seen.fill }, stroke() { ++seen.stroke }, clip() {}, setLineDash(list) { finite(...list); assert.ok(list.every(v => v >= 0)) },
        canvas: size || { width: 180, height: 120 }, setTransform: finite, fillRect: finite, clearRect: finite,
        getImageData(x, y, w, h) { finite(x, y, w, h); assert.ok(w > 0 && h > 0); return { w, h } },
        createPattern(image, repeat) { assert.ok(image.w > 0 && repeat === 'repeat'); return PATTERN },
        drawImage(image) { assert.ok(image.w > 0); ++seen.copies }
    }, {
        fillStyle: { set: color }, strokeStyle: { set: color },
        lineWidth: { set(v) { finite(v); assert.ok(v > 0) } },
        path: { set(d) { assert.equal(typeof d, 'string'); assert.match(d, /^M/); ++seen.path } }
    })
}
function paint(look, options) {
    const ctx = recorder()
    paintTank(ctx, look, options)
    assert.equal(ctx.seen.depth, 0)
    return ctx.seen
}

const opsOf = art => [...art.ops.wheels, ...art.ops.hull, ...art.ops.turret, ...(art.barrel.ops || []), ...Object.values(art.fahrwerk).flat(),
    ...Object.values(art.armor).flatMap(a => [...a.hull, ...a.turret])]
const ROLES = ['base', 'plain', 'light', 'dark', ...Object.keys(FIXED)]
function checkOps(ops, where) {
    for (const op of ops) {
        assert.ok(op[0] && !/[^MLHVQAZahvlz0-9 .\-]/.test(op[0]), where + ': unerlaubter Pfad ' + op[0].slice(0, 60))
        assert.ok(op[1] || op[2], where + ': Befehl ohne Farbe')
        for (const role of [op[1], op[2], ...(op[5] || []).map(p => p[1])]) assert.ok(role === '' || ROLES.includes(role), where + ': unbekannte Rolle ' + role)
        assert.ok(op[4] in LOOKS, where + ': unbekannter Platz ' + op[4])
        if (op[2]) assert.ok(op[3] > 0, where + ': Kontur ohne Breite')
    }
}

test('ein Fahrzeug malen liest nur dessen Zeichnung, und nur einmal', () => {
    opened.length = 0
    assert.ok(hasArt('luchs') && !hasArt('fremd'))
    assert.deepEqual(opened, [])
    for (let i = 0; i < 3; ++i) paint({ type: 'luchs' }, { unit: .5 })
    assert.deepEqual(opened, ['luchs'])
})

test('jede Kennung aus dem Entwurf hat eine eigene Zeichnung', { todo: missing.length ? 'noch nicht gezeichnet: ' + missing.join(' ') : false }, () => {
    assert.deepEqual(missing, [])
})

test('leichte, mittlere und schwere Fahrzeuge und zwei Sammlerstücke sind gezeichnet', () => {
    for (const id of ALL.slice(0, 9).concat('nachtfalter', 'graubart')) assert.ok(hasArt(id), id)
    assert.equal(artOf('gibtesnicht'), artOf('keiler'))
})

test('alle Bauteile, Lacke, Tarnmuster und Feldzeichen sind da', () => {
    for (const slot of Object.keys(LOOKS)) {
        if (slot === 'ketten') { assert.deepEqual(TRACKS, LOOKS.ketten); continue }
        if (slot === 'fahrwerk') { for (const id of DRAWN) assert.deepEqual(Object.keys(artOf(id).fahrwerk), LOOKS.fahrwerk); continue }
        if (slot === 'panzerung') { for (const id of DRAWN) assert.deepEqual(['blank', ...Object.keys(artOf(id).armor)], LOOKS.panzerung); continue }
        assert.deepEqual(Object.keys(MOUNTS[slot]), LOOKS[slot])
        for (const id of LOOKS[slot]) { assert.ok(BOXES[id] || BOXES[slot], id); checkOps(JSON.parse(MOUNTS[slot][id]).ops, slot + ' ' + id) }
    }
    assert.deepEqual(Object.keys(PAINTS), words('oliv sand stahl rost schnee tanne nacht kupfer garde krone'))
    assert.deepEqual(Object.keys(CAMO), words('keine flecken streifen splitter wolken raster'))
    assert.deepEqual(Object.keys(TINTS), words('rot blau gruen gelb violett grau'))
    for (const p of Object.values(PAINTS)) assert.equal(p.camo.length, 2)
})

test('jedes Fahrzeug ist vollständig und bleibt in seinem Raster', () => {
    for (const id of DRAWN) {
        const art = artOf(id), [w, h] = art.raster
        checkOps(opsOf(art), id)
        assert.ok(art.hull.startsWith('M'), id)
        const points = art.hull.match(/-?\d+(\.\d+)?/g).map(Number)
        assert.ok(points.every(v => v >= -60 && v <= Math.max(w, h) + 30), id)
        if (BOSSES.includes(id)) { assert.ok(w > 320, id + ' ist nicht grösser als ein Panzer'); continue }
        for (const slot of Object.keys(LOOKS)) {
            const box = art.mounts[slot]
            assert.equal(box.length, 4, id + ' ' + slot)
            assert.ok(box.every(Number.isFinite) && box[2] >= 12 && box[3] >= 8, `${id} ${slot}: ${box}`)
        }
        for (const key of [...words('motor lager tank ziel neben'), ...LOOKS.schutz, ...LOOKS.modul]) {
            assert.ok(art.places[key] && art.places[key].length, `${id}: kein Ort für ${key}`)
            for (const [x, y, bw, bh, layer] of art.places[key]) {
                assert.ok(x >= -36 && x + bw <= w + 36 && y >= -58 && y + bh <= h + 4, `${id} ${key} ragt zu weit hinaus: ${x} ${y} ${bw} ${bh}`)
                assert.ok(words('hinten wanne turm vorn').includes(layer), `${id} ${key}: ${layer}`)
            }
        }
    }
})

test('der Maler nimmt jedes Bauteil auf jedem Fahrzeug, farbig und als Plan', () => {
    for (const type of DRAWN) for (const style of ['farbe', 'plan']) paint({ type, mounts: {} }, { unit: .5, style })
    for (const type of FITTED) for (const slot of Object.keys(LOOKS)) {
        const bare = paint({ type }, { unit: .5, part: slot === 'kanone' ? 'rohr' : 'wanne' })
        for (const id of LOOKS[slot]) for (const style of ['farbe', 'plan']) {
            const look = { type, paint: 'sand', camo: 'keine', tint: 'rot', mounts: { [slot]: slot === 'schutz' || slot === 'modul' ? [id] : id } }
            const seen = paint(look, { unit: 3, style, highlight: slot, part: 'alles' })
            assert.ok(seen.path > 20, `${type} ${slot} ${id} ${style}`)
            if (style === 'plan') assert.ok(seen.colors.has('#FFD04A'), `${type} ${slot} ${id}: Hervorhebung fehlt`)
        }
        if (['neben', 'schutz', 'modul'].includes(slot)) {
            const more = paint({ type, mounts: { [slot]: LOOKS[slot][0] } }, { unit: .5, part: 'wanne' })
            assert.ok(more.path > bare.path, `${type}: ${slot} ist nicht zu sehen`)
        }
    }
})

test('jeder Lack mit jedem Tarnmuster, unbekannte Angaben stören nicht', () => {
    for (const lack of Object.keys(PAINTS)) for (const camo of Object.keys(CAMO)) {
        const seen = paint({ type: 'keiler', paint: lack, camo }, { unit: .5 })
        assert.equal(seen.colors.has(PAINTS[lack].camo[0]), camo !== 'keine', lack + ' ' + camo)
    }
    paint({ type: 'fremd', paint: 'fremd', camo: 'fremd', tint: 'fremd', mounts: { kanone: 'fremd', motor: 'fremd', modul: ['fremd', ''], ketten: 'fremd', fahrwerk: 'fremd', panzerung: 'fremd' } }, {})
})

test('ein gemerktes Bild wird nur kopiert, der Speicher dafür bleibt begrenzt', () => {
    let painted = 0
    const show = (key, size) => { const ctx = recorder(size); paintOnce(ctx, key, () => { ++painted }); return ctx.seen.copies }
    const small = { width: 180, height: 120 }, large = { width: 1240, height: 828 }, huge = { width: 2000, height: 1200 }
    assert.equal(show('a', small), 0)
    assert.equal(show('a', small), 1)
    assert.equal(show('b', small), 0)
    assert.equal(show('a', { width: 181, height: 120 }), 0, 'andere Grösse ist ein anderes Bild')
    assert.equal(painted, 3)
    assert.equal(show('werkstatt', large) + show('werkstatt', large), 1)
    assert.equal(show('riesig', huge) + show('riesig', huge), 0, 'zu gross zum Merken')
    show('werkstatt2', large)
    assert.equal(show('a', small), 0, 'das älteste ist verdrängt')
})

test('Einzelbilder der Bauteile und Tippflächen aller Plätze', () => {
    for (const slot of Object.keys(LOOKS)) for (const id of LOOKS[slot]) for (const style of ['farbe', 'plan']) {
        const ctx = recorder()
        paintPart(ctx, slot, id, { unit: 1.5, style, paint: 'oliv' })
        assert.ok(ctx.seen.path >= 2 && ctx.seen.depth === 0, slot + ' ' + id)
    }
    const zones = zonesOf({ type: 'hirsch', mounts: { schutz: ['nebel', 'schild'], modul: ['funk', 'stuetzen'] } })
    assert.deepEqual([...new Set(zones.map(z => z.slot))].sort(), Object.keys(LOOKS).sort())
    assert.equal(zones.filter(z => z.slot === 'schutz').length, 2)
    assert.equal(zones.filter(z => z.slot === 'modul').length, 2)
})

test('die abgelegten Daten stammen aus dem Erzeuger', () => {
    const dir = mkdtempSync(join(tmpdir(), 'tankart-'))
    try {
        execFileSync(process.execPath, [join(root, 'tools/eisenwall-art/kampagne-panzer.mjs'), dir])
        assert.deepEqual(readdirSync(join(TANKART, 'art')).sort(), readdirSync(join(dir, 'art')).sort())
        assert.deepEqual(readdirSync(join(TANKART, 'art')).sort(), TYPES.map(id => id + '.qml').sort())
        for (const name of ['mounts.mjs', 'camo.mjs', ...TYPES.map(id => 'art/' + id + '.qml')]) {
            assert.ok(readFileSync(join(dir, name), 'utf8') === readFileSync(join(TANKART, name), 'utf8'), name + ' ist veraltet')
        }
    } finally { rmSync(dir, { recursive: true, force: true }) }
})
