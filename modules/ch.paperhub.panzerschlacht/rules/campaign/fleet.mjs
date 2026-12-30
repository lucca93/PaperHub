// IRON WALL campaign: vehicle, parts, skills and ammunition become the stats in battle.
//
// Calculating
//   statsOf(vehicle, loadout, perks, shells)   stats as in the design, section 6
//          perks   IDs of the skills, or null
//          shells  { id: n } loaded special shells, or null, their weight counts towards the load
//   fits(vehicle, loadout, perks)      reasons why the installation is invalid, empty = valid
//   fitsShells(stats, shells)          reasons why the load does not work, empty = valid
//   cargoOf(shells)                    occupied space in the ammunition store
//   ratingOf(stats)                    combat rating, 100 = Keiler with basic equipment
//   LIMITS                             limits of the stats
// Refitting
//   startLoadout(vehicle)              basic equipment with empty free slots
//   swap(loadout, slot, id, index)     new installation, '' empties a free slot
//   partsOf(loadout)                   [{ slot, index, part }] of the installed parts
// Displays, all texts complete with unit
//   describe(stats)                    [{ key, label, value, text, share, note }]
//   compare(before, after)             [{ key, label, before, after, from, to, better, changed, text }]
//   budgetsOf(stats)                   weight, power, recoil: [{ key, label, used, limit, text, share, ok, note }]
//   partTraits(part), shellTraits(shell)   pros and cons for cards: [{ key, label, text, better }]
//   upgradesFor(vehicle, loadout, slot, options)   all parts of a slot, already calculated through:
//          [{ part, installed, reasons, stats, changes }], options = { perks, shells, index }

import { componentById, partsFor, slotById, abilityOf, SLOTS } from './components.mjs';
import { vehicleById, classById } from './vehicles.mjs';
import { shellById, accepts, effectText, CALIBRES } from './shells.mjs';
import { perkEffects, perkAbilities } from './perks.mjs';

export const LIMITS = Object.freeze({
    armor: Object.freeze([0, 0.45]), resist: Object.freeze([0, 0.7]), spread: Object.freeze([0.2, 4]),
    ap: Object.freeze([2, 5]), preview: Object.freeze([0.1, 0.6])
});

const ADDED = ['hp', 'armor', 'resist', 'force', 'blast', 'spread', 'preview', 'reach', 'fuel', 'climb', 'ap',
    'cargo', 'stability', 'recoil', 'power', 'supply'];
const FIXED = SLOTS.filter(slot => slot.fixed).map(slot => slot.id);
const LISTS = ['schutz', 'modul'];

/** Tonnes per slot in the ammunition store. */
const SHELL_LOAD = 0.1;
/** Degrees of scatter per point of recoil that the stance does not absorb. */
const KICK = 0.07;
const LEAST_REACH = 15;
/** Below this the engine no longer moves the empty vehicle, the installation is invalid. */
const LEAST_RATIO = 0.8;

const SCALES = [1, 10, 100, 1000];

function tidy(value, digits) {
    const scale = SCALES[digits];
    return Math.round(value * scale) / scale + 0;
}

function clamp(value, limits) {
    return Math.max(limits[0], Math.min(limits[1], value));
}

// ---------------------------------------------------------------------------
// Calculating
// ---------------------------------------------------------------------------

export function partsOf(loadout) {
    const found = [];
    for (const slot of SLOTS) {
        const ids = LISTS.includes(slot.id) ? loadout[slot.id] || [] : [loadout[slot.id]];
        ids.forEach((id, index) => {
            const part = id ? componentById(id) : null;
            if (part !== null) found.push({ slot: slot.id, index: index, part: part });
        });
    }
    return found;
}

export function cargoOf(shells) {
    let used = 0;
    for (const id of Object.keys(shells || {})) {
        const shell = shellById(id);
        if (shell !== null) used += shell.weight * Math.max(0, shells[id]);
    }
    return used;
}

/**
 * How strongly pulling power relative to load changes driving. Below 1 the vehicle loses steplessly,
 * above 1 it gains up to a limit: a giant engine does not turn any hull into a racing car.
 */
function pull(ratio, loss, least, gain, most) {
    return ratio < 1 ? Math.max(least, 1 - (1 - ratio) * loss) : 1 + Math.min(most, (ratio - 1) * gain);
}

