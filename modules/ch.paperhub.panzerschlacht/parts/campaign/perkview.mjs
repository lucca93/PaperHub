// Data for the "Skills" page: state of every skill, exact effect, comparison before and after.
//
//   perkState(profile, perk)      'erworben' | 'moeglich' | 'punkte' (only points missing) | 'gesperrt' | 'ausgeschlossen'
//   STATES                        { state: { text, sign, tone } } word, sign and label for it
//   perkTraits(perk)              [{ key, label, text }] exact effect in numbers
//   perkChange(profile, perk)     { title, note, rows } rows for DeltaRow on the active tank and in the economy.
//                                 Learned ones compare "without" and "with", excluded ones the swap against their counterpart
//   branchCount(profile, id)      { now, most } learned and at most learnable, only one per pair counts
//   resetTrouble(profile)         { blocked: [{ uid, name, reason }], trimmed: [name] } consequences of resetting:
//                                 tanks that no longer drive afterwards, and those whose load is cut

import { vehicleById } from '../../rules/campaign/vehicles.mjs';
import { statsOf, fits, fitsShells, compare, describe, partTraits } from '../../rules/campaign/fleet.mjs';
import { PERKS, TRADE_KEYS, perkById, perkBlock, perkEffects } from '../../rules/campaign/perks.mjs';
import { priceOf, SELL_SHARE } from '../../rules/campaign/shop.mjs';
import { repairPrice } from '../../rules/campaign/rewards.mjs';
import { shellById } from '../../rules/campaign/shells.mjs';
import { pointsOf, vehicleOf } from '../../rules/campaign/profile.mjs';
import { deltaRows } from './style.mjs';

export const STATES = Object.freeze({
    erworben: Object.freeze({ text: 'Gelernt', sign: 'check', tone: 'oliv' }),
    moeglich: Object.freeze({ text: 'Jetzt möglich', sign: 'plus', tone: 'gelb' }),
    punkte: Object.freeze({ text: 'Punkte fehlen', sign: 'plus', tone: 'hell' }),
    gesperrt: Object.freeze({ text: 'Noch gesperrt', sign: 'lock', tone: 'stahl' }),
    ausgeschlossen: Object.freeze({ text: 'Ausgeschlossen', sign: 'cross', tone: 'rost' })
});

export function perkState(profile, perk) {
    if (profile.perks.includes(perk.id)) return 'erworben';
    if (perk.excludes.some(id => profile.perks.includes(id))) return 'ausgeschlossen';
    if (perkBlock(profile.perks, perk.id, 999) !== '') return 'gesperrt';
    return pointsOf(profile).free >= perk.cost ? 'moeglich' : 'punkte';
}

function percent(share) {
    return Math.round(share * 100) + ' %';
}

const TRADE_LABELS = {
    income: 'Lohn', xp: 'Erfahrung', repairPrice: 'Preis der Reparatur', shellPrice: 'Preis der Munition', partPrice: 'Preis der Bauteile',
    sellShare: 'Erlös beim Verkauf', recover: 'Munition zurück', patch: 'Gratis ausgebessert', moduleStock: 'Einsätze je Fähigkeit'
};
const CUTS = ['repairPrice', 'shellPrice', 'partPrice'];

export function perkTraits(perk) {
    const like = { effects: perk.effects, slot: 'modul', weapon: null, ability: perk.ability, weight: 0, energy: 0 };
    const traits = partTraits(like).filter(entry => entry.key !== 'weight').map(entry => ({ key: entry.key, label: entry.label, text: entry.text }));
    for (const key of TRADE_KEYS) {
        const value = perk.effects[key];
        if (!value) continue;
        traits.push({ key: key, label: TRADE_LABELS[key], text: (CUTS.includes(key) ? '\u2212' : '+') + (key === 'moduleStock' ? value : percent(value)) });
    }
    return traits;
}

