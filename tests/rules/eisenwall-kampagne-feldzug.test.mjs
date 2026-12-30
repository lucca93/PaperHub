// IRON WALL campaign: missions, opponents, progress, economy and profile against the real files.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const DIR = new URL('../../modules/ch.paperhub.panzerschlacht/rules/campaign/', import.meta.url);
const load = name => import(new URL(name, DIR));
const { SHELLS, shellById, accepts } = await load('shells.mjs');
const { VEHICLES, vehicleById } = await load('vehicles.mjs');
const { COMPONENTS, componentById } = await load('components.mjs');
const { PAINTS, CAMOS, paintById, camoById } = await load('paints.mjs');
const { weatherById, windRange } = await load('weather.mjs');
const { buildingById } = await load('buildings.mjs');
const { statsOf, fits, fitsShells, startLoadout, ratingOf } = await load('fleet.mjs');
const { checkSetup, createBattle, EXTRA_KINDS } = await load('battle.mjs');
const { RANKS, BRANCHES, PERKS, STAT_KEYS, TRADE_KEYS, perkById, perkEffects, perkCost, perkBlock, validPerks, rankOf } = await load('perks.mjs');
const { LEVELS, STYLES, TRAITS, FOES, BOSSES, foeById, loadoutOf, refit, buildStats } = await load('foes.mjs');
const M = await load('missions.mjs');
const { settle, owns, itemName, PAY } = await load('rewards.mjs');
const Shop = await load('shop.mjs');
const Awards = await load('awards.mjs');
const P = await load('profile.mjs');
const { landById } = await import(new URL('../lands.mjs', DIR));
const { MISSIONS, REGIONS, COUNTED, missionById, stateOf, buildSetup } = M;

const MODES = ['rekrut', 'soldat', 'veteran'];
const STORY = MISSIONS.filter(entry => !entry.repeat);
const MAIN = STORY.filter(entry => !entry.side);
const cups = MISSIONS.filter(entry => entry.stages !== null);

function fresh(more) {
    return Object.assign(P.createProfile({ name: 'Anna', emblem: 'wolf', tank: 'keiler', difficulty: 'soldat' }, 4711), more || {});
}

function record(wins = 1) {
    return { tries: wins, wins, stars: 3, extras: [true, true, true], best: { turns: 5, hits: 60, taken: 10 } };
}

/** Profile in which everything has been won. */
function finished(more) {
    const p = fresh(more);
    for (const entry of MISSIONS) p.missions[entry.id] = record();
    return p;
}

function freeze(value) {
    if (typeof value === 'object' && value !== null) {
        Object.values(value).forEach(freeze);
        Object.freeze(value);
    }
    return value;
}

function ok(result) {
    assert.ok(result.ok, result.reason + ': ' + result.message);
    return result.profile;
}

function refused(result, reason) {
    assert.equal(result.ok, false);
    assert.equal(result.reason, reason, result.message);
    assert.ok(result.message.length > 5);
}

function tallyFor(setup, won, more) {
    const own = setup.units[0];
    return Object.assign({
        turns: 6, rounds: 6, shots: 6, hits: 4, damage: won ? 200 : 50, taken: 20,
        kills: won ? setup.units.filter(unit => unit.side === 1).map(unit => unit.foe) : [], shellsUsed: { standard: 6 }, weaponShots: 0, fuelUsed: 0,
        driven: 90, direct: 2, best: 38, group: 1, falls: 0, abilities: 0, friendly: 0, hpLeft: Math.max(0, own.hp - 20), hpMax: own.stats.hp,
        baseHp: 0, baseMax: 0, fighters: 1, extras: [false, false, false]
    }, more || {});
}

/** Plays a mission with an invented outcome and books it. */
function play(p, id, won, more, choice) {
    const built = buildSetup(p, id, choice || null);
    assert.ok(built.ok, id + ': ' + built.reason);
    return P.act(p, { type: 'abrechnen', setup: built.setup, tally: tallyFor(built.setup, won, more), won });
}

function scenes(entry) {
    return entry.stages || entry.cycle || [entry];
}

// ---------------------------------------------------------------------------
// Skills and ranks
// ---------------------------------------------------------------------------

test('Ränge und Fertigkeitenbaum sind vollständig und erlernbar', () => {
    assert.equal(RANKS.length, 20);
    RANKS.forEach((rank, n) => assert.ok(n === 0 || rank.xp > RANKS[n - 1].xp));
    assert.equal(rankOf(0), 1);
    assert.equal(rankOf(RANKS[19].xp - 1), 19);
    assert.equal(rankOf(1e9), 20);
    assert.equal(BRANCHES.length, 6);
    assert.equal(new Set(PERKS.map(perk => perk.id)).size, PERKS.length);
    for (const branch of BRANCHES) {
        const own = PERKS.filter(perk => perk.branch === branch.id);
        assert.ok(own.length >= 6, branch.id);
        const pairs = own.filter(perk => perk.excludes.length > 0);
        assert.equal(pairs.length, 2, branch.id);
        assert.deepEqual(pairs[0].excludes, [pairs[1].id]);
        assert.deepEqual(pairs[1].excludes, [pairs[0].id]);
        assert.equal(new Set(own.map(perk => perk.at.join())).size, own.length);
    }
    for (const perk of PERKS) {
        for (const id of perk.needs.concat(perk.excludes)) assert.equal(perkById(id).branch, perk.branch);
        for (const key of Object.keys(perk.effects)) assert.ok(STAT_KEYS.includes(key) || TRADE_KEYS.includes(key), key);
        assert.ok(Object.keys(perk.effects).length > 0 || perk.ability !== null, perk.id);
        // Each one is reachable by some path with the maximum number of points.
        let reach = [];
        const learn = id => {
            const entry = perkById(id);
            if (entry.needs.length > 0) learn(entry.needs[0]);
            if (!reach.includes(id)) reach = reach.concat([id]);
        };
        learn(perk.id);
        assert.ok(validPerks(reach) && perkCost(reach) <= 20, perk.id);
    }
    assert.equal(validPerks(['meisterschuss']), false);
    assert.equal(validPerks(['ruhige-hand', 'weitblick', 'fester-stand', 'feinarbeit', 'doppelte-ladung']), false);
    assert.notEqual(perkBlock([], 'ruhige-hand', 0), '');
    assert.ok(perkCost(PERKS.map(perk => perk.id)) > 25, 'Nicht alles ist lernbar');
});

// ---------------------------------------------------------------------------
// Opponents
// ---------------------------------------------------------------------------

test('Gegner fahren gültige Fahrzeuge mit gültiger Ausstattung, auch aufgerüstet', () => {
    assert.ok(FOES.length >= 30);
    assert.equal(BOSSES.length, 7);
    const all = FOES.concat(BOSSES);
    assert.equal(new Set(all.map(foe => foe.id)).size, all.length);
    assert.equal(new Set(all.map(foe => foe.name)).size, all.length, 'Namen eindeutig');
    for (const foe of FOES) {
        const vehicle = vehicleById(foe.vehicle);
        assert.ok(vehicle, foe.id);
        for (let steps = 0; steps <= 8; steps += 1) {
            const loadout = steps === 0 ? loadoutOf(foe) : refit(vehicle, loadoutOf(foe), steps, foe.shells);
            const stats = statsOf(vehicle, loadout, foe.perks, foe.shells);
            assert.deepEqual(fits(vehicle, loadout, foe.perks), [], foe.id + ' +' + steps);
            assert.deepEqual(fitsShells(stats, foe.shells), [], foe.id + ' +' + steps);
        }
        const plain = ratingOf(statsOf(vehicle, loadoutOf(foe), null, null));
        assert.ok(ratingOf(statsOf(vehicle, refit(vehicle, loadoutOf(foe), 6, foe.shells), null, null)) >= plain, foe.id);
        assert.ok(validPerks(foe.perks) || foe.perks.every(id => perkById(id)), foe.id);
    }
    for (const foe of all) {
        assert.ok(LEVELS.some(level => level.id === foe.level) && STYLES.some(style => style.id === foe.style), foe.id);
        assert.ok(foe.traits.every(id => TRAITS.some(trait => trait.id === id)), foe.id);
        assert.ok(paintById(foe.paint) && camoById(foe.camo), foe.id);
        assert.ok(foe.note.length > 10, foe.id);
        assert.ok(Object.keys(foe.shells).every(id => shellById(id)), foe.id);
        assert.ok(MISSIONS.some(entry => scenes(entry).some(scene => scene.foes.some(slot => slot.id === foe.id))), foe.id + ' kommt nie vor');
    }
    for (const boss of BOSSES) assert.ok(boss.weakness.length > 10 && boss.boss.rules.length > 0, boss.id);
    for (const kind of ['basis', 'bunker', 'depot', 'funkmast', 'generator', 'geschuetzturm']) {
        assert.ok(buildStats(kind, 10).hp > buildStats(kind, 1).hp);
    }
});

