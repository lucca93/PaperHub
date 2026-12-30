// IRON WALL campaign: computer opponents. Decisions on a level field, plus whole battles.

import test from 'node:test';
import assert from 'node:assert/strict';
import { createBattle, restoreBattle } from '../../modules/ch.paperhub.panzerschlacht/rules/campaign/battle.mjs';
import { MOST_STEPS, LEVELS, STYLES, orderFor, createBrain, plainMoves, playTurn } from '../../modules/ch.paperhub.panzerschlacht/rules/campaign/ai.mjs';
import { MISSIONS, buildSetup } from '../../modules/ch.paperhub.panzerschlacht/rules/campaign/missions.mjs';
import { startLoadout } from '../../modules/ch.paperhub.panzerschlacht/rules/campaign/fleet.mjs';
import { vehicleById } from '../../modules/ch.paperhub.panzerschlacht/rules/campaign/vehicles.mjs';
import { shellById } from '../../modules/ch.paperhub.panzerschlacht/rules/campaign/shells.mjs';
import { LANDS, landById } from '../../modules/ch.paperhub.panzerschlacht/rules/lands.mjs';
import { createTerrain } from '../../modules/ch.paperhub.panzerschlacht/rules/terrain.mjs';
import { makeWorld, shoot } from '../../modules/ch.paperhub.panzerschlacht/rules/ballistics.mjs';
import { duel, brainOf, playOut } from '../../tools/eisenwall-ki.mjs';

const ACTS = ['drive', 'useAbility', 'load', 'aim', 'charge', 'fire', 'endTurn'];
const GROUND = 380;
const brain = createBrain();

function think(order, tasks = 5) {
    brain.begin(order);
    let answer = brain.step(tasks);
    while (!answer.done) {
        assert.deepEqual(answer.moves, []);
        answer = brain.step(tasks);
    }
    return answer.moves;
}

const valueOf = (moves, act) => moves.filter(move => move.act === act).map(move => move.value)[0];
const refusedBy = move => (move.act === 'useAbility' || move.act === 'load' ? move.value : move.act);

const base = duel(1, brainOf('veteran', 'offensiv'));
base.endTurn(base.view().turn);
const template = orderFor(base.view(), base.terrain(), [], null);

function unit(id, side, x, more) {
    return Object.assign(JSON.parse(JSON.stringify(template.units[side])), {
        id, side, own: side === 0, armed: true, x, y: GROUND, tilt: 0, danger: 0, moved: 0, past: [], skills: [], weapon: null, burning: 0, stunned: 0,
        smoked: false, veiled: false, lit: 0, shield: false, guard: false, aid: false, stock: { standard: -1 }, ammo: 'standard', hp: 100, maxHp: 100, ap: 3, reachLeft: 0, shot: true
    }, more);
}

/** Level field: unit 1 at 800 is to move, the player stands at 300. A position that does not drive unless stated. */
function field(turn, mind, more, me, foe) {
    const units = [unit(0, 0, 300, foe), unit(1, 1, 800, me)];
    return Object.assign(JSON.parse(JSON.stringify(template)), {
        me: 1, turn, round: 1 + (turn >> 1), roundsLeft: 20, land: LANDS[0].id, weather: 'klar', gravity: 1, wind: 0, hazard: null, goal: 'vernichten', targets: [], clouds: [],
        units, refused: [], brain: Object.assign(brainOf('veteran', 'stationaer'), mind), columns: Array.from({ length: 540 }, () => [[GROUND, 500, 1], [500, 520, 7]])
    }, more);
}

const many = (count, make) => Array.from({ length: count }, (unused, k) => think(make(2 * k + 2)));
const share = (list, check) => list.filter(check).length / list.length;

function startMission(id, seed) {
    const missions = {};
    for (const entry of MISSIONS) missions[entry.id] = { tries: 1, wins: 1, stars: 3, extras: [true, true, true] };
    const profile = {
        name: 'Probe', emblem: 'baer', seed: 7919 * seed, difficulty: 'soldat', ng: 0, xp: 0, perks: [], active: 1, shells: {}, missions, settled: 0, cup: null,
        vehicles: [{ uid: 1, type: 'keiler', name: 'Keiler', hp: 1, loadout: startLoadout(vehicleById('keiler')), paint: 'oliv', camo: 'keine', tint: 'blau', shells: {} }]
    };
    const made = buildSetup(profile, id, {});
    assert.ok(made.ok, id + ': ' + made.reason);
    return createBattle(made.setup, seed);
}