function reachPull(ratio) {
    return pull(ratio, 1.2, 0.35, 0.6, 0.18);
}

/** Two sources of the same ability: the uses add up, otherwise the better number applies. */
function addAbility(abilities, ability) {
    for (const known of abilities) {
        if (known.kind !== ability.kind) continue;
        for (const key of Object.keys(ability)) {
            if (key === 'stock') known.stock += ability.stock;
            else if (key === 'ap') known.ap = Math.min(known.ap, ability.ap);
            else if (typeof ability[key] === 'number') known[key] = Math.max(known[key], ability[key]);
        }
        known.note = abilityOf(known).note;
        return;
    }
    abilities.push(ability);
}

export function statsOf(vehicle, loadout, perks, shells) {
    const sum = {};
    for (const key of ADDED) sum[key] = vehicle.base[key] || 0;
    const add = effects => {
        for (const key of Object.keys(effects)) if (sum[key] !== undefined) sum[key] += effects[key];
    };
    const known = perks || [];
    const skills = known.length > 0 ? perkEffects(known) : {};
    let load = vehicle.base.chassis + SHELL_LOAD * cargoOf(shells);
    let energy = 0, calibres = [], weapon = null;
    const abilities = [];
    for (const { part } of partsOf(loadout)) {
        add(part.effects);
        load += part.weight;
        energy += part.energy;
        if (part.effects.calibres) calibres = part.effects.calibres.slice();
        if (part.weapon !== null) weapon = part.weapon;
        if (part.ability !== null) {
            const ability = abilityOf(part.ability);
            ability.stock += skills.moduleStock || 0;
            addAbility(abilities, ability);
        }
    }
    add(skills);
    if (known.length > 0) for (const ability of perkAbilities(known)) addAbility(abilities, abilityOf(ability));

    const ratio = sum.power / load;
    return {
        hp: Math.max(1, Math.round(sum.hp)),
        armor: tidy(clamp(sum.armor, LIMITS.armor), 3),
        resist: tidy(clamp(sum.resist, LIMITS.resist), 3),
        force: tidy(sum.force, 3),
        blast: tidy(sum.blast, 3),
        spread: tidy(clamp(sum.spread + KICK * Math.max(0, sum.recoil - sum.stability), LIMITS.spread), 2),
        preview: tidy(clamp(sum.preview, LIMITS.preview), 3),
        reach: Math.max(LEAST_REACH, Math.round(sum.reach * reachPull(ratio))),
        fuel: Math.max(0, Math.round(sum.fuel * pull(ratio, 0.8, 0.5, 0.3, 0.12))),
        climb: tidy(sum.climb * pull(ratio, 0.5, 0.6, 0.2, 0.06), 1),
        ap: clamp(sum.ap, LIMITS.ap),
        cargo: Math.max(0, Math.round(sum.cargo)),
        load: tidy(load, 1), power: tidy(sum.power, 1), ratio: tidy(ratio, 3),
        energy: energy, supply: sum.supply,
        recoil: sum.recoil, stability: sum.stability,
        size: vehicle.size, calibres: calibres, weapon: weapon, abilities: abilities
    };
}

