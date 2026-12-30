// IRON WALL campaign: ranks and skill tree. Only data and small helpers.
//
//   RANKS                 [{ rank, name, xp }]   xp = experience from which on the rank applies
//   rankOf(xp)            rank 1 to 20
//   rankProgress(xp)      { rank, name, xp, from, to, share, last }   for the display
//   BRANCHES              [{ id, name, note }]
//   PERKS                 [{ id, branch, name, note, cost, needs, excludes, effects, ability, at }]
//     needs     IDs of which ONE is enough (forks join again), empty = start
//     excludes  IDs that are not compatible with this skill
//     effects   added up per key. Keys from STAT_KEYS act on the vehicle like those of components
//               (fleet.mjs), keys from TRADE_KEYS on economy and game flow
//     ability   null or an ability in battle, same form as for components
//     at        [column 0 to 2, row 0 to 4] within the branch
//   perkById(id)          entry or null
//   perkEffects(ids)      { key: sum }, always with all keys from TRADE_KEYS
//   perkAbilities(ids)    abilities of the chosen skills
//   perkCost(ids)         points that this selection has cost
//   perkBlock(ids, id, points)   '' if it can be learned, otherwise the reason as a sentence
//   validPerks(ids)       true if the selection can be learned in any order

export const RANKS = Object.freeze([
    'Rekrut', 'Fahrer', 'Ladeschütze', 'Richtschütze', 'Gefreiter',
    'Korporal', 'Wachtmeister', 'Fourier', 'Feldweibel', 'Zugführer',
    'Leutnant', 'Oberleutnant', 'Hauptmann', 'Rittmeister', 'Major',
    'Oberstleutnant', 'Oberst', 'Brigadier', 'Divisionär', 'Wallmeister'
].map((name, n) => Object.freeze({ rank: n + 1, name: name, xp: 60 * n + 26 * n * n })));

export function rankOf(xp) {
    let rank = 1;
    for (const entry of RANKS) if (xp >= entry.xp) rank = entry.rank;
    return rank;
}

export function rankProgress(xp) {
    const rank = rankOf(xp);
    const here = RANKS[rank - 1];
    const next = rank < RANKS.length ? RANKS[rank] : null;
    return {
        rank: rank, name: here.name, xp: xp, from: here.xp, to: next === null ? here.xp : next.xp,
        share: next === null ? 1 : (xp - here.xp) / (next.xp - here.xp), last: next === null
    };
}

export const STAT_KEYS = Object.freeze(['hp', 'armor', 'resist', 'force', 'blast', 'spread', 'preview', 'reach',
    'fuel', 'climb', 'ap', 'cargo', 'power', 'supply', 'stability']);

//   income       share by which the pay for missions rises
//   xp           share by which the experience rises
//   repairPrice, shellPrice, partPrice   discount on repair, ammunition, components
//   sellShare    additional share of the purchase price when selling
//   recover      share of the special ammunition fired that comes back after a victory
//   patch        share of the full hit points that is repaired for free after a victory,
//                in a tournament additionally between two battles
//   moduleStock  additional uses per ability from protection systems and special modules
export const TRADE_KEYS = Object.freeze(['income', 'xp', 'repairPrice', 'shellPrice', 'partPrice', 'sellShare',
    'recover', 'patch', 'moduleStock']);

export const BRANCHES = Object.freeze([
    { id: 'genauigkeit', name: 'Genauigkeit', note: 'Weniger Streuung, weiter sehen, härter treffen.' },
    { id: 'mobilitaet', name: 'Mobilität', note: 'Weiter fahren, steiler steigen, länger durchhalten.' },
    { id: 'verteidigung', name: 'Verteidigung', note: 'Mehr einstecken und Wirkungen abwehren.' },
    { id: 'technik', name: 'Technik', note: 'Mehr Leistung, Strom und Platz für schwere Ausrüstung.' },
    { id: 'ressourcen', name: 'Ressourcen', note: 'Mehr Lohn, tiefere Preise, weniger Verschleiss.' },
    { id: 'spezial', name: 'Spezialfähigkeiten', note: 'Zusätzliche Handgriffe im Gefecht, ohne Modul.' }
].map(Object.freeze));

function perk(id, branch, column, row, cost, name, note, effects, more) {
    return Object.freeze(Object.assign({
        id: id, branch: branch, name: name, note: note, cost: cost,
        needs: Object.freeze([]), excludes: Object.freeze([]),
        effects: Object.freeze(effects), ability: null, at: Object.freeze([column, row])
    }, more || {}));
}

