// IRON WALL campaign: new lands, buildings and weather images. Plus fixed checksums of the eight old lands:
// terrain, paint commands and images must stay as in version 1.0.0, otherwise saved duels change.
// More runs: EW_LAUF=2000 node --test eisenwall-kampagne-laender.test.mjs

import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { slowness } from './eisenwall-tempo.mjs';
import { hash, random } from '../../modules/ch.paperhub.panzerschlacht/rules/det.mjs';
import { DECOR, landById, landFor, LANDS, MORE_LANDS } from '../../modules/ch.paperhub.panzerschlacht/rules/lands.mjs';
import { generate } from '../../modules/ch.paperhub.panzerschlacht/rules/generate.mjs';
import * as T from '../../modules/ch.paperhub.panzerschlacht/rules/terrain.mjs';
import { buildingById, BUILDINGS } from '../../modules/ch.paperhub.panzerschlacht/rules/campaign/buildings.mjs';
import { WEATHERS } from '../../modules/ch.paperhub.panzerschlacht/rules/campaign/weather.mjs';

// The painting modules name their neighbours without "./", as Qt requires. Node needs a translation for that.
register('data:text/javascript,' + encodeURIComponent('export const resolve = (n, c, next) => next(/^[A-Za-z]+\\.mjs$/.test(n) ? "./" + n : n, c)'));
const Paint = await import('../../modules/ch.paperhub.panzerschlacht/parts/terrainpaint.mjs');

const { H, MASONRY, MAX_SECTIONS, N, ROCK, SOIL, STEEL, W } = T;
const RUNS = Number(process.env.EW_LAUF || 150);
const MODULE = new URL('../../modules/ch.paperhub.panzerschlacht/', import.meta.url);
const read = name => readFileSync(new URL(name, MODULE));
const short = sum => sum.digest('hex').slice(0, 16);

// Measured on the unchanged version 1.0.0. Never adjust these numbers.
const OLD = {
    alpen: ['dd9c839853d07225', '930491a06d99c86b', '58711427e309dd08', '5e22c58c7aa02a44'],
    arktis: ['2e5465fad819241b', 'a2c8da5ea20e2049', '49c8f9589031b97a', '2e9e3b735110aad7'],
    wueste: ['5f19933a62dcea18', '3ef668a6a48961cc', 'eb03f0b430ba156f', '2a5c4bfce0a0368d'],
    stadt: ['e0f5df3934e031ce', '6d3ad7aef9c05f8b', '67cbc05e1e398c30', '88a43dd7f79951b2'],
    huegel: ['af867e8e333c97eb', 'b8e21bff4176957e', '060490e6fbdb6df4', '8329af2331c7cfdf'],
    vulkan: ['95c3b81824fe49e1', 'ca71aeae2e64aec5', '7da764934afe0745', '82acd289a58a1ac1'],
    fjord: ['7b4ebabab282ff6a', '4b4cdb9330d58a02', '70879bc992fdf917', '89c5c3e2f2ac1d34'],
    mond: ['2cf3640366adeef7', '9976c58f5526a535', 'db7f28b4385cb75d', '305e69953c6cddfc']
};

/** Checksum over the terrains of seeds 1 to 60. */
function worlds(id) {
    const sum = createHash('sha256');
    for (let seed = 1; seed <= 60; ++seed) sum.update(JSON.stringify(generate(id, seed)));
    return short(sum);
}

/** Checksum over all paint commands of three terrains with three craters each. */
function strokes(land) {
    const sum = createHash('sha256');
    for (let seed = 1; seed <= 3; ++seed) {
        const g = generate(land.id, seed), origin = Paint.surfaceOf(g.columns), t = T.createTerrain(g.columns, land);
        for (const x of [260, 540, 800]) { t.carve(x, t.surfaceAt(x) + 5, 40); t.settle(); }
        for (let tile = 0; tile < Paint.TILES; ++tile) {
            const list = [];
            const ctx = new Proxy({}, {
                get: (target, key) => (...args) => {
                    for (const a of args) if (typeof a === 'number') assert.ok(Number.isFinite(a), `${land.id}: ${String(key)}(${args})`);
                    list.push(String(key) + '(' + args.map(a => typeof a === 'number' ? Math.round(a * 100) / 100 : a).join() + ')');
                },
                set: (target, key, value) => { list.push(String(key) + '=' + value); return true; }
            });
            Paint.paintTile(ctx, tile, { columns: t.columns, land: land.id, hazard: g.hazard, decor: g.decor, origin });
            sum.update(list.join('\n'));
        }
    }
    return short(sum);
}

