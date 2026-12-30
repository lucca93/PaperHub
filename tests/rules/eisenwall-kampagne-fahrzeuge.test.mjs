// IRON WALL campaign: vehicles, components, shells, paints and the calculation in fleet.mjs.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AMMO } from '../../modules/ch.paperhub.panzerschlacht/rules/arsenal.mjs';
import { TANKS } from '../../modules/ch.paperhub.panzerschlacht/rules/tanks.mjs';
import { SHELLS, CALIBRES, shellById, accepts, effectText }
    from '../../modules/ch.paperhub.panzerschlacht/rules/campaign/shells.mjs';
import { VEHICLES, CLASSES, vehicleById, classById }
    from '../../modules/ch.paperhub.panzerschlacht/rules/campaign/vehicles.mjs';
import { COMPONENTS, SLOTS, ABILITIES, componentById, partsFor, abilityOf, abilityText }
    from '../../modules/ch.paperhub.panzerschlacht/rules/campaign/components.mjs';
import { PAINTS, CAMOS, paintById, camoById } from '../../modules/ch.paperhub.panzerschlacht/rules/campaign/paints.mjs';
import { PERKS, perkBlock } from '../../modules/ch.paperhub.panzerschlacht/rules/campaign/perks.mjs';
import { statsOf, fits, fitsShells, cargoOf, ratingOf, startLoadout, swap, partsOf, describe, compare, budgetsOf,
    partTraits, shellTraits, upgradesFor, LIMITS } from '../../modules/ch.paperhub.panzerschlacht/rules/campaign/fleet.mjs';

const FOLDER = new URL('../../modules/ch.paperhub.panzerschlacht/rules/campaign/', import.meta.url);
const SOURCES = ['shells', 'vehicles', 'components', 'fleet', 'paints'];

const VEHICLE_IDS = ('luchs hermelin sperber keiler gams hirsch wisent auerochs findling kranich reiher rohrdommel '
    + 'maulwurf salamander molch polarlicht quecksilber gewitter nachtfalter graubart donnerkeil').split(' ');
const SHELL_IDS = ('standard spreng mehrfach abprall bohr gelaende streu rauch splitter emp brand energie lanze stoss '
    + 'leucht').split(' ');
const LOOKS = {
    kanone: 'kurz lang schwer haubitze zwilling spule', neben: 'mg werfer flamme rakete',
    panzerung: 'blank platten schuerzen keramik kaefig', motor: 'diesel doppelauspuff turbine reaktor',
    fahrwerk: 'feder balken hydraulik', ketten: 'normal breit stollen leise', ziel: 'visier periskop optik radar',
    lager: 'kiste magazin trommel', tank: 'intern faesser panzertank', schutz: 'nebel aktiv schild loescher',
    modul: 'funk kran drohne spaten batterie ersatz stuetzen'
};
const EFFECTS = ('hp armor resist force blast spread preview reach fuel climb ap cargo power supply stability calibres '
    + 'recoil').split(' ');
const LOWER_IS_BETTER = ['spread', 'recoil'];
const FIXED = SLOTS.filter(slot => slot.fixed).map(slot => slot.id);

function unique(list) {
    return new Set(list).size === list.length;
}

function start(id) {
    const vehicle = vehicleById(id);
    return statsOf(vehicle, startLoadout(vehicle), null, null);
}

/** Is a at least as good as b in every value and better in one? */
function beats(a, b) {
    let better = false;
    for (const key of Object.keys(a)) {
        if (a[key] < b[key]) return false;
        if (a[key] > b[key]) better = true;
    }
    return better;
}

// ---------------------------------------------------------------------------
// Lists and references
// ---------------------------------------------------------------------------

test('Fahrzeuge: Kennungen, Klassen, Verweise und Preise', () => {
    assert.deepEqual(VEHICLES.map(v => v.id).sort(), VEHICLE_IDS.slice().sort());
    for (const tank of TANKS) assert.ok(vehicleById(tank.id), tank.id + ' aus dem Duell fehlt');
    for (const klass of CLASSES) assert.ok(VEHICLES.filter(v => v.klass === klass.id).length >= 2, klass.id);
    assert.deepEqual(VEHICLES.filter(v => v.collect).map(v => v.id).sort(), ['donnerkeil', 'graubart', 'nachtfalter']);
    for (const v of VEHICLES) {
        assert.ok(classById(v.klass), v.id);
        assert.ok(['laden', 'beute'].includes(v.source) && (v.source === 'beute') === v.collect, v.id);
        for (const key of ['name', 'role', 'note', 'pro', 'contra']) assert.ok(v[key].length > 3, v.id + ' ' + key);
        assert.ok(v.rank >= 1 && v.rank <= 20 && v.price >= 1500 && v.price <= 26000, v.id);
        assert.ok(v.plugs.neben <= 1 && v.plugs.schutz <= 2 && v.plugs.modul >= 1 && v.plugs.modul <= 3, v.id);
        assert.deepEqual(Object.keys(v.start).sort(), FIXED.slice().sort(), v.id);
        for (const slot of FIXED) assert.equal(componentById(v.start[slot]).slot, slot, v.id + ' ' + slot);
    }
    assert.equal(vehicleById('panther'), null);
});