test('der Auftrag ist reines JSON und verrät keinen Zufall', () => {
    const order = orderFor(base.view(), base.terrain(), [], null);
    assert.deepEqual(JSON.parse(JSON.stringify(order)), order);
    assert.doesNotMatch(JSON.stringify(order), /"\w*(?:seed|jitter)\w*"/i);
    assert.deepEqual(think(JSON.parse(JSON.stringify(order))), think(order));
});

test('Grösse der Abschnitte ändert nichts an der Antwort', () => {
    for (let turn = 2; turn < 22; turn += 2) {
        for (const level of Object.keys(LEVELS)) assert.deepEqual(think(field(turn, { level }), 1), think(field(turn, { level }), 1000));
    }
    assert.deepEqual(brain.step(5), { done: true, moves: [] }, 'ohne Auftrag');
});

test('alle Missionen: nur erlaubte Aktionen, jeder Zug endet, Laden mitten im Zug ändert nichts', () => {
    const own = brainOf('veteran', 'mobil');
    let refusals = 0, orders = 0;
    for (const mission of MISSIONS.filter(entry => entry.stages === null)) {
        let battle = startMission(mission.id, 5);
        for (let t = 0; t < 10 && battle.view().phase === 'zug'; t += 1) {
            const turn = battle.view().turn, refused = [];
            let steps = 0;
            while (battle.view().phase === 'zug' && battle.view().turn === turn) {
                steps += 1;
                assert.ok(steps <= MOST_STEPS, mission.id + ': Zug endet nicht');
                const mind = battle.view().tanks[battle.view().active].own ? own : null;
                const moves = think(orderFor(battle.view(), battle.terrain(), refused, mind));
                assert.ok(moves.length > 0 && moves.every(move => ACTS.includes(move.act)), mission.id);
                if (t % 4 === 1) {
                    battle = restoreBattle(battle.serialize());
                    assert.deepEqual(think(orderFor(battle.view(), battle.terrain(), refused, mind)), moves, mission.id + ': nach dem Laden');
                }
                orders += 1;
                for (const move of moves) {
                    if (battle[move.act](move.value).ok) continue;
                    refusals += 1;
                    refused.push(refusedBy(move));
                    break;
                }
            }
        }
    }
    assert.ok(orders > 500);
    assert.ok(refusals <= orders / 100, refusals + ' Ablehnungen bei ' + orders);
});

test('blosses Warten gewinnt keine Mission, in der man durchhalten muss', () => {
    const idle = battle => battle.endTurn(battle.view().turn);
    for (const entry of MISSIONS) {
        if (entry.goal.rounds === undefined) continue;
        for (const seed of [11, 12, 13]) {
            const end = playOut(startMission(entry.id, seed), idle);
            // It would only count as won if all enemies fell without any action.
            assert.ok(!end.result.won || end.tanks.every(tank => tank.side === 0 || tank.brain === null || !tank.alive), entry.id + ' ' + seed);
        }
    }
});

test('abgelehnte Aktionen kommen nicht wieder', () => {
    const wounded = { hp: 30, skills: [{ kind: 'reparatur', ap: 1, left: 2 }] };
    assert.equal(think(field(2, {}, {}, wounded))[0].value, 'reparatur');
    for (let turn = 2; turn < 30; turn += 2) {
        assert.ok(!think(field(turn, {}, { refused: ['reparatur'] }, wounded)).some(move => move.value === 'reparatur'));
        assert.equal(valueOf(think(field(turn, {}, { refused: ['fire'] })), 'fire'), undefined);
        assert.notEqual(think(field(turn, { style: 'mobil' }, { refused: ['fire', 'drive'] }))[0].act, 'drive');
        assert.notEqual(valueOf(think(field(turn, {}, { refused: ['spreng'] }, { stock: { standard: -1, spreng: 9 } })), 'load'), 'spreng');
    }
});

