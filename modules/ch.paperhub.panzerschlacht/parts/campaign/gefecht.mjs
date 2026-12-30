// Data for the campaign battle: reads battle.view() and turns it into short sentences. Does not recompute any rules.
//
//   ownOf(view)                 the player's tank
//   apText(n)                   «1 AP», «frei» for 0
//   swapOf(tank, wanted)        the other weapon { id, label, open, ready } or null, wanted = last projectile of the main weapon
//   gunOf(tank)                 chosen weapon { second, id, name, picture, ap, left, ready, why, most, note }
//   spreadText(spread)          «±1.5°»
//   statesOf(view, tank)        [{ text, sign, tone }] what is currently affecting a unit, for Badge
//   turnsOf(view)               per enemy that can act: { id, tank, state 'war' | 'dran' | 'folgt', text, hurt }
//   recapOf(view)               what happened since your own last turn, one paragraph
//   doingOf(view, id, how)      what the unit whose turn it is is doing right now, how 'schuss' | 'denkt' | ''
//   intentOf(view, id)          [sentence] intent of an enemy, as far as it can be seen
//   waveText(view)              «Verstärkung: 2 Runden», empty without a wave
//   canStill(tank)              '' or what would still be possible in this turn, for the confirmation

import { SHOT_AP } from '../../rules/campaign/battle.mjs';
import { shellById } from '../../rules/campaign/shells.mjs';
import { foeById, STYLES } from '../../rules/campaign/foes.mjs';
import { buildingById } from '../../rules/campaign/buildings.mjs';
import { hazardPlace } from '../ui.mjs';

export const SECOND = 'neben';

export function ownOf(view) {
    for (const tank of view.tanks) if (tank.own) return tank;
    return view.tanks[0];
}

export function apText(n) { return n === 0 ? 'frei' : n + ' AP'; }