test('Bauteile: Anzahl, Plätze, Aussehen, Preise und erlaubte Wirkungen', () => {
    assert.ok(COMPONENTS.length >= 60, String(COMPONENTS.length));
    assert.ok(unique(COMPONENTS.map(part => part.id)));
    assert.ok(COMPONENTS.filter(part => part.rarity !== 'normal').length >= 8);
    assert.deepEqual(SLOTS.map(slot => slot.id), Object.keys(LOOKS));
    for (const slot of SLOTS) {
        const parts = partsFor(slot.id);
        assert.ok(parts.length >= 4, slot.id);
        for (const look of LOOKS[slot.id].split(' ')) assert.ok(parts.some(part => part.look === look), slot.id + ' ' + look);
        const grades = parts.map(part => part.grade);
        assert.ok(!unique(grades), slot.id + ' hat Alternativen gleicher Stufe');
    }
    for (const part of COMPONENTS) {
        assert.ok(LOOKS[part.slot].split(' ').includes(part.look), part.id + ' ' + part.look);
        assert.ok(part.price >= 200 && part.price <= 6000, part.id);
        assert.ok(part.grade >= 1 && part.grade <= 4 && part.rank >= 1 && part.rank <= 20, part.id);
        assert.ok(['normal', 'selten', 'einzigartig'].includes(part.rarity), part.id);
        assert.ok(['laden', 'beute'].includes(part.source), part.id);
        if (part.rarity === 'einzigartig') assert.equal(part.source, 'beute', part.id);
        assert.ok(part.weight > 0 && Number.isInteger(part.energy) && part.energy >= 0, part.id);
        assert.ok(part.name.length > 3 && part.note.length > 10 && part.note.length <= 80, part.id);
        if (part.classes) for (const klass of part.classes) assert.ok(classById(klass), part.id);
        for (const key of Object.keys(part.effects)) {
            assert.ok(EFFECTS.includes(key), part.id + ' ' + key);
            if (key !== 'calibres') assert.ok(Number.isFinite(part.effects[key]) && part.effects[key] !== 0, part.id + ' ' + key);
        }
        assert.equal(part.weapon !== null, part.slot === 'neben', part.id);
        if (part.ability) assert.ok(['schutz', 'modul'].includes(part.slot), part.id);
        if (part.slot === 'kanone') {
            for (const id of part.effects.calibres) assert.ok(CALIBRES.some(entry => entry.id === id), part.id);
        }
    }
});

test('Fähigkeiten und Nebenwaffen sind vollständig beschrieben', () => {
    const used = COMPONENTS.filter(part => part.ability).map(part => part.ability.kind);
    for (const { kind } of ABILITIES) assert.ok(used.includes(kind), kind + ' hat kein Bauteil');
    for (const source of COMPONENTS.concat(PERKS).filter(entry => entry.ability)) {
        const ability = abilityOf(source.ability);
        assert.ok(ability && ability.stock >= 1 && [1, 2].includes(ability.ap), source.id);
        assert.ok(ability.name.length > 3 && ability.note.length > 10, source.id);
        assert.doesNotMatch(ability.note, /undefined|NaN/, source.id);
    }
    for (const part of partsFor('neben')) {
        const w = part.weapon;
        for (const key of ['direct', 'blast', 'radius', 'crater', 'accuracy', 'stock', 'ap', 'maxPower']) {
            assert.ok(Number.isFinite(w[key]), part.id + ' ' + key);
        }
        assert.ok(w.id === part.id && [1, 2].includes(w.ap) && w.stock >= 1, part.id);
        assert.ok(w.harmless || w.direct > 0, part.id);
    }
    assert.equal(abilityOf({ kind: 'gibtsnicht' }), null);
    assert.equal(abilityText({ kind: 'gibtsnicht' }), '');
});

