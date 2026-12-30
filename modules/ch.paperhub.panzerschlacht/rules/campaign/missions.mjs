// IRON WALL campaign: regions, missions and the way from the mission to the battle.
//
//   REGIONS   [{ id, name, land, note, order, box }]
//   MISSIONS  [{ id, number, name, region, type, land, weather, tier, threat, at, via, needs, side, hidden,
//                boss, repeat, brief, lines, turnLimit, goal, extras, rules, foes, builds, stages, cycle, rewards }]
//     via      { predecessor: [[x, y], …] } bends of the road on the map
//     needs    groups of IDs. Open as soon as all missions of one group are won
//     hidden   null or { hint, when }, when = { kind: 'zusatz', mission, extra }
//              | { kind: 'sterne', region, count } | { kind: 'siege', missions }
//     goal     { kind: 'vernichten' } | { kind: 'boss' } | { kind: 'ueberleben', rounds, waveEvery, kills }
//              | { kind: 'verteidigen', rounds, waveEvery, kills } | { kind: 'zerstoeren' } (all buildings with target)
//     extras   [{ id, kind, value, text }], kinds see battle.mjs. In a tournament they apply in every battle
//     rules    { vehicle: null | { type, fit, shells }   prescribed tank, is provided
//                standard: null | n                      this many standard shells, null = unlimited
//                ammoCap: null | n                       at most this many own special shells
//                given: { id: n } }                      additionally provided ammunition
//     foes     [{ id, place, wave, up, hp, skill }]   up = additional upgrades compared with foes.mjs
//              hp = share of the hit points at the start (entering damaged), skill = levels above or below foes.mjs
//     builds   [{ kind, side, place, wave, target, name, tough }]   tough = factor on the building's hit points
//     stages   tournament only: the battles in order, each { name, land, weather, foes, builds, turnLimit }
//     cycle    challenge only: the next entry per victory, same form as stages
//   missionById(id), regionById(id)
//   COUNTED                                 IDs of the missions that count for progress
//   stateOf(profile, id)                    'gesperrt' | 'offen' | 'gewonnen' | 'geheim'
//   openMissions(profile)                   IDs that can be played now
//   regionState(profile, id)                { won, total, stars, open }
//   progressOf(profile)                     { won, total }
//   routes()                                [{ from, to, points }] for the map
//   variantOf(profile, mission)             the mission as it would be played now (round, level, weather)
//   goalText(goal), foesOf(profile, id), briefing(profile, id)   data for the briefing
//   vehicleFor(profile, mission, uid)       { type, loadout, stats, … } of the tank that would compete
//   packFor(profile, mission, uid, wish)    load, trimmed to supply, store and rules
//   buildSetup(profile, id, choice)         { ok, reason, setup }, choice = { uid, shells } or empty

import { hash } from '../det.mjs';
import { landById } from '../lands.mjs';
import { vehicleById } from './vehicles.mjs';
import { shellById, SHELLS, accepts } from './shells.mjs';
import { componentById, abilityOf } from './components.mjs';
import { buildingById } from './buildings.mjs';
import { statsOf, fits, fitsShells, startLoadout, partsOf, ratingOf } from './fleet.mjs';
import { weatherById, weatherText } from './weather.mjs';
import { rankProgress } from './perks.mjs';
import { extraText } from './battle.mjs';
import { LEVELS, STYLES, TRAITS, foeById, isBoss, loadoutOf, refit, buildStats } from './foes.mjs';

const FOR_FIELD = 31;

export const REGIONS = Object.freeze([
    { id: 'grenzmark', name: 'Grenzmark', land: 'huegel', order: 1, box: [60, 1040, 480, 320],
        note: 'Sanfte Hügel, schwach besetzt. Hier beginnt der Weg nach Norden.' },
    { id: 'nebelwald', name: 'Nebelwald', land: 'wald', order: 2, box: [80, 680, 460, 330],
        note: 'Dichter Forst und schlechte Sicht. Wer hier lebt, kennt jeden Hang.' },
    { id: 'duenenmeer', name: 'Dünenmeer', land: 'wueste', order: 3, box: [580, 1060, 520, 300],
        note: 'Söldner halten die Brunnen. Sand rutscht in jeden Krater nach.' },
    { id: 'werkstadt', name: 'Werkstadt', land: 'stadt', order: 4, box: [600, 700, 460, 330],
        note: 'Hallen, Gleise, Hochöfen. Hier entstehen die Panzer der Garde.' },
    { id: 'hochalb', name: 'Hochalb', land: 'alpen', order: 5, box: [90, 300, 470, 350],
        note: 'Schmale Pässe und lose Hänge. Der Weg zum Frostkap führt hier hinüber.' },
    { id: 'altenstadt', name: 'Altenstadt', land: 'ruinen', order: 6, box: [1110, 760, 400, 380],
        note: 'Einst die Hauptstadt, heute Mauern und Keller. Hinter jeder steht jemand.' },
    { id: 'frostkap', name: 'Frostkap', land: 'arktis', order: 7, box: [300, 40, 620, 230],
        note: 'Eis und kaltes Wasser. Auf blankem Grund hält nichts von allein.' },
    { id: 'kesselberg', name: 'Kesselberg', land: 'vulkan', order: 8, box: [980, 320, 500, 400],
        note: 'Der Berg raucht, darunter liegt der letzte Abschnitt des Eisenwalls.' }
].map(Object.freeze));

const NO_RULES = Object.freeze({ vehicle: null, standard: null, ammoCap: null, given: Object.freeze({}) });

/** All opponents that can act: tanks of every wave and enemy turrets. */
const ALL = -1;

function x(kind, value) {
    return { kind: kind, value: value === undefined ? 0 : value };
}

function at(id, place, more) {
    return Object.assign({ id: id, place: place, wave: 0, up: 0, hp: 1, skill: 0 }, more || {});
}

function build(kind, place, more) {
    return Object.assign({ kind: kind, side: 1, place: place, wave: 0, target: false, tough: 1, article: '', name: buildingById(kind).name }, more || {});
}

/** name with article, so that the goal becomes a proper sentence: "Zerstöre die Kornhalle". */
function target(kind, place, name, tough) {
    return build(kind, place, { target: true, article: name.slice(0, 3), name: name.slice(4), tough: tough || 1 });
}

function own(kind, place, name, tough) {
    return build(kind, place, { side: 0, article: name.slice(0, 3), name: name.slice(4), tough: tough || 1 });
}

function item(kind, id, more) {
    return Object.assign({ kind: kind, id: id }, more || {});
}

/** Pay of a level, factor lifts out bosses, side missions and tournaments. */
function pay(tier, factor, items) {
    return { money: Math.round((400 + 115 * (tier - 1)) * factor / 10) * 10, xp: Math.round((46 + 9 * tier) * (0.5 + 0.5 * factor)), items: items || [] };
}

function deepFreeze(value) {
    if (typeof value !== 'object' || value === null || Object.isFrozen(value)) return value;
    for (const key of Object.keys(value)) deepFreeze(value[key]);
    return Object.freeze(value);
}

const list = [];

function mission(data) {
    const entry = Object.assign({
        number: list.length + 1, land: regionById(data.region).land, weather: 'klar', via: {}, needs: [], side: false,
        hidden: null, boss: data.type === 'boss', repeat: false, turnLimit: 24, goal: { kind: 'vernichten' },
        foes: [], builds: [], stages: null, cycle: null
    }, data);
    // Whoever has to survive rounds must not win by mere waiting: at least one opponent has to fall.
    if (entry.goal.rounds !== undefined) entry.goal = Object.assign({ kills: 1 }, entry.goal);
    entry.rules = Object.assign({}, NO_RULES, data.rules);
    const scene = entry.cycle !== null ? entry.cycle[0] : entry;
    const fighters = scene.foes.length + (scene.builds || []).filter(bau => bau.side === 1 && bau.kind === 'geschuetzturm').length;
    entry.extras = data.extras.map((extra, n) => {
        const value = extra.value === ALL ? fighters : extra.value;
        return {
            id: 'z' + (n + 1), kind: extra.kind, value: value,
            text: (entry.stages === null ? '' : 'In jedem Gefecht: ') + extraText(extra.kind, value)
        };
    });
    list.push(deepFreeze(entry));
}

// ===========================================================================
// Border marker
// ===========================================================================

mission({
    id: 'erste-spur', name: 'Erste Spur', region: 'grenzmark', type: 'duell', tier: 1, threat: 1, at: [130, 1300],
    brief: 'Vertreibe den Posten vom Weg nach Varland.',
    lines: ['Die Kompanie Wacholder hat in der Nacht die Grenze überschritten.',
        'Am ersten Hügel steht ein einzelner Keiler, die Besatzung ist kaum ausgebildet.',
        'Schiess dich in Ruhe ein, die Zeit arbeitet für dich.'],
    foes: [at('grob', 0.76)],
    extras: [x('zuege', 9), x('leben', 60), x('quote', 40)],
    rewards: pay(1, 1, [item('shell', 'spreng', { count: 2 })])
});
mission({
    id: 'zwei-am-hang', name: 'Zwei am Hang', region: 'grenzmark', type: 'mehrere', tier: 1, threat: 1, at: [245, 1250],
    needs: [['erste-spur']], brief: 'Besiege den Posten und den Meldefahrer.',
    lines: ['Der Posten ist zurück und hat einen Meldefahrer mitgebracht.',
        'Der Luchs weicht aus, der Keiler steht still.', 'Wähle selbst, wen du zuerst nimmst.'],
    foes: [at('lenz', 0.62, { hp: 0.7 }), at('grob', 0.86, { hp: 0.6 })],
    extras: [x('zuege', 14), x('leben', 45), x('volltreffer', 4)],
    rewards: pay(1, 1.15, [item('shell', 'mehrfach', { count: 2 })])
});
mission({
    id: 'talspeicher', name: 'Der Talspeicher', region: 'grenzmark', type: 'zerstoerung', tier: 1, threat: 1, at: [370, 1230],
    needs: [['zwei-am-hang']], brief: 'Zerstöre die beiden Depots im Tal.',
    lines: ['Aus zwei Lagerhallen versorgt die Grenzwache ihre Panzer.',
        'Nur die Depots zählen, die Wache darf entkommen.', 'Beschädigte Mauern brechen auch, wenn der Boden darunter nachgibt.'],
    goal: { kind: 'zerstoeren' }, foes: [at('wachtel', 0.6)],
    builds: [target('depot', 0.74, 'die Kornhalle'), target('depot', 0.9, 'die Ölhalle')],
    extras: [x('zuege', 10), x('leben', 50), x('gegner', ALL)],
    rewards: pay(1, 1.2, [item('part', 'turmmg')])
});
mission({
    id: 'nachhut', name: 'Nachhut an der Furt', region: 'grenzmark', type: 'ueberleben', tier: 2, threat: 2, at: [480, 1290],
    needs: [['talspeicher']], brief: 'Halte die Furt acht Runden lang.',
    lines: ['Die Versorgungswagen brauchen acht Runden, um den Bach zu queren.',
        'Die Grenzwache schickt, was sie findet, alle zwei Runden mehr.', 'Schalte mindestens einen Panzer aus, sonst jagen sie den Wagen nach.'],
    goal: { kind: 'ueberleben', rounds: 8, waveEvery: 2 },
    foes: [at('grob', 0.72, { skill: 1 }), at('lenz', 0.88, { wave: 1 }), at('moos', 0.8, { wave: 2, skill: 1 })],
    extras: [x('leben', 50), x('gegner', ALL), x('volltreffer', 2)],
    rewards: pay(2, 1.1, [item('shell', 'spreng', { count: 2 })])
});
mission({
    id: 'regenfront', name: 'Regenfront', region: 'grenzmark', type: 'wetter', weather: 'regen', tier: 2, threat: 2, at: [290, 1130],
    needs: [['talspeicher']], brief: 'Besiege Leutnant Sander im strömenden Regen.',
    lines: ['Der nasse Boden trägt schlecht, an steilen Stellen rutschst du weg.',
        'Leutnant Sander nutzt das Wetter für einen Angriff auf eigene Rechnung.', 'Er hat es eilig. Du nicht.'],
    foes: [at('sander-jung', 0.8)],
    extras: [x('zuege', 9), x('leben', 50), x('quote', 45)],
    rewards: pay(2, 1.1, [item('part', 'periskop')])
});
mission({
    id: 'torwart', name: 'Der Torwart', region: 'grenzmark', type: 'boss', tier: 2, threat: 3, at: [440, 1120],
    needs: [['nachhut'], ['regenfront']], brief: 'Brich das fahrende Tor der Grenzmark.',
    lines: ['Vor der Passhöhe steht ein Festungstor auf Ketten.',
        'Seine Bugplatte hält flache Schüsse ab, das Dach ist dünn.', 'Hinter ihm teilt sich die Strasse: Nebelwald oder Dünenmeer.'],
    goal: { kind: 'boss' }, foes: [at('torwart', 0.82)], turnLimit: 26,
    extras: [x('zuege', 13), x('leben', 35), x('faehigkeiten', 0)],
    rewards: pay(2, 1.7, [item('part', 'abfangwerfer'), item('offer', 'raeumspaten')])
});
mission({
    id: 'letzte-kiste', name: 'Letzte Kiste', region: 'grenzmark', type: 'knapp', tier: 1, threat: 2, at: [150, 1160],
    needs: [['zwei-am-hang']], side: true, brief: 'Besiege den Zollwart mit neun Geschossen.',
    lines: ['Der Nachschub steckt fest, in der Kiste liegen noch neun Standardgeschosse.',
        'Zollwart Moos sperrt mit seinem Wisent die Strasse und wartet.', 'Jeder Schuss muss sitzen.'],
    foes: [at('moos', 0.74)], rules: { standard: 9, ammoCap: 1 },
    extras: [x('quote', 60), x('geschosse', ['standard']), x('strecke', 0)],
    rewards: pay(1, 1.3, [item('shell', 'splitter', { count: 3 })])
});
mission({
    id: 'leihgabe', name: 'Die Leihgabe', region: 'grenzmark', type: 'vorgabe', tier: 2, threat: 2, at: [345, 1340],
    needs: [['nachhut']], side: true, brief: 'Führe einen geliehenen Luchs gegen zwei Gegner.',
    lines: ['Der Werkmeister will wissen, was ein frisierter Luchs aushält.',
        'Von seinen vier Aktionspunkten bleiben nach dem Schuss noch zwei.', 'Schäden an der Leihgabe zahlt die Kompanie.'],
    rules: { vehicle: { type: 'luchs', fit: { kanone: 'feldkanone', neben: 'turmmg', motor: 'felddiesel', ketten: 'gummiketten', modul: ['werkzeugkran'] },
        shells: { abprall: 2, mehrfach: 2 } } },
    foes: [at('wachtel', 0.66), at('moos', 0.88)],
    extras: [x('zuege', 12), x('leben', 40), x('volltreffer', 4)],
    rewards: pay(2, 1.3, [item('part', 'gummiketten'), item('offer', 'hermelin')])
});