// ---------------------------------------------------------------------------
// Missions: data
// ---------------------------------------------------------------------------

test('Umfang des Feldzugs', () => {
    assert.ok(COUNTED.length >= 48);
    assert.equal(REGIONS.length, 8);
    const counted = MISSIONS.filter(entry => COUNTED.includes(entry.id));
    assert.equal(counted.filter(entry => entry.boss).length, 7);
    assert.equal(counted.filter(entry => entry.hidden !== null).length, 3);
    assert.ok(counted.filter(entry => entry.side && entry.hidden === null).length >= 12);
    assert.ok(counted.filter(entry => !entry.side).length >= 28);
    assert.equal(cups.length, 3);
    assert.ok(cups.every(entry => entry.stages.length >= 3));
    assert.ok(MISSIONS.filter(entry => entry.repeat).length >= 5);
    assert.equal(new Set(MISSIONS.map(entry => entry.type)).size, 10);
    assert.deepEqual(MISSIONS.map(entry => entry.number), MISSIONS.map((entry, n) => n + 1));
    // Real forks: missions where one of several routes is enough.
    assert.ok(MAIN.filter(entry => entry.needs.length > 1).length >= 3);
});

test('Alle Verweise der Missionen stimmen', () => {
    assert.equal(new Set(MISSIONS.map(entry => entry.id)).size, MISSIONS.length);
    assert.equal(new Set(MISSIONS.map(entry => entry.name)).size, MISSIONS.length);
    const given = [];
    for (const entry of MISSIONS) {
        const where = entry.id;
        assert.ok(M.regionById(entry.region), where);
        assert.ok(entry.tier >= 1 && entry.tier <= 10 && entry.threat >= 1 && entry.threat <= 5, where);
        for (const group of entry.needs) for (const id of group) assert.ok(missionById(id), where + ' braucht ' + id);
        for (const id of Object.keys(entry.via)) assert.ok(entry.needs.some(group => group.includes(id)), where);
        assert.equal(entry.extras.length, 3, where);
        assert.equal(new Set(entry.extras.map(extra => extra.kind)).size, 3, where);
        for (const extra of entry.extras) assert.ok(EXTRA_KINDS.includes(extra.kind) && extra.text.endsWith('.'), where);
        for (const scene of scenes(entry)) {
            assert.ok(landById(scene.land || entry.land) && weatherById(scene.weather || entry.weather), where);
            assert.ok(scene.foes.length > 0 && scene.foes.every(slot => foeById(slot.id)), where);
            for (const bau of scene.builds || []) assert.ok(buildingById(bau.kind), where);
            const loan = scene.vehicle || entry.rules.vehicle;
            if (loan) {
                const type = vehicleById(loan.type), loadout = Object.assign(startLoadout(type), loan.fit);
                assert.deepEqual(fits(type, loadout, []), [], where);
                assert.deepEqual(fitsShells(statsOf(type, loadout, [], null), loan.shells), [], where);
            }
            const fighters = scene.foes.length + (scene.builds || []).filter(bau => bau.side === 1 && bau.kind === 'geschuetzturm').length;
            for (const extra of entry.extras) {
                if (extra.kind === 'gegner') assert.ok(extra.value <= fighters, where);
                if (extra.kind === 'gruppe') assert.ok(extra.value <= scene.foes.filter(slot => slot.wave === 0).length, where);
                if (extra.kind === 'zuege') assert.ok(extra.value < (scene.turnLimit || entry.turnLimit), where);
            }
        }
        assert.ok(entry.rewards.money > 0 && entry.rewards.xp > 0, where);
        for (const reward of entry.rewards.items) {
            const find = { part: componentById, vehicle: vehicleById, shell: shellById, paint: paintById, camo: camoById, offer: id => vehicleById(id) || componentById(id) }[reward.kind];
            assert.ok(find && find(reward.id), where + ' gibt ' + reward.id);
            assert.ok(itemName(reward.kind, reward.id).length > 0);
            given.push(reward.kind + ' ' + reward.id);
        }
        if (entry.hidden !== null) {
            const when = entry.hidden.when;
            if (when.kind === 'zusatz') assert.ok(when.extra >= 0 && when.extra < 3 && missionById(when.mission), where);
            if (when.kind === 'siege') assert.ok(when.missions.every(id => missionById(id)), where);
            if (when.kind === 'sterne') assert.ok(when.count <= 3 * COUNTED.filter(id => id !== where && missionById(id).region === when.region).length, where);
        }
    }
    // Whatever is only available as loot must also exist somewhere.
    for (const [kind, list] of [['part', COMPONENTS], ['vehicle', VEHICLES], ['paint', PAINTS], ['camo', CAMOS]]) {
        for (const entry of list) if (entry.source === 'beute') assert.ok(given.includes(kind + ' ' + entry.id), kind + ' ' + entry.id + ' ist nirgends zu holen');
    }
});

test('Keine zwei aufeinanderfolgenden Missionen haben dieselbe Art', () => {
    // The three tournaments are listed one after another but are played in different regions.
    COUNTED.forEach((id, n) => assert.ok(n === 0 || missionById(COUNTED[n - 1]).type !== missionById(id).type, id));
    for (const entry of STORY) {
        for (const id of entry.needs.reduce((all, group) => all.concat(group), [])) assert.notEqual(missionById(id).type, entry.type, id + ' vor ' + entry.id);
    }
});

test('Missionspunkte liegen in ihrer Region und weit genug auseinander', () => {
    for (const entry of MISSIONS) {
        const [x, y] = entry.at, [left, top, width, height] = M.regionById(entry.region).box;
        assert.ok(x >= left && x <= left + width && y >= top && y <= top + height, entry.id + ' liegt ausserhalb ' + x + ',' + y);
        assert.ok(x >= 60 && x <= 1500 && y >= 60 && y <= 1340, entry.id + ' liegt am Rand');
        for (const other of MISSIONS) {
            if (other.number <= entry.number) continue;
            const gap = Math.hypot(x - other.at[0], y - other.at[1]);
            assert.ok(gap >= 104, entry.id + ' und ' + other.id + ': ' + gap.toFixed(0));
        }
    }
    for (const road of M.routes()) {
        assert.deepEqual(road.points[0], missionById(road.from).at);
        assert.deepEqual(road.points[road.points.length - 1], missionById(road.to).at);
    }
});

test('Texte sind kurz, vollständig und in Schweizer Schreibweise', () => {
    const check = (text, where) => {
        assert.equal(typeof text, 'string', where);
        assert.ok(text.trim() === text && text.length > 0, where);
        assert.ok(!/[ß!–—]|undefined|NaN|\.\./.test(text), where + ': ' + text);
    };
    for (const entry of MISSIONS) {
        assert.ok(entry.lines.length >= 1 && entry.lines.length <= 3, entry.id);
        for (const line of entry.lines) assert.ok(line.length <= 110 && line.endsWith('.'), entry.id + ': ' + line);
        for (const text of entry.lines.concat([entry.name, entry.brief], entry.extras.map(extra => extra.text), entry.hidden === null ? [] : [entry.hidden.hint])) check(text, entry.id);
    }
    for (const foe of FOES.concat(BOSSES)) for (const text of [foe.name, foe.title, foe.note]) check(text, foe.id);
    for (const perk of PERKS) for (const text of [perk.name, perk.note]) check(text, perk.id);
    for (const award of Awards.AWARDS) for (const text of [award.name, award.note]) check(text, award.id);
    for (const region of REGIONS) check(region.note, region.id);
});

// ---------------------------------------------------------------------------
// Missions: routes
// ---------------------------------------------------------------------------

test('Der Feldzug ist auf jedem Weg bis zum Ende spielbar', () => {
    // All routes backwards from Korvin: exactly one group of prerequisites per mission.
    const paths = [];
    const extend = (chosen, open) => {
        if (open.length === 0) {
            paths.push(chosen);
            return;
        }
        const id = open[0], rest = open.slice(1), entry = missionById(id);
        if (entry.needs.length === 0) return extend(chosen.concat([id]), rest);
        for (const group of entry.needs) extend(chosen.concat([id]), rest.concat(group.filter(need => !chosen.includes(need) && !rest.includes(need) && need !== id)));
    };
    extend([], ['korvin']);
    const different = [...new Set(paths.map(path => path.slice().sort().join()))].map(text => text.split(','));
    assert.ok(different.length >= 8, different.length + ' Wege');
    for (const path of different) {
        const p = fresh();
        for (const id of path) assert.equal(missionById(id).side, false, id);
        for (let left = path.slice(); left.length > 0;) {
            const next = left.filter(id => stateOf(p, id) === 'offen')[0];
            assert.ok(next, 'Sackgasse vor ' + left.join());
            p.missions[next] = record();
            left = left.filter(id => id !== next);
        }
        assert.ok(path.length >= 20 && path.length <= 40, path.length + ' Missionen');
    }
});