test('Geschosse: Kennungen, Wirkungen, Kaliber und Preise', () => {
    assert.deepEqual(SHELLS.map(shell => shell.id), SHELL_IDS);
    for (const ammo of AMMO) assert.ok(shellById(ammo.id), ammo.id);
    const standard = shellById('standard');
    assert.deepEqual([standard.price, standard.weight, standard.direct], [0, 0, 30]);
    for (const shell of SHELLS) {
        assert.ok(shell.short.length <= 10 && shell.note.length <= 70, shell.id);
        assert.ok(CALIBRES.some(entry => entry.id === shell.calibre), shell.id);
        assert.ok(COMPONENTS.some(part => part.slot === 'kanone' && part.source === 'laden'
            && accepts(part.effects.calibres, shell)), shell.id + ' passt in kein käufliches Rohr');
        assert.ok(accepts([], shell) === (shell.id === 'standard'), shell.id);
        if (shell.effect) assert.ok(effectText(shell.effect).length > 5, shell.id);
        if (shell.id !== 'standard') assert.ok(shell.price > 0 && shell.weight > 0, shell.id);
        if (shell.harmless) assert.ok(shell.effect, shell.id + ' wäre wirkungslos');
    }
    assert.equal(effectText(null), '');
});

test('Lackierungen und Tarnmuster', () => {
    assert.deepEqual(PAINTS.map(p => p.id).sort(),
        'garde krone kupfer nacht oliv rost sand schnee stahl tanne'.split(' '));
    assert.deepEqual(CAMOS.map(c => c.id).sort(), 'flecken keine raster splitter streifen wolken'.split(' '));
    for (const entry of PAINTS.concat(CAMOS)) {
        assert.ok(['frei', 'laden', 'beute', 'gegner'].includes(entry.source), entry.id);
        assert.equal(entry.source === 'frei' || entry.source === 'gegner', entry.price === 0, entry.id);
    }
    assert.equal(paintById('garde').source, 'gegner');
    assert.equal(camoById('fleck'), null);
});

// ---------------------------------------------------------------------------
// Balance
// ---------------------------------------------------------------------------

function vehicleValues(v) {
    const s = start(v.id);
    return {
        hp: s.hp, armor: s.armor, resist: s.resist, force: s.force, blast: s.blast, spread: -s.spread, preview: s.preview,
        reach: s.reach, fuel: s.fuel, climb: s.climb, ap: s.ap, cargo: s.cargo, stability: s.stability, light: -v.base.chassis,
        neben: v.plugs.neben, schutz: v.plugs.schutz, modul: v.plugs.modul
    };
}

test('kein Fahrzeug überbietet ein anderes in allen Werten', () => {
    const values = VEHICLES.map(v => vehicleValues(v));
    for (let a = 0; a < VEHICLES.length; a += 1) {
        for (let b = 0; b < VEHICLES.length; b += 1) {
            if (a !== b) assert.ok(!beats(values[a], values[b]), VEHICLES[a].id + ' überbietet ' + VEHICLES[b].id);
        }
    }
});

/** All values of a part, greater = better. */
function partValues(part) {
    const values = { weight: -part.weight, energy: -part.energy };
    for (const key of EFFECTS) {
        if (key === 'calibres') continue;
        values[key] = (part.effects[key] || 0) * (LOWER_IS_BETTER.includes(key) ? -1 : 1);
    }
    for (const { id } of CALIBRES) values['calibre-' + id] = (part.effects.calibres || []).includes(id) ? 1 : 0;
    for (const { id } of CLASSES) values['class-' + id] = !part.classes || part.classes.includes(id) ? 1 : 0;
    for (const entry of ABILITIES) {
        const own = part.ability && part.ability.kind === entry.kind ? abilityOf(part.ability) : null;
        for (const key of Object.keys(entry.base)) {
            values[entry.kind + '-' + key] = own ? (key === 'ap' ? 10 - own.ap : own[key]) : 0;
        }
    }
    const w = part.weapon;
    if (w) {
        for (const key of ['direct', 'blast', 'radius', 'stock', 'fan', 'maxPower']) values['weapon-' + key] = w[key] || 0;
        values['weapon-ap'] = -w.ap;
        values['weapon-accuracy'] = -w.accuracy;
        for (const kind of ['rauch', 'brand', 'lanze']) values['weapon-' + kind] = w.effect && w.effect.kind === kind ? 1 : 0;
    }
    return values;
}

test('kein Teil überbietet ein anderes auf demselben Platz in allen Werten', () => {
    for (const slot of SLOTS) {
        const parts = partsFor(slot.id);
        for (const a of parts) {
            for (const b of parts) {
                if (a !== b) assert.ok(!beats(partValues(a), partValues(b)), a.id + ' überbietet ' + b.id);
            }
        }
    }
});