export function count(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

export function gunOf(tank) {
    if (tank.ammo === SECOND && tank.weapon !== null) {
        const w = tank.weapon;
        return { second: true, id: SECOND, name: w.name, picture: 'slot-neben', ap: w.ap, left: w.left, ready: w.ready, why: w.why, most: w.maxPower, note: 'Nebenwaffe' };
    }
    const shell = shellById(tank.ammo) || shellById('standard'), left = tank.stock[shell.id] === undefined ? 0 : tank.stock[shell.id];
    return {
        second: false, id: shell.id, name: shell.name, picture: 'shell-' + shell.id, ap: SHOT_AP, left: left,
        ready: tank.shot.ready && left !== 0, why: tank.shot.ready ? 'Davon ist nichts mehr da.' : tank.shot.why, most: tank.maxPower, note: shell.note
    };
}

/** Where a switch between main and secondary weapon leads. open = not empty, ready = can shoot now */
export function swapOf(tank, wanted) {
    if (tank.weapon === null) return null;
    if (tank.ammo !== SECOND) return { id: SECOND, label: 'Nebenwaffe', open: tank.weapon.left !== 0, ready: tank.weapon.ready };
    const full = id => id !== SECOND && tank.stock[id] !== undefined && tank.stock[id] !== 0;
    const id = [wanted, 'standard'].concat(Object.keys(tank.stock)).find(full) || '';
    return { id: id, label: 'Hauptwaffe', open: id !== '', ready: id !== '' && tank.shot.ready };
}

export function spreadText(spread) { return '±' + (Math.round(spread * 10) / 10).toFixed(1) + '°'; }

export function statesOf(view, tank) {
    const list = [], add = (text, sign, tone) => list.push({ text: text, sign: sign, tone: tone });
    if (!tank.alive) { add('Zerstört', 'cross', 'rost'); return list; }
    if (tank.danger > 0) add('Steht ' + hazardPlace(view.hazard) + ', ' + tank.danger + ' LP je Zug', 'warn', 'gelb');
    if (tank.burning > 0) add('Brennt noch ' + count(tank.burning, 'Zug', 'Züge'), 'flame', 'gelb');
    if (tank.stunned) add('Technik gestört', 'skill', 'gelb');
    if (tank.lit > 0) add('Beleuchtet, leichter zu treffen', 'aim', 'gelb');
    if (tank.veiled) add('Im eigenen Rauch, schwer zu treffen', 'warn', 'stahl');
    if (tank.smoked) add('Im Rauch, sieht schlecht', 'warn', 'stahl');
    if (tank.shield) add('Schutzschild', 'shield', 'oliv');
    if (tank.guard) add('Abfangladung bereit', 'shield', 'oliv');
    if (tank.aid) add('Nächster Schuss eingemessen', 'aim', 'oliv');
    return list;
}

/** Entries of the history since your own last turn. */
function since(view) {
    const own = ownOf(view).id;
    let start = 0;
    view.log.forEach((entry, i) => { if (entry.by === own) start = i + 1; });
    return view.log.slice(start);
}

function hurtBy(view, entry, side) {
    let sum = 0;
    for (const part of entry.damage) if (view.tanks[part.player].side === side) sum += part.amount;
    return Math.round(sum);
}

/** Result of a unit's entries in a few words. */
function outcome(view, id, entries) {
    const own = ownOf(view).id, words = [];
    let hurt = 0, home = 0, shots = 0, drove = false, skilled = false, self = 0;
    for (const entry of entries) {
        if (entry.kind === 'schuss') shots += 1;
        if (entry.kind === 'fahrt') drove = true;
        if (entry.kind === 'faehigkeit') skilled = true;
        for (const part of entry.damage) {
            if (part.player === own) hurt += part.amount;
            else if (view.tanks[part.player].side === 0) home += part.amount;
            else self += part.amount;
        }
    }
    if (hurt > 0) words.push('trifft dich, \u2212' + Math.round(hurt));
    if (home > 0) words.push('trifft eure Bauten, \u2212' + Math.round(home));
    if (shots > 0 && hurt + home === 0) words.push(self > 0 ? 'trifft die eigene Seite' : 'schiesst daneben');
    if (words.length === 0 && self > 0) words.push('verliert ' + Math.round(self) + ' LP');
    if (drove) words.push(words.length > 0 ? 'fährt' : 'fährt nur');
    if (skilled) words.push('nutzt eine Fähigkeit');
    return { text: words.length === 0 ? 'wartet ab' : words.join(', '), hurt: Math.round(hurt + home) };
}

export function turnsOf(view) {
    const past = since(view), list = [], me = ownOf(view).id;
    const now = view.order.indexOf(view.active);
    view.order.forEach((id, place) => {
        if (id === me) return;
        const entries = past.filter(entry => entry.by === id), result = outcome(view, id, entries), tank = view.tanks[id];
        const state = view.phase === 'zug' && id === view.active ? 'dran' : place < now || view.phase === 'ende' ? 'war' : 'folgt';
        list.push({ id: id, tank: tank, state: state, text: entries.length > 0 ? result.text : state === 'war' ? 'wartet ab' : 'hat noch ' + Math.ceil(tank.hp) + ' LP', hurt: result.hurt });
    });
    return list;
}

/** The rounds have been survived, but the required kill is missing: in the first round after that this comes first. */
function overdue(view) {
    const goal = view.goal;
    if (!goal.kills || goal.now < goal.need || view.round !== goal.need + 1) return '';
    const open = goal.kills.need - goal.kills.now;
    return open <= 0 ? '' : 'Du hast durchgehalten, aber dir ' + (open === 1 ? 'fehlt noch ein Abschuss.' : 'fehlen noch ' + open + ' Abschüsse.');
}

export function recapOf(view) {
    const me = ownOf(view).id, past = since(view).filter(entry => entry.by !== me && entry.text !== '');
    const come = view.last !== null ? view.last.arrived.map(id => view.tanks[id].name) : [];
    const news = come.length > 0 ? 'Neu im Gefecht: ' + come.join(', ') + '.' : '';
    const late = overdue(view);
    if (past.length === 0) return (late + ' ' + news).trim();
    // «… beendet den Zug.» says nothing as long as anything else happened
    const told = past.map(entry => entry.text.replace(view.tanks[entry.by].name + ' beendet den Zug.', '').trim()).filter(text => text !== '');
    const full = told.join(' ');
    if (late === '' && full !== '' && full.length <= 165) return full;
    const ids = [];
    for (const entry of past) if (!ids.includes(entry.by)) ids.push(entry.by);
    const deeds = ids.map(id => ({ name: view.tanks[id].name, result: outcome(view, id, past.filter(entry => entry.by === id)) }));
    // Next to the note on the deadline there is only room for those that hit. The rest is in the history.
    const short = deeds.filter(deed => late === '' || deed.result.hurt > 0).map(deed => deed.name + ' ' + deed.result.text + '.');
    if (late !== '') short.unshift(late);
    if (news !== '') short.push(news);
    return short.join(' ');
}

export function doingOf(view, id, how) {
    const tank = view.tanks[id];
    if (how === 'schuss') {
        const shot = view.shot && view.shot.by === id ? view.shot : null;
        const shell = shot ? (shot.ammo === SECOND ? (tank.weapon ? tank.weapon.name : 'Nebenwaffe') : shellById(shot.ammo).name) : '';
        return tank.name + ' schiesst.' + (shell === '' ? '' : ' Im Rohr: ' + shell + '.');
    }
    if (view.last !== null && view.last.by === id && view.last.turn === view.turn && view.last.text !== '') return view.last.text;
    // If it has not done anything yet, the result of the previous unit stays
    const past = view.last !== null && view.last.by !== ownOf(view).id && view.last.text !== '' ? view.last.text + ' ' : '';
    return past + tank.name + (how === 'denkt' ? ' sucht ein Ziel.' : ' ist am Zug.');
}

export function intentOf(view, id) {
    const tank = view.tanks[id], me = ownOf(view), list = [];
    if (!tank.alive) return ['Ausser Gefecht.'];
    if (tank.brain === null) return [tank.kind === 'bau' ? 'Greift nicht an.' : 'Wartet.'];
    const style = STYLES.filter(entry => entry.id === tank.brain.style)[0];
    if (style) list.push(tank.kind === 'bau' ? 'Bleibt stehen und schiesst sich ein.' : style.note);
    const aim = tank.target >= 0 ? view.tanks[tank.target] : null, shot = tank.past.length > 0 ? tank.past[tank.past.length - 1] : null;
    if (shot === null) list.push('Hat noch nicht geschossen.');
    else if (shot.hurt > 0) list.push('Der letzte Schuss hat getroffen.' + (me.moved > shot.turn ? ' Seither hast du dich bewegt.' : ' Bleibst du stehen, trifft wohl auch der nächste.'));
    else if (shot.hitX < 0) list.push('Der letzte Schuss flog aus dem Feld.');
    else {
        const off = Math.round(Math.abs(shot.hitX - me.x));
        list.push('Der letzte Schuss schlug ' + off + ' Meter neben dir ein.' + (me.moved > shot.turn ? ' Seither hast du dich bewegt.' : off < 90 ? ' Der nächste liegt wohl näher.' : ''));
    }
    if (aim !== null && shot !== null) list.push(aim.own ? 'Das Rohr zeigt auf dich.' : 'Das Rohr zeigt auf ' + aim.name + '.');
    return list;
}

export function waveText(view) {
    const next = view.next;
    if (next === null) return '';
    return next.inRounds === 0 ? 'Verstärkung steht bereit' : next.inRounds === 1 ? 'Verstärkung: 1 Runde' : 'Verstärkung: ' + next.inRounds + ' Runden';
}

export function canStill(tank) {
    const main = tank.shot.ready, second = tank.weapon !== null && tank.weapon.ready;
    return main && second ? 'mit Hauptwaffe und Nebenwaffe schiessen' : main ? 'noch schiessen' : second ? 'noch mit ' + tank.weapon.name + ' schiessen' : '';
}

/** Who or what this is, in one sentence. */
export function noteOf(tank) {
    const foe = tank.kind === 'bau' ? buildingById(tank.type) : foeById(tank.foe);
    return foe === null ? '' : foe.note;
}
export function weaknessOf(tank) {
    const foe = tank.boss === null ? null : foeById(tank.foe);
    return foe === null || !foe.weakness ? '' : foe.weakness;
}