test('Zu jeder Zeit ist eine Hauptmission offen, und am Ende sind alle erreichbar', () => {
    for (let seed = 1; seed <= 40; seed += 1) {
        const p = fresh();
        let n = seed;
        for (;;) {
            const open = MISSIONS.filter(entry => stateOf(p, entry.id) === 'offen');
            if (stateOf(p, 'korvin') !== 'gewonnen') assert.ok(open.some(entry => !entry.side), 'nichts mehr offen');
            if (open.length === 0) break;
            n = (n * 48271 + 11) % 2147483647;
            p.missions[open[n % open.length].id] = record();
        }
        assert.equal(Object.keys(p.missions).length, MISSIONS.length);
    }
});

test('Versteckte Missionen zeigen sich erst nach ihrer Bedingung', () => {
    const p = finished();
    for (const id of ['altes-moor', 'wetterwarte', 'halle-null']) delete p.missions[id];
    for (const id of ['altes-moor', 'wetterwarte', 'halle-null']) assert.equal(stateOf(p, id), 'offen');
    p.missions.nebelbank.extras[2] = false;
    p.missions.grat.stars = 0;
    p.missions.stollen.stars = 0;
    p.missions.steinschlag.stars = 0;
    delete p.missions.waldschrat;
    for (const id of ['altes-moor', 'wetterwarte', 'halle-null']) assert.equal(stateOf(p, id), 'geheim');
    assert.equal(buildSetup(p, 'altes-moor', null).ok, false);
});

// ---------------------------------------------------------------------------
// From the mission to the battle
// ---------------------------------------------------------------------------

test('Jede Mission ergibt einen gültigen Aufbau, in jeder Stufe, Schwierigkeit und Runde', () => {
    for (const difficulty of MODES) {
        for (const ng of [0, 1, 3]) {
            for (const entry of MISSIONS) {
                const heats = entry.cycle === null ? [1] : entry.cycle.map((part, n) => n).concat([entry.cycle.length * 2 + 1]);
                for (const heat of heats) {
                    const p = finished({ difficulty, ng });
                    if (entry.cycle !== null) p.missions[entry.id] = heat === 0 ? undefined : record(heat);
                    if (heat === 0) delete p.missions[entry.id];
                    for (let stage = 0; stage < (entry.stages || [0]).length; stage += 1) {
                        if (stage > 0) p.cup = { mission: entry.id, stage, uid: 1, shells: {}, extras: [true, true, true] };
                        const built = buildSetup(p, entry.id, null);
                        assert.ok(built.ok, entry.id + ': ' + built.reason);
                        assert.equal(checkSetup(built.setup), '', entry.id + ' ' + difficulty + ' ng' + ng + ' heat' + heat + ' stage' + stage);
                        assert.deepEqual(JSON.parse(JSON.stringify(built.setup)), built.setup, entry.id);
                        assert.equal(built.setup.units.filter(unit => unit.own).length, 1);
                        if (entry.goal.kind === 'boss') assert.ok(built.setup.units.some(unit => unit.boss), entry.id);
                        if (entry.goal.kind === 'zerstoeren') assert.ok(built.setup.goal.targets.length > 0, entry.id);
                        if (entry.goal.kind === 'verteidigen') assert.ok(built.setup.units.some(unit => unit.kind === 'bau' && unit.side === 0), entry.id);
                    }
                }
            }
        }
    }
});

test('Jeder Aufbau lässt sich als Gefecht eröffnen', () => {
    for (const entry of MISSIONS) {
        scenes(entry).forEach((scene, n) => {
            const p = finished();
            if (entry.cycle !== null) {
                if (n === 0) delete p.missions[entry.id];
                else p.missions[entry.id] = record(n);
            }
            if (entry.stages !== null && n > 0) p.cup = { mission: entry.id, stage: n, uid: 1, shells: {}, extras: [true, true, true] };
            const battle = createBattle(buildSetup(p, entry.id, null).setup, 99);
            assert.ok(battle, entry.id + ' ' + n);
            assert.equal(battle.view().result, null, entry.id + ' ' + n);
        });
    }
});

test('Wer Runden überstehen muss, braucht überall auch einen Abschuss', () => {
    const p = finished(), held = MISSIONS.filter(entry => ['ueberleben', 'verteidigen'].includes(entry.goal.kind));
    assert.ok(held.length >= 12);
    for (const entry of held) {
        assert.equal(entry.goal.kills, 1, entry.id);
        assert.equal(buildSetup(p, entry.id, null).setup.goal.kills, 1, entry.id);
        assert.ok(M.briefing(p, entry.id).goal.text.includes('besiege mindestens einen'), entry.id);
        assert.ok(entry.goal.rounds < entry.turnLimit, entry.id + ': nach der Frist bleibt Zeit');
    }
    for (const entry of MISSIONS) if (!held.includes(entry)) assert.equal(entry.goal.kills, undefined, entry.id);
});

test('Ziele sind richtige Sätze', () => {
    const p = finished(), texts = {};
    for (const entry of MISSIONS) texts[entry.id] = createBattle(buildSetup(p, entry.id, null).setup, 5).view().goal.text;
    const wanted = {
        talspeicher: 'Zerstöre die Kornhalle und die Ölhalle.',
        duenenfuerst: 'Besiege den Dünenfürsten.',
        torwart: 'Besiege den Torwart.',
        bergstation: 'Schütze die Bergstation 13 Runden lang und besiege mindestens einen Gegner.',
        nachhut: 'Halte 8 Runden durch und besiege mindestens einen Gegner.',
        blaupausen: 'Zerstöre den Mast West, den Mast Mitte und den Mast Ost.'
    };
    for (const id of Object.keys(wanted)) if (texts[id] !== undefined) assert.equal(texts[id], wanted[id]);
    const all = Object.values(texts).join(' ');
    for (const part of ['Schütze das Rathaus', 'den Kommandostand', 'das Wasserlager', 'den Ruinenkönig', 'den Hirten']) assert.ok(all.includes(part), part);
    // Every building name has an article in the accusative case.
    for (const entry of MISSIONS) {
        const setup = buildSetup(p, entry.id, null).setup;
        if (!['zerstoeren', 'verteidigen'].includes(setup.goal.kind)) continue;
        for (const unit of setup.units.filter((unit, i) => setup.goal.kind === 'verteidigen' ? unit.side === 0 && !unit.own : setup.goal.targets.includes(i))) {
            assert.ok(['den ', 'die ', 'das '].some(word => texts[entry.id].includes(word + unit.name)), entry.id + ': ' + texts[entry.id]);
        }
    }
});

test('Jede Welle kommt, bevor die Frist um ist', () => {
    for (const entry of MISSIONS) for (const scene of scenes(entry)) {
        const goal = scene.goal || entry.goal;
        if (!['ueberleben', 'verteidigen'].includes(goal.kind)) continue;
        const last = Math.max(...scene.foes.map(foe => foe.wave));
        assert.ok(1 + last * goal.waveEvery <= goal.rounds, entry.id + ': Welle ' + last);
    }
});

test('Die Besprechung nennt den Wind, der im Gefecht weht', () => {
    for (const entry of MISSIONS) {
        const p = finished();
        const wind = M.briefing(p, entry.id).weather, setup = buildSetup(p, entry.id, null).setup, range = windRange(setup.weather, setup.land);
        assert.equal(wind.text, createBattle(setup, 3).view().weather.text, entry.id);
        assert.ok(range.most === 0 ? wind.text.startsWith('Windstill') : wind.text.includes(String(range.most)), entry.id + ': ' + wind.text);
    }
});

test('Schwierigkeit und Neuer Feldzug+ ändern Gegner, nie die Regeln', () => {
    const built = (difficulty, ng) => buildSetup(finished({ difficulty, ng }), 'gardequartier', null).setup;
    const easy = built('rekrut', 0), normal = built('soldat', 0), hard = built('veteran', 0), later = built('soldat', 2);
    const foe = setup => setup.units.filter(unit => unit.side === 1)[0];
    assert.deepEqual(foe(easy).stats, foe(hard).stats);
    assert.ok(foe(easy).brain.error > foe(normal).brain.error && foe(normal).brain.error > foe(hard).brain.error);
    assert.ok(ratingOf(foe(later).stats) > ratingOf(foe(normal).stats));
    for (const setup of [easy, hard]) assert.deepEqual([setup.turnLimit, setup.goal, setup.units[0].stats], [normal.turnLimit, normal.goal, normal.units[0].stats]);
});