function needs(...ids) {
    return { needs: Object.freeze(ids) };
}

/** One half of the pair that excludes each other. */
function either(need, other) {
    return { needs: Object.freeze([need]), excludes: Object.freeze([other]) };
}

function grants(need, kind, values) {
    return { needs: Object.freeze([need]), ability: Object.freeze(Object.assign({ kind: kind, stock: 1 }, values)) };
}

export const PERKS = Object.freeze([
    perk('ruhige-hand', 'genauigkeit', 1, 0, 1, 'Ruhige Hand',
        'Jeder Schuss streut 0.2 Grad weniger.', { spread: -0.2 }),
    perk('weitblick', 'genauigkeit', 0, 1, 1, 'Weitblick',
        'Die Vorschau reicht 4 Prozent der Reichweite weiter.', { preview: 0.04 }, needs('ruhige-hand')),
    perk('fester-stand', 'genauigkeit', 2, 1, 1, 'Fester Stand',
        'Mehr Standfestigkeit gegen den Rückstoss der Kanone.', { stability: 2 }, needs('ruhige-hand')),
    perk('feinarbeit', 'genauigkeit', 0, 2, 2, 'Feinarbeit',
        'Streut nochmals 0.35 Grad weniger. Schliesst Doppelte Ladung aus.', { spread: -0.35 }, either('weitblick', 'doppelte-ladung')),
    perk('doppelte-ladung', 'genauigkeit', 2, 2, 2, 'Doppelte Ladung',
        'Alle Geschosse richten 5 Prozent mehr Schaden an. Schliesst Feinarbeit aus.', { force: 0.05 }, either('fester-stand', 'feinarbeit')),
    perk('ballistik', 'genauigkeit', 1, 3, 2, 'Ballistik',
        'Längere Vorschau und etwas weniger Streuung.', { preview: 0.05, spread: -0.15 }, needs('feinarbeit', 'doppelte-ladung')),
    perk('meisterschuss', 'genauigkeit', 1, 4, 3, 'Meisterschuss',
        'Einmal je Mission ein Schuss ohne Streuung, mit langer Vorschau.', {}, grants('ballistik', 'zielhilfe', { ap: 1, preview: 0.6 })),

    perk('sparsame-fahrt', 'mobilitaet', 1, 0, 1, 'Sparsame Fahrt',
        'Der Tank fasst 40 Treibstoff mehr.', { fuel: 40 }),
    perk('gelaendegang', 'mobilitaet', 0, 1, 1, 'Geländegang',
        'Das Fahrzeug bewältigt 2 Grad steilere Hänge.', { climb: 2 }, needs('sparsame-fahrt')),
    perk('flotte-fahrt', 'mobilitaet', 2, 1, 1, 'Flotte Fahrt',
        'Jeder Aktionspunkt bringt dich 6 Meter weiter.', { reach: 6 }, needs('sparsame-fahrt')),
    perk('bergfuehrer', 'mobilitaet', 0, 2, 2, 'Bergführer',
        'Weitere 3 Grad Steigung und besserer Stand. Schliesst Eilmarsch aus.', { climb: 3, stability: 1 }, either('gelaendegang', 'eilmarsch')),
    perk('eilmarsch', 'mobilitaet', 2, 2, 2, 'Eilmarsch',
        'Weitere 12 Meter je Aktionspunkt. Schliesst Bergführer aus.', { reach: 12 }, either('flotte-fahrt', 'bergfuehrer')),
    perk('langstrecke', 'mobilitaet', 1, 3, 2, 'Langstrecke',
        '80 Treibstoff mehr und 4 Meter weiter je Aktionspunkt.', { fuel: 80, reach: 4 }, needs('bergfuehrer', 'eilmarsch')),
    perk('ausweichen', 'mobilitaet', 1, 4, 3, 'Ausweichmanöver',
        'Einmal je Mission eine Notfallverlegung an eine sichere Stelle.', {}, grants('langstrecke', 'verlegung', { ap: 2, distance: 120 })),

    perk('dichte-naehte', 'verteidigung', 1, 0, 1, 'Dichte Nähte',
        'Jedes Fahrzeug hält 4 Lebenspunkte mehr aus.', { hp: 4 }),
    perk('abgehaertet', 'verteidigung', 0, 1, 1, 'Abgehärtet',
        '8 Prozent mehr Widerstand gegen Brand, EMP, Sturz und Gefahr.', { resist: 0.08 }, needs('dichte-naehte')),
    perk('schraege-platten', 'verteidigung', 2, 1, 1, 'Schräge Platten',
        'Die Panzerung hält 2 Prozent mehr ab.', { armor: 0.02 }, needs('dichte-naehte')),
    perk('zaehigkeit', 'verteidigung', 0, 2, 2, 'Zähigkeit',
        'Weitere 8 Lebenspunkte. Schliesst Dickhaut aus.', { hp: 8 }, either('abgehaertet', 'dickhaut')),
    perk('dickhaut', 'verteidigung', 2, 2, 2, 'Dickhaut',
        'Weitere 4 Prozent Panzerung. Schliesst Zähigkeit aus.', { armor: 0.04 }, either('schraege-platten', 'zaehigkeit')),
    perk('schotten', 'verteidigung', 1, 3, 2, 'Schotten',
        '12 Prozent mehr Widerstand und 4 Lebenspunkte.', { resist: 0.12, hp: 4 }, needs('zaehigkeit', 'dickhaut')),
    perk('schildwache', 'verteidigung', 1, 4, 3, 'Schildwache',
        'Einmal je Mission ein Schutzschild, auch ohne Schutzsystem.', {}, grants('schotten', 'schild', { ap: 1, amount: 0.5 })),

    perk('leichtbau', 'technik', 1, 0, 1, 'Leichtbau',
        'Der Motor leistet etwas mehr und trägt mehr Ausrüstung.', { power: 3 }),
    perk('stauraum', 'technik', 0, 1, 1, 'Stauraum',
        'Das Lager fasst mehr Munition.', { cargo: 4 }, needs('leichtbau')),
    perk('sparschaltung', 'technik', 2, 1, 1, 'Sparschaltung',
        'Es steht etwas mehr Strom zur Verfügung.', { supply: 2 }, needs('leichtbau')),
    perk('motorabstimmung', 'technik', 0, 2, 2, 'Motorabstimmung',
        'Deutlich mehr Motorleistung. Schliesst Netzausbau aus.', { power: 7 }, either('stauraum', 'netzausbau')),
    perk('netzausbau', 'technik', 2, 2, 2, 'Netzausbau',
        'Deutlich mehr Strom. Schliesst Motorabstimmung aus.', { supply: 4 }, either('sparschaltung', 'motorabstimmung')),
    perk('feldwerkstatt', 'technik', 1, 3, 2, 'Feldwerkstatt',
        'Nach jedem Sieg werden 12 Prozent der Lebenspunkte gratis ausgebessert, auch im Turnier.', { patch: 0.12 }, needs('motorabstimmung', 'netzausbau')),
    perk('notreparatur', 'technik', 1, 4, 3, 'Feldreparatur',
        'Einmal je Mission eine Reparatur im Gefecht, auch ohne Modul.', {}, grants('feldwerkstatt', 'reparatur', { ap: 2, amount: 26 })),

    perk('feilschen', 'ressourcen', 1, 0, 1, 'Feilschen',
        'Munition kostet 10 Prozent weniger.', { shellPrice: 0.1 }),
    perk('altmetall', 'ressourcen', 0, 1, 1, 'Altmetall',
        'Beim Verkauf erhältst du 10 Prozent des Preises mehr.', { sellShare: 0.1 }, needs('feilschen')),
    perk('werkstattvertrag', 'ressourcen', 2, 1, 1, 'Werkstattvertrag',
        'Reparaturen kosten 25 Prozent weniger.', { repairPrice: 0.25 }, needs('feilschen')),
    perk('soldverhandlung', 'ressourcen', 0, 2, 2, 'Soldverhandlung',
        'Missionen bringen 8 Prozent mehr Kronen. Schliesst Lehrmeister aus.', { income: 0.08 }, either('altmetall', 'lehrmeister')),
    perk('lehrmeister', 'ressourcen', 2, 2, 2, 'Lehrmeister',
        'Missionen bringen 12 Prozent mehr Erfahrung. Schliesst Soldverhandlung aus.', { xp: 0.12 }, either('werkstattvertrag', 'soldverhandlung')),
    perk('stammkunde', 'ressourcen', 1, 3, 2, 'Stammkunde',
        'Bauteile kosten 8 Prozent weniger.', { partPrice: 0.08 }, needs('soldverhandlung', 'lehrmeister')),
    perk('bergungstrupp', 'ressourcen', 1, 4, 3, 'Bergungstrupp',
        'Nach einem Sieg kommt ein Drittel der verschossenen Sondermunition zurück.', { recover: 0.34 }, needs('stammkunde')),

    perk('ersatzkanister', 'spezial', 1, 0, 1, 'Ersatzkanister',
        'Einmal je Mission zusätzlicher Treibstoff.', {}, { ability: Object.freeze({ kind: 'treibstoff', stock: 1, ap: 1, amount: 100, reach: 100 }) }),
    perk('sprengkunde', 'spezial', 0, 1, 1, 'Sprengkunde',
        'Einschläge wirken 5 Prozent weiter.', { blast: 0.05 }, needs('ersatzkanister')),
    perk('ladekette', 'spezial', 2, 1, 1, 'Ladekette',
        'Einmal je Mission kommt ein verschossenes Sondergeschoss zurück.', {}, grants('ersatzkanister', 'nachladen', { ap: 1, amount: 1 })),
    perk('pionier', 'spezial', 0, 2, 2, 'Pionier',
        'Einmal je Mission ein Wall vor dem Panzer. Schliesst Aufklärer aus.', {},
        Object.assign(grants('sprengkunde', 'verstaerkung', { ap: 1, width: 16, height: 42, distance: 58 }), { excludes: Object.freeze(['aufklaerer']) })),
    perk('aufklaerer', 'spezial', 2, 2, 2, 'Aufklärer',
        'Einmal je Mission zeigt eine Drohne den ganzen Flug. Schliesst Pionier aus.', {},
        Object.assign(grants('ladekette', 'drohne', { ap: 1 }), { excludes: Object.freeze(['pionier']) })),
    perk('loeschtrupp', 'spezial', 1, 3, 2, 'Löschtrupp',
        'Einmal je Mission endet jeder Brand und jede EMP-Störung.', {},
        Object.assign(grants('pionier', 'loeschen', { ap: 1 }), needs('pionier', 'aufklaerer'))),
    perk('volle-schraenke', 'spezial', 1, 4, 3, 'Volle Schränke',
        'Jede Fähigkeit aus Schutzsystemen und Modulen lässt sich einmal mehr einsetzen.', { moduleStock: 1 }, needs('loeschtrupp'))
]);

