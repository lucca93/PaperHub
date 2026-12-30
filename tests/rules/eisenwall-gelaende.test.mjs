// IRON WALL, terrain: calculation, destruction, sliding down, generation.
// More runs: EW_LAUF=2000 node --test eisenwall-gelaende.test.mjs

import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { slowness } from './eisenwall-tempo.mjs';
import { atan2Deg, cos, hash, noise, random, sin } from '../../modules/ch.paperhub.panzerschlacht/rules/det.mjs';
import { DECOR, landById, landFor, LANDS } from '../../modules/ch.paperhub.panzerschlacht/rules/lands.mjs';
import { generate } from '../../modules/ch.paperhub.panzerschlacht/rules/generate.mjs';
import * as T from '../../modules/ch.paperhub.panzerschlacht/rules/terrain.mjs';

const { AIR, BEDROCK, CW, H, ICE, MASONRY, MAX_SECTIONS, N, ROCK, SOIL, STEEL, W, WALL } = T;
const RUNS = Number(process.env.EW_LAUF || 150);
const LAND = { slip: 3 };

const column = (...sections) => [...sections, [500, H, BEDROCK]];
const flat = (...sections) => Array.from({ length: N }, () => column(...sections));
const bytes = terrain => JSON.stringify(terrain.columns);

function mass(terrain, material) {
    let sum = 0;
    for (const c of terrain.columns) for (const s of c) if (s[2] === material) sum += s[1] - s[0];
    return sum;
}
const masses = terrain => [1, 2, 3, 4, 5, 6, 7].map(m => mass(terrain, m));

/** Rest, checked independently of settle(): nothing floats unsupported, no slope is too steep. */
function checkRest(terrain, slip, hint) {
    const { columns } = terrain;
    const held = columns.map(c => c.map(() => false)), queue = [];
    const hold = (i, k) => { if (!held[i][k]) { held[i][k] = true; queue.push([i, k]); } };
    columns.forEach((c, i) => hold(i, c.length - 1));
    while (queue.length) {
        const [i, k] = queue.pop(), c = columns[i], s = c[k];
        if (k > 0 && c[k - 1][1] === s[0]) hold(i, k - 1);
        if (s[2] === SOIL) continue;
        if (k + 1 < c.length && c[k + 1][0] === s[1] && c[k + 1][2] !== SOIL) hold(i, k + 1);
        for (const j of [i - 1, i + 1]) {
            if (j < 0 || j >= N) continue;
            columns[j].forEach((q, n) => { if (q[2] !== SOIL && q[0] < s[1] && q[1] > s[0]) hold(j, n); });
        }
    }
    columns.forEach((c, i) => c.forEach((s, k) => {
        assert.ok(held[i][k], `${hint}: Spalte ${i} Abschnitt ${k} schwebt`);
        if (s[2] !== SOIL || (k > 0 && c[k - 1][1] === s[0])) return;
        for (const j of [i - 1, i + 1]) {
            if (j < 0 || j >= N) continue;
            const q = columns[j].find(o => o[1] >= s[0]);
            if (q[0] - s[0] > slip) assert.equal(columns[j].length, MAX_SECTIONS, `${hint}: Spalte ${i} steht zu steil neben ${j}`);
        }
    }));
}

// --- det -----------------------------------------------------------------------

test('Winkelfunktionen stimmen mit Math überein und treffen runde Werte genau', () => {
    for (let d = -720; d <= 720; d += 0.37) {
        assert.ok(Math.abs(sin(d) - Math.sin(d * Math.PI / 180)) < 1e-9, 'sin ' + d);
        assert.ok(Math.abs(cos(d) - Math.cos(d * Math.PI / 180)) < 1e-9, 'cos ' + d);
    }
    assert.deepEqual([0, 30, 90, 150, 180, 210, 270, 330, 360].map(sin), [0, 0.5, 1, 0.5, 0, -0.5, -1, -0.5, 0]);
    assert.deepEqual([0, 60, 90, 120, 180, 240, 270, 300].map(cos), [1, 0.5, 0, -0.5, -1, -0.5, 0, 0.5]);
    for (let n = 0; n < 3000; ++n) {
        const x = Math.cos(n) * (1 + n % 17), y = Math.sin(n) * (1 + n % 17);
        assert.ok(Math.abs(atan2Deg(y, x) - Math.atan2(y, x) * 180 / Math.PI) < 1e-7, `atan2 ${y} ${x}`);
    }
    assert.deepEqual([atan2Deg(0, 0), atan2Deg(0, 5), atan2Deg(5, 0), atan2Deg(0, -5), atan2Deg(-5, 0), atan2Deg(3, 3), atan2Deg(-3, -3)],
        [0, 0, 90, 180, -90, 45, -135]);
});

