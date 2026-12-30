// IRON WALL campaign: shells.
//
//   SHELLS [{ id, name, short, note, direct, blast, radius, crater, burst, accuracy, price, weight,
//             rank, rarity, calibre, effect, ... }]
//          direct, blast, radius, crater, fan, bounces, drill, split, whole, harmless as in arsenal.mjs
//          accuracy  factor on the scatter, smaller = more accurate
//          price     crowns per shot, weight = space in the ammunition store
//          rank      rank from which on the trader stocks it
//          effect    null or an effect, numbers per kind:
//            brand   amount HP at the next turns ends of the target's own turns
//            emp     ap points less and locked modules in the target's next turn
//            rauch   cloud for turns enemy turns
//            leucht  for turns own turns: scatter times spread, preview plus preview against the target
//            stoss   pushes the target push metres away, less with the distance to the impact
//            lanze   pierce = share of the armour that does not count
//   shellById(id)             entry or null
//   accepts(calibres, shell)  does the shell fit into a barrel with these calibres?
//   effectText(effect)        effect in words, '' without effect
//   CALIBRES [{ id, name }]

export const CALIBRES = Object.freeze([
    { id: 'leicht', name: 'leicht' },
    { id: 'mittel', name: 'mittel' },
    { id: 'schwer', name: 'schwer' },
    { id: 'energie', name: 'Energie' }
].map(Object.freeze));