// ===========================================================================
// Foliage
// ===========================================================================

mission({
    id: 'holzfaeller', name: 'Das Holzfällerlager', region: 'nebelwald', type: 'zerstoerung', tier: 3, threat: 2, at: [380, 965],
    needs: [['torwart']], brief: 'Zerstöre Funkmast und Depot im Lager.',
    lines: ['Vom Lager aus meldet Förster Fichtner jede Bewegung an die Garde.',
        'Der Mast ist schmal, das Depot dahinter breit.', 'Ein Krater am Fuss des Mastes genügt.'],
    goal: { kind: 'zerstoeren' }, foes: [at('fichtner', 0.62)],
    builds: [target('funkmast', 0.76, 'der Funkmast'), target('depot', 0.9, 'das Holzlager')],
    extras: [x('zuege', 10), x('gegner', ALL), x('eigentreffer')],
    rewards: pay(3, 1, [item('shell', 'leucht', { count: 3 })])
});
mission({
    id: 'nebelbank', name: 'Nebelbank', region: 'nebelwald', type: 'wetter', weather: 'nebel', tier: 3, threat: 2, at: [260, 900],
    needs: [['holzfaeller']], brief: 'Finde und besiege Vetter Kauz im Nebel.',
    lines: ['Der Nebel halbiert die Sicht, auch für den Gegner.',
        'Kauz steht mit seinem Kranich irgendwo zwischen den Stämmen.', 'Leuchtgeschosse zeigen ihn für drei Züge.'],
    rules: { given: { leucht: 2 } }, foes: [at('kauz', 0.82, { up: 1 })],
    extras: [x('zuege', 10), x('leben', 55), x('geschosse', ['standard', 'leucht'])],
    rewards: pay(3, 1.05, [item('part', 'nebelwerfer')])
});
mission({
    id: 'hinterhalt', name: 'Hinterhalt am Hohlweg', region: 'nebelwald', type: 'mehrere', tier: 3, threat: 3, at: [400, 850],
    needs: [['holzfaeller']], brief: 'Schlage dich durch einen Hinterhalt.',
    lines: ['Der Hohlweg spart zwei Tage, das weiss auch der Gegner.',
        'Köhler Harz greift mit dem Flammenwerfer an, zwei andere geben ihm Deckung.', 'Lass ihn nicht heran.'],
    goal: { kind: 'vernichten', waveEvery: 5 }, foes: [at('harz', 0.56, { hp: 0.75 }), at('lenz', 0.74, { hp: 0.75 }), at('fichtner', 0.9, { wave: 1, hp: 0.75 })],
    extras: [x('zuege', 16), x('leben', 35), x('gruppe', 2)],
    rewards: pay(3, 1.25, [item('part', 'loeschanlage')])
});
mission({
    id: 'lichtung', name: 'Die Lichtung', region: 'nebelwald', type: 'verteidigung', tier: 3, threat: 3, at: [270, 770],
    needs: [['nebelbank'], ['hinterhalt']], brief: 'Verteidige das Lager auf der Lichtung.',
    lines: ['Die Kompanie hat auf der Lichtung ihr Lager aufgeschlagen.',
        'In drei Wellen kommen Panzer aus dem Unterholz.', 'Fällt der Kommandostand, ist die Stellung verloren.'],
    goal: { kind: 'verteidigen', rounds: 12, waveEvery: 4 }, builds: [own('basis', 0.08, 'der Kommandostand')],
    foes: [at('harz', 0.7, { hp: 0.75 }), at('kauz', 0.92, { wave: 1, hp: 0.8 }), at('fichtner', 0.78, { wave: 2, hp: 0.8 })],
    extras: [x('bauwerk', 60), x('leben', 40), x('gegner', ALL)],
    rewards: pay(3, 1.2, [item('part', 'schuerzen')])
});
mission({
    id: 'waldschrat', name: 'Der Waldschrat', region: 'nebelwald', type: 'boss', weather: 'nebel', tier: 4, threat: 4, at: [390, 740],
    needs: [['lichtung']], brief: 'Stelle den Waldschrat in seinem Revier.',
    lines: ['Seit Wochen verschwinden Wagen auf der Strasse zur Werkstadt.',
        'Der Waldschrat steckt unter Holz und Nebel, und Holz brennt.', 'Zwei Brandgeschosse stellt dir die Kompanie.'],
    goal: { kind: 'boss' }, rules: { given: { brand: 2 } }, turnLimit: 28,
    foes: [at('waldschrat', 0.84), at('harz', 0.68, { wave: 1 })],
    extras: [x('zuege', 14), x('leben', 35), x('gegner', ALL)],
    rewards: pay(4, 1.7, [item('part', 'adlerauge'), item('paint', 'tanne')])
});
mission({
    id: 'jaegerstand', name: 'Der Jägerstand', region: 'nebelwald', type: 'duell', tier: 4, threat: 4, at: [150, 830],
    needs: [['nebelbank']], side: true, brief: 'Besiege die Eule auf ihrem Hochsitz.',
    lines: ['Eine einzelne Schützin hält den westlichen Wald.',
        'Die Eule trifft meist beim zweiten Schuss, fährt aber nie.', 'Bleib in Bewegung und nutze Stämme und Holzstapel als Deckung.'],
    foes: [at('eule', 0.88, { up: 3 })],
    extras: [x('zuege', 8), x('leben', 50), x('quote', 55)],
    rewards: pay(4, 1.3, [item('part', 'schnittbild')])
});
mission({
    id: 'altes-moor', name: 'Das alte Moor', region: 'nebelwald', type: 'ueberleben', weather: 'nacht', tier: 4, threat: 4, at: [140, 950],
    needs: [['nebelbank']], side: true,
    hidden: { hint: 'Nachts brennt im Moor ein Licht. Wer die Nebelbank nur mit Standard- und Leuchtgeschossen gewinnt, findet den Weg.',
        when: { kind: 'zusatz', mission: 'nebelbank', extra: 2 } },
    brief: 'Halte zehn Runden, bis der alte Panzer geborgen ist.',
    lines: ['Im Moor steckt ein Panzer aus der Zeit vor dem Wall.',
        'Die Bergung dauert zehn Runden, und die Winde ist weit zu hören.', 'Gelingt sie, gehört er dir.'],
    goal: { kind: 'ueberleben', rounds: 10, waveEvery: 3 },
    foes: [at('kauz', 0.86), at('harz', 0.66, { wave: 1 }), at('fichtner', 0.76, { wave: 2 })],
    extras: [x('leben', 40), x('gegner', ALL), x('faehigkeiten', 0)],
    rewards: pay(4, 1.2, [item('vehicle', 'graubart')])
});

// ===========================================================================
// Sea of Dunes
// ===========================================================================