test('Einschiessen: Fehlschüsse helfen, Bewegung und Wind werfen zurück', () => {
    const past = [1, 2, 3].map(n => ({ turn: n * 2, x: 800, wind: 0, angle: 130, power: 60, ammo: 'standard', hitX: 340, hitY: GROUND, hurt: 0 }));
    const scatter = (level, me, foe, more) => {
        const powers = many(60, turn => field(turn + 10, { level, style: 'stationaer' }, more, me, foe)).map(moves => {
            const angle = valueOf(moves, 'aim'), s = Math.sin(2 * angle * Math.PI / 180);
            return valueOf(moves, 'charge') * Math.sqrt(Math.abs(s));
        });
        const mean = powers.reduce((a, b) => a + b, 0) / powers.length;
        return Math.sqrt(powers.reduce((a, b) => a + (b - mean) * (b - mean), 0) / powers.length) / mean;
    };
    for (const level of ['fortgeschritten', 'veteran', 'elite']) {
        const fresh = scatter(level), learned = scatter(level, { past });
        assert.ok(learned < 0.85 * fresh, level + ': ' + fresh.toFixed(3) + ' auf ' + learned.toFixed(3));
        assert.ok(scatter(level, { past }, { moved: 9 }) > 1.05 * learned, level + ': Ziel gefahren');
    }
    const spread = Object.keys(LEVELS).map(level => scatter(level));
    for (let i = 1; i < spread.length; i += 1) assert.ok(spread[i] < spread[i - 1], 'Stufen: ' + spread.map(n => n.toFixed(3)).join(' '));
});

test('schützt Verbündete', () => {
    for (const level of ['fortgeschritten', 'veteran', 'elite']) {
        let hits = 0, shots = 0;
        for (let turn = 2; turn < 62; turn += 2) {
            const order = field(turn, { level });
            order.units.push(unit(2, 1, 440, {}), unit(3, 1, 640, {}));
            const moves = think(order);
            if (valueOf(moves, 'fire') === undefined) continue;
            shots += 1;
            const world = makeWorld(createTerrain(order.columns, landById(order.land)), order.units, 1, 0);
            const burst = shoot(world, 1, shellById(valueOf(moves, 'load')), valueOf(moves, 'aim'), valueOf(moves, 'charge')).bursts[0];
            if (burst.hit > 1) hits += 1;
        }
        assert.ok(shots >= 20, level + ': ' + shots + ' Schüsse');
        assert.ok(hits <= shots / 20, level + ': ' + hits + ' von ' + shots);
    }
});

test('verlässt die Lava und fährt nicht hinein', () => {
    const shore = Array.from({ length: 540 }, (unused, i) => [[i < 380 ? 420 : i > 420 ? GROUND : 420 - (i - 380), 500, 1], [500, 520, 7]]);
    const hazard = { level: 400, damage: 12 };
    for (const level of ['fortgeschritten', 'veteran', 'elite']) {
        const out = many(20, turn => field(turn, { level, style: 'offensiv' }, { columns: shore, hazard }, { x: 740, y: 420, danger: 12 }, { y: 420, danger: 12 }));
        assert.ok(share(out, moves => moves[0].act === 'drive' && moves[0].value > 770) > 0.8, level);
        const stay = many(40, turn => field(turn, { level, style: 'mobil' }, { columns: shore, hazard }, { x: 860, shot: false }, { y: 420, danger: 12 }));
        assert.ok(stay.every(moves => moves[0].act !== 'drive' || moves[0].value > 790), level + ' bleibt draussen');
    }
});

test('wählt die Zielperson: Bauwerk in der Verteidigung, sonst den Panzer', () => {
    const withBase = (turn, goal, targets) => {
        const order = field(turn, { style: 'artillerie' }, { goal, targets }, { x: 560 });
        order.units.push(unit(2, 0, 960, { own: false, armed: false, kind: 'bau', hp: 25, box: { half: 26, height: 40, gun: null } }));
        return order;
    };
    assert.ok(share(many(20, turn => withBase(turn, 'verteidigen', [2])), moves => valueOf(moves, 'aim') < 90) > 0.8);
    assert.ok(share(many(20, turn => withBase(turn, 'vernichten', [])), moves => valueOf(moves, 'aim') > 90) > 0.8);
    // Two tanks: the one that is about to fall counts for more
    const two = turn => {
        const order = field(turn, { level: 'elite' }, {}, { x: 560 }, { x: 260 });
        order.units.push(unit(2, 0, 860, { own: false, hp: 14 }));
        order.units[0].own = false;
        return order;
    };
    assert.ok(share(many(20, two), moves => valueOf(moves, 'aim') < 90) > 0.8);
});

