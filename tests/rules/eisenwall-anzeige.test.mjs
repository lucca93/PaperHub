// IRON WALL: calculations of the display must match the rules.

import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, restoreMatch } from '../../modules/ch.paperhub.panzerschlacht/rules/match.mjs';
import { createTerrain } from '../../modules/ch.paperhub.panzerschlacht/rules/terrain.mjs';
import { LANDS } from '../../modules/ch.paperhub.panzerschlacht/rules/lands.mjs';
import { AMMO, SKILLS } from '../../modules/ch.paperhub.panzerschlacht/rules/arsenal.mjs';
import { COLORS, EMBLEMS } from '../../modules/ch.paperhub.panzerschlacht/rules/match.mjs';
import * as Geo from '../../modules/ch.paperhub.panzerschlacht/parts/FieldMath.mjs';
import * as Ui from '../../modules/ch.paperhub.panzerschlacht/parts/ui.mjs';
import { statesOf } from '../../modules/ch.paperhub.panzerschlacht/parts/campaign/gefecht.mjs';
import { effectText, shellById } from '../../modules/ch.paperhub.panzerschlacht/rules/campaign/shells.mjs';

/** Match with a few craters. */
function battered(land, seed) {
    const match = createMatch({ land, first: 0, wind: 0, show: 'still', tanks: ['luchs', 'luchs'] }, seed);
    for (const [ammo, power] of [['spreng', 40], ['gelaende', 45], ['standard', 55], ['mehrfach', 50]]) {
        if (match.view().phase !== 'zug') break;
        match.load(ammo);
        match.charge(land === 'mond' ? Math.round(power * 0.65) : power);
        assert.ok(match.fire(match.view().turn).ok);
    }
    return match;
}

test('der Boden der Anzeige ist der Boden der Regeln', () => {
    for (const land of LANDS) {
        const match = battered(land.id, 5), columns = match.terrain().columns, terrain = createTerrain(columns, land);
        for (let x = 1; x < 1080; x += 7) for (let y = 0; y <= 520; y += 6.5) {
            assert.equal(Geo.groundBelow(columns, x, y), terrain.groundBelow(x, y), `${land.id} ${x} ${y}`);
        }
    }
});

test('das Schattenbild steht dort, wo der Panzer nach der Fahrt steht', () => {
    let trips = 0;
    for (const land of LANDS) for (let seed = 1; seed <= 6; seed += 1) {
        const match = battered(land.id, seed);
        if (match.view().phase !== 'zug') continue;
        const saved = match.serialize(), reach = match.reachable(), view = match.view(), tank = view.tanks[view.active];
        for (const share of [0, 0.3, 0.6, 1]) {
            const x = Math.round(reach.from + share * (reach.to - reach.from));
            if (x === tank.x) continue;
            const copy = restoreMatch(saved), pose = Geo.poseAt(match.terrain().columns, tank, x);
            assert.ok(copy.drive(x).ok);
            const now = copy.view().tanks[view.active];
            if (now.x !== x) continue;      // slid after the drive
            trips += 1;
            assert.equal(now.y, pose.y, `${land.id} ${seed} ${x}`);
            assert.equal(now.tilt, pose.tilt, `${land.id} ${seed} ${x}`);
        }
    }
    assert.ok(trips > 60, trips + ' Fahrten');
});

test('frische Krater bleiben nach dem Laden erkennbar', () => {
    const match = battered('huegel', 3), fresh = createMatch({ land: 'huegel', first: 0, wind: 0, show: 'still', tanks: ['luchs', 'luchs'] }, 3);
    const origin = match.terrain().origin;
    assert.deepEqual(origin, fresh.terrain().origin);
    assert.notDeepEqual(origin.map(tops => tops[0]), match.terrain().columns.map(column => column[0][0]));
    assert.deepEqual(restoreMatch(match.serialize()).terrain().origin, origin);
    const raw = JSON.parse(match.serialize());
    for (const bad of [null, [], origin.slice(1), origin.map(() => []), origin.map(() => ['1'])]) {
        const data = JSON.stringify(Object.assign({}, raw.data, { origin: bad }));
        let h = 0x811c9dc5;
        for (let i = 0; i < data.length; i += 1) h = Math.imul(h ^ data.charCodeAt(i), 0x01000193);
        assert.equal(restoreMatch(`{"schema":1,"check":${h >>> 0},"data":${data}}`), null);
    }
});

test('die Bedienung kennt alles, was die Regeln anbieten', () => {
    assert.deepEqual(Ui.COLORS.map(entry => entry.id), COLORS.slice());
    assert.deepEqual(Ui.EMBLEMS.map(entry => entry.id), EMBLEMS.slice());
    assert.deepEqual(Ui.AMMO_ORDER, AMMO.map(entry => entry.id));
    for (const ammo of AMMO) assert.notEqual(Ui.shortAmmo(ammo.id), ammo.id);
    for (const land of LANDS) assert.ok(Ui.LAND_NAMES[land.id]);
    assert.equal(SKILLS.length, 5);
    for (let angle = 0; angle <= 180; angle += 1) {
        const up = Ui.raised(angle), down = Ui.lowered(angle, true);
        if (up >= 0) assert.equal(Ui.steepness(up), Ui.steepness(angle) + 1);
        if (down >= 0) assert.equal(Ui.steepness(down), Ui.steepness(angle) - 1);
    }
});

test('Wall: Bäume und Büsche davor verschwinden, der Wall bleibt sichtbar', () => {
    let built = 0;
    for (let seed = 1; seed <= 24; seed++) {
        const match = createMatch({ land: LANDS[seed % LANDS.length].id, skills: true }, seed);
        if (!match.useSkill('verstaerkung').ok) continue;
        built += 1;
        const columns = match.terrain().columns, wall = [];
        for (let i = 0; i < columns.length; i++) if (columns[i].some(section => section[2] === 6)) wall.push(2 * i + 1);
        assert.ok(wall.length > 0, 'Wall steht, Startwert ' + seed);
        for (const item of match.view().decor) {
            if (item.kind === 'fluegel') continue;
            for (const x of wall) assert.ok(Math.abs(item.x - x) > 20, item.kind + ' verdeckt den Wall, Startwert ' + seed);
        }
    }
    assert.ok(built >= 12, 'nur ' + built + ' Wälle gebaut');
});

test('Kampagne: eigener und fremder Rauch stehen beide da, Leuchtgeschosse mindern die Streuung', () => {
    const tank = more => Object.assign({ alive: true, danger: 0, burning: 0, stunned: false, lit: 0, veiled: false, smoked: false, shield: false, guard: false, aid: false }, more);
    const texts = more => statesOf({ hazard: null }, tank(more)).map(entry => entry.text);
    assert.deepEqual(texts({ veiled: true, smoked: true }), ['Im eigenen Rauch, schwer zu treffen', 'Im Rauch, sieht schlecht']);
    assert.deepEqual(texts({ smoked: true }), ['Im Rauch, sieht schlecht']);
    const effect = shellById('leucht').effect;
    assert.ok(effect.spread < 1);
    assert.ok(effectText(effect).includes('Streuung \u2212' + Math.round((1 - effect.spread) * 100) + ' %'), effectText(effect));
});