// --- Old lands --------------------------------------------------------------------------

test('die acht alten Länder erzeugen dasselbe Gelände wie in 1.0.0', () => {
    assert.deepEqual(LANDS.map(land => land.id), Object.keys(OLD));
    for (const land of LANDS) assert.equal(worlds(land.id), OLD[land.id][0], land.id);
});

test('die acht alten Länder werden gemalt wie in 1.0.0, Hintergrund und kleines Bild sind dieselben Dateien', () => {
    for (const land of LANDS) {
        assert.equal(strokes(land), OLD[land.id][1], land.id + ': Malbefehle');
        assert.equal(short(createHash('sha256').update(read(`art/land-${land.id}.svg`))), OLD[land.id][2], land.id + ': Hintergrund');
        assert.equal(short(createHash('sha256').update(read(`art/thumb-${land.id}.svg`))), OLD[land.id][3], land.id + ': kleines Bild');
    }
});

// --- New lands --------------------------------------------------------------------------

test('die neuen Länder sind vollständig beschrieben und kommen im Duell nicht von selbst vor', () => {
    assert.deepEqual(MORE_LANDS.map(land => land.id), ['wald', 'ruinen']);
    for (const land of MORE_LANDS) {
        assert.deepEqual(Object.keys(land).sort(), Object.keys(LANDS[0]).sort(), land.id);
        assert.equal(landById(land.id), land);
        assert.ok(land.name.length > 2 && land.note.length > 20 && land.note.length <= 70, `${land.id}: ${land.note.length} Zeichen`);
        assert.doesNotMatch(land.name + land.note + land.soil, /ß|!/);
        assert.ok(Number.isInteger(land.slip) && land.slip >= 2 && land.slip <= 5);
        assert.ok(land.grip >= 20 && land.grip <= 45 && land.windFactor >= 0);
        assert.ok(Object.isFrozen(land) && DECOR[land.id].length > 0);
    }
    for (let seed = 0; seed < 500; ++seed) assert.ok(LANDS.includes(landFor('zufall', seed)));
    assert.ok(landById('wald').slip < landById('ruinen').slip, 'Waldboden rutscht leichter nach als Schutt');
});

for (const land of MORE_LANDS) {
    test(`${land.id}: jedes erzeugte Gelände ist gültig, fair und in Ruhe`, () => {
        let filled = 0;
        const looks = new Set(), gaps = [];
        for (let run = 0; run < RUNS; ++run) {
            const seed = hash(run, 17, 4), g = generate(land.id, seed), hint = `${land.id} Seed ${seed}`;
            assert.ok(T.validColumns(g.columns), hint);
            assert.ok(g.columns.every(c => c.length <= MAX_SECTIONS), hint);
            const t = T.createTerrain(g.columns, land);
            assert.equal(t.settle(), null, hint + ': liegt schon ruhig');
            const share = g.columns.reduce((a, c) => a + c.reduce((b, s) => b + s[1] - s[0], 0), 0) / (N * H);
            assert.ok(share > 0.25 && share < 0.62, `${hint}: Füllung ${share}`);
            filled += share / RUNS;
            looks.add(JSON.stringify(g.columns.filter((c, i) => i % 40 === 0)));
            assert.equal(g.hazard, null);

            const [x0, x1] = g.starts, tops = g.starts.map(x => t.surfaceAt(x));
            assert.ok(x0 >= 90 && x0 <= 366 && Math.abs(x1 - (W - x0)) <= 40 && x1 >= W - 366 && x1 <= 990, `${hint}: ${g.starts}`);
            gaps.push(x1 - x0);
            assert.ok(Math.abs(tops[0] - tops[1]) <= 90, hint);
            g.starts.forEach((x, p) => {
                const y = tops[p];
                assert.ok(y >= 150, hint + ': genug Himmel');
                assert.ok(Math.abs(t.slopeAt(x, y, 34)) < 12, hint + ': eben');
                for (let d = -38; d <= 38; d += 2) {
                    assert.ok(Math.abs(t.surfaceAt(x + d) - y) <= 10, `${hint}: Startplatz ${p} uneben bei ${d}`);
                    assert.ok(![MASONRY, STEEL].includes(t.materialAt(x + d, t.surfaceAt(x + d))), hint + ': auf gewachsenem Boden');
                }
            });

            for (const d of g.decor) {
                assert.ok(DECOR[land.id].includes(d.kind) || (land.id === 'wald' && d.kind === 'krone'), d.kind);
                assert.equal(d.y, t.surfaceAt(d.x), hint);
                assert.ok(d.scale >= 0.8 && d.scale <= 1.3 && d.x > 0 && d.x < W, `${hint}: ${JSON.stringify(d)}`);
                if (d.kind === 'krone') assert.equal(t.materialAt(d.x, d.y), STEEL, hint + ': Krone sitzt auf einem Stamm');
                assert.ok(g.starts.every(x => Math.abs(x - d.x) >= 45), hint);
            }
        }
        assert.ok(filled > 0.35 && filled < 0.6, `mittlere Füllung ${filled}`);
        assert.equal(looks.size, RUNS, 'jeder Seed sieht anders aus');
        for (const from of gaps) assert.ok(gaps.filter(gap => gap >= from && gap < from + 150).length <= 0.55 * RUNS, 'Abstände um ' + from);
        assert.ok(gaps.some(gap => gap < 520) && gaps.some(gap => gap > 820), 'nah und fern');
    });
}