mission({
    id: 'oase', name: 'Streit um die Oase', region: 'duenenmeer', type: 'duell', tier: 3, threat: 2, at: [650, 1130],
    needs: [['torwart']], brief: 'Nimm Samum den ersten Brunnen ab.',
    lines: ['Ohne Wasser kommt die Kompanie nicht durch das Dünenmeer.',
        'Samum bewacht die Oase und bleibt nach keinem Schuss stehen.', 'Schiess dorthin, wohin er fahren muss.'],
    foes: [at('samum', 0.76, { up: 1 })],
    extras: [x('zuege', 9), x('leben', 60), x('quote', 45)],
    rewards: pay(3, 1, [item('shell', 'splitter', { count: 3 })])
});
mission({
    id: 'karawane', name: 'Die Karawane', region: 'duenenmeer', type: 'verteidigung', tier: 3, threat: 3, at: [790, 1220],
    needs: [['oase']], brief: 'Beschütze das Wasserlager, bis die Karawane weiterzieht.',
    lines: ['Die Händler lagern ihr Wasser in einer offenen Halle.',
        'Skorpa will das Lager, nicht dich.', 'Stell dich zwischen sie und die Fässer.'],
    goal: { kind: 'verteidigen', rounds: 11, waveEvery: 4 }, builds: [own('depot', 0.1, 'das Wasserlager', 2.2)],
    foes: [at('samum', 0.7, { hp: 0.85 }), at('skorpa', 0.84, { wave: 1, hp: 0.85 }), at('lenz', 0.92, { wave: 2, up: 2 })],
    extras: [x('bauwerk', 50), x('leben', 45), x('gegner', ALL)],
    rewards: pay(3, 1.2, [item('part', 'doppeltank')])
});
mission({
    id: 'sandsturm', name: 'Im Sandsturm', region: 'duenenmeer', type: 'wetter', weather: 'sandsturm', tier: 3, threat: 3, at: [770, 1110],
    needs: [['oase']], brief: 'Besiege Quartierin Brack im Sandsturm.',
    lines: ['Der Sturm reisst jedes Geschoss mit und nimmt dir die Sicht.',
        'Quartierin Brack hat sich eingegraben und wartet auf besseres Wetter.', 'Flache Schüsse fliegen kürzer im Wind.'],
    foes: [at('brack', 0.72, { up: 1 })],
    extras: [x('zuege', 12), x('leben', 55), x('wucht', 45)],
    rewards: pay(3, 1.05, [item('part', 'heckfaesser'), item('shell', 'bohr', { count: 2 })])
});
mission({
    id: 'brunnen', name: 'Trockene Brunnen', region: 'duenenmeer', type: 'knapp', tier: 4, threat: 3, at: [900, 1140],
    needs: [['karawane'], ['sandsturm']], brief: 'Nimm den letzten Brunnen mit zwölf Geschossen.',
    lines: ['Zwei Wagen mit Munition sind im Sand geblieben.',
        'Dir bleiben zwölf Standardgeschosse und drei besondere.', 'Zwei Söldner halten den letzten Brunnen vor der Festung.'],
    rules: { standard: 12, ammoCap: 3 }, foes: [at('samum', 0.64, { hp: 0.8 }), at('brack', 0.88)],
    extras: [x('quote', 55), x('leben', 40), x('strecke', 150)],
    rewards: pay(4, 1.15, [item('part', 'grosskiste')])
});
mission({
    id: 'duenenfuerst', name: 'Der Dünenfürst', region: 'duenenmeer', type: 'boss', weather: 'wind', tier: 4, threat: 4, at: [1030, 1190],
    needs: [['brunnen']], brief: 'Hol den Dünenfürsten von seiner Düne.',
    lines: ['Der Fürst der Söldner fährt den grössten Wüstenpanzer von Varland.',
        'Er wechselt nach jedem Schuss die Stellung und steht gern hoch.', 'Wer hoch steht, kann tief fallen.'],
    goal: { kind: 'boss' }, rules: { given: { gelaende: 2, spreng: 2 } }, turnLimit: 28, foes: [at('duenenfuerst', 0.8)],
    extras: [x('zuege', 13), x('leben', 35), x('sturz', 1)],
    rewards: pay(4, 1.7, [item('part', 'bolzenwerfer'), item('camo', 'streifen')])
});
mission({
    id: 'wracks', name: 'Friedhof der Ketten', region: 'duenenmeer', type: 'mehrere', tier: 4, threat: 4, at: [910, 1270],
    needs: [['brunnen']], side: true, brief: 'Besiege drei Söldner zwischen alten Wracks.',
    lines: ['Zwischen den Wracks liegt noch brauchbare Technik.',
        'Drei Söldner sind aus demselben Grund hier.', 'Glasauge schiesst von hinten, die beiden anderen treiben dich zu ihm.'],
    goal: { kind: 'vernichten', waveEvery: 6 }, foes: [at('samum', 0.58, { hp: 0.75 }), at('skorpa', 0.74, { hp: 0.7 }), at('glasauge', 0.92, { wave: 1, hp: 0.75, skill: -1 })],
    extras: [x('zuege', 16), x('leben', 30), x('gruppe', 2)],
    rewards: pay(4, 1.4, [item('part', 'raketenrohr')])
});
mission({
    id: 'glasduene', name: 'Die Glasdüne', region: 'duenenmeer', type: 'vorgabe', tier: 4, threat: 3, at: [660, 1260],
    needs: [['karawane']], side: true, brief: 'Führe einen Kranich zum Duell der Artillerie.',
    lines: ['Glasauge behauptet, niemand rechne besser als er.',
        'Der Werkmeister stellt dir einen Kranich mit Bahnradar.', 'Beide sehen weit und fahren schlecht. Wer zuerst trifft, trifft meist wieder.'],
    rules: { vehicle: { type: 'kranich', fit: { ziel: 'bahnradar', motor: 'lichtmaschine', modul: ['werkzeugkran'] }, shells: { spreng: 3, gelaende: 2 } } },
    foes: [at('glasauge', 0.9, { up: 1 })],
    extras: [x('zuege', 8), x('leben', 50), x('quote', 55)],
    rewards: pay(4, 1.25, [item('part', 'bahnradar'), item('offer', 'kranich')])
});

// ===========================================================================
// Workplace
// ===========================================================================

mission({
    id: 'gleisfeld', name: 'Das Gleisfeld', region: 'werkstadt', type: 'mehrere', tier: 5, threat: 3, at: [660, 970],
    needs: [['waldschrat'], ['duenenfuerst']], via: { duenenfuerst: [[950, 1050], [720, 1036]] },
    brief: 'Räume das Gleisfeld vor der Werkstadt.',
    lines: ['Über das Gleisfeld rollt jeder neue Panzer der Garde.',
        'Rangierer Puffer und Meister Nieter halten es gemeinsam.', 'Der eine schiesst, der andere schiebt.'],
    foes: [at('nieter', 0.64, { hp: 0.75 }), at('puffer', 0.86)],
    extras: [x('zuege', 14), x('leben', 40), x('volltreffer', 5)],
    rewards: pay(5, 1.15, [item('part', 'granatwerfer')])
});
mission({
    id: 'umspannwerk', name: 'Das Umspannwerk', region: 'werkstadt', type: 'zerstoerung', tier: 5, threat: 4, at: [670, 850],
    needs: [['gleisfeld']], brief: 'Schalte der Werkstadt den Strom ab.',
    lines: ['Zwei Generatoren speisen die Hallen und den Geschützturm davor.',
        'Technikerin Volt lähmt mit EMP jeden, der zu nahe kommt.', 'Ohne Strom steht die Produktion still.'],
    goal: { kind: 'zerstoeren' }, foes: [at('volt', 0.7)],
    builds: [build('geschuetzturm', 0.56), target('generator', 0.82, 'der Generator Süd'), target('generator', 0.94, 'der Generator Nord')],
    extras: [x('zuege', 11), x('leben', 45), x('gegner', ALL)],
    rewards: pay(5, 1.15, [item('shell', 'emp', { count: 2 }), item('part', 'zusatzbatterie')])
});
mission({
    id: 'nachtschicht', name: 'Nachtschicht', region: 'werkstadt', type: 'ueberleben', weather: 'nacht', tier: 5, threat: 4, at: [780, 930],
    needs: [['gleisfeld']], brief: 'Lenke die Betriebswehr zehn Runden lang ab.',
    lines: ['Während du die Betriebswehr bindest, öffnet die Kompanie das Westtor.',
        'Es ist dunkel, und die Hallen sind voller Mannschaften.', 'Leuchtgeschosse liegen bereit.'],
    goal: { kind: 'ueberleben', rounds: 10, waveEvery: 2 }, rules: { given: { leucht: 2 } },
    foes: [at('schlacke', 0.76), at('nieter', 0.9, { wave: 1 }), at('puffer', 0.84, { wave: 2 })],
    extras: [x('leben', 40), x('gegner', ALL), x('faehigkeiten', 0)],
    rewards: pay(5, 1.15, [item('part', 'splitterschutz')])
});
mission({
    id: 'kranbahn', name: 'Unter der Kranbahn', region: 'werkstadt', type: 'duell', weather: 'regen', tier: 6, threat: 4, at: [910, 860],
    needs: [['umspannwerk'], ['nachtschicht']], brief: 'Besiege Kranführer Hub, bevor er sich wieder flickt.',
    lines: ['Die Kranbahn ist der einzige Weg zum Hochofen.',
        'Kranführer Hub repariert seinen Maulwurf zweimal während des Gefechts.', 'Viel Schaden in kurzer Zeit macht den Unterschied.'],
    foes: [at('hub', 0.8, { up: 4 })],
    extras: [x('zuege', 10), x('leben', 50), x('quote', 50)],
    rewards: pay(6, 1, [item('part', 'drehstabwerk')])
});
mission({
    id: 'hochofen', name: 'Der Hochofen', region: 'werkstadt', type: 'boss', tier: 6, threat: 4, at: [1010, 780],
    needs: [['kranbahn']], brief: 'Lösche das Herz der Werkstadt.',
    lines: ['Die Schmelze der Werkstadt fährt auf eigenen Ketten.',
        'Jede dritte Runde öffnet sie die Klappen, dann ist sie verwundbar.', 'Danach steht dir der Weg offen: über die Hochalb oder durch Altenstadt.'],
    goal: { kind: 'boss' }, turnLimit: 28, foes: [at('hochofen', 0.82)],
    extras: [x('zuege', 15), x('leben', 35), x('wucht', 60)],
    rewards: pay(6, 1.7, [item('part', 'wolfsherz'), item('offer', 'auerochs')])
});
mission({
    id: 'waffenkammer', name: 'Die Waffenkammer', region: 'werkstadt', type: 'knapp', tier: 5, threat: 4, at: [790, 800],
    needs: [['umspannwerk']], side: true, brief: 'Öffne die Waffenkammer mit elf Geschossen.',
    lines: ['Hinter Schlackes Stellung lagern Versuchsgeschosse der Garde.',
        'Du kommst über das Dach und kannst nur elf Geschosse tragen.', 'Der erste Volltreffer wird abgefangen, rechne damit.'],
    rules: { standard: 11, ammoCap: 2 }, foes: [at('schlacke', 0.8, { up: 1 })], builds: [build('geschuetzturm', 0.62)],
    extras: [x('quote', 60), x('leben', 45), x('geschosse', ['standard'])],
    rewards: pay(5, 1.3, [item('shell', 'energie', { count: 3 }), item('shell', 'emp', { count: 2 }), item('offer', 'ringspule')])
});
mission({
    id: 'werkhof', name: 'Der Werkhof', region: 'werkstadt', type: 'verteidigung', tier: 6, threat: 4, at: [910, 970],
    needs: [['nachtschicht']], side: true, brief: 'Schütze den Generator der Aufständischen.',
    lines: ['Die Belegschaft hat den Werkhof besetzt und braucht Strom.',
        'Nieter, Volt und Hub sollen das Licht löschen.', 'Kommt der Generator durch, baut die Belegschaft künftig für dich.'],
    goal: { kind: 'verteidigen', rounds: 13, waveEvery: 4 }, builds: [own('generator', 0.1, 'der Werkgenerator', 2.2)],
    foes: [at('nieter', 0.72), at('volt', 0.88, { wave: 1 }), at('hub', 0.8, { wave: 2 })],
    extras: [x('bauwerk', 50), x('leben', 35), x('gegner', ALL)],
    rewards: pay(6, 1.35, [item('part', 'hydraulik'), item('offer', 'wechselrohr')])
});

// ===========================================================================
// High alpine
// ===========================================================================

