// IRON WALL: limits from docs/EISENWALL.md that can be checked without a display.
// File sizes, allowed SVG elements, language features for Qt 6.10, determinism, spelling.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { AMMO, SKILLS } from '../../modules/ch.paperhub.panzerschlacht/rules/arsenal.mjs';
import { LANDS, MORE_LANDS } from '../../modules/ch.paperhub.panzerschlacht/rules/lands.mjs';
import { TANKS } from '../../modules/ch.paperhub.panzerschlacht/rules/tanks.mjs';
import { COLORS, EMBLEMS } from '../../modules/ch.paperhub.panzerschlacht/rules/match.mjs';
import { GOAL_KINDS } from '../../modules/ch.paperhub.panzerschlacht/rules/campaign/battle.mjs';
import { BUILDINGS } from '../../modules/ch.paperhub.panzerschlacht/rules/campaign/buildings.mjs';
import { ABILITIES, SLOTS } from '../../modules/ch.paperhub.panzerschlacht/rules/campaign/components.mjs';
import { BOSSES, FOES } from '../../modules/ch.paperhub.panzerschlacht/rules/campaign/foes.mjs';
import { MISSIONS } from '../../modules/ch.paperhub.panzerschlacht/rules/campaign/missions.mjs';
import { BRANCHES, PERKS } from '../../modules/ch.paperhub.panzerschlacht/rules/campaign/perks.mjs';
import { SHELLS } from '../../modules/ch.paperhub.panzerschlacht/rules/campaign/shells.mjs';
import { WEATHERS } from '../../modules/ch.paperhub.panzerschlacht/rules/campaign/weather.mjs';

const HOME = new URL('../../modules/ch.paperhub.panzerschlacht/', import.meta.url);
const KB = 1024;

function filesIn(folder) {
    return readdirSync(new URL(folder, HOME), { withFileTypes: true }).flatMap(entry => entry.isDirectory()
        ? filesIn(folder + entry.name + '/') : [folder + entry.name]);
}
const files = filesIn('');
const read = name => readFileSync(new URL(name, HOME), 'utf8');
const sizeOf = name => statSync(new URL(name, HOME)).size;
const sources = files.filter(name => /\.(mjs|qml)$/.test(name));

/** Separates code and texts. Comments and regular expressions are dropped, expressions in templates remain code. */
function dissect(source) {
    const strings = [];
    const token = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`|(?<=[(,=:[!&|?{};]\s*)\/(?![/*])(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n])+\/[a-z]*/g;
    const code = source.replace(token, found => {
        if (found.startsWith('//') || found.startsWith('/*')) return ' ';
        if (found[0] === '/') return ' /x/ ';
        strings.push(found.slice(1, -1));
        return "''" + (found[0] === '`' ? (found.match(/\$\{[^}]*\}/g) || []).join(' ') : '');
    });
    return { code, strings };
}

/** An ellipsis directly in curly braces is object spread or rest. */
function objectSpread(code) {
    const open = [];
    for (const [token] of code.matchAll(/\.\.\.|[()[\]{}]/g)) {
        if (token === '...') {
            if (open[open.length - 1] === '{') return true;
        } else if ('([{'.includes(token)) open.push(token);
        else open.pop();
    }
    return false;
}