test('jedes neue Land bietet seine Besonderheit', () => {
    const made = {};
    for (const land of MORE_LANDS) made[land.id] = Array.from({ length: 60 }, (_, seed) => generate(land.id, seed));
    const count = (id, check) => made[id].filter(check).length;
    const has = material => g => g.columns.some(c => c.some(s => s[2] === material));
    const roofed = g => g.columns.filter(c => c.some((s, k) => k > 0 && s[0] - c[k - 1][1] > 14)).length > 14;
    for (const land of MORE_LANDS) {
        assert.ok(count(land.id, roofed) >= 48, land.id + ': Überhänge oder Hohlräume');
        assert.equal(count(land.id, g => has(SOIL)(g) && has(ROCK)(g)), 60, land.id + ': Erde auf Fels');
    }
    assert.ok(count('wald', has(STEEL)) >= 55, 'Baumstämme');
    assert.ok(count('wald', has(MASONRY)) >= 55, 'Holzstapel');
    assert.equal(count('ruinen', has(MASONRY)), 60, 'Mauern');
});

test('dreihundert Krater in Folge lassen die neuen Länder gültig und in Ruhe', () => {
    for (const land of MORE_LANDS) {
        for (const seed of [77, 78, 79]) {
            const r = random(hash(land.slip, seed, 99)), t = T.createTerrain(generate(land.id, seed).columns, land);
            for (let shot = 0; shot < 300; ++shot) {
                const x = r.range(-20, W + 20), hint = `${land.id} ${seed} Schuss ${shot}`;
                t.carve(x, r.chance(0.6) ? t.surfaceAt(x) + r.range(-10, 12) : r.range(60, 510), r.range(6, 80));
                t.settle();
                assert.ok(T.validColumns(t.columns), hint);
                assert.equal(t.settle(), null, hint);
            }
            const back = T.restoreTerrain(JSON.parse(JSON.stringify(t.serialize())), land);
            assert.deepEqual(back.columns, t.columns);
        }
    }
});

test('die neuen Länder lassen sich mit Kratern und Beiwerk malen und bleiben je Seed gleich', () => {
    for (const land of MORE_LANDS) {
        assert.match(strokes(land), /^[0-9a-f]{16}$/);
        for (let seed = 1; seed <= 5; ++seed) assert.equal(JSON.stringify(generate(land.id, seed)), JSON.stringify(generate(land.id, seed)));
        for (const seed of [0, -1, 4294967295, 1.5, NaN]) assert.ok(T.validColumns(generate(land.id, seed).columns), `${land.id} Seed ${seed}`);
    }
});

test('Laufzeit: die neuen Länder entstehen so schnell wie die alten', () => {
    for (const land of MORE_LANDS) {
        let slow = 0;
        const builds = new Array(20).fill(Infinity);
        for (let pass = 0; pass < 3; ++pass) {
            for (let n = 0; n < 20; ++n) {
                const from = performance.now();
                generate(land.id, n);
                builds[n] = Math.min(builds[n], performance.now() - from);
                slow += slowness() / 60;
            }
        }
        const made = builds.reduce((a, b) => a + b) / builds.length;
        console.log(`${land.id}: Erzeugung ${made.toFixed(1)} ms, Last ${slow.toFixed(1)}`);
        assert.ok(made < 40 * slow, `${land.id}: ${made} ms bei Last ${slow}`);
    }
});