export function fits(vehicle, loadout, perks) {
    const reasons = [];
    const known = (slot, id) => {
        const part = componentById(id);
        if (part === null || part.slot !== slot) {
            reasons.push('Auf dem Platz ' + slotById(slot).name + ' liegt ein unbekanntes Teil.');
            return;
        }
        if (part.classes !== null && !part.classes.includes(vehicle.klass)) {
            reasons.push(part.name + ' passt nicht: nur für ' + classNames(part.classes) + '.');
        }
    };
    for (const slot of FIXED) {
        if (!loadout[slot]) reasons.push(slotById(slot).name + ' fehlt.');
        else known(slot, loadout[slot]);
    }
    if (loadout.neben) {
        if (vehicle.plugs.neben < 1) reasons.push(vehicle.name + ' hat keinen Platz für eine Nebenwaffe.');
        known('neben', loadout.neben);
    }
    for (const slot of LISTS) {
        const ids = loadout[slot] || [];
        if (ids.length > vehicle.plugs[slot]) {
            reasons.push(slotById(slot).name + ': ' + ids.length + ' Teile auf ' + placesText(vehicle.plugs[slot]) + '.');
        }
        ids.forEach((id, index) => {
            known(slot, id);
            const part = componentById(id);
            if (part === null) return;
            for (let i = 0; i < index; i += 1) {
                const other = componentById(ids[i]);
                if (other === null) continue;
                if (other.id === id) reasons.push(part.name + ' ist schon eingebaut.');
                else if (part.ability !== null && other.ability !== null && part.ability.kind === other.ability.kind) {
                    reasons.push(other.name + ' und ' + part.name + ' haben dieselbe Aufgabe.');
                }
            }
        });
    }
    if (reasons.length > 0) return reasons;
    const stats = statsOf(vehicle, loadout, perks, null);
    if (stats.energy > stats.supply) {
        reasons.push('Zu wenig Strom: Die Teile brauchen ' + stats.energy + ', vorhanden sind ' + stats.supply + '.');
    }
    if (stats.ratio < LEAST_RATIO) {
        reasons.push('Zu schwer: Der Motor zieht ' + number(stats.power, 1) + ' t und bewegt höchstens '
            + number(Math.floor(10 * stats.power / LEAST_RATIO) / 10, 1) + ' t, das Fahrzeug wiegt ' + number(stats.load, 1) + ' t.');
    }
    return reasons;
}

function placesText(count) {
    return count === 0 ? 'keinem Platz' : count === 1 ? 'einem Platz' : count + ' Plätzen';
}

function classNames(ids) {
    const words = { leicht: 'leichte', mittel: 'mittlere', schwer: 'schwere', artillerie: 'Artillerie-',
        spezial: 'Spezial-', zukunft: 'Versuchs-' };
    const names = ids.map(id => words[id] || classById(id).name);
    const end = names.pop();
    const last = end.endsWith('-') ? end.slice(0, -1) + 'panzer' : end + ' Panzer';
    return (names.length > 0 ? names.join(', ') + ' und ' : '') + last;
}

export function fitsShells(stats, shells) {
    const reasons = [];
    for (const id of Object.keys(shells || {})) {
        if (shells[id] <= 0) continue;
        const shell = shellById(id);
        if (shell === null) reasons.push('Unbekanntes Geschoss im Lager.');
        else if (!accepts(stats.calibres, shell)) reasons.push(shell.name + ' passt nicht in dieses Rohr.');
    }
    const used = cargoOf(shells);
    if (used > stats.cargo) reasons.push('Das Lager fasst ' + stats.cargo + ', geladen sind ' + used + '.');
    return reasons;
}

/** Scale of the combat rating, calculated on first use. */
let keiler = 0;

/**
 * Combat rating: how long you last times how much you dish out, plus mobility and equipment.
 * 200 means roughly: defeats two Keiler one after the other if everyone aims equally well.
 */
export function ratingOf(stats) {
    if (keiler === 0) keiler = worth(statsOf(vehicleById('keiler'), startLoadout(vehicleById('keiler')), null, null));
    return Math.round(100 * worth(stats) / keiler);
}

function worth(stats) {
    const hold = stats.hp / (1 - stats.armor) * (1 + 0.15 * stats.resist);
    // Measured at 650 to 850 metres: this much of the damage remains when the shot scatters.
    const aim = (0.9 + 0.45 * stats.preview) / (1 + 0.031 * stats.spread * stats.spread);
    const fire = stats.force * (0.75 + 0.25 * stats.blast) * aim;
    const move = 1 + 0.12 * (stats.ap - 3) + 0.0006 * (stats.reach - 90);
    let gear = stats.weapon === null ? 1 : 1.05;
    for (const ability of stats.abilities) gear += 0.02 + 0.01 * ability.stock;
    return hold * fire * move * gear;
}

// ---------------------------------------------------------------------------
// Refitting
// ---------------------------------------------------------------------------

export function startLoadout(vehicle) {
    return Object.assign({}, vehicle.start, { neben: '', schutz: [], modul: [] });
}