test('kein Geschoss wird von einem billigeren in allen Werten überboten', () => {
    const values = shell => ({
        direct: shell.direct * (shell.fan || shell.split || 1), blast: shell.blast * (shell.fan || shell.split || 1),
        radius: shell.radius, crater: shell.crater, accuracy: -shell.accuracy, weight: -shell.weight,
        bounces: shell.bounces || 0, drill: shell.drill || 0, split: shell.split || 0, fan: shell.fan || 0,
        effect: shell.effect ? SHELL_IDS.indexOf(shell.id) + 1 : 0
    });
    for (const a of SHELLS) {
        for (const b of SHELLS) {
            if (a !== b && a.price <= b.price && !b.effect) {
                assert.ok(!beats(values(a), values(b)), a.id + ' überbietet ' + b.id);
            }
        }
    }
});

test('jedes Teil verändert im Gefecht mindestens einen Wert', () => {
    const inBattle = s => JSON.stringify([s.hp, s.armor, s.resist, s.force, s.blast, s.spread, s.preview, s.reach, s.fuel,
        s.climb, s.ap, s.cargo, s.calibres, s.weapon, s.abilities]);
    for (const part of COMPONENTS) {
        const rides = VEHICLES.filter(v => (!part.classes || part.classes.includes(v.klass))
            && (SLOTS.find(slot => slot.id === part.slot).fixed || v.plugs[part.slot] > 0));
        assert.ok(rides.length > 0, part.id + ' passt nirgends');
        // The basic part is measured against another of the same slot, all others against the basic part.
        const vehicle = rides[0];
        const base = startLoadout(vehicle);
        const other = part.id === base[part.slot] ? swap(base, part.slot, partsFor(part.slot).find(p => p !== part).id) : base;
        const heavy = swap(other, 'kanone', part.slot === 'kanone' ? other.kanone : 'jagdrohr');   // recoil, so that stance counts
        const before = statsOf(vehicle, heavy), after = statsOf(vehicle, swap(heavy, part.slot, part.id));
        if (part.effects.supply && part.slot === 'modul') assert.ok(after.supply > before.supply, part.id);
        else assert.notEqual(inBattle(after), inBattle(before), part.id);
        assert.ok(partTraits(part).some(trait => !['weight', 'energy'].includes(trait.key)), part.id);
    }
});

test('der Keiler ab Werk entspricht dem Keiler aus dem Duell', () => {
    const s = start('keiler'), duel = TANKS.find(tank => tank.id === 'keiler');
    assert.equal(s.hp, duel.hp);
    assert.equal(s.armor, duel.armor);
    assert.equal(s.force, 1);
    assert.equal(s.blast, 1);
    assert.equal(s.preview, duel.bonus.preview);
    assert.equal(s.ap, 3);
    assert.ok(Math.abs(s.reach - duel.reach) <= 5, String(s.reach));
    assert.ok(Math.abs(s.fuel - duel.fuel) <= 15, String(s.fuel));
    assert.ok(Math.abs(s.climb - duel.maxClimb) <= 1, String(s.climb));
    assert.equal(ratingOf(s), 100);
});

// good, affordable equipment without unique parts
const FINISHED = {
    hirsch: { panzerung: 'verbundplatten', motor: 'turbine', ziel: 'waermeoptik', kanone: 'langrohr', fahrwerk: 'drehstabwerk',
        lager: 'leichtmagazin', tank: 'panzertank', neben: 'schwermg', schutz: ['abfangwerfer'], modul: ['werkzeugkran', 'ersatzglieder'] },
    findling: { panzerung: 'verbundplatten', motor: 'grossturbine', ziel: 'waermeoptik', tank: 'panzertank', neben: 'granatwerfer',
        schutz: ['schildprojektor', 'splitterschutz'], modul: ['raeumspaten'] },
    rohrdommel: { panzerung: 'verbundplatten', motor: 'grossturbine', ziel: 'bahnradar', kanone: 'donnermoerser',
        neben: 'granatwerfer', schutz: ['nebelgenerator'], modul: ['werkzeugkran', 'raeumspaten'] },
    quecksilber: { panzerung: 'keramik', motor: 'turbine', fahrwerk: 'drehstabwerk', ketten: 'fluesterband', kanone: 'langrohr', ziel: 'waermeoptik', neben: 'schwermg',
        schutz: ['splitterschutz'], modul: ['werkzeugkran', 'funkpeiler'] },
    gewitter: { panzerung: 'keramik', motor: 'grossturbine', kanone: 'langrohr', ziel: 'waermeoptik', fahrwerk: 'drehstabwerk', neben: 'raketenrohr',
        schutz: ['schildprojektor', 'splitterschutz'], modul: ['werkzeugkran', 'funkpeiler'] }
};

test('ein ausgebautes spätes Fahrzeug hat rund den doppelten Kampfwert des Keilers', () => {
    for (const id of Object.keys(FINISHED)) {
        const vehicle = vehicleById(id), loadout = Object.assign(startLoadout(vehicle), FINISHED[id]);
        assert.deepEqual(fits(vehicle, loadout), [], id);
        const rating = ratingOf(statsOf(vehicle, loadout));
        assert.ok(rating >= 175 && rating <= 235, id + ' ' + rating);
        assert.ok(rating > ratingOf(start(id)) * 1.2, id + ' gewinnt durch den Ausbau');
    }
});