// --- Buildings ----------------------------------------------------------------------------

test('die sechs Bauten haben brauchbare Grundmasse', () => {
    assert.deepEqual(BUILDINGS.map(b => b.id), ['basis', 'bunker', 'depot', 'funkmast', 'generator', 'geschuetzturm']);
    for (const b of BUILDINGS) {
        assert.ok(Object.isFrozen(b) && buildingById(b.id) === b);
        assert.ok(b.name.length > 3 && b.note.length > 20 && b.note.length <= 80, `${b.id}: ${b.note.length} Zeichen`);
        assert.doesNotMatch(b.name + b.note, /ß|!/);
        assert.ok(Number.isInteger(b.half) && b.half >= 12 && b.half <= 60, b.id);
        assert.ok(Number.isInteger(b.height) && b.height >= 24 && b.height <= 100, b.id);
        assert.equal(b.gun !== null, b.id === 'geschuetzturm');
        if (b.gun) assert.ok(b.gun.up < b.height && b.gun.length > b.half, 'die Mündung liegt ausserhalb der eigenen Trefferfläche');
    }
    assert.equal(buildingById('haus'), null);
    assert.equal(buildingById(undefined), null);
});

// --- Images --------------------------------------------------------------------------------

/** Checks what Qt tolerates when drawing SVG. */
function checkPicture(name, limit) {
    assert.ok(existsSync(new URL(name, MODULE)), name + ' fehlt');
    const text = read(name).toString('utf8');
    assert.ok(text.length <= limit, `${name}: ${text.length} Zeichen`);
    assert.match(text, /^<svg [^>]*viewBox="[-\d. ]+"/, name);
    assert.match(text.trimEnd(), /<\/svg>$/, name);
    assert.doesNotMatch(text, /NaN|undefined|Infinity|null/, name);
    for (const [, tag] of text.matchAll(/<([a-zA-Z]+)/g)) {
        assert.ok(['svg', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'g'].includes(tag), `${name}: <${tag}>`);
    }
    assert.ok(('ch.paperhub.panzerschlacht/' + name).length <= 100, name);
}

test('jedes neue Land, jeder Bau und jedes Wetter hat seine Bilder', () => {
    const wanted = [];
    const want = (name, limit) => { wanted.push(name.split('/').pop()); checkPicture(name, limit); };
    for (const land of MORE_LANDS) {
        want(`art/land-${land.id}.svg`, 60 * 1024);
        want(`art/thumb-${land.id}.svg`, 20 * 1024);
    }
    for (const b of BUILDINGS) {
        for (const state of ['', '-schaden1', '-schaden2', '-schaden3', '-zerstoert']) want(`art/campaign/build-${b.id}${state}.svg`, 20 * 1024);
        if (b.gun) want(`art/campaign/build-${b.id}-rohr.svg`, 20 * 1024);
    }
    for (const weather of WEATHERS) want(`art/campaign/weather-${weather.id}.svg`, 9 * 1024);
    const found = readdirSync(new URL('art/campaign/', MODULE)).filter(name => /^(build|weather)-/.test(name));
    assert.deepEqual(found.filter(name => !wanted.includes(name)), [], 'keine verwaisten Bilder');
});

test('Wetterschicht und Bauten ruhen: für jedes Wetter ein Maler, nichts bewegt sich', () => {
    const layer = read('parts/campaign/WeatherLayer.qml').toString('utf8'), view = read('parts/campaign/BuildView.qml').toString('utf8');
    for (const weather of WEATHERS) {
        const painter = new RegExp(`^\\s+${weather.id}: ctx => \\{`, 'm');
        assert.equal(painter.test(layer), weather.id !== 'klar', weather.id);
    }
    for (const land of [...LANDS, ...MORE_LANDS]) assert.match(layer, new RegExp(`suns:.*\\b${land.id}: `), land.id + ' fehlt bei den Sonnen');
    for (const text of [layer, view]) {
        assert.doesNotMatch(text, /Timer|Animation|Behavior|Transition|ShaderEffect|Math\.random|Date|ß/);
    }
});