export function swap(loadout, slot, id, index) {
    const next = Object.assign({}, loadout, { schutz: (loadout.schutz || []).slice(), modul: (loadout.modul || []).slice() });
    if (!LISTS.includes(slot)) {
        next[slot] = id;
        return next;
    }
    const at = index === undefined || index > next[slot].length ? next[slot].length : index;
    if (id) next[slot].splice(at, 1, id);
    else next[slot].splice(at, 1);
    return next;
}

// ---------------------------------------------------------------------------
// Displays
// ---------------------------------------------------------------------------

function number(value, digits) {
    return String(tidy(value, digits)).replace('-', '−');
}

function percent(value) {
    return number(value * 100, 0) + ' %';
}

function plain(digits, unit) {
    return value => number(value, digits) + unit;
}

/** low and high limit the bar. With low > high the smaller value is the better one. */
const ROWS = [
    { key: 'hp', label: 'Lebenspunkte', low: 60, high: 190, text: plain(0, ' LP'), note: 'So viel Schaden hältst du aus.' },
    { key: 'armor', label: 'Panzerung', low: 0, high: 0.35, text: percent, note: 'Um so viel mindert der Stahl Treffer und Druckwellen.' },
    { key: 'resist', label: 'Widerstand', low: 0, high: 0.7, text: percent, note: 'Schützt vor Brand, EMP, Sturz und gefährlichem Boden.' },
    { key: 'force', label: 'Schaden', low: 0.7, high: 1.6, text: percent, note: 'Wucht deiner Treffer, 100 % ist der Wert auf der Munitionskarte.' },
    { key: 'blast', label: 'Wirkungsradius', low: 0.7, high: 1.6, text: percent, note: 'Grösse von Druckwelle und Krater.' },
    { key: 'spread', label: 'Streuung', low: 3.6, high: 0.2, text: value => '± ' + number(value, 2) + '°',
        note: 'So weit kann ein Schuss vom eingestellten Winkel abweichen. Weniger ist besser.' },
    { key: 'preview', label: 'Vorschau', low: 0.1, high: 0.6, text: percent, note: 'Dieser Teil der Flugbahn ist vor dem Schuss sichtbar.' },
    { key: 'reach', label: 'Fahrweite', low: 15, high: 170, text: plain(0, ' m je AP'), note: 'Weg für einen Aktionspunkt.' },
    { key: 'fuel', label: 'Treibstoff', low: 0, high: 700, text: plain(0, ' m'), note: 'Reicht auf ebenem Boden so weit, für die ganze Mission.' },
    { key: 'climb', label: 'Steigung', low: 20, high: 50, text: plain(1, '°'), note: 'Steilster Hang auf festem Boden. Hilft auch, wo es rutscht.' },
    { key: 'ap', label: 'Aktionspunkte', low: 0, high: 5, text: plain(0, ' AP'), note: 'Ein Schuss der Hauptwaffe kostet zwei davon.' },
    { key: 'cargo', label: 'Munitionslager', low: 0, high: 48, text: plain(0, ' Plätze'), note: 'Raum für Sondergeschosse. Standardgeschosse brauchen keinen.' }
];

/** Only in the comparison, not as a bar: reserves of the three budgets. */
const RESERVES = [
    { key: 'ratio', label: 'Zugkraft je Tonne', low: 0, high: 1, text: percent },
    { key: 'spare', label: 'Freier Strom', low: 0, high: 1, text: plain(0, '') },
    { key: 'kick', label: 'Ungedämpfter Rückstoss', low: 1, high: 0, text: plain(0, '') }
];

function rowValue(stats, key) {
    if (key === 'spare') return stats.supply - stats.energy;
    if (key === 'kick') return Math.max(0, stats.recoil - stats.stability);
    return stats[key];
}

export function describe(stats) {
    return ROWS.map(row => {
        const value = stats[row.key];
        const share = Math.max(0, Math.min(1, (value - row.low) / (row.high - row.low)));
        return { key: row.key, label: row.label, value: value, text: row.text(value), share: tidy(share, 3), note: row.note };
    });
}

function signed(row, change) {
    const size = row.text(Math.abs(change)).replace('± ', '');
    return (change > 0 ? '+' : '−') + size;
}

function sameAbility(a, b) {
    return a.stock === b.stock && a.ap === b.ap && a.note === b.note;
}