test('Geschosse: knappe Vorräte, Brand, EMP und die Eigenheiten dazu', () => {
    const stock = { standard: -1, spreng: 2 };
    const use = (traits, more, stockNow, id) => share(many(40, turn => field(turn, Object.assign({ traits }, more), {}, { stock: stockNow })), moves => valueOf(moves, 'load') === id);
    const thrifty = use(['sparsam'], {}, stock, 'spreng'), lavish = use(['verschwender'], {}, stock, 'spreng');
    assert.ok(lavish > thrifty + 0.3, 'sparsam ' + thrifty + ', verschwender ' + lavish);
    assert.ok(use(['brandstifter'], {}, { standard: -1, brand: 9 }, 'brand') > 0.7);
    assert.ok(use(['stoerer'], {}, { standard: -1, emp: 9 }, 'emp') >= use([], {}, { standard: -1, emp: 9 }, 'emp'));
    const stunned = many(20, turn => field(turn, {}, {}, { stock: { standard: -1, emp: 9 } }, { stunned: 1 }));
    assert.ok(share(stunned, moves => valueOf(moves, 'load') === 'emp') < 0.2, 'kein EMP auf ein gestörtes Ziel');
    // Empty means empty
    for (const level of Object.keys(LEVELS)) {
        for (const moves of many(10, turn => field(turn, { level }, {}, { stock: { standard: 0, spreng: 1, rauch: 0 } }))) assert.ok(['spreng', undefined].includes(valueOf(moves, 'load')), level);
        for (const moves of many(5, turn => field(turn, { level }, {}, { stock: { standard: 0 } }))) assert.equal(valueOf(moves, 'fire'), undefined, level);
    }
});

test('jede Fähigkeit kommt in ihrer Lage zum Einsatz', () => {
    const hitMe = [{ turn: 1, x: 300, wind: 0, angle: 50, power: 60, ammo: 'standard', hitX: 805, hitY: GROUND, hurt: 20 }];
    const cases = {
        reparatur: [{ hp: 35 }], schild: [{ shot: false, hp: 40, ap: 1 }, { past: hitMe }], abfangen: [{ shot: false, ap: 1 }, { past: hitMe }],
        nebel: [{ shot: false, hp: 40, ap: 1 }, { past: hitMe }], verstaerkung: [{ shot: false, hp: 40, ap: 1 }, { past: hitMe }], zielhilfe: [{ spread: 2.6 }], drohne: [{ spread: 2.6 }],
        loeschen: [{ burning: 3 }], nachladen: [{ shot: false, ap: 1 }], treibstoff: [{ shot: false, ap: 1, fuel: 10 }],
        verlegung: [{ shot: false, ap: 2, hp: 30 }, { past: hitMe }], ueberladen: [{}]
    };
    for (const kind of Object.keys(cases)) {
        const [me, foe] = cases[kind];
        const list = many(12, turn => field(turn + 2, { style: kind === 'verlegung' ? 'mobil' : 'defensiv' }, {}, Object.assign({ skills: [{ kind, ap: 1, left: 1 }] }, me), foe));
        assert.ok(share(list, moves => moves[0].act === 'useAbility' && moves[0].value === kind) > 0.5, kind);
    }
    // And not without reason
    for (const kind of ['reparatur', 'loeschen', 'treibstoff']) {
        assert.ok(many(12, turn => field(turn, {}, {}, { skills: [{ kind, ap: 1, left: 1 }] })).every(moves => moves[0].act !== 'useAbility'), kind);
    }
});

test('die Stile unterscheiden sich', () => {
    const drives = style => many(30, turn => field(turn, { style }, {}, { shot: false, ap: 1 }, { past: [{ turn: 1, x: 300, wind: 0, angle: 50, power: 60, ammo: 'standard', hitX: 805, hitY: GROUND, hurt: 20 }] }))
        .filter(moves => moves[0].act === 'drive').map(moves => moves[0].value - 800);
    assert.equal(drives('stationaer').length, 0);
    assert.ok(drives('mobil').length >= 25);
    const steep = style => many(20, turn => field(turn, { style }, {}, { x: 620 })).filter(moves => Math.abs(valueOf(moves, 'aim') - 90) < 35).length;
    assert.ok(many(20, turn => field(turn, { style: 'offensiv' }, {}, { x: 620 })).every(moves => valueOf(moves, 'fire') > 0));
    assert.ok(steep('artillerie') > steep('offensiv'));
    const toFoe = style => many(20, turn => field(turn, { style }, {}, { shot: false, ap: 1, x: 900 }, { x: 200 })).filter(moves => moves[0].act === 'drive' && moves[0].value < 900).length;
    assert.ok(toFoe('offensiv') >= 15, 'offensiv rückt vor: ' + toFoe('offensiv'));
    assert.ok(toFoe('artillerie') < toFoe('offensiv'));
    assert.equal(Object.keys(STYLES).length, 5);
});