test('Beladung: Vorrat, Lager, Rohr und Vorgaben werden geprüft', () => {
    const p = fresh({ shells: { spreng: 5, energie: 3, splitter: 99 } });
    assert.equal(buildSetup(p, 'erste-spur', { shells: { spreng: 6 } }).ok, false);
    assert.equal(buildSetup(p, 'erste-spur', { shells: { energie: 1 } }).ok, false);
    assert.equal(buildSetup(p, 'erste-spur', { shells: { splitter: 60 } }).ok, false);
    assert.equal(buildSetup(p, 'erste-spur', { shells: { spreng: 1.5 } }).ok, false);
    assert.equal(buildSetup(p, 'erste-spur', { shells: { unsinn: 1 } }).ok, false);
    assert.equal(buildSetup(p, 'erste-spur', { uid: 7 }).ok, false);
    const setup = buildSetup(p, 'erste-spur', { shells: { spreng: 2, standard: 50 } }).setup;
    assert.deepEqual(setup.units[0].shells, { spreng: 2 });
    const done = finished({ shells: { spreng: 9 } });
    assert.equal(buildSetup(done, 'nackter-stahl', { shells: { spreng: 1 } }).ok, false);
    assert.equal(buildSetup(done, 'brunnen', { shells: { spreng: 4 } }).ok, false);
    assert.deepEqual(buildSetup(done, 'brunnen', null).setup.units[0].shells, { standard: 12, spreng: 2 });
    done.vehicles[0].shells = { spreng: 9 };
    assert.equal(M.packFor(done, missionById('brunnen'), 1, null).spreng, 3);
    assert.equal(buildSetup(done, 'waldschrat', { shells: {} }).setup.units[0].shells.brand, 2);
});

// ---------------------------------------------------------------------------
// Settlement
// ---------------------------------------------------------------------------

test('Abrechnung nennt Gründe, Wiederholungen bringen weniger, aber etwas', () => {
    const p = fresh();
    const setup = buildSetup(p, 'erste-spur', null).setup;
    const first = settle(p, setup, tallyFor(setup, true, { taken: 0, hpLeft: setup.units[0].hp, shots: 5, hits: 5, extras: [true, true, false] }), true);
    const labels = first.money.map(line => line.label).join('|');
    for (const word of ['Grundlohn', 'Erste Eroberung', 'Wenige Runden: 6', 'Trefferquote', 'Ohne Schaden', '2 Zusatzziele']) assert.ok(labels.includes(word), word + ' fehlt in ' + labels);
    assert.equal(first.total.money, first.money.reduce((sum, line) => sum + line.amount, 0));
    assert.equal(first.stars, 2);
    assert.equal(first.items.length, 1);
    p.missions['erste-spur'] = record();
    const again = settle(p, setup, tallyFor(setup, true), true);
    assert.ok(again.total.money > 0 && again.total.money < first.total.money / 2);
    assert.ok(again.total.xp > 0);
    const nothing = settle(p, setup, tallyFor(setup, false, { damage: 0 }), false);
    assert.equal(nothing.total.money, 0, 'Antreten und Aufgeben bringt nichts');
    assert.equal(nothing.stars, 0);
    const lost = settle(p, setup, tallyFor(setup, false, { damage: 60 }), false);
    assert.ok(lost.total.money > 0 && lost.total.money < again.total.money);
});

test('Starke Gegner, Schwierigkeit und Neuer Feldzug+ heben den Lohn', () => {
    const total = more => {
        const p = finished(more);
        delete p.missions.gardequartier;
        const setup = buildSetup(p, 'gardequartier', null).setup;
        return settle(p, setup, tallyFor(setup, true), true);
    };
    const normal = total({});
    assert.ok(normal.money.some(line => line.label === 'Starke Gegner'));
    assert.ok(total({ difficulty: 'veteran' }).total.money > normal.total.money);
    assert.ok(total({ difficulty: 'rekrut' }).total.money < normal.total.money);
    assert.ok(total({ ng: 1 }).total.money > 1.2 * normal.total.money);
});

test('Schaden und Munition werden auch bei einer Niederlage gebucht, nie unter die Notreparatur', () => {
    let p = fresh({ shells: { spreng: 4 } });
    const lost = play(p, 'erste-spur', false, { hpLeft: 0, taken: 100, shellsUsed: { spreng: 2 } });
    p = ok(lost);
    assert.equal(p.vehicles[0].hp, PAY.leastHealth);
    assert.equal(p.shells.spreng, 2);
    assert.ok(lost.gained.settlement.repair.rescued > 0 && lost.gained.settlement.repair.cost > 0);
    assert.deepEqual(p.missions['erste-spur'], { tries: 1, wins: 0, stars: 0, extras: [false, false, false], best: null });
    const calm = ok(play(p, 'erste-spur', true, { taken: 0, hpLeft: buildSetup(p, 'erste-spur', null).setup.units[0].hp }));
    assert.equal(calm.vehicles[0].hp, p.vehicles[0].hp, 'Ohne Schaden bleibt der Anteil genau gleich');
});

test('Gestellte Panzer und gestellte Munition kosten nichts', () => {
    const p = finished({ shells: { brand: 3 } });
    const loan = ok(play(p, 'leihgabe', false, { hpLeft: 0, shellsUsed: { abprall: 2 } }));
    assert.deepEqual([loan.vehicles[0].hp, loan.shells], [1, { brand: 3 }]);
    const given = ok(play(p, 'waldschrat', true, { shellsUsed: { brand: 3 } }, { shells: { brand: 3 } }));
    assert.equal(given.shells.brand >= 2, true, 'Zwei von drei waren gestellt');
});

test('Einzelstücke gibt es nur einmal, danach Ersatz in Kronen', () => {
    const p = finished();
    delete p.missions.altes_moor;
    delete p.missions['altes-moor'];
    const first = play(p, 'altes-moor', true);
    assert.ok(owns(first.profile, 'vehicle', 'graubart'));
    const again = first.profile;
    delete again.missions['altes-moor'];
    const second = play(again, 'altes-moor', true);
    assert.equal(second.profile.vehicles.length, first.profile.vehicles.length);
    assert.ok(second.gained.settlement.money.some(line => line.label.startsWith('Ersatz für')));
});

test('Volle Garage: Panzer als Belohnung passen noch hinein, das Profil bleibt lesbar', () => {
    let p = finished({ money: 900000, xp: 99999 });
    const prizes = ['altes-moor', 'theater', 'kuestenbatterie'];
    for (const id of prizes) delete p.missions[id];
    while (p.vehicles.length < P.VEHICLE_LIMIT) p = ok(P.act(p, { type: 'kaufen', kind: 'vehicle', id: 'luchs' }));
    refused(P.act(p, { type: 'kaufen', kind: 'vehicle', id: 'luchs' }), 'platz');
    for (const id of prizes) p = ok(play(p, id, true));
    assert.equal(p.vehicles.length, P.VEHICLE_LIMIT + 3);
    assert.ok(P.readProfile(JSON.stringify(p)), 'mit allen drei Sammlerstücken');
    refused(P.act(p, { type: 'kaufen', kind: 'vehicle', id: 'luchs' }), 'platz');
    p.vehicles.push(Object.assign(JSON.parse(JSON.stringify(p.vehicles[0])), { uid: 900 }));
    assert.equal(P.readProfile(p), null, 'mehr kann niemand besitzen');
});

test('Eine Aktion mit unlesbarem Ergebnis wird abgelehnt, der Feldzug bleibt', () => {
    const p = fresh();
    while (p.vehicles.length < 60) p.vehicles.push(Object.assign(JSON.parse(JSON.stringify(p.vehicles[0])), { uid: p.vehicles.length + 1 }));
    assert.equal(P.readProfile(JSON.stringify(p)), null);
    const answer = P.act(p, { type: 'umbenennen', uid: 1, name: 'Berta' });
    refused(answer, 'pruefung');
    assert.equal(answer.profile, p);
});