export function compare(before, after) {
    const rows = ROWS.concat(RESERVES).map(row => {
        const from = rowValue(before, row.key), to = rowValue(after, row.key);
        const same = row.text(from) === row.text(to);
        const up = (to > from) === (row.high > row.low);
        return {
            key: row.key, label: row.label, before: from, after: to, from: row.text(from), to: row.text(to),
            better: same ? 0 : up ? 1 : -1, changed: !same, text: same ? '' : signed(row, tidy(to - from, 3))
        };
    });
    rows.push(compareCalibres(before.calibres, after.calibres));
    const none = 'keine';
    const from = before.weapon === null ? none : before.weapon.name, to = after.weapon === null ? none : after.weapon.name;
    rows.push({
        key: 'weapon', label: 'Nebenwaffe', before: from, after: to, from: from, to: to,
        better: from === to ? 0 : after.weapon === null ? -1 : before.weapon === null ? 1 : 0, changed: from !== to,
        text: from === to ? '' : after.weapon === null ? 'entfällt' : weaponText(after.weapon)
    });
    for (const ability of after.abilities) {
        const old = before.abilities.filter(entry => entry.kind === ability.kind)[0] || null;
        const same = old !== null && sameAbility(old, ability);
        rows.push({
            key: 'ability-' + ability.kind, label: ability.name, before: old === null ? 0 : old.stock, after: ability.stock,
            from: old === null ? 'keine' : usesText(old), to: usesText(ability),
            better: same ? 0 : old === null || ability.stock > old.stock ? 1 : ability.stock < old.stock ? -1 : 0,
            changed: !same, text: same ? '' : ability.note
        });
    }
    for (const ability of before.abilities) {
        if (after.abilities.some(entry => entry.kind === ability.kind)) continue;
        rows.push({
            key: 'ability-' + ability.kind, label: ability.name, before: ability.stock, after: 0,
            from: usesText(ability), to: 'keine', better: -1, changed: true, text: 'entfällt'
        });
    }
    return rows;
}

function calibreNames(ids) {
    return CALIBRES.filter(entry => ids.includes(entry.id)).map(entry => entry.name).join(', ');
}

function compareCalibres(before, after) {
    const gained = after.filter(id => !before.includes(id)), lost = before.filter(id => !after.includes(id));
    const words = [];
    if (gained.length > 0) words.push('neu ' + calibreNames(gained));
    if (lost.length > 0) words.push('ohne ' + calibreNames(lost));
    return {
        key: 'calibres', label: 'Kaliber', before: before, after: after, from: calibreNames(before), to: calibreNames(after),
        better: gained.length > 0 && lost.length === 0 ? 1 : lost.length > 0 && gained.length === 0 ? -1 : 0,
        changed: words.length > 0, text: words.join(', ')
    };
}

function usesText(ability) {
    return ability.stock + ' × für ' + ability.ap + ' AP';
}

function weaponText(weapon) {
    const words = [];
    if (weapon.direct > 0) words.push((weapon.fan ? '3 × ' : '') + weapon.direct + ' LP Schaden');
    if (weapon.effect !== null) words.push(effectText(weapon.effect));
    words.push(weapon.stock + ' Schuss für je ' + weapon.ap + ' AP');
    if (weapon.maxPower < 100) words.push('Stärke bis ' + weapon.maxPower);
    return words.join(', ');
}

export function budgetsOf(stats) {
    const change = Math.round(100 * (reachPull(stats.power / stats.load) - 1));
    const spare = stats.supply - stats.energy;
    const kick = Math.max(0, stats.recoil - stats.stability);
    return [
        {
            key: 'gewicht', label: 'Gewicht', used: stats.load, limit: stats.power,
            text: number(stats.load, 1) + ' t von ' + number(stats.power, 1) + ' t', share: tidy(stats.load / stats.power, 3),
            ok: stats.load <= stats.power,
            note: change < 0 ? 'Zu schwer: Fahrweite −' + Math.abs(change) + ' %'
                : change > 0 ? 'Kraft übrig: Fahrweite +' + change + ' %' : 'Der Motor ist ausgelastet'
        },
        {
            key: 'strom', label: 'Strom', used: stats.energy, limit: stats.supply,
            text: stats.energy + ' von ' + stats.supply, share: tidy(stats.energy / Math.max(1, stats.supply), 3), ok: spare >= 0,
            note: spare < 0 ? 'Es fehlen ' + (0 - spare) + ', so nicht einbaubar' : spare === 0 ? 'Alles vergeben' : 'Noch ' + spare + ' frei'
        },
        {
            key: 'rueckstoss', label: 'Rückstoss', used: stats.recoil, limit: stats.stability,
            text: stats.recoil + ' bei Stand ' + stats.stability, share: tidy(stats.recoil / Math.max(1, stats.stability), 3),
            ok: kick === 0, note: kick === 0 ? 'Der Stand fängt alles auf' : 'Streuung +' + number(KICK * kick, 2) + '°'
        }
    ];
}

