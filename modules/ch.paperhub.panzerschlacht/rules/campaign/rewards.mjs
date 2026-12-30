// IRON WALL campaign: settlement of a battle. Only computes, booking is done in profile.mjs.
//
//   settle(profile, setup, tally, won) -> {
//       money: [{ label, amount }], xp: [{ label, amount }], total: { money, xp },
//       stars,        0 to 3: victory, plus one bonus goal, plus all three
//       extras,       [true|false] fulfilled in this battle (tournament: in every battle so far)
//       items,        [{ kind, id, count, name, text }] kind: 'part' 'vehicle' 'shell' 'paint' 'camo' 'offer'
//       repair,       { uid, before, after, patched, rescued, cost } state of the tank as a share 0 to 1.
//                     cost = price to fully restore it afterwards. Provided tanks: null
//       shells,       [{ id, name, used, charged, back }] charged = deducted from the own supply
//       cup }         null, otherwise { stage, stages, done, next: name of the next battle }
//   PAY                           all shares and amounts in one place
//   repairPrice(profile, vehicle, share)   price to repair this share of the hit points
//   itemName(kind, id)            display name of an item
//   owns(profile, kind, id)       does the profile already own this one-of-a-kind item?
//
// On defeat and abort, damage and ammunition are booked just the same. Crowns are then only given in
// proportion to the damage dealt, so that entering and giving up earns nothing.

import { hash, random } from '../det.mjs';
import { vehicleById } from './vehicles.mjs';
import { COMPONENTS, componentById } from './components.mjs';
import { SHELLS, shellById } from './shells.mjs';
import { paintById, camoById } from './paints.mjs';
import { perkEffects, rankOf } from './perks.mjs';
import { missionById } from './missions.mjs';
import { foeById, isBoss } from './foes.mjs';

export const PAY = Object.freeze({
    repeat: 0.45,            // pay for an already won mission
    first: 0.2,              // bonus of the first conquest
    quick: 0.15,             // at most as many turns as the bonus goal requires, otherwise three fifths of the round limit
    sharp: 0.1, sharper: 0.18,        // from 50 and from 70 percent hits
    careful: 0.1, untouched: 0.2,     // at most a quarter lost, nothing lost
    extra: 0.12, extraAgain: 0.03,    // per bonus goal, the first time and afterwards
    foes: Object.freeze({ anfaenger: 0, fortgeschritten: 20, veteran: 50, elite: 100 }), boss: 300,
    loss: 0.3,               // share on defeat, times damage dealt
    stage: 0.12,             // stage victory in the tournament
    ng: 0.3, heat: 0.08, heatMost: 0.8,
    difficulty: Object.freeze({ rekrut: -0.1, soldat: 0, veteran: 0.15 }),
    replacement: 0.25,       // replacement for a one-of-a-kind item that already exists, as a share of the price
    leastHealth: 0.4,        // below this the company patches for free
    repairBase: 60, repairShare: 0.06
});

const FOR_ITEMS = 41, FOR_LOOT = 42;

export function repairPrice(profile, vehicle, share) {
    const full = PAY.repairBase + PAY.repairShare * vehicleById(vehicle.type).price;
    return Math.ceil(full * share * (1 - perkEffects(profile.perks).repairPrice));
}

function percent(value) {
    return Math.round(value * 100) + ' %';
}

export function itemName(kind, id) {
    if (kind === 'vehicle') return vehicleById(id).name;
    if (kind === 'part') return componentById(id).name;
    if (kind === 'shell') return shellById(id).name;
    if (kind === 'paint') return 'Lack «' + paintById(id).name + '»';
    if (kind === 'camo') return 'Tarnmuster «' + camoById(id).name + '»';
    const vehicle = vehicleById(id);
    return vehicle !== null ? vehicle.name : componentById(id).name;
}

export function owns(profile, kind, id) {
    if (kind === 'vehicle') return profile.vehicles.some(vehicle => vehicle.type === id);
    if (kind === 'paint') return profile.unlocked.paints.includes(id);
    if (kind === 'camo') return profile.unlocked.camos.includes(id);
    if (kind === 'offer') return profile.unlocked.vehicles.includes(id) || profile.unlocked.parts.includes(id);
    if (kind === 'part') {
        if ((profile.parts[id] || 0) > 0) return true;
        const slot = componentById(id).slot;
        return profile.vehicles.some(vehicle => slot === 'schutz' || slot === 'modul' ? vehicle.loadout[slot].includes(id) : vehicle.loadout[slot] === id);
    }
    return false;
}

function priceOf(kind, id) {
    if (kind === 'vehicle') return vehicleById(id).price;
    if (kind === 'part') return componentById(id).price;
    if (kind === 'paint') return paintById(id).price;
    return camoById(id).price;
}

/** What exists only once does not come into the store a second time. */
function single(kind, id) {
    return kind === 'vehicle' || kind === 'paint' || kind === 'camo' || (kind === 'part' && componentById(id).source === 'beute');
}