test('Nachgeladene Geschosse werden nicht verrechnet', () => {
    const p = fresh({ shells: { spreng: 4 } });
    const spent = left => {
        const after = ok(play(p, 'erste-spur', false, { shellsUsed: { spreng: 2 }, shellsLeft: { standard: -1, spreng: left } }, { shells: { spreng: 2 } }));
        return 4 - (after.shells.spreng || 0);
    };
    assert.deepEqual([spent(0), spent(1), spent(2)], [2, 1, 0]);
    // The same with a real battle whose tank can reload
    const setup = JSON.parse(JSON.stringify(buildSetup(p, 'erste-spur', { shells: { spreng: 2 } }).setup));
    setup.units[0].stats.abilities = [{ kind: 'nachladen', name: 'Magazin', stock: 1, ap: 1, amount: 1 }];
    const battle = createBattle(setup, 5);
    assert.ok(battle.load('spreng').ok && battle.aim(90).ok && battle.charge(60).ok && battle.fire(battle.view().turn).ok);
    assert.ok(battle.useAbility('nachladen').ok);
    battle.giveUp();
    assert.equal(ok(P.act(p, { type: 'abrechnen', setup, tally: battle.view().tally, won: false })).shells.spreng, 4);
});

test('Turnier: ein Panzer, eine Ladung, Teilreparatur, voller Lohn erst am Schluss', () => {
    let p = finished({ shells: { spreng: 6 } });
    delete p.missions.duenenpokal;
    p.vehicles.push(Object.assign(JSON.parse(JSON.stringify(p.vehicles[0])), { uid: 2 }));
    p = ok(play(p, 'duenenpokal', true, { hpLeft: 30, shellsUsed: { spreng: 1 }, extras: [true, true, false] }, { uid: 2, shells: { spreng: 3 } }));
    assert.deepEqual(p.cup, { mission: 'duenenpokal', stage: 1, uid: 2, shells: { spreng: 2 }, extras: [true, true, false] });
    assert.ok(P.readProfile(p));
    assert.ok(p.vehicles[1].hp > 30 / 100);
    refused(P.act(p, { type: 'reparieren', uid: 2 }), 'turnier');
    refused(P.act(p, { type: 'verkaufen', kind: 'vehicle', uid: 2 }), 'verkauf');
    refused(P.act(p, { type: 'verkaufen', kind: 'shell', id: 'spreng' }), 'verkauf');
    refused(P.act(p, { type: 'wappen', emblem: 'einhorn' }), 'wappen');
    const crest = ok(P.act(p, { type: 'wappen', emblem: 'adler' }));
    assert.equal(crest.emblem, 'adler');
    assert.equal(P.summaryOf(crest).emblem, 'adler');
    assert.equal(buildSetup(p, 'oase', null).ok, false, 'Erst das Turnier');
    const second = buildSetup(p, 'duenenpokal', { uid: 1, shells: { spreng: 5 } }).setup;
    assert.deepEqual([second.uid, second.stage, second.units[0].shells], [2, 1, { spreng: 2 }]);
    assert.equal(ok(P.act(p, { type: 'turnierAufgeben' })).cup, null);
    assert.equal(ok(play(p, 'duenenpokal', false)).cup, null);
    p = ok(play(p, 'duenenpokal', true, { extras: [true, false, true] }));
    assert.deepEqual(p.cup.extras, [true, false, false]);
    assert.equal(p.missions.duenenpokal.wins, 0);
    const last = play(p, 'duenenpokal', true, { extras: [true, true, true] });
    assert.equal(last.profile.cup, null);
    assert.deepEqual(last.profile.missions.duenenpokal.extras, [true, false, false]);
    assert.deepEqual([last.profile.missions.duenenpokal.tries, last.profile.missions.duenenpokal.wins], [1, 1]);
    assert.ok(owns(last.profile, 'part', 'waechterauge'));
    assert.ok(P.readProfile(last.profile));
});

test('Dasselbe Gefecht lässt sich nie zweimal buchen', () => {
    const p = fresh();
    const setup = buildSetup(p, 'erste-spur', null).setup, tally = tallyFor(setup, true);
    const booked = ok(P.act(p, { type: 'abrechnen', setup, tally, won: true }));
    refused(P.act(booked, { type: 'abrechnen', setup, tally, won: true }), 'doppelt');
    refused(P.act(P.readProfile(JSON.stringify(booked)), { type: 'abrechnen', setup, tally, won: true }), 'doppelt');
    const later = buildSetup(booked, 'zwei-am-hang', null).setup;
    refused(P.act(p, { type: 'abrechnen', setup: later, tally, won: true }), 'gefecht');
    refused(P.act(booked, { type: 'abrechnen', setup: Object.assign({}, later, { mission: 'korvin' }), tally, won: true }), 'gefecht');
    refused(P.act(booked, { type: 'abrechnen', setup: null, tally, won: true }), 'gefecht');
});

test('Abrechnung eines echten Gefechts nach dem Aufgeben', () => {
    const p = fresh();
    const battle = createBattle(buildSetup(p, 'erste-spur', null).setup, 5);
    battle.giveUp();
    const view = battle.view();
    assert.equal(view.result.won, false);
    const after = P.act(p, { type: 'abrechnen', setup: buildSetup(p, 'erste-spur', null).setup, tally: view.tally, won: view.result.won });
    assert.equal(ok(after).settled, 1);
    assert.ok(P.readProfile(after.profile));
});

// ---------------------------------------------------------------------------
// Trader
// ---------------------------------------------------------------------------

test('Der Händler führt alles in genau einem Bereich', () => {
    const p = finished({ xp: 99999 });
    const seen = {};
    for (const area of Shop.AREAS) for (const card of Shop.goods(p, area.id)) seen[card.kind + card.id] = (seen[card.kind + card.id] || 0) + 1;
    for (const part of COMPONENTS) assert.equal(seen['part' + part.id], 1, part.id);
    for (const vehicle of VEHICLES) assert.equal(seen['vehicle' + vehicle.id], 1, vehicle.id);
    for (const shell of SHELLS) assert.equal(seen['shell' + shell.id], shell.id === 'standard' ? undefined : 1, shell.id);
    for (const supplier of Shop.SUPPLIERS) {
        assert.ok(M.regionById(supplier.region));
        assert.ok(supplier.vehicles.every(vehicleById) && supplier.parts.every(componentById) && supplier.shells.every(shellById), supplier.name);
        for (const id of supplier.vehicles.concat(supplier.parts)) assert.equal((vehicleById(id) || componentById(id)).source, 'laden', id);
    }
    for (const card of Shop.goods(p, 'panzer')) assert.equal(card.ok, vehicleById(card.id).source === 'laden', card.id);
});

test('Rang, Region und Freischaltung bestimmen das Angebot', () => {
    const p = fresh();
    assert.equal(Shop.availability(p, 'vehicle', 'gams').ok, false);
    assert.equal(Shop.availability(p, 'vehicle', 'gams').rank, 5);
    p.missions.torwart = record();
    assert.equal(Shop.availability(p, 'vehicle', 'gams').rank, 5 - Shop.EARLY);
    assert.ok(Shop.priceOf(p, 'vehicle', 'gams').price < vehicleById('gams').price);
    p.unlocked.vehicles.push('gams');
    assert.ok(Shop.availability(p, 'vehicle', 'gams').ok);
    assert.equal(Shop.availability(p, 'part', 'sternspule').ok, false);
    assert.equal(Shop.availability(p, 'shell', 'standard').ok, false);
    assert.equal(Shop.availability(p, 'part', 'unsinn').ok, false);
});

test('Kaufen und Verkaufen bringt nie Gewinn', () => {
    const p = finished({ xp: 99999, money: 9000000, perks: ['feilschen', 'altmetall', 'werkstattvertrag', 'soldverhandlung', 'stammkunde'] });
    p.spent = perkCost(p.perks);
    for (const part of COMPONENTS) {
        assert.ok(Shop.sellPrice(p, 'part', part.id) < 0.7 * (1 - perkEffects(p.perks).partPrice) * part.price, part.id);
        assert.ok(Shop.sellPrice(p, 'part', part.id) < Shop.priceOf(p, 'part', part.id).price, part.id);
    }
    for (const shell of SHELLS) if (shell.price > 0) assert.ok(Shop.sellPrice(p, 'shell', shell.id) < 0.7 * shell.price * (1 - perkEffects(p.perks).shellPrice), shell.id);
    for (const vehicle of VEHICLES.filter(entry => entry.source === 'laden')) {
        let now = ok(P.act(p, { type: 'kaufen', kind: 'vehicle', id: vehicle.id }));
        const uid = now.vehicles[1].uid;
        // Strip everything that can be swapped for the cheapest parts, and sell both.
        for (const slot of Object.keys(vehicle.start)) {
            const cheap = COMPONENTS.filter(part => part.slot === slot && part.source === 'laden' && part.id !== vehicle.start[slot]).sort((a, b) => a.price - b.price)[0];
            now = ok(P.act(now, { type: 'kaufen', kind: 'part', id: cheap.id }));
            const swapped = P.act(now, { type: 'einbauen', uid, slot, id: cheap.id });
            now = swapped.ok ? swapped.profile : now;
        }
        now = ok(P.act(now, { type: 'verkaufen', kind: 'vehicle', uid }));
        for (const id of Object.keys(now.parts)) now = ok(P.act(now, { type: 'verkaufen', kind: 'part', id, count: now.parts[id] }));
        assert.ok(now.money < p.money, vehicle.id + ' bringt ' + (now.money - p.money));
    }
});