/** What changes in economy and flow, with an example from your own inventory. */
function tradeRow(key, before, after, own) {
    const from = perkEffects(before.perks), to = perkEffects(after.perks);
    const row = (label, a, b, text) => ({ key: key, label: label, from: a, to: b, text: text, better: 1, changed: true, shareFrom: -1, shareTo: -1 });
    const crowns = value => value + ' Kronen';
    if (key === 'income') return row('Lohn je Mission', percent(1 + from.income), percent(1 + to.income), '');
    if (key === 'xp') return row('Erfahrung je Mission', percent(1 + from.xp), percent(1 + to.xp), '');
    if (key === 'repairPrice') {
        return row('Volle Reparatur', crowns(repairPrice(before, own, 1)), crowns(repairPrice(after, own, 1)), '');
    }
    if (key === 'shellPrice') {
        const cost = profile => crowns(priceOf(profile, 'shell', 'spreng').price);
        return row('Munition', percent(1 - from.shellPrice), percent(1 - to.shellPrice), 'Ein ' + shellById('spreng').name + ' kostet ' + cost(after) + ' statt ' + cost(before) + '.');
    }
    if (key === 'partPrice') return row('Preis der Bauteile', percent(1 - from.partPrice), percent(1 - to.partPrice), '');
    if (key === 'sellShare') return row('Erlös beim Verkauf', percent(SELL_SHARE + from.sellShare), percent(SELL_SHARE + to.sellShare), 'Anteil am Kaufpreis.');
    if (key === 'recover') return row('Munition zurück', percent(from.recover), percent(to.recover), 'Anteil der verschossenen Sondergeschosse nach einem Sieg.');
    if (key === 'patch') {
        const hp = statsOf(vehicleById(own.type), own.loadout, after.perks, null).hp;
        return row('Gratis ausgebessert', percent(from.patch), percent(to.patch), 'Das sind ' + Math.round(hp * to.patch) + ' Lebenspunkte nach jedem Sieg.');
    }
    return null;
}

export function perkChange(profile, perk) {
    const own = vehicleOf(profile, profile.active), type = vehicleById(own.type);
    const state = perkState(profile, perk);
    const rest = profile.perks.filter(id => id !== perk.id && !perk.excludes.includes(id));
    const before = state === 'erworben' ? Object.assign({}, profile, { perks: rest }) : profile;
    const after = Object.assign({}, profile, { perks: rest.concat([perk.id]) });
    const a = statsOf(type, own.loadout, before.perks, own.shells), b = statsOf(type, own.loadout, after.perks, own.shells);
    const minus = text => text.replace(/^-/, '\u2212');
    const rows = deltaRows(compare(a, b), describe(a), describe(b), false).map(row => Object.assign(row, { from: minus(row.from), to: minus(row.to) }));
    const keys = Object.keys(perk.effects);
    if (state === 'ausgeschlossen') for (const id of perk.excludes) for (const key of Object.keys(perkById(id).effects)) if (!keys.includes(key)) keys.push(key);
    for (const key of keys) {
        const row = TRADE_KEYS.includes(key) ? tradeRow(key, before, after, own) : null;
        // With a swap, an advantage of the counterpart may be lost.
        if (row !== null && row.from !== row.to) rows.push(Object.assign(row, { better: perk.effects[key] ? 1 : -1 }));
    }
    let note = '';
    if (rows.length === 0) {
        note = perk.effects.moduleStock ? 'Ohne Schutzsystem oder Modul mit einer Fähigkeit bringt das diesem Panzer noch nichts.'
            : perk.effects.stability ? 'Der Stand fängt schon den ganzen Rückstoss auf. Das hilft erst mit einer stärkeren Kanone.'
                : 'Bei diesem Panzer liegt der Wert schon an der Grenze.';
    }
    const swapped = perk.excludes.map(id => '«' + perkById(id).name + '»').join(', ');
    return {
        title: state === 'erworben' ? 'Ohne und mit' : state === 'ausgeschlossen' ? 'Statt ' + swapped : 'Bisher und danach', note: note, rows: rows
    };
}

export function branchCount(profile, id) {
    const perks = PERKS.filter(perk => perk.branch === id);
    const doubled = perks.filter((perk, n) => perk.excludes.some(other => perks.findIndex(entry => entry.id === other) < n)).length;
    return { now: perks.filter(perk => profile.perks.includes(perk.id)).length, most: perks.length - doubled };
}

export function resetTrouble(profile) {
    const blocked = [], trimmed = [];
    for (const own of profile.vehicles) {
        const type = vehicleById(own.type), reasons = fits(type, own.loadout, []);
        if (reasons.length > 0) blocked.push({ uid: own.uid, name: own.name, reason: reasons[0] });
        else if (fitsShells(statsOf(type, own.loadout, [], null), own.shells).length > 0) trimmed.push(own.name);
    }
    return { blocked: blocked, trimmed: trimmed };
}