mission({
    id: 'passstrasse', name: 'Die Passstrasse', region: 'hochalb', type: 'wetter', weather: 'sturm', tier: 6, threat: 4, at: [520, 500],
    needs: [['hochofen']], via: { hochofen: [[960, 690], [620, 672]] },
    brief: 'Bezwinge den Pass trotz Sturm.',
    lines: ['Auf dem Pass weht der stärkste Wind von Varland.',
        'Bergführerin Zinne klettert dorthin, wo du nicht hinkommst.', 'Warte auf eine schwache Böe und schiess steil.'],
    foes: [at('zinne', 0.82, { up: 6 })],
    extras: [x('zuege', 11), x('leben', 55), x('strecke', 100)],
    rewards: pay(6, 1.05, [item('part', 'gelaendeschwinge')])
});
mission({
    id: 'bergstation', name: 'Die Bergstation', region: 'hochalb', type: 'verteidigung', weather: 'wind', tier: 7, threat: 4, at: [420, 560],
    needs: [['passstrasse']], brief: 'Halte die Bergstation gegen drei Wellen.',
    lines: ['Die Seilbahn bringt Verwundete ins Tal, solange die Station steht.',
        'Lawine zielt auf den Hang darunter.', 'Lass sie nicht zum Schuss kommen.'],
    goal: { kind: 'verteidigen', rounds: 13, waveEvery: 4 }, builds: [own('basis', 0.08, 'die Bergstation')],
    foes: [at('fichtner', 0.68, { up: 2 }), at('lawine', 0.9, { wave: 1, hp: 0.8 }), at('zinne', 0.78, { wave: 2, hp: 0.8, skill: -1 })],
    extras: [x('bauwerk', 55), x('leben', 40), x('gegner', ALL)],
    rewards: pay(7, 1.15, [item('part', 'erdstuetzen'), item('shell', 'stoss', { count: 3 })])
});
mission({
    id: 'grat', name: 'Auf dem Grat', region: 'hochalb', type: 'duell', tier: 7, threat: 4, at: [410, 430],
    needs: [['passstrasse']], brief: 'Überzeuge den Hirten, den Grat zu räumen.',
    lines: ['Der Hirt lebt länger hier oben, als es den Eisenwall gibt.',
        'Er traut keiner Seite und schiesst auf beide.', 'Sein Panzer ist alt, sein Auge nicht.'],
    foes: [at('hirt', 0.8, { up: 2 })],
    extras: [x('zuege', 11), x('leben', 55), x('quote', 50)],
    rewards: pay(7, 1.05, [item('shell', 'lanze', { count: 3 })])
});
mission({
    id: 'stollen', name: 'Der Stollen', region: 'hochalb', type: 'zerstoerung', tier: 7, threat: 4, at: [300, 480],
    needs: [['bergstation'], ['grat']], brief: 'Verschütte den Versorgungsstollen der Nordwache.',
    lines: ['Durch den Stollen erreicht jeder Transport das Frostkap.',
        'Ein Bunker deckt den Eingang, das Lager liegt dahinter.', 'Bohrgeschosse kommen durch Fels und Beton.'],
    goal: { kind: 'zerstoeren' }, rules: { given: { bohr: 2 } }, foes: [at('lawine', 0.72, { hp: 0.8, skill: -1 })],
    builds: [build('geschuetzturm', 0.6, { tough: 0.7 }), target('bunker', 0.82, 'der Stollenbunker', 0.8), target('depot', 0.94, 'das Stollenlager')],
    extras: [x('zuege', 12), x('leben', 45), x('gegner', ALL)],
    rewards: pay(7, 1.2, [item('part', 'panzermagazin')])
});
mission({
    id: 'steinschlag', name: 'Steinschlag', region: 'hochalb', type: 'vorgabe', tier: 7, threat: 4, at: [510, 380],
    needs: [['grat']], side: true, brief: 'Führe einen Gams durch die Nordwand.',
    lines: ['Der Hirt leiht dir seinen Gams für die Nordwand.',
        'Nur dieses Fahrwerk kommt dort überhaupt hinauf.', 'Lawine und Zinne warten oben, beide kennen die Wand besser.'],
    rules: { vehicle: { type: 'gams', fit: { kanone: 'langrohr', neben: 'granatwerfer', motor: 'renndiesel', fahrwerk: 'gratlaeufer', ziel: 'schnittbild',
        modul: ['werkzeugkran', 'bergewinde'] }, shells: { bohr: 2, abprall: 2 } } },
    foes: [at('zinne', 0.64, { hp: 0.7 }), at('lawine', 0.9, { skill: -1 })],
    extras: [x('zuege', 14), x('leben', 35), x('sturz', 1)],
    rewards: pay(7, 1.3, [item('part', 'gratlaeufer'), item('offer', 'gams')])
});
mission({
    id: 'wetterwarte', name: 'Die Wetterwarte', region: 'hochalb', type: 'knapp', weather: 'sturm', tier: 8, threat: 5, at: [250, 360],
    needs: [['stollen']], side: true,
    hidden: { hint: 'Über den Wolken blinkt ein Signal. Sammle neun Sterne in der Hochalb, dann zeigt dir der Hirt den Steig.',
        when: { kind: 'sterne', region: 'hochalb', count: 9 } },
    brief: 'Erobere die Wetterwarte mit zwölf Geschossen.',
    lines: ['Die Warte rechnet Flugbahnen für die ganze Nordwache.',
        'Über den Steig lassen sich nur zwölf Geschosse tragen.', 'Die Eule hat hier oben eine neue Stelle gefunden.'],
    rules: { standard: 12, ammoCap: 4 }, foes: [at('hirt', 0.68, { hp: 0.75 }), at('eule', 0.9, { up: 2, skill: -1 })],
    extras: [x('quote', 60), x('leben', 35), x('geschosse', ['standard'])],
    rewards: pay(8, 1.35, [item('part', 'feuerleitrechner')])
});

// ===========================================================================
// Old Town
// ===========================================================================

mission({
    id: 'vorstadt', name: 'Die Vorstadt', region: 'altenstadt', type: 'mehrere', tier: 6, threat: 4, at: [1180, 840],
    needs: [['hochofen']], brief: 'Säubere die ersten Strassenzüge.',
    lines: ['Zwischen den Mauern sieht man den Gegner erst, wenn er schiesst.',
        'Mörtel bricht durch die Wände, die Ratte kommt durch die Keller.', 'Mauern brechen schnell, verbogene Träger halten mehr aus.'],
    foes: [at('ratte', 0.6), at('moertel', 0.84)],
    extras: [x('zuege', 14), x('leben', 40), x('eigentreffer')],
    rewards: pay(6, 1.15, [item('part', 'panzertank'), item('shell', 'bohr', { count: 2 })])
});
mission({
    id: 'rathaus', name: 'Das Rathaus', region: 'altenstadt', type: 'verteidigung', tier: 7, threat: 4, at: [1310, 830],
    needs: [['vorstadt']], brief: 'Halte das Rathaus, bis die Leute draussen sind.',
    lines: ['Im Keller des Rathauses warten zweihundert Menschen auf den Abzug.',
        'Die Garde will das Gebäude um jeden Preis zurück.', 'Zwölf Runden müssen reichen.'],
    goal: { kind: 'verteidigen', rounds: 12, waveEvery: 4 }, builds: [own('basis', 0.09, 'das Rathaus')],
    foes: [at('moertel', 0.74, { hp: 0.7, skill: -1 }), at('staub', 0.92, { wave: 1, hp: 0.8, skill: -1 }), at('ratte', 0.8, { wave: 2 })],
    extras: [x('bauwerk', 55), x('leben', 40), x('gegner', ALL)],
    rewards: pay(7, 1.15, [item('part', 'ersatzmagazin')])
});
mission({
    id: 'dachlinie', name: 'Die Dachlinie', region: 'altenstadt', type: 'duell', tier: 7, threat: 5, at: [1180, 960],
    needs: [['vorstadt']], brief: 'Schalte Schützin Erker aus.',
    lines: ['Schützin Erker sperrt allein die ganze Südstadt.',
        'Ihre Lanzengeschosse gehen durch jede Panzerung.', 'Rauch nimmt ihr die Sicht, ein Bohrgeschoss die Mauer.'],
    rules: { given: { rauch: 2 } }, foes: [at('erker', 0.88, { up: 8 })],
    extras: [x('zuege', 9), x('leben', 45), x('quote', 55)],
    rewards: pay(7, 1.15, [item('part', 'langrohr'), item('shell', 'lanze', { count: 2 })])
});
mission({
    id: 'unter-strom', name: 'Unter Strom', region: 'altenstadt', type: 'knapp', weather: 'nacht', tier: 7, threat: 4, at: [1300, 970],
    needs: [['rathaus'], ['dachlinie']], brief: 'Dring mit wenig Munition in den Königsbezirk vor.',
    lines: ['Der Zugang führt nachts durch geflutete Keller, viel Gepäck geht nicht mit.',
        'Volt hat die Leitungen unter Spannung gesetzt, die Ratte lauert davor.', 'Du trägst zwölf Standardgeschosse und vier besondere.'],
    rules: { standard: 12, ammoCap: 4 }, foes: [at('ratte', 0.62, { up: 1 }), at('volt', 0.86, { up: 1 })],
    extras: [x('quote', 55), x('leben', 40), x('faehigkeiten', 0)],
    rewards: pay(7, 1.2, [item('shell', 'emp', { count: 3 })])
});
mission({
    id: 'ruinenkoenig', name: 'Der Ruinenkönig', region: 'altenstadt', type: 'boss', tier: 8, threat: 5, at: [1420, 910],
    needs: [['unter-strom']], brief: 'Stürze den König der Trümmer.',
    lines: ['Aus drei Wracks hat sich der Ruinenkönig einen Panzer geschweisst.',
        'Zwei Generatoren speisen sein Schildfeld.', 'Solange einer läuft, ist jeder Schuss auf ihn verschwendet.'],
    goal: { kind: 'boss' }, turnLimit: 32,
    foes: [at('ruinenkoenig', 0.84), at('ratte', 0.7, { wave: 1, hp: 0.6 })],
    builds: [build('generator', 0.62, { name: 'Generator West', tough: 0.5 }), build('generator', 0.94, { name: 'Generator Ost', tough: 0.5 })],
    extras: [x('zuege', 18), x('leben', 30), x('gegner', ALL)],
    rewards: pay(8, 1.7, [item('part', 'spiegelpanzer'), item('offer', 'findling')])
});
mission({
    id: 'archiv', name: 'Das Archiv', region: 'altenstadt', type: 'zerstoerung', weather: 'asche', tier: 7, threat: 4, at: [1440, 800],
    needs: [['rathaus']], side: true, brief: 'Zerstöre die Sender auf dem Archiv.',
    lines: ['Archivar Staub funkt der Garde jede Stellung, die er kennt.',
        'Seine drei Masten stehen weit auseinander.', 'Such dir eine Stellung, von der aus du nicht dreimal fahren musst.'],
    goal: { kind: 'zerstoeren' }, foes: [at('staub', 0.78, { up: 4 })],
    builds: [target('funkmast', 0.58, 'der Mast West', 1.4), target('funkmast', 0.7, 'der Mast Mitte', 1.4), target('funkmast', 0.93, 'der Mast Ost', 1.4)],
    extras: [x('zuege', 12), x('geschosse', ['standard']), x('gegner', ALL)],
    rewards: pay(7, 1.3, [item('part', 'funkpeiler'), item('offer', 'reiher')])
});
mission({
    id: 'theater', name: 'Das leere Theater', region: 'altenstadt', type: 'vorgabe', weather: 'nacht', tier: 8, threat: 5, at: [1290, 1090],
    needs: [['dachlinie']], side: true, brief: 'Bring den erbeuteten Nachtfalter aus der Stadt.',
    lines: ['Hinter der Bühne stand ein Prototyp, vollgetankt und unbewacht.',
        'Fünf Aktionspunkte, dünne Haut: Fahr, schiess und fahr weiter.', 'Kommst du durch, behältst du ihn.'],
    rules: { vehicle: { type: 'nachtfalter', fit: { kanone: 'langrohr', neben: 'granatwerfer', motor: 'felddiesel', ziel: 'schnittbild',
        schutz: ['nebelbecher', 'splitterschutz'], modul: ['werkzeugkran'] }, shells: { splitter: 2, leucht: 2 } } },
    foes: [at('moertel', 0.62, { hp: 0.7, skill: -1 }), at('erker', 0.9, { hp: 0.8, skill: -1 })],
    extras: [x('zuege', 14), x('leben', 30), x('volltreffer', 5)],
    rewards: pay(8, 1.2, [item('vehicle', 'nachtfalter')])
});