test('Sonderangebote wechseln, sind reproduzierbar und gelten einmal', () => {
    let p = fresh({ money: 90000 });
    const now = Shop.offersOf(p);
    assert.deepEqual(Shop.offersOf(JSON.parse(JSON.stringify(p))), now);
    assert.ok(now.list.length >= 2 && now.list.every(offer => offer.price <= offer.full && offer.price > 0));
    const bought = P.act(p, { type: 'kaufen', offer: 0 });
    p = ok(bought);
    assert.equal(p.money, 90000 - now.list[0].price);
    assert.equal(p.parts[now.list[0].id], 1);
    refused(P.act(p, { type: 'kaufen', offer: 0 }), 'angebot');
    refused(P.act(p, { type: 'kaufen', offer: 9 }), 'angebot');
    assert.ok(P.readProfile(p));
    const seen = new Set();
    for (let settled = 0; settled < 60; settled += Shop.OFFER_EVERY) {
        const offers = Shop.offersOf(fresh({ settled, xp: 4000 }));
        seen.add(offers.list[0].id);
        assert.equal(offers.list.some(offer => offer.taken), false);
    }
    assert.ok(seen.size > 8);
});

test('Ein Aufstieg ändert die Sonderangebote erst mit dem nächsten Wechsel', () => {
    let climbs = 0;
    for (let seed = 1; seed <= 30; seed += 1) {
        let p = fresh({ seed, money: 90000 });
        p = ok(P.act(p, { type: 'kaufen', offer: 0 }));
        const before = Shop.offersOf(p).list;
        for (let n = 1; n < Shop.OFFER_EVERY; n += 1) {
            const rank = rankOf(p.xp);
            p.xp += 600;
            p = ok(play(p, 'erste-spur', n > 1));
            if (rankOf(p.xp) > rank) climbs += 1;
            assert.deepEqual(Shop.offersOf(p).list.map(offer => [offer.id, offer.taken]), before.map(offer => [offer.id, offer.taken]), 'Startwert ' + seed);
        }
        p = ok(play(p, 'erste-spur', true));
        assert.deepEqual([p.offers.period, p.offers.rank, p.offers.taken.length], [1, rankOf(p.xp), 0]);
        assert.ok(P.readProfile(p));
    }
    assert.ok(climbs > 30);
});

// ---------------------------------------------------------------------------
// Profile
// ---------------------------------------------------------------------------

test('Neues Profil: Vorgaben, Startpanzer, Namen', () => {
    for (const tank of P.START_TANKS) {
        const p = P.createProfile({ name: '  Anna\u0000  Muster  ', tank, emblem: 'baer', difficulty: 'veteran' }, -1);
        assert.equal(p.name, 'Anna Muster');
        assert.equal(p.vehicles[0].type, tank);
        assert.ok(P.readProfile(p), tank);
        assert.ok(buildSetup(p, 'erste-spur', null).ok, tank);
    }
    const odd = P.createProfile({ name: '\u200b', tank: 'gewitter', emblem: 7, difficulty: 'gott' }, 1);
    assert.deepEqual([odd.name, odd.vehicles[0].type, odd.emblem, odd.difficulty], ['Wacholder', 'keiler', 'wolf', 'rekrut']);
    assert.ok(P.readProfile(P.createProfile(null, 3)));
    assert.equal(P.cleanName('12345678901234567'), '12345678901234');
    assert.equal(P.cleanName('1234567890123\ud83d\ude00'), '1234567890123');
});

/** An eventful profile that uses every field. */
function busy() {
    let p = fresh({ money: 60000, xp: 5000 });
    for (const id of ['erste-spur', 'zwei-am-hang', 'talspeicher', 'regenfront', 'torwart', 'oase', 'karawane', 'brunnen', 'duenenfuerst']) {
        p = ok(play(p, id, true, { extras: [true, false, true] }));
    }
    for (const id of ['ruhige-hand', 'weitblick', 'feilschen']) p = ok(P.act(p, { type: 'fertigkeit', id }));
    p = ok(P.act(p, { type: 'kaufen', kind: 'vehicle', id: 'wisent' }));
    p = ok(P.act(p, { type: 'kaufen', kind: 'part', id: 'turmmg' }));
    p = ok(P.act(p, { type: 'einbauen', uid: 1, slot: 'neben', id: 'turmmg' }));
    p = ok(P.act(p, { type: 'kaufen', kind: 'part', id: 'nebelbecher' }));
    p = ok(P.act(p, { type: 'einbauen', uid: 1, slot: 'schutz', id: 'nebelbecher' }));
    p = ok(P.act(p, { type: 'setSpeichern', uid: 1, name: 'Nebel' }));
    p = ok(P.act(p, { type: 'kaufen', kind: 'paint', id: 'stahl' }));
    p = ok(P.act(p, { type: 'lackieren', uid: 1, paint: 'stahl', tint: 'gruen' }));
    p = ok(P.act(p, { type: 'kaufen', offer: 0 }));
    return ok(play(p, 'duenenpokal', true));
}

test('Profil hin und zurück', () => {
    const p = busy();
    assert.deepEqual(P.readProfile(p), p);
    assert.deepEqual(P.readProfile(JSON.stringify(p)), p);
    assert.notEqual(P.readProfile(p), p);
    assert.ok(p.cup !== null && p.news.length > 0 && Object.keys(p.awards).length > 0 && Object.keys(p.records).length > 4);
    assert.equal(p.stats.battles, p.settled);
    assert.ok(P.summaryOf(p).won >= 9);
});

test('Beschädigte Profile werden abgelehnt', () => {
    const good = busy();
    assert.ok(P.readProfile(good));
    for (const raw of [null, undefined, 5, '', '{', '[]', [], {}, 'null']) assert.equal(P.readProfile(raw), null);
    for (const key of Object.keys(good)) {
        const less = JSON.parse(JSON.stringify(good));
        delete less[key];
        assert.equal(P.readProfile(less), null, 'ohne ' + key);
        for (const wrong of ['', -1, 1.5, { x: 1 }, [null]]) {
            const other = JSON.parse(JSON.stringify(good));
            other[key] = wrong;
            assert.equal(P.readProfile(other), null, key + ' = ' + JSON.stringify(wrong));
        }
    }
    const cases = {
        'fremdes Feld': p => { p.mehr = 1; },
        'Version': p => { p.v = 2; },
        'Geld aus dem Nichts': p => { p.money = 1e12; },
        'Fertigkeit ohne Weg': p => { p.perks.push('meisterschuss'); p.spent = perkCost(p.perks); },
        'Fertigkeit doppelt': p => { p.perks.push('ruhige-hand'); },
        'Punkte falsch': p => { p.spent = 0; },
        'mehr Punkte als Rang': p => { p.xp = 0; },
        'aktiver Panzer fehlt': p => { p.active = 99; },
        'kein Panzer': p => { p.vehicles = []; },
        'Kennung doppelt': p => { p.vehicles[1].uid = 1; },
        'unbekannter Typ': p => { p.vehicles[0].type = 'tiger'; },
        'Zustand über eins': p => { p.vehicles[0].hp = 1.2; },
        'Zustand null': p => { p.vehicles[0].hp = 0; },
        'Name zu lang': p => { p.vehicles[0].name = 'Ein sehr langer Name'; },
        'Platz leer': p => { p.vehicles[0].loadout.motor = ''; },
        'Platz fehlt': p => { delete p.vehicles[0].loadout.motor; },
        'Teil auf falschem Platz': p => { p.vehicles[0].loadout.motor = 'visier'; },
        'Teil falscher Klasse': p => { p.vehicles[0].loadout.panzerung = 'wallpanzer'; },
        'zu viele Module': p => { p.vehicles[0].loadout.modul = ['werkzeugkran', 'funkpeiler', 'langmast', 'kanister']; },
        'Modul doppelt': p => { p.vehicles[1].loadout.schutz = ['nebelbecher', 'nebelbecher']; },
        'Lack nicht im Besitz': p => { p.vehicles[0].paint = 'nacht'; },
        'Lack der Garde': p => { p.unlocked.paints.push('garde'); },
        'freier Lack fehlt': p => { p.unlocked.paints = p.unlocked.paints.filter(id => id !== 'sand'); },
        'Teil unbekannt': p => { p.parts.unsinn = 1; },
        'Teil geerbt': p => { p.parts.constructor = 1; },
        'Teil null Stück': p => { p.parts.turmmg = 0; },
        'Standard im Lager': p => { p.shells.standard = 5; },
        'Mission unbekannt': p => { p.missions.mond = record(); },
        'Mission ohne Weg': p => { p.missions.korvin = record(); },
        'mehr Siege als Versuche': p => { p.missions['erste-spur'].wins = 9; },
        'Sterne ohne Zusatzziel': p => { p.missions['erste-spur'].stars = 3; },
        'Lücke in der Kette': p => { delete p.missions.oase; },
        'Turnier zu weit': p => { p.cup.stage = 5; },
        'Turnier ohne Panzer': p => { p.cup.uid = 40; },
        'Turnier einer anderen Mission': p => { p.cup.mission = 'oase'; },
        'Turnier mit fremder Munition': p => { p.cup.shells = { energie: 9 }; },
        'Statistik passt nicht': p => { p.stats.battles += 1; },
        'Statistik fehlt': p => { delete p.stats.shots; },
        'Auszeichnung unbekannt': p => { p.awards.gott = 1; },
        'Auszeichnung aus der Zukunft': p => { p.awards.grenzgaenger = 5000; },
        'Rekord unbekannt': p => { p.records.weite = { value: 1, mission: 'oase', vehicle: 'x' }; },
        'Angebot aus der Zukunft': p => { p.offers.period = 99; },
        'Laufnummer zurück': p => { p.settled -= 1; }
    };
    for (const name of Object.keys(cases)) {
        const p = JSON.parse(JSON.stringify(good));
        cases[name](p);
        assert.equal(P.readProfile(p), null, name);
    }
});