function handOut(profile, reward, items, money) {
    const kind = reward.kind, id = reward.id, name = itemName(kind, id);
    if (kind === 'offer') {
        if (!owns(profile, kind, id)) items.push({ kind: kind, id: id, count: 1, name: name, text: 'Der Händler führt jetzt: ' + name + '.' });
        return;
    }
    if (single(kind, id) && (owns(profile, kind, id) || items.some(item => item.kind === kind && item.id === id))) {
        const amount = Math.round(priceOf(kind, id) * PAY.replacement / 10) * 10;
        if (amount > 0) money.push({ label: 'Ersatz für ' + name, amount: amount });
        return;
    }
    const count = reward.count || 1;
    items.push({ kind: kind, id: id, count: count, name: name, text: count === 1 ? name : count + ' × ' + name });
}

/** Find after a repeat or challenge: mostly ammunition, rarely a rare part. */
function loot(profile, entry, run) {
    const draw = random(hash(profile.seed, run, FOR_LOOT));
    if (!draw.chance(entry.repeat ? 0.9 : 0.35)) return null;
    if (entry.repeat && draw.chance(0.35)) {
        const rare = COMPONENTS.filter(part => (part.rarity === 'selten' || part.grade === 4) && part.rarity !== 'einzigartig' && !owns(profile, 'part', part.id));
        if (rare.length > 0) return { kind: 'part', id: draw.pick(rare).id, count: 1 };
    }
    const known = SHELLS.filter(shell => shell.price > 0 && shell.rank <= rankOf(profile.xp));
    const shell = draw.pick(known);
    return { kind: 'shell', id: shell.id, count: shell.rarity === 'selten' ? 1 : 2 };
}

function shareLost(taken, most) {
    return most > 0 ? taken / most : 1;
}

export function settle(profile, setup, tally, won) {
    const entry = missionById(setup.mission);
    const record = profile.missions[setup.mission] || null;
    const conquered = record !== null && record.wins > 0;
    const skills = perkEffects(profile.perks);
    const cupRun = entry.stages !== null;
    const last = !cupRun || setup.stage === entry.stages.length - 1;
    const earlier = profile.cup !== null && profile.cup.mission === setup.mission ? profile.cup.extras : null;
    const extras = entry.extras.map((extra, n) => won && tally.extras[n] === true && (earlier === null || earlier[n]));
    const fulfilled = extras.filter(Boolean).length;
    const finished = won && last;

    // --- Pay --------------------------------------------------------------------
    const scale = (1 + PAY.ng * profile.ng) * (1 + Math.min(PAY.heatMost, PAY.heat * setup.heat));
    const again = conquered && !entry.repeat ? PAY.repeat : 1;
    const base = entry.rewards.money * scale * again, baseXp = entry.rewards.xp * scale * again;
    const money = [], xp = [];
    const add = (label, share, shareXp) => {
        const amount = Math.round(base * share), points = Math.round(baseXp * shareXp);
        if (amount > 0) money.push({ label: label, amount: amount });
        if (points > 0) xp.push({ label: label, amount: points });
    };
    let bounty = 0, beaten = 0;
    for (const id of tally.kills) {
        const foe = foeById(id);
        if (foe === null) continue;
        beaten += 1;
        bounty += isBoss(id) ? PAY.boss : PAY.foes[foe.level];
    }
    if (won) {
        if (finished) add(conquered && !entry.repeat ? 'Lohn für die Wiederholung' : 'Grundlohn', 1, 1);
        else add('Etappensieg ' + (setup.stage + 1) + ' von ' + entry.stages.length, PAY.stage, PAY.stage);
        if (finished) {
            if (!conquered && !entry.repeat) add('Erste Eroberung', PAY.first, PAY.first);
            const timed = setup.goal.kind !== 'ueberleben' && setup.goal.kind !== 'verteidigen';
            const wanted = entry.extras.filter(extra => extra.kind === 'zuege')[0];
            const par = wanted === undefined ? Math.round(setup.turnLimit * 0.6) : wanted.value;
            if (timed && tally.turns <= par) add('Wenige Runden: ' + tally.rounds, PAY.quick, PAY.quick);
            const quote = tally.shots >= 3 ? tally.hits / tally.shots : 0;
            if (quote >= 0.7) add('Trefferquote ' + percent(quote), PAY.sharper, PAY.sharper);
            else if (quote >= 0.5) add('Trefferquote ' + percent(quote), PAY.sharp, PAY.sharp);
            if (tally.taken === 0) add('Ohne Schaden', PAY.untouched, PAY.untouched);
            else if (shareLost(tally.taken, tally.hpMax) <= 0.25) add('Wenig Schaden: ' + tally.taken + ' LP', PAY.careful, PAY.careful);
            const fresh = extras.filter((met, n) => met && !(record !== null && record.extras[n])).length;
            if (fresh > 0) add(fresh === 1 ? 'Zusatzziel' : fresh + ' Zusatzziele', PAY.extra * fresh, PAY.extra * fresh);
            if (fulfilled > fresh) add('Zusatzziele, schon bekannt', PAY.extraAgain * (fulfilled - fresh), PAY.extraAgain * (fulfilled - fresh));
        }
    } else {
        const foes = setup.units.filter(unit => unit.side === 1).reduce((sum, unit) => sum + unit.stats.hp, 0);
        const share = Math.min(1, tally.damage / foes);
        add('Angerichteter Schaden: ' + percent(share), PAY.loss * share, PAY.loss * share);
    }
    if (bounty > 0) {
        const factor = scale * again * (won ? 1 : 0.5);
        const label = beaten === 1 ? 'Starker Gegner' : 'Starke Gegner';
        money.push({ label: label, amount: Math.round(bounty * factor) });
        xp.push({ label: label, amount: Math.round(bounty * factor * 0.15) });
    }
    surcharge(money, 'Soldverhandlung', skills.income);
    surcharge(xp, 'Lehrmeister', skills.xp);
    const mode = PAY.difficulty[setup.difficulty];
    surcharge(money, mode > 0 ? 'Schwierigkeit Veteran' : 'Schwierigkeit Rekrut', mode);
    surcharge(xp, mode > 0 ? 'Schwierigkeit Veteran' : 'Schwierigkeit Rekrut', mode);

    // --- Loot -------------------------------------------------------------------
    const items = [];
    if (finished) {
        const draw = random(hash(profile.seed, setup.run, FOR_ITEMS));
        if (!conquered) {
            for (const reward of entry.rewards.items) if (reward.chance === undefined || draw.chance(reward.chance)) handOut(profile, reward, items, money);
        }
        if (conquered || entry.repeat) {
            const found = loot(profile, entry, setup.run);
            if (found !== null) handOut(profile, found, items, money);
        }
    }

    return {
        money: money, xp: xp, total: { money: sumOf(money), xp: sumOf(xp) },
        stars: finished ? 1 + (fulfilled > 0 ? 1 : 0) + (fulfilled === entry.extras.length ? 1 : 0) : 0,
        extras: extras, items: items,
        repair: repairOf(profile, setup, tally, won, skills),
        shells: shellsOf(setup, tally, won, skills),
        cup: cupRun ? { stage: setup.stage, stages: entry.stages.length, done: finished, next: won && !last ? entry.stages[setup.stage + 1].name : '' } : null
    };
}