// ===========================================================================
// Frozen cape
// ===========================================================================

mission({
    id: 'fjordbruecke', name: 'Die Fjordbrücke', region: 'frostkap', type: 'mehrere', land: 'fjord', tier: 7, threat: 4, at: [360, 210],
    needs: [['stollen']], brief: 'Nimm die Brücke zum Frostkap.',
    lines: ['Die Brücke ist der einzige Übergang für schwere Wagen.',
        'Kapitän Drift hält das Ufer, Späherin Firn die Höhe.', 'Wer ins Wasser rutscht, verliert mit jedem Zug.'],
    foes: [at('firn', 0.66), at('drift', 0.88)],
    extras: [x('zuege', 14), x('leben', 40), x('sturz', 1)],
    rewards: pay(7, 1.2, [item('part', 'stollenketten'), item('shell', 'brand', { count: 3 })])
});
mission({
    id: 'weisse-nacht', name: 'Weisse Nacht', region: 'frostkap', type: 'wetter', weather: 'schnee', tier: 8, threat: 5, at: [480, 200],
    needs: [['fjordbruecke']], brief: 'Brich im Schneetreiben durch Bleichs Linie.',
    lines: ['Der Schnee liegt so tief, dass jeder Meter doppelt zählt.',
        'Oberst Bleich hat seinen Findling quer über die Strasse gestellt.', 'Er fährt nicht weg. Nimm dir Zeit und die richtige Munition.'],
    foes: [at('bleich', 0.82, { up: 3 })],
    extras: [x('zuege', 14), x('leben', 45), x('quote', 55)],
    rewards: pay(8, 1.1, [item('part', 'panzerketten')])
});
mission({
    id: 'packeis', name: 'Packeis', region: 'frostkap', type: 'ueberleben', weather: 'wind', tier: 8, threat: 4, at: [540, 100],
    needs: [['fjordbruecke']], brief: 'Halte elf Runden auf dem Packeis aus.',
    lines: ['Die Kompanie sprengt eine Fahrrinne ins Eis und braucht elf Runden Ruhe.',
        'Die Nordwache kommt von allen Seiten.', 'Auf Eis rutscht jeder. Such dir einen flachen Platz.'],
    goal: { kind: 'ueberleben', rounds: 11, waveEvery: 3 },
    foes: [at('firn', 0.7), at('zinne', 0.84, { wave: 1, up: 1 }), at('drift', 0.9, { wave: 2, up: 1 })],
    extras: [x('leben', 40), x('gegner', ALL), x('strecke', 100)],
    rewards: pay(8, 1.15, [item('part', 'leichtmagazin')])
});
mission({
    id: 'eiskoloss', name: 'Der Eiskoloss', region: 'frostkap', type: 'boss', weather: 'schnee', tier: 8, threat: 5, at: [600, 200],
    needs: [['weisse-nacht'], ['packeis']], brief: 'Brich die Kruste des Eiskolosses.',
    lines: ['Der alte Eisbrecher der Nordflotte steht auf Ketten im Packeis.',
        'Seine Kruste hält die Hälfte ab, bis Feuer sie schmilzt.', 'Vier Brandgeschosse hat die Kompanie noch auftreiben können.'],
    goal: { kind: 'boss' }, rules: { given: { brand: 4 } }, turnLimit: 30, foes: [at('eiskoloss', 0.82)],
    extras: [x('zuege', 16), x('leben', 30), x('wucht', 55)],
    rewards: pay(8, 1.7, [item('part', 'eisklauen'), item('paint', 'schnee')])
});
mission({
    id: 'kuestenbatterie', name: 'Die Küstenbatterie', region: 'frostkap', type: 'zerstoerung', land: 'fjord', tier: 8, threat: 5, at: [400, 110],
    needs: [['packeis']], side: true, brief: 'Bring die Küstenbatterie zum Schweigen.',
    lines: ['Zwei Geschütztürme und ein Bunker sperren die Einfahrt.',
        'Im Bunker steht ein Geschütz, von dem es nur eines gibt.', 'Triff den Bunker, nicht was darin steht.'],
    goal: { kind: 'zerstoeren' }, foes: [at('drift', 0.72, { hp: 0.75, skill: -1 })],
    builds: [target('geschuetzturm', 0.6, 'der Turm Süd', 0.65), target('geschuetzturm', 0.84, 'der Turm Nord', 0.65), target('bunker', 0.94, 'der Batteriebunker', 0.8)],
    extras: [x('zuege', 14), x('leben', 35), x('gegner', ALL)],
    rewards: pay(8, 1.3, [item('vehicle', 'donnerkeil')])
});

// ===========================================================================
// Kesselberg
// ===========================================================================

mission({
    id: 'aschenfeld', name: 'Das Aschenfeld', region: 'kesselberg', type: 'wetter', weather: 'asche', tier: 9, threat: 4, at: [1040, 650],
    needs: [['ruinenkoenig'], ['eiskoloss']],
    via: { ruinenkoenig: [[1375, 775], [1100, 742]], eiskoloss: [[900, 285], [985, 560]] },
    brief: 'Überquere das Aschenfeld am Fuss des Bergs.',
    lines: ['Asche verklebt Optik und Ketten, darunter glüht es.',
        'Glut fährt durch die Lava, als wäre sie Regen, Mörtel folgt ihm am Rand.', 'Bleib auf den Rippen aus Fels.'],
    foes: [at('glut', 0.64), at('moertel', 0.88, { up: 2 })],
    extras: [x('zuege', 15), x('leben', 40), x('faehigkeiten', 1)],
    rewards: pay(9, 1.05, [item('part', 'waermeoptik')])
});
mission({
    id: 'lavatreppe', name: 'Die Lavatreppe', region: 'kesselberg', type: 'ueberleben', tier: 9, threat: 5, at: [1060, 530],
    needs: [['aschenfeld']], brief: 'Halte zwölf Runden, bis der Aufstieg gesichert ist.',
    lines: ['Die Pioniere schlagen einen Weg durch erkaltete Lava.',
        'Major Asche greift schnell an und verschwindet wieder.', 'Behalte Treibstoff für die letzten Runden.'],
    goal: { kind: 'ueberleben', rounds: 12, waveEvery: 4 },
    foes: [at('asche', 0.72, { skill: -1 }), at('glut', 0.86, { wave: 1, hp: 0.8, skill: -1 }), at('vell', 0.8, { wave: 2, hp: 0.8, skill: -1 })],
    extras: [x('leben', 35), x('gegner', ALL), x('faehigkeiten', 0)],
    rewards: pay(9, 1.15, [item('part', 'brennzelle')])
});
mission({
    id: 'gardequartier', name: 'Das Gardequartier', region: 'kesselberg', type: 'mehrere', tier: 9, threat: 5, at: [1160, 670],
    needs: [['aschenfeld']], brief: 'Trenne die beiden Flügel der Garde.',
    lines: ['Lorn und Vell haben noch kein Gefecht verloren, solange sie zusammen fahren.',
        'Er greift an, sie deckt ihn.', 'Nimm zuerst einen, dann den anderen.'],
    foes: [at('lorn', 0.66, { hp: 0.75 }), at('vell', 0.88, { hp: 0.8, skill: -1 })],
    extras: [x('zuege', 15), x('leben', 35), x('gruppe', 2)],
    rewards: pay(9, 1.2, [item('part', 'schwarmdrohnen')])
});
mission({
    id: 'letzte-linie', name: 'Die letzte Linie', region: 'kesselberg', type: 'zerstoerung', tier: 10, threat: 5, at: [1280, 665],
    needs: [['lavatreppe'], ['gardequartier']], brief: 'Brich den letzten Abschnitt des Eisenwalls.',
    lines: ['Zwei Bunker und ein Funkmast sind alles, was vom Wall noch steht.',
        'Kanonier Groll schiesst selten, aber jeder Treffer zählt anderthalbfach.', 'Fällt die Linie, liegt Korvins Stab offen.'],
    goal: { kind: 'zerstoeren' }, turnLimit: 26, foes: [at('groll', 0.76, { hp: 0.8, skill: -1 })],
    builds: [build('geschuetzturm', 0.56, { tough: 0.45 }), target('bunker', 0.66, 'der Bunker Eins', 0.6), target('funkmast', 0.86, 'der Stabsfunk', 0.8), target('bunker', 0.94, 'der Bunker Zwei', 0.6)],
    extras: [x('zuege', 15), x('leben', 35), x('gegner', ALL)],
    rewards: pay(10, 1.15, [item('part', 'stossbatterie')])
});
mission({
    id: 'gegenschlag', name: 'Wacholder hält', region: 'kesselberg', type: 'verteidigung', weather: 'asche', tier: 10, threat: 5, at: [1400, 660],
    needs: [['letzte-linie']], brief: 'Wehre Korvins Gegenschlag auf dein Lager ab.',
    lines: ['Korvin setzt alles auf einen Angriff gegen deinen Kommandostand.',
        'Lorn, Glut und Adjutant Kray kommen nacheinander.', 'Hältst du heute, steht er morgen allein.'],
    goal: { kind: 'verteidigen', rounds: 14, waveEvery: 4 }, builds: [own('basis', 0.08, 'der Kommandostand')],
    foes: [at('lorn', 0.72, { hp: 0.75 }), at('glut', 0.84, { wave: 1, hp: 0.75, skill: -1 }), at('kray', 0.9, { wave: 2, hp: 0.8, skill: -1 })],
    extras: [x('bauwerk', 50), x('leben', 30), x('gegner', ALL)],
    rewards: pay(10, 1.25, [item('part', 'grossmagazin')])
});
mission({
    id: 'korvin', name: 'Marschall Korvin', region: 'kesselberg', type: 'boss', tier: 10, threat: 5, at: [1250, 560],
    needs: [['gegenschlag']], brief: 'Beende die Herrschaft des Marschalls.',
    lines: ['Korvin hat den letzten Abschnitt des Walls auf Ketten gestellt und sitzt selbst darin.',
        'Zweimal wird er die Garde rufen.', 'Teile Munition und Kräfte für drei Abschnitte ein.'],
    goal: { kind: 'boss' }, turnLimit: 36, rules: { given: { emp: 3, lanze: 4 } },
    foes: [at('korvin', 0.86, { skill: -1 }), at('vell', 0.7, { wave: 1, hp: 0.5, skill: -1 }), at('lorn', 0.66, { wave: 2, hp: 0.4, skill: -1 })],
    extras: [x('zuege', 22), x('leben', 25), x('gegner', ALL)],
    rewards: pay(10, 2, [item('part', 'marschallsrohr'), item('paint', 'kupfer')])
});
mission({
    id: 'alter-bekannter', name: 'Alter Bekannter', region: 'kesselberg', type: 'duell', tier: 10, threat: 5, at: [1050, 405],
    needs: [['lavatreppe']], side: true, brief: 'Stelle dich Hauptmann Sander ein letztes Mal.',
    lines: ['Leutnant Sander ist jetzt Hauptmann und hat dir einen Brief geschrieben.',
        'Er verlangt ein Duell ohne Befehl und ohne Verstärkung.', 'Gewinnst du, führt er seine Leute nach Hause.'],
    foes: [at('sander', 0.84, { up: 4 })],
    extras: [x('zuege', 13), x('leben', 40), x('quote', 60)],
    rewards: pay(10, 1.35, [item('part', 'verbundplatten'), item('offer', 'hirsch')])
});
mission({
    id: 'halle-null', name: 'Halle Null', region: 'werkstadt', type: 'mehrere', land: 'stadt', weather: 'nacht', tier: 10, threat: 5, at: [900, 750],
    needs: [['korvin']], side: true,
    hidden: { hint: 'Sieben Schlüssel öffnen die Halle ohne Nummer. Jeder gehört einem Koloss von Varland.',
        when: { kind: 'siege', missions: ['torwart', 'waldschrat', 'duenenfuerst', 'hochofen', 'ruinenkoenig', 'eiskoloss', 'korvin'] } },
    brief: 'Brich in den Versuchsbau der Garde ein.',
    lines: ['Auf keinem Plan der Werkstadt steht diese Halle.',
        'Kray und Volt bewachen darin ein Rohr, das niemand nachbauen konnte.', 'Beide schiessen mit Strom. Schütze deine Technik.'],
    foes: [at('volt', 0.66, { up: 4 }), at('kray', 0.88, { up: 1 })],
    extras: [x('zuege', 16), x('leben', 30), x('wucht', 60)],
    rewards: pay(10, 1.5, [item('part', 'sternspule'), item('camo', 'raster')])
});