// ---------------------------------------------------------------------------
// Calculating
// ---------------------------------------------------------------------------

function checkStats(s, where) {
    for (const key of Object.keys(LIMITS)) assert.ok(s[key] >= LIMITS[key][0] && s[key] <= LIMITS[key][1], where + ' ' + key + ' ' + s[key]);
    for (const key of ['hp', 'force', 'blast', 'reach', 'fuel', 'climb', 'cargo', 'load', 'power', 'ratio', 'energy', 'supply',
        'recoil', 'stability', 'size']) assert.ok(Number.isFinite(s[key]) && s[key] >= 0, where + ' ' + key + ' ' + s[key]);
    assert.ok(s.hp >= 60 && s.reach >= 15 && s.climb >= 15 && s.fuel >= 50, where);
    assert.ok(s.calibres.length > 0, where);
}

test('jedes Fahrzeug ist ab Werk gültig und hält die Grenzen ein', () => {
    for (const v of VEHICLES) {
        const loadout = startLoadout(v);
        assert.deepEqual(fits(v, loadout), [], v.id);
        const s = statsOf(v, loadout);
        checkStats(s, v.id);
        assert.ok(s.ratio >= 0.88 && s.ratio <= 1.35, v.id + ' ' + s.ratio);
        assert.ok(fitsShells(s, { standard: 1 }).length === 0, v.id);
    }
});

test('alle Werte bleiben auch bei beliebigen Einbauten und allen Fertigkeiten in den Grenzen', () => {
    let seed = 11;
    const pick = list => {
        seed = (seed * 16807) % 2147483647;
        return list[seed % list.length];
    };
    const all = PERKS.map(perk => perk.id);
    for (let n = 0; n < 600; n += 1) {
        const v = pick(VEHICLES);
        let loadout = startLoadout(v);
        for (const slot of SLOTS) {
            const places = slot.fixed ? 1 : v.plugs[slot.id];
            for (let i = 0; i < places; i += 1) loadout = swap(loadout, slot.id, pick(partsFor(slot.id)).id, i);
        }
        const s = statsOf(v, loadout, n % 2 ? all : null, { spreng: n % 5 });
        checkStats(s, v.id + ' ' + JSON.stringify(loadout));
        assert.doesNotMatch(JSON.stringify([describe(s), budgetsOf(s), fits(v, loadout)]), /NaN|undefined|null/);
    }
});

test('jedes Fahrzeug hat mindestens drei deutlich verschiedene gültige Ausstattungen', () => {
    const goals = {
        schutz: s => s.hp / (1 - s.armor) + 20 * s.resist,
        genau: s => 40 * s.preview - 12 * s.spread,
        weite: s => s.reach + s.climb + s.fuel / 20
    };
    for (const v of VEHICLES) {
        const built = {};
        for (const goal of Object.keys(goals)) {
            const score = loadout => goals[goal](statsOf(v, loadout));
            let best = startLoadout(v);
            for (const motor of [v.start.motor, 'lichtmaschine', 'turbine', 'grossturbine']) {
                let tried = swap(startLoadout(v), 'motor', motor);
                if (fits(v, tried).length > 0) continue;
                for (const slot of FIXED.filter(id => id !== 'motor')) {
                    for (const part of partsFor(slot)) {
                        if (part.source === 'beute') continue;
                        const next = swap(tried, slot, part.id);
                        if (fits(v, next).length === 0 && score(next) > score(tried)) tried = next;
                    }
                }
                if (score(tried) > score(best)) best = tried;
            }
            assert.deepEqual(fits(v, best), [], v.id);
            built[goal] = { loadout: best, stats: statsOf(v, best) };
        }
        for (const goal of Object.keys(goals)) {
            for (const other of Object.keys(goals)) {
                if (goal === other) continue;
                const a = built[goal], b = built[other];
                assert.ok(goals[goal](a.stats) > goals[goal](b.stats), v.id + ': ' + goal + ' gegen ' + other);
                const different = FIXED.filter(slot => a.loadout[slot] !== b.loadout[slot]).length;
                assert.ok(different >= 3, v.id + ': ' + goal + ' und ' + other + ' gleichen sich');
            }
        }
        assert.ok(goals.schutz(built.schutz.stats) > 1.06 * goals.schutz(built.genau.stats), v.id);
        assert.ok(built.genau.stats.spread < built.schutz.stats.spread - 0.4, v.id);
        assert.ok(built.weite.stats.reach > 1.2 * built.schutz.stats.reach, v.id);
    }
});