test('act ändert das übergebene Profil nie', () => {
    const p = freeze(busy());
    const before = JSON.stringify(p);
    const actions = [
        { type: 'kaufen', kind: 'part', id: 'periskop' }, { type: 'kaufen', kind: 'shell', id: 'spreng', count: 3 }, { type: 'kaufen', kind: 'vehicle', id: 'luchs' },
        { type: 'kaufen', offer: 1 }, { type: 'verkaufen', kind: 'vehicle', uid: 2 }, { type: 'waehlen', uid: 2 }, { type: 'umbenennen', uid: 1, name: 'Berta' }, { type: 'wappen', emblem: 'adler' },
        { type: 'lackieren', uid: 2, camo: 'flecken' }, { type: 'setSpeichern', uid: 1 }, { type: 'setLoeschen', uid: 1, index: 0 }, { type: 'fertigkeit', id: 'dichte-naehte' },
        { type: 'schwierigkeit', value: 'rekrut' }, { type: 'turnierAufgeben' }, { type: 'gelesen' }, { type: 'beladen', uid: 2, shells: { spreng: 2 } }
    ];
    for (const action of actions) {
        const result = P.act(p, action);
        const next = ok(result);
        assert.equal(JSON.stringify(p), before, action.type);
        assert.ok(P.readProfile(next), action.type);
        assert.ok(!/undefined|NaN/.test(result.message), result.message);
    }
    const none = P.act(p, { type: 'zaubern' });
    refused(none, 'aktion');
    assert.equal(none.profile, p);
    refused(P.act(p, null), 'aktion');
    refused(P.act(p, { type: 'constructor' }), 'aktion');
});

test('Werkstatt: Einbauen, Ausbauen, Beladen, Ausstattungen', () => {
    let p = fresh({ money: 50000, xp: 99999 });
    refused(P.act(p, { type: 'einbauen', uid: 1, slot: 'motor', id: 'renndiesel' }), 'vorrat');
    p = ok(P.act(p, { type: 'kaufen', kind: 'part', id: 'renndiesel' }));
    refused(P.act(p, { type: 'einbauen', uid: 1, slot: 'tank', id: 'renndiesel' }), 'teil');
    p = ok(P.act(p, { type: 'einbauen', uid: 1, slot: 'motor', id: 'renndiesel' }));
    assert.deepEqual([p.parts.renndiesel, p.parts.felddiesel], [undefined, 1]);
    refused(P.act(p, { type: 'ausbauen', uid: 1, slot: 'motor' }), 'fest');
    refused(P.act(p, { type: 'ausbauen', uid: 1, slot: 'neben' }), 'leer');
    p = ok(P.act(p, { type: 'setSpeichern', uid: 1, name: 'Schnell' }));
    p = ok(P.act(p, { type: 'einbauen', uid: 1, slot: 'motor', id: 'felddiesel' }));
    p = ok(P.act(p, { type: 'verkaufen', kind: 'part', id: 'renndiesel' }));
    refused(P.act(p, { type: 'setLaden', uid: 1, index: 0 }), 'vorrat');
    p = ok(P.act(p, { type: 'kaufen', kind: 'part', id: 'renndiesel' }));
    p = ok(P.act(p, { type: 'setLaden', uid: 1, index: 0 }));
    assert.equal(p.vehicles[0].loadout.motor, 'renndiesel');
    p = ok(P.act(p, { type: 'kaufen', kind: 'part', id: 'nebelbecher', count: 2 }));
    p = ok(P.act(p, { type: 'einbauen', uid: 1, slot: 'schutz', id: 'nebelbecher' }));
    refused(P.act(p, { type: 'einbauen', uid: 1, slot: 'schutz', id: 'nebelbecher' }), 'einbau');
    p = ok(P.act(p, { type: 'ausbauen', uid: 1, slot: 'schutz', index: 0 }));
    assert.deepEqual([p.vehicles[0].loadout.schutz, p.parts.nebelbecher], [[], 2]);
    refused(P.act(p, { type: 'beladen', uid: 1, shells: { energie: 1 } }), 'beladung');
    refused(P.act(p, { type: 'beladen', uid: 1, shells: { spreng: 90 } }), 'beladung');
    p = ok(P.act(p, { type: 'beladen', uid: 1, shells: { spreng: 3, rauch: 0 } }));
    assert.deepEqual(p.vehicles[0].shells, { spreng: 3 });
    // A barrel without the medium calibre throws out the unsuitable requested loadout.
    p = ok(P.act(p, { type: 'kaufen', kind: 'part', id: 'stutzkanone' }));
    p = ok(P.act(p, { type: 'einbauen', uid: 1, slot: 'kanone', id: 'stutzkanone' }));
    const light = statsOf(vehicleById('keiler'), p.vehicles[0].loadout, [], null).calibres;
    assert.equal(p.vehicles[0].shells.spreng === undefined, !accepts(light, shellById('spreng')));
    assert.ok(P.readProfile(p));
});

test('Reparatur, Fertigkeiten zurücksetzen, Verkauf des letzten Panzers', () => {
    let p = fresh({ money: 10000, xp: 5000 });
    refused(P.act(p, { type: 'reparieren', uid: 1 }), 'heil');
    p.vehicles[0].hp = 0.4;
    const part = P.act(p, { type: 'reparieren', uid: 1, to: 0.6 }), full = P.act(p, { type: 'reparieren', uid: 1 });
    assert.ok(part.profile.money > full.profile.money && part.profile.vehicles[0].hp === 0.6 && full.profile.vehicles[0].hp === 1);
    refused(P.act(p, { type: 'reparieren', uid: 1, to: 0.3 }), 'anteil');
    p.money = 0;
    refused(P.act(p, { type: 'reparieren', uid: 1 }), 'geld');
    p.money = 10000;
    refused(P.act(p, { type: 'fertigkeitenZuruecksetzen' }), 'leer');
    p = ok(P.act(p, { type: 'fertigkeit', id: 'ruhige-hand' }));
    const price = P.resetPrice(p);
    p = ok(P.act(p, { type: 'fertigkeitenZuruecksetzen' }));
    assert.deepEqual([p.perks, p.spent, p.money], [[], 0, 10000 - price]);
    refused(P.act(p, { type: 'verkaufen', kind: 'vehicle', uid: 1 }), 'verkauf');
    refused(P.act(p, { type: 'verkaufen', kind: 'part', id: 'sternspule' }), 'verkauf');
});