/** The missions up to here count for the progress of the campaign. */
export const COUNTED = Object.freeze(list.map(entry => entry.id));

// ===========================================================================
// Tournaments
// ===========================================================================

mission({
    id: 'duenenpokal', name: 'Dünenpokal', region: 'duenenmeer', type: 'turnier', tier: 5, threat: 4, at: [1030, 1310],
    needs: [['waldschrat'], ['duenenfuerst']], side: true, brief: 'Gewinne drei Gefechte in Folge.',
    lines: ['Einmal im Jahr tragen die Söldner ihre Streitigkeiten nach Regeln aus.',
        'Drei Gefechte, ein Panzer, eine Ladung Munition.', 'Dazwischen bleibt nur Zeit für das Gröbste.'],
    stages: [
        { name: 'Vorrunde', land: 'wueste', weather: 'klar', turnLimit: 20, foes: [at('samum', 0.78, { up: 1 })], builds: [] },
        { name: 'Halbfinal', land: 'wueste', weather: 'wind', turnLimit: 20, foes: [at('skorpa', 0.76, { up: 1 })], builds: [] },
        { name: 'Final', land: 'wueste', weather: 'klar', turnLimit: 22, foes: [at('glasauge', 0.86, { up: 4 })], builds: [] }
    ],
    extras: [x('zuege', 10), x('leben', 35), x('faehigkeiten', 0)],
    rewards: pay(5, 2.2, [item('part', 'waechterauge')])
});
mission({
    id: 'gletscherpokal', name: 'Gletscherpokal', region: 'hochalb', type: 'turnier', land: 'alpen', tier: 8, threat: 5, at: [180, 470],
    needs: [['stollen'], ['ruinenkoenig']], side: true, brief: 'Gewinne drei Gefechte zwischen Pass und Gletscher.',
    lines: ['Der Hirt richtet ein altes Bergturnier aus, sogar die Garde hält sich an die Waffenruhe.',
        'Jedes Gefecht findet eine Stufe höher statt.', 'Oben wartet Oberst Bleich.'],
    stages: [
        { name: 'Vorrunde', land: 'alpen', weather: 'wind', turnLimit: 20, foes: [at('zinne', 0.8, { up: 2 })], builds: [] },
        { name: 'Halbfinal', land: 'alpen', weather: 'klar', turnLimit: 22, foes: [at('hirt', 0.8, { up: 2 })], builds: [] },
        { name: 'Final', land: 'arktis', weather: 'schnee', turnLimit: 24, foes: [at('bleich', 0.82, { up: 5 })], builds: [] }
    ],
    extras: [x('zuege', 12), x('leben', 30), x('quote', 45)],
    rewards: pay(8, 2.2, [item('part', 'spaeherdrohne'), item('shell', 'energie', { count: 4 })])
});
mission({
    id: 'kesselpokal', name: 'Kesselpokal', region: 'kesselberg', type: 'turnier', tier: 10, threat: 5, at: [1430, 540],
    needs: [['korvin']], side: true, brief: 'Gewinne vier Gefechte am Rand des Kraters.',
    lines: ['Der Krieg ist vorbei, die besten Besatzungen beider Seiten sind geblieben.',
        'Vier Gefechte entscheiden, wer der Beste von Varland ist.', 'Sander hat sich als Erster eingeschrieben.'],
    stages: [
        { name: 'Vorrunde', land: 'vulkan', weather: 'klar', turnLimit: 22, foes: [at('asche', 0.76)], builds: [] },
        { name: 'Viertelfinal', land: 'ruinen', weather: 'nacht', turnLimit: 22, foes: [at('erker', 0.86, { up: 2 })], builds: [] },
        { name: 'Halbfinal', land: 'vulkan', weather: 'asche', turnLimit: 22, foes: [at('groll', 0.86, { up: 1 })], builds: [] },
        { name: 'Final', land: 'vulkan', weather: 'klar', turnLimit: 26, foes: [at('sander', 0.82, { up: 2 })], builds: [] }
    ],
    extras: [x('zuege', 13), x('leben', 25), x('faehigkeiten', 1)],
    rewards: pay(10, 2.8, [item('part', 'kleinreaktor'), item('shell', 'energie', { count: 6 })])
});

// ===========================================================================
// Challenges after the campaign. Every victory raises the level and changes the setup.
// ===========================================================================

function challenge(data) {
    mission(Object.assign({ tier: 10, threat: 5, needs: [['korvin']], side: true, repeat: true, rewards: pay(9, 1.1) }, data));
}

challenge({
    id: 'endlose-wache', name: 'Endlose Wache', region: 'grenzmark', type: 'ueberleben', at: [520, 1190],
    brief: 'Halte die Grenze, mit jeder Stufe länger.',
    lines: ['Versprengte Trupps der Garde versuchen, über die Grenze zu entkommen.',
        'Jede Wache dauert länger als die vorige.', 'Niemand löst dich ab.'],
    goal: { kind: 'ueberleben', rounds: 12, waveEvery: 3 },
    cycle: [
        { land: 'huegel', weather: 'klar', foes: [at('lorn', 0.74), at('asche', 0.88, { wave: 1 }), at('glut', 0.82, { wave: 2 }), at('kray', 0.9, { wave: 3 })] },
        { land: 'huegel', weather: 'regen', foes: [at('vell', 0.76), at('moertel', 0.86, { wave: 1, up: 3 }), at('sander', 0.9, { wave: 2 }), at('groll', 0.92, { wave: 3 })] },
        { land: 'huegel', weather: 'nacht', foes: [at('erker', 0.86), at('ratte', 0.7, { wave: 1, up: 3 }), at('bleich', 0.88, { wave: 2 }), at('asche', 0.8, { wave: 3 })] }
    ],
    extras: [x('leben', 35), x('gegner', ALL), x('faehigkeiten', 2)]
});
challenge({
    id: 'nackter-stahl', name: 'Nackter Stahl', region: 'nebelwald', type: 'knapp', at: [490, 940],
    brief: 'Siege mit vierzehn Standardgeschossen.',
    lines: ['Ein alter Wettstreit der Kompanie: keine Sondermunition, keine Ausreden.',
        'Vierzehn Standardgeschosse für zwei Gegner.', 'Es zählt nur, wer zielen kann.'],
    rules: { standard: 14, ammoCap: 0 },
    cycle: [
        { land: 'wald', weather: 'klar', foes: [at('fichtner', 0.64, { up: 4 }), at('eule', 0.9, { up: 3 })] },
        { land: 'wald', weather: 'nebel', foes: [at('harz', 0.6, { up: 5 }), at('hirt', 0.86, { up: 3 })] },
        { land: 'huegel', weather: 'wind', foes: [at('asche', 0.68), at('staub', 0.9, { up: 3 })] }
    ],
    extras: [x('quote', 60), x('leben', 40), x('faehigkeiten', 0)]
});
challenge({
    id: 'dreigestirn', name: 'Dreigestirn', region: 'werkstadt', type: 'mehrere', at: [1020, 910],
    brief: 'Besiege drei Elitegegner auf einmal.',
    lines: ['Auf dem Prüfgelände der Werkstadt warten drei Besatzungen auf eine Herausforderung.',
        'Sie sprechen sich ab, du bist allein.', 'Nach jeder Niederlage rüsten sie nach.'],
    cycle: [
        { land: 'stadt', weather: 'klar', foes: [at('ratte', 0.58, { up: 2 }), at('lorn', 0.74), at('erker', 0.92)] },
        { land: 'stadt', weather: 'regen', foes: [at('glut', 0.58), at('volt', 0.76, { up: 4 }), at('groll', 0.93)] },
        { land: 'stadt', weather: 'nacht', foes: [at('asche', 0.6), at('vell', 0.76), at('kray', 0.92)] }
    ],
    extras: [x('zuege', 20), x('leben', 25), x('gruppe', 2)]
});
challenge({
    id: 'fremde-wanne', name: 'Fremde Wanne', region: 'altenstadt', type: 'vorgabe', at: [1170, 1080],
    brief: 'Siege in einem Panzer, den du nicht gewählt hast.',
    lines: ['Der Werkmeister prüft, ob du fahren kannst oder nur dein Panzer.',
        'Bei jedem Antritt nach einem Sieg steht ein anderer bereit.', 'Schäden zahlt die Kompanie.'],
    cycle: [
        { land: 'ruinen', weather: 'klar', foes: [at('moertel', 0.64, { up: 3 }), at('staub', 0.9, { up: 2 })],
            vehicle: { type: 'findling', fit: { neben: 'granatwerfer', ziel: 'schnittbild', motor: 'grossturbine', schutz: ['abfangwerfer', 'splitterschutz'], modul: ['werkzeugkran'] },
                shells: { spreng: 3, bohr: 2, stoss: 1 } } },
        { land: 'alpen', weather: 'wind', foes: [at('zinne', 0.66, { up: 3 }), at('hirt', 0.88, { up: 3 })],
            vehicle: { type: 'donnerkeil', fit: { ziel: 'bahnradar', schutz: ['abfangwerfer'], modul: ['erdstuetzen'] }, shells: { spreng: 4, gelaende: 2 } } },
        { land: 'wueste', weather: 'klar', foes: [at('skorpa', 0.62, { up: 5 }), at('asche', 0.86)],
            vehicle: { type: 'quecksilber', fit: { neben: 'schwermg', ziel: 'waermeoptik', schutz: ['nebelbecher'], modul: ['werkzeugkran', 'funkpeiler'] },
                shells: { lanze: 3, splitter: 2 } } },
        { land: 'vulkan', weather: 'asche', foes: [at('glut', 0.66), at('groll', 0.92)],
            vehicle: { type: 'salamander', fit: { neben: 'raketenrohr', ziel: 'schnittbild', motor: 'renndiesel', schutz: ['splitterschutz', 'loeschanlage'], modul: ['werkzeugkran', 'erdstuetzen'] },
                shells: { bohr: 3, lanze: 3 } } },
        { land: 'stadt', weather: 'nacht', foes: [at('volt', 0.66, { up: 4 }), at('kray', 0.9)],
            vehicle: { type: 'gewitter', fit: { schutz: ['loeschanlage', 'splitterschutz'], modul: ['erdstuetzen', 'werkzeugkran'] }, shells: { energie: 2, emp: 1 } } }
    ],
    extras: [x('zuege', 16), x('leben', 30), x('quote', 55)]
});
challenge({
    id: 'blindflug', name: 'Blindflug', region: 'frostkap', type: 'wetter', at: [780, 100],
    brief: 'Kämpfe bei jedem Wetter, das Varland kennt.',
    lines: ['Die Wetterwarte meldet, wo es am schlimmsten ist, und genau dorthin fährst du.',
        'Zwei Besatzungen der Nordwache üben unter denselben Bedingungen.', 'Verlass dich auf Leuchtgeschosse und dein Gefühl für die Bahn.'],
    rules: { given: { leucht: 2 } },
    cycle: [
        { land: 'arktis', weather: 'schnee', foes: [at('firn', 0.66, { up: 3 }), at('bleich', 0.88)] },
        { land: 'fjord', weather: 'nebel', foes: [at('drift', 0.68, { up: 3 }), at('kauz', 0.9, { up: 5 })] },
        { land: 'wueste', weather: 'sandsturm', foes: [at('samum', 0.6, { up: 5 }), at('glasauge', 0.88, { up: 4 })] },
        { land: 'alpen', weather: 'sturm', foes: [at('zinne', 0.64, { up: 4 }), at('lawine', 0.9, { up: 4 })] },
        { land: 'mond', weather: 'nacht', foes: [at('kray', 0.72), at('volt', 0.9, { up: 4 })] }
    ],
    extras: [x('zuege', 16), x('leben', 35), x('quote', 50)]
});
challenge({
    id: 'kolosse', name: 'Rückkehr der Kolosse', region: 'hochalb', type: 'boss', at: [150, 590],
    brief: 'Miss dich erneut mit den Kolossen, stärker als zuvor.', goal: { kind: 'boss' }, turnLimit: 36,
    lines: ['Aus den Wracks der sieben Kolosse baut die Werkstadt Übungsgegner.',
        'Jeder hat seine alte Schwäche behalten und an Lebenspunkten zugelegt.', 'Munition gegen die Schwäche musst du selbst mitbringen.'],
    cycle: [
        { land: 'huegel', weather: 'klar', foes: [at('torwart', 0.82, { up: 4 })] },
        { land: 'wald', weather: 'nebel', foes: [at('waldschrat', 0.84, { up: 3 }), at('harz', 0.68, { wave: 1, up: 4 })] },
        { land: 'wueste', weather: 'wind', foes: [at('duenenfuerst', 0.8, { up: 3 })] },
        { land: 'stadt', weather: 'klar', foes: [at('hochofen', 0.82, { up: 2 })] },
        { land: 'ruinen', weather: 'klar', foes: [at('ruinenkoenig', 0.84, { up: 1 }), at('ratte', 0.7, { wave: 1, up: 3 })],
            builds: [build('generator', 0.62, { name: 'Generator West' }), build('generator', 0.94, { name: 'Generator Ost' })] },
        { land: 'arktis', weather: 'schnee', foes: [at('eiskoloss', 0.82, { up: 1 })] },
        { land: 'vulkan', weather: 'klar', foes: [at('korvin', 0.86), at('vell', 0.7, { wave: 1 }), at('lorn', 0.66, { wave: 2 })] }
    ],
    extras: [x('zuege', 18), x('leben', 30), x('faehigkeiten', 1)]
});