export function perkById(id) {
    for (const entry of PERKS) if (entry.id === id) return entry;
    return null;
}

export function perkEffects(ids) {
    const sum = {};
    for (const key of TRADE_KEYS) sum[key] = 0;
    for (const entry of PERKS) {
        if (!ids.includes(entry.id)) continue;
        for (const key of Object.keys(entry.effects)) sum[key] = (sum[key] || 0) + entry.effects[key];
    }
    return sum;
}

export function perkAbilities(ids) {
    return PERKS.filter(entry => entry.ability !== null && ids.includes(entry.id)).map(entry => entry.ability);
}

export function perkCost(ids) {
    let sum = 0;
    for (const entry of PERKS) if (ids.includes(entry.id)) sum += entry.cost;
    return sum;
}

export function perkBlock(ids, id, points) {
    const entry = perkById(id);
    if (entry === null) return 'Diese Fertigkeit gibt es nicht.';
    if (ids.includes(id)) return 'Diese Fertigkeit beherrschst du schon.';
    for (const other of entry.excludes) {
        if (ids.includes(other)) return '«' + perkById(other).name + '» schliesst diese Fertigkeit aus.';
    }
    if (entry.needs.length > 0 && !entry.needs.some(need => ids.includes(need))) {
        return 'Zuerst brauchst du ' + entry.needs.map(need => '«' + perkById(need).name + '»').join(' oder ') + '.';
    }
    if (points < entry.cost) {
        return entry.cost === 1 ? 'Dafür brauchst du einen Fertigkeitspunkt.' : 'Dafür brauchst du ' + entry.cost + ' Fertigkeitspunkte.';
    }
    return '';
}

export function validPerks(ids) {
    const learnt = [];
    let left = ids.slice();
    while (left.length > 0) {
        const rest = left.filter(id => {
            if (perkBlock(learnt, id, 99) !== '') return true;
            learnt.push(id);
            return false;
        });
        if (rest.length === left.length) return false;
        left = rest;
    }
    return true;
}