test('Gewicht: Überlast bremst stufenlos, Überschuss hilft nur begrenzt', () => {
    const keiler = vehicleById('keiler'), base = startLoadout(keiler);
    const light = statsOf(keiler, base), heavy = statsOf(keiler, swap(base, 'panzerung', 'verbundplatten'));
    assert.ok(heavy.ratio < 1 && heavy.reach < light.reach && heavy.climb < light.climb && heavy.fuel < light.fuel);
    const strong = statsOf(keiler, swap(base, 'motor', 'grossturbine'));
    assert.ok(strong.ratio > 1.8 && strong.reach > light.reach && strong.reach < 1.25 * light.reach);
    let last = Infinity;
    for (let n = 0; n <= 20; n += 1) {
        const s = statsOf(keiler, base, null, { spreng: n });
        assert.ok(s.reach <= last && last - s.reach < 6 || n === 0, 'kein Sprung bei ' + n);
        last = s.reach;
    }
    assert.ok(last < light.reach, 'Munition wiegt');
    assert.match(fits(vehicleById('wisent'), swap(startLoadout(vehicleById('wisent')), 'motor', 'kleindiesel'))[0], /^Zu schwer/);
});

test('Strom: mehr Verbrauch als Vorrat ist ungültig, eine Batterie hilft', () => {
    const keiler = vehicleById('keiler');
    const hungry = swap(startLoadout(keiler), 'ziel', 'feuerleitrechner');
    assert.match(fits(keiler, hungry)[0], /^Zu wenig Strom/);
    assert.deepEqual(fits(keiler, swap(hungry, 'modul', 'zusatzbatterie')), []);
    assert.deepEqual(fits(keiler, hungry, ['sparschaltung']), [], 'Fertigkeiten zählen mit');
    assert.equal(budgetsOf(statsOf(keiler, hungry))[1].ok, false);
});

test('Rückstoss: was der Stand nicht auffängt, streut', () => {
    const keiler = vehicleById('keiler');
    const storm = swap(startLoadout(keiler), 'kanone', 'sturmkanone');
    const loose = statsOf(keiler, storm), firm = statsOf(keiler, swap(storm, 'fahrwerk', 'balkenfahrwerk'));
    assert.ok(loose.recoil > loose.stability && firm.recoil <= firm.stability + 1);
    assert.ok(firm.spread < loose.spread - 0.3);
    assert.ok(budgetsOf(loose)[2].note.startsWith('Streuung +'));
});

test('ungültige Einbauten nennen den Grund', () => {
    const luchs = vehicleById('luchs'), molch = vehicleById('molch');
    const reason = (vehicle, change) => fits(vehicle, Object.assign(startLoadout(vehicle), change)).join(' ');
    assert.match(reason(luchs, { panzerung: 'wallpanzer' }), /nur für schwere und Spezialpanzer/);
    assert.match(reason(luchs, { kanone: 'steilhaubitze' }), /nur für schwere, Artillerie- und Spezialpanzer/);
    assert.match(reason(luchs, { motor: '' }), /Motor fehlt/);
    assert.match(reason(luchs, { motor: 'visier' }), /unbekanntes Teil/);
    assert.match(reason(luchs, { motor: 'warp' }), /unbekanntes Teil/);
    assert.match(reason(luchs, { schutz: ['nebelbecher'] }), /1 Teile auf keinem Platz|auf keinem Platz/);
    assert.match(reason(molch, { neben: 'turmmg' }), /keinen Platz für eine Nebenwaffe/);
    assert.match(reason(molch, { modul: ['kanister', 'kanister'] }), /schon eingebaut/);
    assert.match(reason(molch, { modul: ['werkzeugkran', 'werkstattkran'] }), /dieselbe Aufgabe/);
    assert.match(reason(molch, { modul: ['kanister', 'langmast', 'raeumspaten', 'bergewinde'] }), /4 Teile auf 3 Plätzen/);
});

test('Munition: Kaliber und Platz im Lager', () => {
    const s = start('keiler');
    assert.deepEqual(fitsShells(s, { spreng: 2, mehrfach: 1 }), []);
    assert.match(fitsShells(s, { gelaende: 1 })[0], /passt nicht in dieses Rohr/);
    assert.match(fitsShells(s, { spreng: 9 })[0], /^Das Lager fasst 14, geladen sind 27/);
    assert.match(fitsShells(s, { zauber: 1 })[0], /Unbekanntes Geschoss/);
    assert.deepEqual(fitsShells(s, { gelaende: 0 }), []);
    assert.equal(cargoOf({ spreng: 2, rauch: 3, standard: 50 }), 12);
    assert.equal(cargoOf(null), 0);
});