export const MISSIONS = Object.freeze(list);

// ---------------------------------------------------------------------------
// Lookup and state on the map
// ---------------------------------------------------------------------------

function find(entries, id) {
    for (const entry of entries) if (entry.id === id) return entry;
    return null;
}

export function missionById(id) {
    return find(MISSIONS, id);
}

export function regionById(id) {
    return find(REGIONS, id);
}

function recordOf(profile, id) {
    return profile.missions[id] || null;
}

function won(profile, id) {
    const record = recordOf(profile, id);
    return record !== null && record.wins > 0;
}

function revealed(profile, when) {
    if (when.kind === 'zusatz') {
        const record = recordOf(profile, when.mission);
        return record !== null && record.extras[when.extra] === true;
    }
    if (when.kind === 'sterne') return regionState(profile, when.region).stars >= when.count;
    return when.missions.every(id => won(profile, id));
}

export function stateOf(profile, id) {
    const entry = missionById(id);
    if (entry === null) return 'gesperrt';
    if (won(profile, id)) return 'gewonnen';
    // Challenges stay open when the campaign starts over.
    if (entry.repeat && profile.ng > 0) return 'offen';
    if (entry.hidden !== null && !revealed(profile, entry.hidden.when)) return 'geheim';
    if (entry.needs.length === 0) return 'offen';
    return entry.needs.some(group => group.every(need => won(profile, need))) ? 'offen' : 'gesperrt';
}

export function openMissions(profile) {
    return MISSIONS.filter(entry => ['offen', 'gewonnen'].includes(stateOf(profile, entry.id))).map(entry => entry.id);
}

export function regionState(profile, id) {
    const state = { won: 0, total: 0, stars: 0, open: false };
    for (const entry of MISSIONS) {
        if (entry.region !== id) continue;
        const record = recordOf(profile, entry.id);
        if (record !== null && record.wins > 0) state.open = true;
        else if (entry.hidden === null && !entry.repeat && stateOf(profile, entry.id) === 'offen') state.open = true;
        if (!COUNTED.includes(entry.id)) continue;
        state.total += 1;
        if (record === null || record.wins === 0) continue;
        state.won += 1;
        state.stars += record.stars;
    }
    return state;
}

export function progressOf(profile) {
    return { won: COUNTED.filter(id => won(profile, id)).length, total: COUNTED.length };
}

/** Roads on the map. Tournaments and challenges depend only on missions of their own region. */
export function routes() {
    const roads = [];
    for (const entry of MISSIONS) {
        if (entry.hidden !== null) continue;
        const seen = [];
        for (const group of entry.needs) {
            for (const id of group) {
                const from = missionById(id);
                if (seen.includes(id) || (entry.side && from.region !== entry.region)) continue;
                seen.push(id);
                roads.push({ from: id, to: entry.id, points: [from.at].concat(entry.via[id] || [], [entry.at]) });
            }
        }
    }
    return roads;
}

// ---------------------------------------------------------------------------
// Current form of a mission
// ---------------------------------------------------------------------------

const DIFFICULTY = Object.freeze({
    rekrut: Object.freeze({ level: -1, error: 1.35 }),
    soldat: Object.freeze({ level: 0, error: 1 }),
    veteran: Object.freeze({ level: 1, error: 0.8 })
});

const MOST_UP = 8;

export function variantOf(profile, entry) {
    const cup = profile.cup !== null && profile.cup.mission === entry.id ? profile.cup : null;
    const record = recordOf(profile, entry.id);
    const heat = entry.repeat && record !== null ? record.wins : 0;
    const stage = entry.stages !== null ? (cup === null ? 0 : cup.stage) : 0;
    const part = entry.stages !== null ? entry.stages[stage] : entry.cycle !== null ? entry.cycle[heat % entry.cycle.length] : null;
    const more = Math.min(MOST_UP, heat + 2 * profile.ng);
    const pick = (key, fallback) => part !== null && part[key] !== undefined ? part[key] : fallback;
    const goal = entry.repeat && entry.goal.kind === 'ueberleben'
        ? Object.assign({}, entry.goal, { rounds: Math.min(20, entry.goal.rounds + heat) }) : entry.goal;
    const rules = part !== null && part.vehicle !== undefined ? Object.assign({}, entry.rules, { vehicle: part.vehicle }) : entry.rules;
    // A loan tank does not grow with the campaign. In return the opponents there do not think yet another level ahead.
    const calm = rules.vehicle ? Math.min(2, profile.ng) : 0;
    return {
        id: entry.id, stage: stage, stages: entry.stages === null ? 1 : entry.stages.length, name: pick('name', ''), heat: heat,
        land: pick('land', entry.land), weather: pick('weather', entry.weather), turnLimit: pick('turnLimit', entry.turnLimit),
        goal: goal, rules: rules,
        foes: pick('foes', entry.foes).map(foe => Object.assign({}, foe, { up: foe.up + more, skill: foe.skill - calm })),
        builds: pick('builds', entry.builds), tier: Math.min(14, entry.tier + profile.ng + Math.floor(heat / 2))
    };
}

/** Skills that opponents master additionally, one after the other, in New campaign +. */
const NG_PERKS = ['ruhige-hand', 'dichte-naehte', 'weitblick', 'schraege-platten', 'feinarbeit', 'dickhaut', 'abgehaertet', 'ballistik'];

/** Opponent as it enters now: level according to difficulty, equipment according to progress. */
function drafted(profile, slot) {
    const foe = foeById(slot.id);
    const mode = DIFFICULTY[profile.difficulty];
    const index = LEVELS.findIndex(level => level.id === foe.level) + slot.skill + mode.level + Math.min(2, profile.ng);
    const level = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, index))].id;
    const brain = { level: level, style: foe.style, traits: foe.traits.slice(), error: mode.error };
    if (isBoss(foe.id)) {
        // Bosses have no vehicle to upgrade. They become visibly tougher and hit a little harder.
        const stats = Object.assign({}, foe.stats, {
            hp: Math.round(foe.stats.hp * (1 + 0.07 * slot.up)), force: Math.round(foe.stats.force * (1 + 0.025 * slot.up) * 1000) / 1000,
            calibres: foe.stats.calibres.slice(), abilities: foe.stats.abilities.map(abilityOf)
        });
        return { foe: foe, stats: stats, mounts: {}, type: foe.id, vehicleName: 'Einzelstück', brain: brain };
    }
    const vehicle = vehicleById(foe.vehicle);
    const perks = foe.perks.slice();
    for (const id of NG_PERKS.slice(0, 2 * profile.ng)) if (!perks.includes(id)) perks.push(id);
    const loadout = slot.up > 0 ? refit(vehicle, loadoutOf(foe), slot.up, foe.shells) : loadoutOf(foe);
    return {
        foe: foe, stats: statsOf(vehicle, loadout, perks, foe.shells), mounts: mountsOf(loadout), type: foe.vehicle,
        vehicleName: vehicle.name, brain: brain
    };
}

export function mountsOf(loadout) {
    const mounts = {};
    for (const { slot, part } of partsOf(loadout)) {
        if (slot === 'schutz' || slot === 'modul') mounts[slot] = (mounts[slot] || []).concat([part.look]);
        else mounts[slot] = part.look;
    }
    return mounts;
}

function foeTint(own) {
    return own === 'rot' ? 'violett' : 'rot';
}

export function foesOf(profile, id) {
    const entry = missionById(id);
    return variantOf(profile, entry).foes.map(slot => {
        const draft = drafted(profile, slot);
        const foe = draft.foe;
        const boss = isBoss(foe.id), hp = Math.round(draft.stats.hp * slot.hp);
        return {
            id: foe.id, name: foe.name, title: foe.title, vehicle: draft.vehicleName, boss: boss, wave: slot.wave,
            level: draft.brain.level, levelName: find(LEVELS, draft.brain.level).name,
            styleName: find(STYLES, foe.style).name, styleNote: find(STYLES, foe.style).note,
            traits: foe.traits.map(trait => find(TRAITS, trait).note), note: foe.note,
            weakness: boss ? foe.weakness : '', rules: boss ? foe.boss.rules.map(rule => rule.text) : [],
            hp: hp, share: slot.hp, rating: ratingOf(Object.assign({}, draft.stats, { hp: hp })),
            shells: SHELLS.filter(shell => foe.shells[shell.id] > 0).map(shell => shell.name),
            look: lookOf(draft, foeTint(''))
        };
    });
}

function lookOf(draft, tint) {
    return { type: draft.type, paint: draft.foe.paint, camo: draft.foe.camo, emblem: draft.foe.emblem, tint: tint, mounts: draft.mounts };
}

// ---------------------------------------------------------------------------
// Texts for the briefing
// ---------------------------------------------------------------------------