const FORBIDDEN = {
    'optionale Verkettung': /\?\.(?!\d)/,
    'Nullish-Operator': /\?\?|\|\|=|&&=/,
    'neue Array- oder Textmethode': /\.(?:at|flat|flatMap|findLast|findLastIndex|replaceAll|toSorted|toReversed|toSpliced|matchAll)\s*\(/,
    'Object.fromEntries': /\bObject\s*\.\s*(?:fromEntries|hasOwn|groupBy)\b/,
    'Klasse': /\bclass\b/,
    'async oder await': /\b(?:async|await)\b/,
    'catch ohne Angabe': /\bcatch\s*\{/,
    'structuredClone oder BigInt': /\bstructuredClone\b|\bBigInt\b|\b\d+n\b/,
    'console': /\bconsole\b/,
    'Ausführung von Text': /\beval\b|\bnew Function\b/
};
const FORBIDDEN_IN_RULES = {
    'ungenaue Mathematik': /\bMath\s*\.\s*(?!(?:sqrt|floor|ceil|round|abs|min|max|imul)\b)\w+/,
    'Zeit oder Zeitgeber': /\b(?:Date|performance|setTimeout|setInterval|Promise)\b/,
    'Potenz-Operator': /\*\*/,
    'Anzeige oder Umgebung': /\b(?:Qt|process|globalThis|window|document)\b/
};

test('Dateigrössen', () => {
    let sum = 0;
    for (const name of files) {
        const size = sizeOf(name);
        sum += size;
        // preview.svg is the title image of the library and counts like a background.
        if (name.endsWith('.svg')) assert.ok(size <= (/land-|preview/.test(name) ? 60 : 20) * KB, name + ': ' + size);
    }
    // With the campaign 5 MB, of which the duel accounts for at most as much as before.
    assert.ok(sum <= 5 * KB * KB, 'Modul gesamt: ' + sum);
    const duel = files.filter(name => !/campaign|einsatz|Campaign|-(?:wald|ruinen)\.svg/.test(name)).reduce((size, name) => size + sizeOf(name), 0);
    assert.ok(duel <= 1.5 * KB * KB, 'Duell: ' + duel);
});

test('jede Zeichnung ist da und keine liegt unbenutzt herum', () => {
    const wanted = ['preview', 'wreck'];
    for (const land of LANDS.concat(MORE_LANDS)) wanted.push('land-' + land.id, 'thumb-' + land.id);
    wanted.push('thumb-zufall');
    for (const tank of TANKS) {
        wanted.push('barrel-' + tank.id);
        for (const color of COLORS) wanted.push('tank-' + tank.id + '-' + color);
    }
    // Some opponents wear their own symbols that are in no selection
    for (const emblem of new Set(EMBLEMS.concat(FOES.concat(BOSSES).map(foe => foe.emblem)))) wanted.push('emblem-' + emblem);
    for (const ammo of AMMO) wanted.push('ammo-' + ammo.id);
    for (const skill of SKILLS) wanted.push('skill-' + skill.id);
    const more = [];
    for (const shell of SHELLS) more.push('shell-' + shell.id);
    const kinds = ABILITIES.map(ability => ability.kind).concat(PERKS.filter(perk => perk.ability).map(perk => perk.ability.kind));
    for (const kind of new Set(kinds)) more.push('ability-' + kind);
    for (const slot of SLOTS) more.push('slot-' + slot.id);
    for (const branch of BRANCHES) more.push('branch-' + branch.id);
    for (const goal of GOAL_KINDS) more.push('goal-' + goal);
    for (const type of new Set(MISSIONS.map(mission => mission.type))) more.push('type-' + type);
    for (const weather of WEATHERS) more.push('weather-' + weather.id);
    for (const item of ['geld', 'gewicht', 'kiste', 'reparatur', 'rueckstoss', 'stern', 'strom', 'xp']) more.push('item-' + item);
    for (const build of BUILDINGS) for (const state of ['', '-schaden1', '-schaden2', '-schaden3', '-zerstoert']) more.push('build-' + build.id + state);
    more.push('build-geschuetzturm-rohr');
    const scenes = ['map', 'scene-start', 'scene-garage', 'scene-werkstatt', 'scene-haendler', 'scene-sieg', 'scene-niederlage'];
    const present = files.filter(name => name.startsWith('art/')).map(name => name.slice(4));
    const known = wanted.map(name => name + '.svg').concat(more.map(name => 'campaign/' + name + '.svg'), scenes.map(name => 'campaign/' + name + '.png'));
    assert.deepEqual(known.filter(name => !present.includes(name)), [], 'fehlt');
    assert.deepEqual(present.filter(name => !known.includes(name)), [], 'liegt unbenutzt herum');
});

test('SVG nur mit sicheren Elementen', () => {
    const allowed = ['svg', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'g'];
    for (const name of files.filter(entry => entry.endsWith('.svg'))) {
        const text = read(name);
        for (const [, element] of text.matchAll(/<([a-zA-Z][\w:-]*)/g)) assert.ok(allowed.includes(element), name + ': <' + element + '>');
        assert.doesNotMatch(text, /NaN|undefined|Infinity|url\(|style=|href/, name);
        assert.match(text, /viewBox=/, name);
    }
});

test('Sprachmittel, die Qt 6.10 kennt', () => {
    assert.ok(objectSpread('f({ a: 1, ...b })') && !objectSpread('f({ a: [1, ...b] }, ...c)'), 'die Prüfung greift');
    for (const name of sources) {
        const { code } = dissect(read(name));
        for (const [what, pattern] of Object.entries(FORBIDDEN)) assert.doesNotMatch(code, pattern, name + ': ' + what);
        assert.ok(!objectSpread(code), name + ': Object-Spread');
        assert.doesNotMatch(read(name), /\(\?<[=!]/, name + ': Lookbehind');
    }
});

test('rules/ rechnet überall gleich und kennt keine Anzeige', () => {
    const rules = sources.filter(name => name.startsWith('rules/'));
    assert.ok(rules.length >= 8 && rules.every(name => name.endsWith('.mjs')));
    for (const name of rules) {
        const { code, strings } = dissect(read(name));
        for (const [what, pattern] of Object.entries(FORBIDDEN_IN_RULES)) assert.doesNotMatch(code, pattern, name + ': ' + what);
        for (const [, from] of read(name).matchAll(/^import .* from ["'](.*)["']/gm)) assert.match(from, name.startsWith('rules/campaign/') ? /^\.\.?\/\w+\.mjs$/ : /^\.\/\w+\.mjs$/, name);
        assert.ok(!strings.some(text => /qrc:|\.qml/.test(text)), name);
    }
});

test('nichts bewegt sich von selbst', () => {
    for (const name of sources.filter(entry => entry.endsWith('.qml'))) {
        const { code } = dissect(read(name));
        assert.doesNotMatch(code, /\b(?:\w*Animation|Behavior|Transition|AnimatedImage|FrameAnimation)\b/, name);
        assert.doesNotMatch(code, /repeat\s*:\s*true/, name);
    }
});

test('Schweizer Schreibweise, sachlich und ohne Ausrufezeichen', () => {
    for (const name of sources.concat('manifest.json')) {
        const text = read(name);
        assert.notEqual(text.charCodeAt(0), 0xfeff, name + ': Byte-Reihenfolge-Marke');
        assert.ok(!text.includes('\u00df'), name + ': scharfes s');
        const strings = name.endsWith('.json') ? Object.values(JSON.parse(text)).filter(value => typeof value === 'string') : dissect(text).strings;
        // Visible texts start with a capital or contain a space between words.
        // Long runs of nothing but lowercase letters are IDs that split(' ') breaks apart.
        for (const line of strings.filter(value => /^[A-ZÄÖÜ]|[a-zäöü] \S/.test(value) && !/^[a-z]+( [a-z]+){9,}$/.test(value))) {
            assert.ok(!line.includes('!'), name + ': ' + line);
            // "neue", "bauen": after a, e and q, ue is never a transcribed ü.
            assert.doesNotMatch(line.replace(/aktuell|Duell|zuerst|Zuerst|Manuel/g, ''), /[a-zA-Z](?:ae|oe)|[b-df-pr-zB-DF-PR-Z]ue|\b(?:Ae|Oe|Ue)/, name + ': ' + line);
        }
    }
});

test('Manifest', () => {
    const manifest = JSON.parse(read('manifest.json'));
    assert.equal(manifest.id, 'ch.paperhub.panzerschlacht');
    assert.equal(manifest.title, 'IRON WALL');
    assert.equal(manifest.orientation, 'landscape');
    assert.equal(manifest.players, '1–2');
    assert.match(manifest.version, /^\d{1,4}\.\d{1,4}\.\d{1,4}$/);
    assert.equal(manifest.hubApi, '1.5');
    assert.equal(manifest.slots, true);        // "New game" opens the start page and deletes nothing
    assert.ok(manifest.description.length <= 160, 'Beschreibung');
    for (const key of ['entry', 'preview']) assert.ok(existsSync(new URL(manifest[key], HOME)), key);
    for (const land of LANDS) assert.ok(land.note.length <= 70, land.id + ': ' + land.note.length);
});