export const SHELLS = Object.freeze([
    {
        id: 'standard', name: 'Standardgeschoss', short: 'Standard',
        note: 'Kostet nichts, passt in jedes Rohr und geht nie aus.',
        direct: 30, blast: 20, radius: 42, crater: 26, burst: 'standard',
        accuracy: 1, price: 0, weight: 0, rank: 1, rarity: 'normal', calibre: 'leicht', effect: null
    },
    {
        id: 'spreng', name: 'Explosivgeschoss', short: 'Explosiv',
        note: 'Trifft auch, wer nur in die Nähe schiesst. Tiefer Krater.',
        direct: 30, blast: 34, radius: 72, crater: 42, burst: 'spreng',
        accuracy: 1.1, price: 40, weight: 3, rank: 1, rarity: 'normal', calibre: 'mittel', effect: null
    },
    {
        id: 'mehrfach', name: 'Mehrfachgeschoss', short: 'Mehrfach',
        note: 'Drei Geschosse im Fächer. Aus der Nähe treffen alle.',
        direct: 13, blast: 10, radius: 34, crater: 17, burst: 'klein', fan: 3,
        accuracy: 1.2, price: 30, weight: 2, rank: 1, rarity: 'normal', calibre: 'leicht', effect: null
    },
    {
        id: 'abprall', name: 'Abprallgeschoss', short: 'Abprall',
        note: 'Springt bis zu dreimal weiter und zündet am Panzer.',
        direct: 36, blast: 22, radius: 42, crater: 24, burst: 'standard', bounces: 3,
        accuracy: 1, price: 30, weight: 2, rank: 2, rarity: 'normal', calibre: 'leicht', effect: null
    },
    {
        id: 'bohr', name: 'Bohrgeschoss', short: 'Bohr',
        note: 'Gräbt sich durch Deckung und zündet dahinter.',
        direct: 40, blast: 26, radius: 46, crater: 32, burst: 'standard', drill: 70,
        accuracy: 0.9, price: 50, weight: 3, rank: 3, rarity: 'normal', calibre: 'mittel', effect: null
    },
    {
        id: 'gelaende', name: 'Geländesprengladung', short: 'Gelände',
        note: 'Reisst dem Ziel den Boden unter den Ketten weg.',
        direct: 26, blast: 24, radius: 80, crater: 74, burst: 'gelaende',
        accuracy: 1.2, price: 45, weight: 3, rank: 3, rarity: 'normal', calibre: 'schwer', effect: null
    },
    {
        id: 'streu', name: 'Streugeschoss', short: 'Streu',
        note: 'Zerlegt sich im Flug in fünf Ladungen. Gut gegen Gruppen.',
        direct: 8, blast: 6, radius: 34, crater: 14, burst: 'klein', split: 5,
        whole: Object.freeze({ direct: 26, blast: 18, radius: 44, crater: 26 }),
        accuracy: 1.3, price: 45, weight: 3, rank: 4, rarity: 'normal', calibre: 'schwer', effect: null
    },
    {
        id: 'rauch', name: 'Rauchgeschoss', short: 'Rauch',
        note: 'Verletzt wenig, blendet aber das Ziel. Dich stört es nicht.',
        direct: 18, blast: 14, radius: 120, crater: 0, burst: 'rauch',
        accuracy: 1, price: 35, weight: 2, rank: 1, rarity: 'normal', calibre: 'leicht',
        effect: Object.freeze({ kind: 'rauch', turns: 3 })
    },
    {
        id: 'splitter', name: 'Splittergeschoss', short: 'Splitter',
        note: 'Sehr weite Wirkung, aber kaum ein Krater.',
        direct: 22, blast: 32, radius: 96, crater: 8, burst: 'klein',
        accuracy: 1.15, price: 35, weight: 2, rank: 2, rarity: 'normal', calibre: 'leicht', effect: null
    },
    {
        id: 'emp', name: 'EMP-Geschoss', short: 'EMP',
        note: 'Sperrt Fähigkeiten, kostet einen Punkt. Ein Schuss bleibt.',
        direct: 30, blast: 22, radius: 60, crater: 6, burst: 'emp',
        accuracy: 1, price: 90, weight: 3, rank: 8, rarity: 'selten', calibre: 'energie',
        effect: Object.freeze({ kind: 'emp', ap: 1 })
    },
    {
        id: 'brand', name: 'Brandgeschoss', short: 'Brand',
        note: 'Wenig Wucht, dafür brennt das Ziel lange nach.',
        direct: 20, blast: 14, radius: 58, crater: 12, burst: 'brand',
        accuracy: 1.1, price: 60, weight: 3, rank: 5, rarity: 'normal', calibre: 'mittel',
        effect: Object.freeze({ kind: 'brand', amount: 8, turns: 3 })
    },
    {
        id: 'energie', name: 'Energiegeschoss', short: 'Energie',
        note: 'Fliegt fast ohne Streuung und trifft hart. Teuer und selten.',
        direct: 46, blast: 26, radius: 46, crater: 30, burst: 'energie',
        accuracy: 0.4, price: 160, weight: 4, rank: 12, rarity: 'selten', calibre: 'energie', effect: null
    },
    {
        id: 'lanze', name: 'Lanzengeschoss', short: 'Lanze',
        note: 'Durchschlägt Panzerung. Knapp daneben ist ganz daneben.',
        direct: 42, blast: 6, radius: 16, crater: 10, burst: 'standard',
        accuracy: 0.6, price: 85, weight: 2, rank: 7, rarity: 'normal', calibre: 'mittel',
        effect: Object.freeze({ kind: 'lanze', pierce: 0.6 })
    },
    {
        id: 'stoss', name: 'Stossgeschoss', short: 'Stoss',
        note: 'Schiebt das Ziel weg, am besten in einen Abgrund.',
        direct: 26, blast: 22, radius: 64, crater: 18, burst: 'spreng',
        accuracy: 1, price: 40, weight: 3, rank: 4, rarity: 'normal', calibre: 'schwer',
        effect: Object.freeze({ kind: 'stoss', push: 90 })
    },
    {
        id: 'leucht', name: 'Leuchtgeschoss', short: 'Leucht',
        note: 'Verletzt wenig, legt das Ziel aber auch bei Nacht bloss.',
        direct: 18, blast: 16, radius: 120, crater: 0, burst: 'licht',
        accuracy: 1, price: 25, weight: 2, rank: 2, rarity: 'normal', calibre: 'leicht',
        effect: Object.freeze({ kind: 'leucht', turns: 3, spread: 0.4, preview: 0.25 })
    }
].map(Object.freeze));

export function shellById(id) {
    for (const shell of SHELLS) if (shell.id === id) return shell;
    return null;
}

export function accepts(calibres, shell) {
    return shell.id === 'standard' || calibres.includes(shell.calibre);
}

function percent(share) {
    return Math.round(share * 100) + ' %';
}

export function effectText(effect) {
    if (!effect) return '';
    switch (effect.kind) {
    case 'brand':
        return 'Brand: ' + effect.amount + ' LP an ' + effect.turns + ' Zugenden';
    case 'emp':
        return 'EMP: ' + effect.ap + ' AP weniger, Module gesperrt';
    case 'rauch':
        return 'Rauch für ' + (effect.turns === 1 ? 'einen Zug' : effect.turns + ' Züge');
    case 'leucht':
        return 'Ziel ' + effect.turns + ' Züge beleuchtet: Streuung \u2212' + percent(1 - effect.spread)
            + ', Vorschau +' + percent(effect.preview);
    case 'stoss':
        return 'Schiebt bis ' + effect.push + ' m weit';
    case 'lanze':
        return 'Ignoriert ' + percent(effect.pierce) + ' der Panzerung';
    default:
        return '';
    }
}