test('Zufall ist gleichmässig, wiederholbar und lässt sich fortsetzen', () => {
    const a = random(42), b = random(42), bins = new Array(10).fill(0);
    for (let n = 0; n < 20000; ++n) {
        const v = a();
        assert.equal(v, b());
        assert.ok(v >= 0 && v < 1);
        ++bins[Math.floor(v * 10)];
    }
    assert.ok(bins.every(n => n > 1800 && n < 2200), bins.join());
    const c = random(a.state());
    for (let n = 0; n < 50; ++n) assert.equal(a(), c());
    for (let n = 0; n < 500; ++n) {
        const v = c.int(-3, 4);
        assert.ok(Number.isInteger(v) && v >= -3 && v <= 4);
    }
    const seen = new Set();
    for (let n = 0; n < 60; ++n) for (let m = 0; m < 60; ++m) seen.add(hash(n, m, 1)).add(hash(m, 7, n));
    assert.equal(seen.size, 7140, 'keine Dopplung ausser den 60 gleichen Eingaben');
    for (let x = -5; x < 5; x += 0.1) assert.ok(Math.abs(noise(x, 9) - noise(x + 0.01, 9)) < 0.05 && Math.abs(noise(x, 9)) <= 1);
});

test('die Regeln verwenden keine ungenauen oder verbotenen Funktionen', () => {
    for (const name of ['det', 'terrain', 'lands', 'generate']) {
        const source = readFileSync(new URL(`../../modules/ch.paperhub.panzerschlacht/rules/${name}.mjs`, import.meta.url), 'utf8');
        const code = source.replace(/\/\/[^\n]*/g, '').replace(/"[^"\n]*"/g, '""');
        for (const call of code.match(/Math\.\w+/g) || []) {
            assert.match(call, /^Math\.(sqrt|floor|ceil|round|abs|min|max|imul)$/, name + ': ' + call);
        }
        assert.doesNotMatch(code, /\?\.(?!\d)|\?\?|\*\*|\bDate\b|\bclass\b|\.(?:at|flat|flatMap|findLast|replaceAll)\(|fromEntries|\{\s*\.\.\./, name);
        assert.doesNotMatch(source, /[^\n\x20-\x7eäöüÄÖÜ]/, name + ': nur ASCII und Umlaute');
    }
});

// --- Reading --------------------------------------------------------------------

test('Lesezugriffe unterscheiden Dach, Tunnel und Himmel', () => {
    const cols = flat([100, 160, ROCK], [240, 300, SOIL], [300, 400, ROCK]);
    cols[0] = column([300, 500, ROCK]);
    const t = T.createTerrain(cols, LAND);
    assert.equal(t.surfaceAt(400), 100);
    assert.equal(t.groundBelow(400, 50), 100, 'aus der Luft aufs Dach');
    assert.equal(t.groundBelow(400, 100), 100, 'auf dem Dach stehend');
    assert.equal(t.groundBelow(400, 160), 240, 'im Tunnel zum Tunnelboden');
    assert.equal(t.groundBelow(400, 240), 240, 'im Tunnel stehend');
    assert.equal(t.groundBelow(400, 250), 240, 'leicht im Boden: dessen Oberkante, nicht das Dach');
    assert.equal(t.groundBelow(400, 350), 240, 'bündige Schichten gelten als ein Boden');
    assert.equal(t.groundBelow(400, 480), 500);
    assert.equal(t.ceilingAbove(400, 240), 160);
    assert.equal(t.ceilingAbove(400, 90), -Infinity);
    assert.deepEqual([99, 100, 159, 160, 239, 240, 300, 400, 500, 519, 600].map(y => t.materialAt(400, y)),
        [AIR, ROCK, ROCK, AIR, AIR, SOIL, ROCK, AIR, BEDROCK, BEDROCK, BEDROCK]);
    assert.equal(t.solidAt(-1, 300), false);
    assert.equal(t.solidAt(W, 300), false);
    assert.equal(t.solidAt(400, -50), false);
    assert.equal(t.surfaceAt(-20), 300, 'ausserhalb gilt die Randspalte');
});

test('die Neigung ist positiv, wenn der Boden nach rechts ansteigt', () => {
    const cols = Array.from({ length: N }, (_, i) => column([400 - Math.floor(i / 2), 500, ROCK]));
    const t = T.createTerrain(cols, LAND);
    assert.ok(Math.abs(t.slopeAt(501, t.surfaceAt(501), 40) - 14.04) < 1);
});

// --- Destruction --------------------------------------------------------------------

test('jedes Material hat seinen eigenen Kraterradius', () => {
    for (const [material, factor] of [[SOIL, 1], [ROCK, 0.6], [ICE, 1], [MASONRY, 0.8], [STEEL, 0.75], [WALL, 0.45]]) {
        const t = T.createTerrain(flat([200, 500, material]), LAND);
        const before = mass(t, material);
        const range = t.carve(541, 350, 40);
        const area = (before - mass(t, material)) * CW, wanted = Math.PI * (40 * factor) ** 2;
        assert.ok(Math.abs(area / wanted - 1) < 0.03, `${material}: ${area} statt ${wanted}`);
        assert.ok(Math.abs((range[1] - range[0] + 1) * CW - 80 * factor) <= 4);
    }
    const t = T.createTerrain(flat([200, 500, SOIL]), LAND);
    t.carve(541, 520, 60);
    assert.equal(mass(t, BEDROCK), N * 20, 'Grundfels bleibt');
    for (const bad of [[NaN, 1, 1], [1, NaN, 1], [1, 1, NaN], [1, 1, 0], [1, 1, -5], [Infinity, 1, 1], [1, 1, Infinity], [541, 50, 30], [-200, 300, 40]]) {
        assert.equal(t.carve(...bad), null, bad.join());
    }
});

test('Erde rutscht ohne Verlust nach und bleibt danach liegen', () => {
    for (const slip of [2, 3, 4]) {
        const t = T.createTerrain(flat([200, 500, SOIL]), { slip });
        t.carve(541, 230, 60);
        const before = mass(t, SOIL);
        assert.ok(t.settle());
        assert.equal(mass(t, SOIL), before);
        checkRest(t, slip, 'slip ' + slip);
        if (slip === 2) assert.ok(t.surfaceAt(541 + 66) > 210, 'Sand bricht über den Kraterrand hinaus nach');
        assert.equal(t.settle(), null);
    }
    // Steep wall over the full height: the hardest case.
    const wall = T.createTerrain(Array.from({ length: N }, (_, i) => (i < 270 ? column([20, 500, SOIL]) : column())), { slip: 2 });
    const before = mass(wall, SOIL);
    wall.settle();
    assert.equal(mass(wall, SOIL), before);
    checkRest(wall, 2, 'Wand');
    assert.equal(wall.settle(), null);
});

test('ein Überhang aus Fels hält, aus Erde fällt er', () => {
    const make = material => {
        const cols = flat([400, 500, ROCK]);
        for (let i = 200; i < 240; ++i) cols[i] = column([200, 500, ROCK]);
        for (let i = 240; i < 290; ++i) cols[i] = column([200, 230, material], [400, 500, ROCK]);
        return T.createTerrain(cols, LAND);
    };
    for (const material of [ROCK, ICE, MASONRY, STEEL, WALL]) {
        const t = make(material);
        assert.equal(t.settle(), null, 'Material ' + material);
    }
    const soil = make(SOIL);
    assert.ok(soil.settle());
    assert.ok(soil.surfaceAt(2 * 260 + 1) > 300);
});

test('zu lange Überhänge brechen, Stahl trägt sich beliebig weit', () => {
    const make = (material, length) => {
        const cols = flat([400, 500, ROCK]);
        for (let i = 100; i < 120; ++i) cols[i] = column([200, 500, ROCK]);
        for (let i = 120; i < 120 + length; ++i) cols[i] = column([200, 230, material], [400, 500, ROCK]);
        const t = T.createTerrain(cols, LAND);
        t.settle();
        let still = 0;
        for (let i = 120; i < 120 + length; ++i) if (t.columns[i][0][0] === 200) ++still;
        return still;
    };
    assert.equal(make(ROCK, 60), 60);
    assert.equal(make(ROCK, 61), 60);
    assert.equal(make(ROCK, 150), 60);
    assert.equal(make(STEEL, 300), 300);
});

function bridgeTerrain() {
    const cols = [];
    for (let i = 0; i < N; ++i) {
        if (i < 200 || i >= 340) cols.push(column([300, 500, SOIL]));
        else if (i >= 266 && i < 274) cols.push(column([300, 308, STEEL], [308, 500, MASONRY]));
        else cols.push(column([300, 308, STEEL], [450, 500, SOIL]));
    }
    return T.createTerrain(cols, LAND);
}

test('eine Brücke steht mit Pfeiler und fällt, sobald sie von allem getrennt ist', () => {
    const t = bridgeTerrain();
    for (let i = 194; i < 200; ++i) t.columns[i].splice(0, 1, [300, 308, STEEL], [308, 500, SOIL]);
    for (let i = 340; i < 346; ++i) t.columns[i].splice(0, 1, [300, 308, STEEL], [308, 500, SOIL]);
    t.settle();
    assert.equal(t.surfaceAt(470), 300);
    t.carve(541, 380, 60);
    t.settle();
    assert.equal(t.surfaceAt(470), 300, 'ohne Pfeiler tragen die Widerlager');
    t.carve(420, 304, 24);
    t.settle();
    assert.equal(t.surfaceAt(470), 300, 'ein Ende hält noch');
    t.carve(660, 304, 24);
    t.settle();
    assert.ok(t.surfaceAt(470) >= 440, 'das freie Mittelstück liegt unten: ' + t.surfaceAt(470));
    checkRest(t, 3, 'Brücke');
});

test('fill füllt nur Luft, meldet den Bereich und hält die Spalten gültig', () => {
    const t = T.createTerrain(flat([300, 500, ROCK]), LAND);
    t.settle();
    t.clean();
    const revision = t.revision;
    assert.deepEqual(t.fill(100, 107, 258, 330, WALL), [100, 107]);
    assert.ok(t.revision > revision);
    assert.deepEqual(t.dirty, [100, 107]);
    assert.deepEqual(t.columns[100], [[258, 300, WALL], [300, 500, ROCK], [500, H, BEDROCK]]);
    assert.equal(t.fill(100, 107, 258, 330, WALL), null, 'kein Platz mehr');
    assert.equal(t.fill(100, 107, 330, 258, WALL), null);
    assert.equal(t.fill(-50, -10, 200, 300, WALL), null);
    assert.equal(t.fill(0, 5, 200, 300, BEDROCK), null);
    assert.deepEqual(t.settle(), [100, 107], 'settle meldet auch fill');
    assert.equal(t.settle(), null);
    t.fill(200, 210, 100, 120, WALL);
    t.settle();
    assert.equal(t.surfaceAt(2 * 205 + 1), 280, 'Schwebendes fällt herunter');
    assert.ok(T.validColumns(t.columns));
});

// --- Saving ------------------------------------------------------------------------

test('Speichern und Laden ergibt dasselbe Gelände, beschädigte Daten ergeben null', () => {
    const land = landById('fjord');
    const t = T.createTerrain(generate('fjord', 5).columns, land);
    t.carve(500, 300, 40);
    t.settle();
    const text = JSON.stringify(t.serialize());
    assert.ok(text.length < 60000, text.length + ' Zeichen');
    const back = T.restoreTerrain(JSON.parse(text), land);
    assert.equal(bytes(back), bytes(t));
    for (const each of [t, back]) {
        each.carve(620, 330, 50);
        each.settle();
    }
    assert.equal(bytes(back), bytes(t), 'und verhält sich danach gleich');

    const broken = change => {
        const data = JSON.parse(text);
        const result = change(data);
        return T.restoreTerrain(result === undefined ? data : result, land);
    };
    for (const value of [null, undefined, 0, 'x', [], {}, true]) assert.equal(T.restoreTerrain(value, land), null);
    const cases = {
        version: d => { d.version = 2; },
        'Spalte fehlt': d => { d.columns.pop(); },
        'Spalte zu viel': d => { d.columns.push([500, 520, 7]); },
        'Spalte leer': d => { d.columns[3] = []; },
        'Spalte kein Feld': d => { d.columns[3] = 'abc'; },
        'Feld als Objekt': d => { d.columns = { length: 540 }; },
        'halber Abschnitt': d => { d.columns[3].pop(); },
        'Zahl als Text': d => { d.columns[3][0] = '300'; },
        'null statt Zahl': d => { d.columns[3][0] = null; },
        Kommazahl: d => { d.columns[3][0] += 0.5; },
        verkehrt: d => { d.columns[3] = [400, 300, 1, 500, 520, 7]; },
        ueberlappend: d => { d.columns[3] = [300, 510, 1, 500, 520, 7]; },
        'nicht verschmolzen': d => { d.columns[3] = [300, 400, 1, 400, 500, 1, 500, 520, 7]; },
        'fremdes Material': d => { d.columns[3] = [300, 500, 8, 500, 520, 7]; },
        'Luft als Material': d => { d.columns[3] = [300, 500, 0, 500, 520, 7]; },
        'Grundfels fehlt': d => { d.columns[3] = [300, 520, 1]; },
        'Grundfels zu dünn': d => { d.columns[3] = [300, 510, 1, 510, 520, 7]; },
        'Grundfels in der Mitte': d => { d.columns[3] = [300, 400, 7, 500, 520, 7]; },
        'unter der Welt': d => { d.columns[3] = [500, 530, 7]; },
        'über der Welt': d => { d.columns[3] = [-5, 500, 1, 500, 520, 7]; },
        'zu viele Abschnitte': d => { d.columns[3] = Array.from({ length: 12 }, (_, k) => [k * 20, k * 20 + 5, 2]).flat().concat(500, 520, 7); }
    };
    for (const [name, change] of Object.entries(cases)) assert.equal(broken(change), null, name);
});

// --- Random samples ------------------------------------------------------------------

test('zufällige Schichten: Masse bleibt, Ruhe tritt ein, zweites settle ändert nichts', () => {
    const r = random(2024);
    for (let run = 0; run < RUNS / 2; ++run) {
        const cols = [];
        let base = [];
        for (let i = 0; i < N; ++i) {
            if (i % r.int(4, 40) === 0 || base.length === 0) {
                base = [];
                let y = r.int(20, 300);
                while (y < 470 && base.length < 9) {
                    const next = Math.min(498, y + r.int(3, 90));
                    base.push([y, next, r.int(1, 6)]);
                    y = next + (r.chance(0.5) ? 0 : r.int(1, 60));
                }
            }
            cols.push([...base, [500, H, BEDROCK]]);
        }
        const slip = r.int(2, 4), t = T.createTerrain(cols, { slip });
        const before = masses(t);
        t.settle();
        assert.deepEqual(masses(t), before, 'Lauf ' + run);
        assert.ok(T.validColumns(t.columns), 'Lauf ' + run);
        checkRest(t, slip, 'Lauf ' + run);
        const text = bytes(t), revision = t.revision;
        assert.equal(t.settle(), null, 'Lauf ' + run);
        assert.equal(bytes(t), text);
        assert.equal(t.revision, revision);
    }
});

test('tausend Krater in Folge lassen jedes Land gültig und in Ruhe', () => {
    for (const land of LANDS) {
        const r = random(hash(land.gravity * 10, land.slip, 99)), t = T.createTerrain(generate(land.id, 77).columns, land);
        t.settle();
        for (let shot = 0; shot < 1000; ++shot) {
            const x = r.range(-20, W + 20);
            // Partly impacts at the surface, partly deep in the ground, partly a reinforcement.
            const y = r.chance(0.6) ? t.surfaceAt(x) + r.range(-10, 12) : r.range(60, 510);
            if (r.chance(0.1)) t.fill(T.columnAt(x), T.columnAt(x) + 7, t.surfaceAt(x) - 42, t.surfaceAt(x) + 8, WALL);
            else t.carve(x, y, r.range(6, 80));
            const before = masses(t), hint = `${land.id} Schuss ${shot}`;
            t.settle();
            assert.deepEqual(masses(t), before, hint);
            assert.ok(T.validColumns(t.columns), hint);
            if (shot % 10 === 0) checkRest(t, land.slip, hint);
            const text = bytes(t);
            assert.equal(t.settle(), null, hint);
            assert.equal(bytes(t), text, hint);
        }
    }
});

test('dirty und der gemeldete Bereich umfassen jede wirkliche Änderung', () => {
    const land = landById('stadt'), t = T.createTerrain(generate('stadt', 3).columns, land), r = random(8);
    t.settle();
    for (let shot = 0; shot < 200; ++shot) {
        t.clean();
        const before = t.columns.map(c => JSON.stringify(c)), revision = t.revision;
        const x = r.range(0, W);
        t.carve(x, t.surfaceAt(x) + 5, r.range(10, 50));
        const range = t.settle();
        t.columns.forEach((c, i) => {
            if (JSON.stringify(c) !== before[i]) assert.ok(range && i >= range[0] && i <= range[1] && i >= t.dirty[0] && i <= t.dirty[1]);
        });
        assert.equal(range !== null, t.revision !== revision);
        assert.deepEqual(t.dirty, range);
    }
});

// --- Countries and generation -----------------------------------------------------------

test('die Länder sind vollständig beschrieben', () => {
    assert.deepEqual(LANDS.map(l => l.id), ['alpen', 'arktis', 'wueste', 'stadt', 'huegel', 'vulkan', 'fjord', 'mond']);
    for (const land of LANDS) {
        assert.ok(land.name.length > 2 && land.note.length > 20 && land.note.length <= 70, `${land.id}: ${land.note.length} Zeichen`);
        assert.doesNotMatch(land.name + land.note, /ß|!/);
        assert.ok(Number.isInteger(land.slip) && land.slip >= 2 && land.slip <= 5);
        assert.ok(land.grip >= 20 && land.grip <= 45 && land.windFactor >= 0);
        assert.ok(Object.isFrozen(land) && DECOR[land.id].length > 0);
    }
    assert.equal(landById('mond').gravity, 0.4);
    assert.equal(landById('mond').windFactor, 0);
    assert.equal(landById('zufall'), null);
    const seen = new Set();
    for (let seed = 0; seed < 200; ++seed) {
        assert.equal(landFor('zufall', seed), landFor('zufall', seed));
        assert.equal(generate('zufall', seed).land, landFor('zufall', seed).id);
        seen.add(landFor('zufall', seed).id);
    }
    assert.equal(seen.size, 8);
});

for (const land of LANDS) {
    test(`${land.id}: jedes erzeugte Gelände ist gültig, fair und in Ruhe`, () => {
        let filled = 0;
        const looks = new Set(), gaps = [];
        for (let run = 0; run < RUNS; ++run) {
            const seed = hash(run, 17, 4), g = generate(land.id, seed), hint = `${land.id} Seed ${seed}`;
            assert.ok(T.validColumns(g.columns), hint);
            const t = T.createTerrain(g.columns, land);
            assert.equal(t.settle(), null, hint + ': liegt schon ruhig');
            const share = g.columns.reduce((a, c) => a + c.reduce((b, s) => b + s[1] - s[0], 0), 0) / (N * H);
            assert.ok(share > 0.25 && share < 0.62, `${hint}: Füllung ${share}`);
            filled += share / RUNS;
            looks.add(JSON.stringify(g.columns.filter((c, i) => i % 40 === 0)));

            if (land.hazard) {
                assert.deepEqual([g.hazard.kind, g.hazard.damage], [land.hazard.kind, land.hazard.damage]);
                assert.ok(Number.isInteger(g.hazard.level) && g.hazard.level > 300 && g.hazard.level < 480, hint);
                const open = g.columns.filter(c => c[0][0] > g.hazard.level || c.some((s, k) => k > 0 && s[0] > g.hazard.level && s[0] > c[k - 1][1]));
                assert.ok(open.length > 30, `${hint}: Flüssigkeit in ${open.length} Spalten`);
            } else assert.equal(g.hazard, null);

            const [x0, x1] = g.starts, tops = g.starts.map(x => t.surfaceAt(x));
            assert.ok(x0 >= 90 && x0 <= 366 && Math.abs(x1 - (W - x0)) <= 40 && x1 >= W - 366 && x1 <= 990, `${hint}: ${g.starts}`);
            gaps.push(x1 - x0);
            assert.ok(Math.abs(tops[0] - tops[1]) <= 90, hint);
            g.starts.forEach((x, p) => {
                const y = tops[p];
                assert.ok(y >= 150, hint + ': genug Himmel');
                assert.ok(Math.abs(t.slopeAt(x, y, 34)) < 12, hint + ': eben');
                if (g.hazard) assert.ok(y < g.hazard.level - 20, hint + ': trocken');
                for (let d = -38; d <= 38; d += 2) {
                    assert.ok(Math.abs(t.surfaceAt(x + d) - y) <= 10, `${hint}: Startplatz ${p} uneben bei ${d}`);
                    assert.ok(![MASONRY, STEEL].includes(t.materialAt(x + d, t.surfaceAt(x + d))), hint + ': auf gewachsenem Boden');
                }
            });

            assert.ok(g.decor.length <= 26, hint);
            for (const d of g.decor) {
                assert.ok(d.kind === 'fluegel' || DECOR[land.id].includes(d.kind), d.kind);
                assert.equal(d.y, t.surfaceAt(d.x), hint);
                assert.ok(g.starts.every(x => Math.abs(x - d.x) >= 45), hint);
                assert.ok(d.scale >= 0.8 && d.scale <= 1.3 && d.x > 0 && d.x < W);
                if (g.hazard) assert.ok(d.y < g.hazard.level, hint);
            }
        }
        assert.ok(filled > 0.35 && filled < 0.6, `mittlere Füllung ${filled}`);
        assert.equal(looks.size, RUNS, 'jeder Seed sieht anders aus');
        // A hit affects about 150 units. No distance may be so frequent that you learn it by heart.
        for (const from of gaps) assert.ok(gaps.filter(gap => gap >= from && gap < from + 150).length <= 0.55 * RUNS, 'Abstände um ' + from);
        assert.ok(gaps.some(gap => gap < 520) && gaps.some(gap => gap > 820), 'nah und fern');
    });
}

test('jedes Land bietet seine Besonderheit', () => {
    const count = (id, test) => {
        let n = 0;
        for (let seed = 0; seed < 60; ++seed) if (test(generate(id, seed))) ++n;
        return n;
    };
    const has = material => g => g.columns.some(c => c.some(s => s[2] === material));
    const roofed = g => g.columns.filter(c => c.some((s, k) => k > 0 && s[0] - c[k - 1][1] > 14)).length > 14;
    for (const land of LANDS) assert.ok(count(land.id, roofed) >= 48, land.id + ': Überhänge oder Hohlräume');
    assert.equal(count('arktis', has(ICE)), 60);
    for (const id of ['stadt', 'fjord']) assert.equal(count(id, has(STEEL)), 60, id + ' hat eine Brücke');
    for (const id of ['stadt', 'huegel']) assert.equal(count(id, has(MASONRY)), 60, id + ' hat Gebäude');
    assert.equal(count('huegel', g => g.decor.some(d => d.kind === 'fluegel')), 60);
    assert.ok(count('alpen', g => Math.min(...g.columns.map(c => c[0][0])) < 200) >= 55);
});

test('gleicher Seed ergibt gleiche Bytes', () => {
    const sum = createHash('sha256');
    for (const land of LANDS) {
        for (let seed = 1; seed <= 5; ++seed) {
            const text = JSON.stringify(generate(land.id, seed));
            assert.equal(JSON.stringify(generate(land.id, seed)), text);
            sum.update(text);
        }
    }
    assert.equal(sum.digest('hex').length, 64);
    for (const seed of [0, -1, 4294967295, 1.5, NaN]) assert.ok(T.validColumns(generate('alpen', seed).columns), 'Seed ' + seed);
});

test('Laufzeit: Krater mit Nachrutschen und Erzeugung bleiben schnell', () => {
    const report = [];
    for (const land of LANDS) {
        // Everything three times, the fastest run counts, the limit grows with the load on the computer.
        let slow = 0;
        const times = new Array(300).fill(Infinity), builds = new Array(20).fill(Infinity);
        for (let pass = 0; pass < 3; ++pass) {
            const t = T.createTerrain(generate(land.id, 12).columns, land), r = random(3);
            t.settle();
            for (let n = 0; n < 300; ++n) {
                const x = r.range(40, W - 40), start = performance.now();
                t.carve(x, t.surfaceAt(x) + 8, r.range(20, 70));
                t.settle();
                times[n] = Math.min(times[n], performance.now() - start);
            }
            for (let n = 0; n < 20; ++n) {
                const from = performance.now();
                generate(land.id, n);
                builds[n] = Math.min(builds[n], performance.now() - from);
                slow += slowness() / 60;
            }
        }
        const made = builds.reduce((a, b) => a + b) / builds.length, mean = times.reduce((a, b) => a + b) / times.length;
        times.sort((a, b) => a - b);
        report.push(`${land.id}: Krater ${mean.toFixed(2)} ms, 99 % ${times[296].toFixed(2)} ms, Erzeugung ${made.toFixed(1)} ms, Last ${slow.toFixed(1)}`);
        assert.ok(mean < 4 * slow && made < 40 * slow, report[report.length - 1]);
    }
    console.log(report.join('\n'));
});