test('Trefferquoten und Abstand der Stufen', () => {
    const count = level => {
        let shots = 0, hits = 0;
        for (let seed = 700; seed < 708; seed += 1) {
            playOut(duel(seed, brainOf(level, 'offensiv')), brainOf(level, 'defensiv'), (view, reports) => {
                for (const report of reports) {
                    if (report.kind !== 'schuss' || ['neben', 'rauch', 'leucht'].includes(report.ammo)) continue;
                    shots += 1;
                    if (report.damage.some(hit => hit.player !== report.by)) hits += 1;
                }
            });
        }
        return hits / shots;
    };
    const low = count('anfaenger'), high = count('elite');
    assert.ok(low < 0.33, 'Anfänger ' + low);
    assert.ok(high > 0.4 && high < 0.85, 'Elite ' + high);

    let won = 0;
    for (let g = 0; g < 16; g += 1) {
        const good = brainOf('veteran', 'offensiv'), weak = brainOf('anfaenger', 'offensiv'), left = g % 2 === 0;
        if (playOut(duel(800 + (g >> 1), left ? weak : good), left ? good : weak).result.won === left) won += 1;
    }
    assert.ok(won >= 12, 'Veteran gegen Anfänger: ' + won + ' von 16');
});

test('playTurn endet, auch wenn das Gefecht alles ablehnt', () => {
    const battle = duel(3, brainOf('elite', 'offensiv')), turn = battle.view().turn;
    const stubborn = Object.assign({}, battle);
    for (const act of ['drive', 'useAbility', 'load', 'fire']) stubborn[act] = () => ({ ok: false, reason: 'wert', message: '' });
    playTurn(stubborn, brain, brainOf('elite', 'mobil'));
    assert.notEqual(battle.view().turn, turn);
});

test('Ersatzzug: ein brauchbarer Schuss, nach einer Ablehnung das Zugende', () => {
    for (let seed = 0; seed < 12; seed += 1) {
        const battle = duel(seed, brainOf('veteran', 'offensiv')), order = orderFor(battle.view(), battle.terrain(), [], brainOf('veteran', 'offensiv'));
        for (const move of plainMoves(order)) assert.ok(battle[move.act](move.value).ok, move.act);
        assert.deepEqual(plainMoves(Object.assign({}, order, { refused: ['fire'] })), [{ act: 'endTurn', value: order.turn }]);
    }
});

test('Rechen-Thread: Abschnitte, alte Anfragen, Ersatzzug bei einem Fehler', async () => {
    const sent = [];
    globalThis.WorkerScript = { sendMessage: message => sent.push(message) };
    await import('../../modules/ch.paperhub.panzerschlacht/rules/campaign/aiworker.mjs');
    const post = message => {
        sent.length = 0;
        globalThis.WorkerScript.onMessage(message);
        return sent[0];
    };
    const order = field(4, { level: 'elite' });
    let answer = post({ id: 1, order }), rounds = 1;
    while (!answer.done) {
        assert.deepEqual(answer, { id: 1, done: false, moves: [], failed: '' });
        answer = post({ id: 1 });
        rounds += 1;
    }
    assert.ok(rounds > 5);
    assert.deepEqual(answer.moves, think(order));
    post({ id: 2, order });
    assert.equal(post({ id: 1 }), undefined, 'alte Anfrage');
    assert.equal(post({ id: 2 }).id, 2);
    const broken = post({ id: 3, order: Object.assign({}, order, { columns: null }) });
    assert.ok(broken.done && broken.failed !== '');
    assert.deepEqual(broken.moves, plainMoves(order));
    delete globalThis.WorkerScript;
});