test('Ohne Kronen, Munition und heilen Panzer geht es weiter', () => {
    for (const tank of P.START_TANKS) {
        let p = P.createProfile({ tank }, 9);
        p.money = 0;
        p.shells = {};
        for (const entry of MISSIONS.filter(mission => !mission.repeat && mission.stages === null)) {
            // Lost twice, then won, never bought or repaired anything.
            if (stateOf(p, entry.id) !== 'offen') continue;
            for (const won of [false, false, true]) {
                p = ok(play(p, entry.id, won, won ? { hpLeft: 1 } : { hpLeft: 0, damage: 0 }));
                assert.ok(p.vehicles[0].hp >= PAY.leastHealth);
                p.money = 0;
            }
            assert.ok(P.readProfile(p), entry.id);
        }
        assert.equal(stateOf(p, 'korvin'), 'gewonnen');
    }
});

test('Neuer Feldzug+: Besitz bleibt, Missionen beginnen neu, Herausforderungen bleiben offen', () => {
    refused(P.act(fresh(), { type: 'weiterfuehren' }), 'gesperrt');
    const p = finished({ xp: 20000, money: 777 });
    p.stats.battles = p.stats.wins = p.settled = MISSIONS.length;
    const next = ok(P.act(p, { type: 'weiterfuehren' }));
    assert.deepEqual([next.ng, next.money, next.vehicles.length], [1, 777, 1]);
    assert.equal(stateOf(next, 'erste-spur'), 'offen');
    assert.equal(stateOf(next, 'zwei-am-hang'), 'gesperrt');
    assert.equal(stateOf(next, 'kolosse'), 'gewonnen');
    assert.equal(next.missions['erste-spur'].best.turns, 5);
    assert.ok(P.readProfile(next));
    assert.equal(P.pointsOf(next).total, 21);
    assert.equal(M.progressOf(next).won, 0);
});

test('Herausforderungen werden mit jedem Sieg schwerer und besser bezahlt', () => {
    const setups = [0, 7, 14].map(wins => {
        const p = finished();
        p.missions.kolosse = wins === 0 ? { tries: 0, wins: 0, stars: 0, extras: [false, false, false], best: null } : record(wins);
        const setup = buildSetup(p, 'kolosse', null).setup;
        return { hp: setup.units[1].stats.hp, foe: setup.units[1].foe, money: settle(p, setup, tallyFor(setup, true, { kills: [] }), true).money[0].amount };
    });
    assert.ok(setups.every(entry => entry.foe === 'torwart'));
    assert.ok(setups[0].hp < setups[1].hp && setups[1].hp <= setups[2].hp);
    assert.ok(setups[0].money < setups[1].money && setups[1].money <= setups[2].money);
});

test('Auszeichnungen, Rekorde und Statistik', () => {
    assert.ok(Awards.AWARDS.length >= 30);
    assert.equal(new Set(Awards.AWARDS.map(entry => entry.id)).size, Awards.AWARDS.length);
    assert.equal(Awards.newAwards(fresh()).length, 0);
    // A completed profile earns every single one.
    const p = finished({ xp: 99999, ng: 1, perks: PERKS.filter(perk => perk.branch === 'technik' && perk.id !== 'netzausbau').map(perk => perk.id) });
    for (const key of Object.keys(p.stats)) if (!key.startsWith('shell')) p.stats[key] = 99999;
    for (const shell of SHELLS) p.stats.shells[shell.id] = 1;
    for (const entry of Awards.RECORDS) p.records[entry.id] = { value: entry.low ? 2 : 100, mission: 'oase', vehicle: 'Keiler' };
    p.missions.oase.tries = 6;
    p.unlocked.paints = PAINTS.filter(paint => paint.source !== 'gegner').map(paint => paint.id);
    p.vehicles = VEHICLES.map((vehicle, n) => Object.assign(JSON.parse(JSON.stringify(p.vehicles[0])), { uid: n + 1, type: vehicle.id }));
    p.vehicles[0].loadout = Object.assign({}, p.vehicles[0].loadout, { neben: 'turmmg' });
    const hirsch = p.vehicles.filter(own => own.type === 'hirsch')[0];
    hirsch.loadout = Object.assign({}, hirsch.loadout, { neben: 'turmmg', schutz: ['nebelbecher'], modul: ['kanister', 'werkzeugkran'] });
    assert.deepEqual(Awards.AWARDS.map(entry => entry.id).filter(id => !Awards.newAwards(p).includes(id)), []);
    const view = Awards.awardsOf(fresh());
    assert.ok(view.every(entry => entry.share >= 0 && entry.share <= 1 && Awards.GROUPS.some(group => group.id === entry.group)));
    assert.ok(view.some(entry => entry.name === 'Noch verborgen'));

    const won = play(fresh(), 'erste-spur', true, { best: 44, shellsUsed: { standard: 4, spreng: 2, rauch: 1 }, shellHits: { standard: 1, spreng: 2 } });
    assert.ok(won.gained.awards.includes('grenzgaenger'));
    assert.equal(won.profile.records.wucht.value, 44);
    assert.deepEqual(won.profile.stats.shells, { standard: 4, spreng: 2, rauch: 1 });
    assert.deepEqual(Awards.shellRows(won.profile).slice(0, 4).map(row => [row.id, row.hits, row.quote]),
        [['standard', 1, 0.25], ['spreng', 2, 1], ['rauch', 0, 0], ['mehrfach', 0, -1]]);
    assert.ok(P.readProfile(won.profile));
    const broken = JSON.parse(JSON.stringify(won.profile));
    broken.stats.shellHits.spreng = 3;
    assert.equal(P.readProfile(broken), null, 'mehr Treffer als Schüsse');
    assert.deepEqual(won.gained.missions, ['zwei-am-hang']);
    assert.equal(won.profile.vehicles[0].log.wins, 1);
    assert.equal(Awards.shellRows(won.profile)[0].id, 'standard');
    assert.ok(Awards.statRows(won.profile).every(row => row.label && row.text && !/undefined|NaN/.test(row.text)));
    assert.equal(Awards.recordText('zuege', 1), '1 Zug');
});

test('«Aufgestanden» zählt nur Niederlagen vor dem ersten Sieg', () => {
    const run = results => results.reduce((p, won) => ok(play(p, 'erste-spur', won)), fresh());
    assert.equal(run([true, false, false, false]).awards.aufgestanden, undefined, 'erst gewonnen, dann verloren');
    assert.equal(run([true, false, false, false, true]).awards.aufgestanden, undefined);
    assert.equal(run([false, false, true]).awards.aufgestanden, undefined);
    assert.equal(run([false, false, false]).awards.aufgestanden, undefined);
    assert.equal(run([false, false, false, true]).awards.aufgestanden, 4);
});

test('«Hausmannskost» zählt nur Siege, in denen allein das Standardgeschoss flog', () => {
    const plain = more => ok(play(fresh(), 'erste-spur', true, more)).stats.plain;
    assert.equal(plain({ shellsUsed: { standard: 6 }, weaponShots: 0 }), 1);
    assert.equal(plain({ shellsUsed: { standard: 4 }, weaponShots: 2 }), 0, 'mit Nebenwaffe');
    assert.equal(plain({ shellsUsed: {}, weaponShots: 6 }), 0, 'nur Nebenwaffe');
    assert.equal(plain({ shellsUsed: { standard: 5, spreng: 1 }, weaponShots: 0 }), 0);
});

// ---------------------------------------------------------------------------
// Runtime environment
// ---------------------------------------------------------------------------

test('Kein Sprachmittel, das Qt nicht kennt, und kein ungesteuerter Zufall', () => {
    const banned = [/\{\s*\.\.\./, /,\s*\.\.\.\w+\s*\}/, /\?\?=/, /\|\|=/, /&&=/, /catch\s*\{/, /\basync\b|\bawait\b/, /\.(at|flat|flatMap|findLast|findLastIndex|replaceAll|trimEnd|toSorted)\(/,
        /Object\.(fromEntries|hasOwn|groupBy)/, /structuredClone|WeakMap|BigInt/, /\(\?<[=!A-Za-z]/, /\\p\{/, /console\./, /Math\.(random|sin|cos|tan|atan2|pow|exp|log|hypot)\(/, /Date\b/];
    for (const name of ['perks', 'foes', 'missions', 'rewards', 'shop', 'awards', 'profile']) {
        const code = fs.readFileSync(new URL(name + '.mjs', DIR), 'utf8').replace(/^\s*(\/\/|\*|\/\*\*).*$/gm, '');
        for (const pattern of banned) assert.ok(!pattern.test(code), name + ' enthält ' + pattern + ': ' + (code.match(pattern) || [''])[0]);
        assert.ok(!/ß/.test(code), name);
    }
});