export function goalText(goal) {
    switch (goal.kind) {
    case 'boss':
        return 'Besiege den Boss.';
    case 'ueberleben':
        return 'Halte ' + goal.rounds + ' Runden durch und besiege mindestens ' + (goal.kills === 1 ? 'einen' : goal.kills) + ' Gegner.';
    case 'verteidigen':
        return 'Schütze dein Bauwerk ' + goal.rounds + ' Runden lang und besiege mindestens ' + (goal.kills === 1 ? 'einen' : goal.kills) + ' Gegner.';
    case 'zerstoeren':
        return 'Zerstöre alle markierten Bauten.';
    default:
        return 'Besiege alle Gegner.';
    }
}

function shellList(shells) {
    return Object.keys(shells).filter(id => shells[id] > 0).map(id => shells[id] + ' × ' + shellById(id).name).join(', ');
}

export function rulesText(rules) {
    const words = [];
    if (rules.vehicle !== null) words.push('Du fährst einen gestellten ' + vehicleById(rules.vehicle.type).name + ' mit fester Beladung. Er kostet dich nichts.');
    if (rules.standard !== null) words.push('Du hast nur ' + rules.standard + ' Standardgeschosse. Ist alles verschossen, kommt jede zweite Runde eines nach.');
    if (rules.ammoCap === 0) words.push('Sondergeschosse sind nicht erlaubt.');
    else if (rules.ammoCap !== null) words.push('Du darfst höchstens ' + rules.ammoCap + (rules.ammoCap === 1 ? ' Sondergeschoss' : ' Sondergeschosse') + ' laden.');
    if (Object.keys(rules.given).length > 0) words.push('Die Kompanie stellt: ' + shellList(rules.given) + ', sofern sie ins Rohr passen.');
    return words;
}

export function briefing(profile, id) {
    const entry = missionById(id);
    const now = variantOf(profile, entry);
    const record = recordOf(profile, id);
    const limits = rulesText(now.rules);
    if (entry.stages !== null) limits.push('Gefecht ' + (now.stage + 1) + ' von ' + now.stages + ': ' + now.name + '. Der Panzer und die Munition bleiben bis zum Schluss dieselben.');
    if (entry.repeat) limits.push('Stufe ' + (now.heat + 1) + '. Jeder Sieg macht die nächste Runde schwerer.');
    return {
        id: id, name: entry.name, number: entry.number, type: entry.type, threat: entry.threat, state: stateOf(profile, id),
        region: regionById(entry.region).name, brief: entry.brief, lines: entry.lines, land: landById(now.land).name,
        weather: { id: now.weather, name: weatherById(now.weather).name, text: weatherText(now.weather, now.land) },
        goal: { kind: now.goal.kind, text: goalText(now.goal) }, turnLimit: now.turnLimit, limits: limits,
        extras: entry.extras.map((extra, n) => ({ text: extra.text, done: record !== null && record.extras[n] === true })),
        foes: foesOf(profile, id),
        builds: now.builds.map(entry => ({ kind: entry.kind, name: entry.name, side: entry.side, target: entry.target })),
        rewards: entry.rewards, best: record === null ? null : record.best, stars: record === null ? 0 : record.stars,
        tries: record === null ? 0 : record.tries, wins: record === null ? 0 : record.wins
    };
}

// ---------------------------------------------------------------------------
// From the mission to the battle
// ---------------------------------------------------------------------------

function refuse(reason) {
    return { ok: false, reason: reason, setup: null };
}

export function vehicleFor(profile, entry, uid) {
    const now = variantOf(profile, entry);
    const loan = now.rules.vehicle;
    if (loan !== null) {
        const type = vehicleById(loan.type);
        const loadout = Object.assign(startLoadout(type), loan.fit);
        const given = Object.assign({}, loan.shells);
        return {
            uid: 0, loan: true, type: loan.type, name: type.name, loadout: loadout, hp: 1, paint: 'oliv', camo: 'keine', tint: 'blau',
            shells: given, stats: statsOf(type, loadout, profile.perks, given)
        };
    }
    const cup = profile.cup !== null && profile.cup.mission === entry.id ? profile.cup : null;
    const wanted = cup !== null ? cup.uid : uid || profile.active;
    const own = profile.vehicles.filter(vehicle => vehicle.uid === wanted)[0];
    if (own === undefined) return null;
    const shells = cup !== null ? cup.shells : own.shells;
    return {
        uid: own.uid, loan: false, type: own.type, name: own.name, loadout: own.loadout, hp: own.hp, paint: own.paint, camo: own.camo,
        tint: own.tint, shells: shells, stats: statsOf(vehicleById(own.type), own.loadout, profile.perks, shells)
    };
}

export function packFor(profile, entry, uid, wish) {
    const now = variantOf(profile, entry);
    const vehicle = vehicleFor(profile, entry, uid);
    if (vehicle === null) return {};
    if (vehicle.loan || (profile.cup !== null && profile.cup.mission === entry.id)) return Object.assign({}, vehicle.shells);
    const wanted = wish || vehicle.shells;
    const pack = {};
    let room = vehicle.stats.cargo;
    let count = now.rules.ammoCap === null ? 999 : now.rules.ammoCap;
    for (const shell of SHELLS) {
        if (shell.id === 'standard' || !(wanted[shell.id] > 0) || !accepts(vehicle.stats.calibres, shell)) continue;
        const n = Math.min(wanted[shell.id], profile.shells[shell.id] || 0, count, Math.floor(room / shell.weight));
        if (n <= 0) continue;
        pack[shell.id] = n;
        room -= n * shell.weight;
        count -= n;
    }
    return pack;
}

function countOf(shells) {
    let sum = 0;
    for (const id of Object.keys(shells)) if (id !== 'standard') sum += shells[id];
    return sum;
}

function wholeShells(shells) {
    return Object.keys(shells).every(id => shellById(id) !== null && Number.isInteger(shells[id]) && shells[id] >= 0);
}

export function buildSetup(profile, missionId, choice) {
    const entry = missionById(missionId);
    if (entry === null) return refuse('Diese Mission gibt es nicht.');
    const state = stateOf(profile, missionId);
    if (state === 'gesperrt' || state === 'geheim') return refuse('Diese Mission ist noch nicht freigeschaltet.');
    if (profile.cup !== null && profile.cup.mission !== missionId) {
        return refuse('Zuerst musst du den ' + missionById(profile.cup.mission).name + ' beenden oder aufgeben.');
    }
    const wish = choice || {};
    const now = variantOf(profile, entry);
    const vehicle = vehicleFor(profile, entry, wish.uid);
    if (vehicle === null) return refuse('Diesen Panzer besitzt du nicht.');
    const type = vehicleById(vehicle.type);
    const reasons = fits(type, vehicle.loadout, profile.perks);
    if (reasons.length > 0) return refuse(reasons[0]);

    const fixed = vehicle.loan || profile.cup !== null;
    const shells = fixed || !wish.shells ? packFor(profile, entry, wish.uid) : Object.assign({}, wish.shells);
    delete shells.standard;
    if (!wholeShells(shells)) return refuse('Diese Beladung ist nicht möglich.');
    if (!fixed) {
        for (const id of Object.keys(shells)) {
            if (shells[id] > (profile.shells[id] || 0)) return refuse('Davon hast du nicht genug: ' + shellById(id).name + '.');
        }
        if (now.rules.ammoCap !== null && countOf(shells) > now.rules.ammoCap) return refuse(rulesText(now.rules).filter(text => text.includes('Sondergeschoss'))[0]);
        const cannot = fitsShells(vehicle.stats, shells);
        if (cannot.length > 0) return refuse(cannot[0]);
    }

    const stats = statsOf(type, vehicle.loadout, profile.perks, shells);
    // If not specified, standard shells are unlimited.
    const loaded = now.rules.standard === null ? {} : { standard: now.rules.standard };
    for (const id of Object.keys(shells)) if (shells[id] > 0) loaded[id] = shells[id];
    // Provided ammunition comes in addition. What does not fit into the barrel stays in the company's store.
    const given = {};
    for (const id of Object.keys(now.rules.given)) {
        if (!accepts(stats.calibres, shellById(id))) continue;
        given[id] = now.rules.given[id];
        loaded[id] = (loaded[id] || 0) + given[id];
    }

    const record = recordOf(profile, missionId);
    const units = [{
        foe: '', side: 0, kind: 'panzer', name: vehicle.name, title: rankProgress(profile.xp).name + ' ' + profile.name, own: true,
        look: { type: vehicle.type, paint: vehicle.paint, camo: vehicle.camo, emblem: profile.emblem, tint: vehicle.tint, mounts: mountsOf(vehicle.loadout) },
        stats: stats, hp: Math.max(1, Math.round(stats.hp * vehicle.hp)), shells: loaded, wave: 0,
        place: now.builds.some(entry => entry.side === 0) ? 0.24 : 0.12, brain: null, boss: null
    }];
    for (const bau of now.builds) {
        const values = buildStats(bau.kind, now.tier);
        values.hp = Math.round(values.hp * bau.tough);
        const armed = bau.kind === 'geschuetzturm';
        units.push({
            foe: bau.kind, side: bau.side, kind: 'bau', name: bau.name, article: bau.article, title: buildingById(bau.kind).name,
            look: { type: bau.kind, paint: bau.side === 0 ? 'oliv' : 'garde', camo: 'keine', emblem: bau.side === 0 ? profile.emblem : 'adler',
                tint: bau.side === 0 ? vehicle.tint : foeTint(vehicle.tint), mounts: {} },
            stats: values, hp: values.hp, shells: {}, wave: bau.wave, place: bau.place,
            brain: armed ? { level: now.tier < 6 ? 'fortgeschritten' : 'veteran', style: 'stationaer', traits: [], error: DIFFICULTY[profile.difficulty].error } : null,
            boss: null
        });
    }
    for (const slot of now.foes) {
        const draft = drafted(profile, slot);
        const carried = {};
        for (const id of Object.keys(draft.foe.shells)) if (draft.foe.shells[id] > 0) carried[id] = draft.foe.shells[id];
        units.push({
            foe: draft.foe.id, side: 1, kind: 'panzer', name: draft.foe.name, title: draft.foe.title,
            look: lookOf(draft, foeTint(vehicle.tint)), stats: draft.stats, hp: Math.round(draft.stats.hp * slot.hp), shells: carried,
            wave: slot.wave, place: slot.place, brain: draft.brain,
            boss: isBoss(draft.foe.id) ? JSON.parse(JSON.stringify(draft.foe.boss)) : null
        });
    }
    const goal = Object.assign({}, now.goal);
    if (goal.kind === 'zerstoeren') {
        goal.targets = [];
        now.builds.forEach((bau, n) => { if (bau.target) goal.targets.push(n + 1); });
    }
    return {
        ok: true, reason: '',
        setup: {
            mission: missionId, land: now.land, weather: now.weather,
            seedField: hash(hash(profile.seed, entry.number, FOR_FIELD), record === null ? 0 : record.tries, 10 * profile.ng + now.stage),
            turnLimit: now.turnLimit, goal: goal,
            extras: entry.extras.map(extra => Object.assign({}, extra)), units: units,
            // For the settlement: run number, own tank, provided ammunition, state in the tournament and in the campaign
            run: profile.settled + 1, uid: vehicle.uid, loan: vehicle.loan, given: given, stage: now.stage, heat: now.heat,
            difficulty: profile.difficulty, ng: profile.ng
        }
    };
}

/** Parts that a provided tank uses, for the test of the data. */
export function loanParts(loan) {
    return partsOf(Object.assign(startLoadout(vehicleById(loan.type)), loan.fit)).map(entry => componentById(entry.part.id));
}