const TRAITS = ROWS.concat([
    { key: 'power', label: 'Zugkraft', low: 0, high: 1, text: plain(0, ' t') },
    { key: 'supply', label: 'Strom', low: 0, high: 1, text: plain(0, '') },
    { key: 'stability', label: 'Stand', low: 0, high: 1, text: plain(0, '') },
    { key: 'recoil', label: 'Rückstoss', low: 1, high: 0, text: plain(0, '') }
]);
/** Base performance of the slot: here the value itself is shown instead of a change. */
const OUTRIGHT = ['power', 'supply', 'recoil'];

export function partTraits(part) {
    const traits = [];
    for (const row of TRAITS) {
        const value = part.effects[row.key];
        if (!value) continue;
        const outright = OUTRIGHT.includes(row.key) && part.slot !== 'modul' && part.slot !== 'neben';
        traits.push({
            key: row.key, label: row.label, text: outright ? row.text(value) : signed(row, value),
            better: outright ? 0 : (value > 0) === (row.high > row.low) ? 1 : -1
        });
    }
    if (part.effects.calibres) {
        traits.push({ key: 'calibres', label: 'Kaliber', text: calibreNames(part.effects.calibres), better: 0 });
    }
    if (part.weapon !== null) traits.push({ key: 'weapon', label: 'Wirkung', text: weaponText(part.weapon), better: 1 });
    if (part.ability !== null) {
        const ability = abilityOf(part.ability);
        traits.push({ key: 'ability', label: ability.name + ', ' + usesText(ability), text: ability.note, better: 1 });
    }
    traits.push({ key: 'weight', label: 'Gewicht', text: number(part.weight, 1) + ' t', better: 0 });
    if (part.energy > 0) traits.push({ key: 'energy', label: 'Verbrauch', text: String(part.energy), better: 0 });
    return traits;
}

export function shellTraits(shell) {
    const traits = [];
    const add = (key, label, text) => traits.push({ key: key, label: label, text: text, better: 0 });
    if (!shell.harmless) {
        add('direct', 'Volltreffer', (shell.fan ? '3 × ' : shell.split ? shell.split + ' × ' : '') + shell.direct + ' LP');
        add('blast', 'Druckwelle', 'bis ' + shell.blast + ' LP');
    }
    add('radius', 'Radius', shell.radius + ' m');
    if (shell.crater > 0) add('crater', 'Krater', shell.crater + ' m');
    add('accuracy', 'Streuung', percent(shell.accuracy));
    add('calibre', 'Kaliber', shell.id === 'standard' ? 'jedes Rohr' : calibreNames([shell.calibre]));
    add('weight', 'Platz im Lager', String(shell.weight));
    if (shell.effect !== null) add('effect', 'Wirkung', effectText(shell.effect));
    return traits;
}

export function upgradesFor(vehicle, loadout, slot, options) {
    const given = options || {};
    const now = statsOf(vehicle, loadout, given.perks, given.shells);
    const list = LISTS.includes(slot);
    const index = list && given.index === undefined ? (loadout[slot] || []).length : given.index;
    const current = list ? (loadout[slot] || [])[index] || '' : loadout[slot];
    return partsFor(slot).filter(part => part.classes === null || part.classes.includes(vehicle.klass)).map(part => {
        const next = swap(loadout, slot, part.id, index);
        const stats = statsOf(vehicle, next, given.perks, given.shells);
        return {
            part: part, installed: part.id === current, reasons: fits(vehicle, next, given.perks),
            stats: stats, changes: compare(now, stats).filter(row => row.changed)
        };
    });
}