test('Fertigkeiten wirken wie Bauteile, gleiche Fähigkeiten zählen zusammen', () => {
    const keiler = vehicleById('keiler'), base = startLoadout(keiler);
    const plain = statsOf(keiler, base), skilled = statsOf(keiler, base, ['dichte-naehte', 'ruhige-hand']);
    assert.ok(skilled.hp > plain.hp && skilled.spread < plain.spread);
    const crane = swap(base, 'modul', 'werkzeugkran');
    assert.equal(statsOf(keiler, crane).abilities[0].stock, 1);
    const both = statsOf(keiler, crane, ['notreparatur', 'volle-schraenke']).abilities;
    assert.equal(both.length, 1);
    assert.equal(both[0].stock, 3, 'Kran 1, volle Schränke 1, Fertigkeit 1');
    assert.equal(both[0].amount, 28);
    assert.equal(statsOf(keiler, base, ['meisterschuss']).abilities[0].preview, 0.6, 'fehlende Zahlen aus der Vorgabe');
});

test('zwanzig Fertigkeitspunkte helfen spürbar, geben aber keine Übermacht', () => {
    for (const vehicle of VEHICLES) {
        const fit = startLoadout(vehicle), value = ids => ratingOf(statsOf(vehicle, fit, ids)), base = value([]);
        let own = [], points = 20;
        for (;;) {
            const open = PERKS.filter(perk => perkBlock(own, perk.id, points) === '')
                .map(perk => ({ id: perk.id, cost: perk.cost, gain: (value(own.concat([perk.id])) - value(own)) / perk.cost }))
                .sort((a, b) => b.gain - a.gain || (a.id < b.id ? -1 : 1));
            if (open.length === 0) break;
            own = own.concat([open[0].id]);
            points -= open[0].cost;
        }
        const more = value(own) / base - 1;
        // The full build-out with components doubles the combat rating, see above. What is learned stays clearly below.
        assert.ok(more > 0.3 && more < 0.65, vehicle.id + ': ' + Math.round(100 * more) + ' % mehr Kampfwert');
    }
});

test('rechnen verändert weder Ausstattung noch Daten', () => {
    const v = vehicleById('hirsch'), loadout = Object.assign(startLoadout(v), FINISHED.hirsch);
    const text = JSON.stringify(loadout);
    const first = JSON.stringify(statsOf(v, loadout, ['notreparatur'], { spreng: 2 }));
    swap(loadout, 'modul', '', 0);
    upgradesFor(v, loadout, 'modul', { index: 1 });
    assert.equal(JSON.stringify(loadout), text);
    assert.equal(JSON.stringify(statsOf(v, loadout, ['notreparatur'], { spreng: 2 })), first);
    assert.equal(JSON.stringify(JSON.parse(first)), first, 'Werte sind reines JSON');
    assert.equal(partsOf(loadout).length, 12);
    for (const entry of SHELLS.concat(COMPONENTS, VEHICLES)) assert.ok(Object.isFrozen(entry), entry.id);
});

// ---------------------------------------------------------------------------
// Displays
// ---------------------------------------------------------------------------

test('Beschreibung: fertige Texte und Balken', () => {
    const rows = {};
    for (const row of describe(start('keiler'))) rows[row.key] = row;
    assert.equal(rows.hp.text, '100 LP');
    assert.equal(rows.armor.text, '5 %');
    assert.equal(rows.spread.text, '± 2°');
    assert.equal(rows.reach.text, '91 m je AP');
    assert.equal(rows.ap.text, '3 AP');
    for (const v of VEHICLES) {
        for (const row of describe(start(v.id))) {
            assert.ok(row.share >= 0 && row.share <= 1 && row.label && row.note && row.text, v.id + ' ' + row.key);
        }
    }
    const better = describe(start('reiher')).find(row => row.key === 'spread');
    assert.ok(better.share > rows.spread.share, 'weniger Streuung gibt den längeren Balken');
});