function sumOf(entries) {
    return entries.reduce((sum, entry) => sum + entry.amount, 0);
}

function surcharge(entries, label, share) {
    if (share === 0) return;
    const amount = Math.round(sumOf(entries) * share);
    if (amount !== 0) entries.push({ label: label, amount: amount });
}

/** In a tournament a third is additionally repaired between two battles. */
export const CUP_PATCH = 0.35;

function repairOf(profile, setup, tally, won, skills) {
    if (setup.loan) return null;
    const vehicle = profile.vehicles.filter(entry => entry.uid === setup.uid)[0];
    if (vehicle === undefined) return null;
    const entry = missionById(setup.mission);
    const between = won && entry.stages !== null && setup.stage < entry.stages.length - 1;
    const own = setup.units.filter(unit => unit.own === true)[0];
    // Without a loss the old share stays, otherwise rounding to whole hit points would shift it.
    const left = tally.hpLeft === own.hp ? vehicle.hp : Math.max(0, Math.min(1, tally.hpLeft / tally.hpMax));
    const patched = Math.min(1 - left, (won ? skills.patch : 0) + (between ? CUP_PATCH : 0));
    const rescued = Math.max(0, PAY.leastHealth - left - patched);
    const after = Math.round((left + patched + rescued) * 1000) / 1000;
    return {
        uid: setup.uid, before: vehicle.hp, after: after, patched: Math.round(patched * 1000) / 1000, rescued: Math.round(rescued * 1000) / 1000,
        cost: after < 1 ? repairPrice(profile, vehicle, 1 - after) : 0
    };
}

function shellsOf(setup, tally, won, skills) {
    const own = setup.units.filter(unit => unit.own === true)[0];
    const list = [];
    for (const shell of SHELLS) {
        const used = tally.shellsUsed[shell.id] || 0;
        if (shell.id === 'standard' || used === 0) continue;
        const given = setup.given[shell.id] || 0;
        // What is on board at the end counts: "Reloading" brings fired ammunition back. The provided one goes first.
        const start = own.shells[shell.id] || 0, left = tally.shellsLeft === undefined ? start - used : tally.shellsLeft[shell.id];
        const charged = setup.loan ? 0 : Math.max(0, Math.min(start, start - left) - given);
        list.push({ id: shell.id, name: shell.name, used: used, charged: charged, back: won ? Math.round(charged * skills.recover) : 0 });
    }
    return list;
}