test('Vergleich: Richtung, Texte und Grössen', () => {
    const keiler = vehicleById('keiler'), base = startLoadout(keiler), before = statsOf(keiler, base);
    const row = (loadout, key) => compare(before, statsOf(keiler, loadout)).find(entry => entry.key === key);
    assert.ok(compare(before, before).every(entry => entry.better === 0 && !entry.changed && entry.text === ''));

    const optics = row(swap(base, 'ziel', 'schnittbild'), 'spread');
    assert.deepEqual([optics.better, optics.text, optics.from, optics.to], [1, '−0.35°', '± 2°', '± 1.65°']);
    const plates = swap(base, 'panzerung', 'verbundplatten');
    assert.deepEqual([row(plates, 'armor').better, row(plates, 'armor').text], [1, '+6 %']);
    assert.equal(row(plates, 'reach').better, -1);
    assert.ok(row(plates, 'reach').text.startsWith('−'));
    assert.equal(row(plates, 'ratio').better, -1);

    const storm = row(swap(base, 'kanone', 'sturmkanone'), 'calibres');
    assert.deepEqual([storm.better, storm.text], [0, 'neu schwer, ohne leicht']);
    assert.equal(row(swap(base, 'kanone', 'wechselrohr'), 'calibres').better, 1);
    const gun = row(swap(base, 'neben', 'turmmg'), 'weapon');
    assert.deepEqual([gun.better, gun.from, gun.to, gun.text], [1, 'keine', 'Turm-MG', '7 LP Schaden, 8 Schuss für je 1 AP']);
    const crane = row(swap(base, 'modul', 'werkzeugkran'), 'ability-reparatur');
    assert.deepEqual([crane.better, crane.to, crane.text], [1, '1 × für 2 AP', 'Gibt 28 Lebenspunkte zurück.']);
    const gone = compare(statsOf(keiler, swap(base, 'modul', 'werkzeugkran')), before).find(entry => entry.key === 'ability-reparatur');
    assert.deepEqual([gone.better, gone.text], [-1, 'entfällt']);
});

test('Werkstatt: jedes Angebot eines Platzes ist durchgerechnet', () => {
    const molch = vehicleById('molch');
    const loadout = Object.assign(startLoadout(molch), { modul: ['kanister', 'langmast'] });
    for (const slot of SLOTS) {
        const offers = upgradesFor(molch, loadout, slot.id, { shells: { spreng: 1 } });
        assert.ok(offers.length > 0, slot.id);
        assert.ok(offers.filter(offer => offer.installed).length === (slot.fixed ? 1 : 0), slot.id);
        for (const offer of offers) {
            assert.equal(offer.installed && offer.changes.length > 0, false, offer.part.id);
            assert.ok(offer.changes.every(row => row.changed && row.label && row.text), offer.part.id);
            assert.doesNotMatch(JSON.stringify(offer.changes), /NaN|undefined/, offer.part.id);
        }
    }
    const second = upgradesFor(molch, loadout, 'modul', { index: 1 });
    assert.equal(second.find(offer => offer.installed).part.id, 'langmast');
    assert.match(second.find(offer => offer.part.id === 'kanister').reasons[0], /schon eingebaut/);
    assert.deepEqual(swap(loadout, 'modul', '', 0).modul, ['langmast']);
    assert.equal(upgradesFor(molch, loadout, 'neben')[0].reasons.length, 1, 'Molch hat keine Nebenwaffe');
});

test('Budgets und Karten sprechen Klartext', () => {
    const [weight, power, recoil] = budgetsOf(start('keiler'));
    assert.deepEqual([weight.text, weight.ok, weight.note], ['31.9 t von 34 t', true, 'Kraft übrig: Fahrweite +4 %']);
    assert.deepEqual([power.text, power.note], ['1 von 9', 'Noch 8 frei']);
    assert.deepEqual([recoil.text, recoil.ok], ['12 bei Stand 13', true]);
    for (const part of COMPONENTS) {
        for (const trait of partTraits(part)) {
            assert.ok(trait.label && trait.text && [1, 0, -1].includes(trait.better), part.id);
            assert.doesNotMatch(trait.text + trait.label, /NaN|undefined/, part.id);
        }
    }
    const heavy = partTraits(componentById('wallpanzer')).map(trait => trait.better);
    assert.ok(heavy.includes(1) && heavy.includes(-1));
    for (const shell of SHELLS) assert.doesNotMatch(JSON.stringify(shellTraits(shell)), /NaN|undefined/, shell.id);
    assert.equal(shellTraits(shellById('mehrfach'))[0].text, '3 × 13 LP');
});

test('Quelltext: für Qt geeignet und in Schweizer Schreibweise', () => {
    for (const name of SOURCES) {
        const source = readFileSync(new URL(name + '.mjs', FOLDER), 'utf8');
        assert.notEqual(source.charCodeAt(0), 0xfeff, name);
        assert.doesNotMatch(source, /ß|\t|!'|–|—/, name);
        assert.doesNotMatch(source, /Math\.(random|sin|cos|pow)|console|\?\?=|WeakMap|structuredClone|Object\.fromEntries/, name);
        assert.doesNotMatch(source, /\.(at|flat|flatMap|findLast|replaceAll|trimEnd)\(|[{,]\s*\.\.\.\w+\s*[,}]|catch\s*\{/, name);
        for (const [, text] of source.matchAll(/(?:name|note|pro|contra|role): '([^']+)'/g)) {
            assert.doesNotMatch(text.replace(/[aeäq]ue/gi, ''), /ae|oe|ue/i, name + ': ' + text);
        }
    }
});
