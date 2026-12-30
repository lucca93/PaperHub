// IRON WALL campaign: components for the eleven slots of a vehicle.
//
//   SLOTS      [{ id, name, note, fixed }]   fixed = always occupied
//   COMPONENTS [{ id, slot, name, note, grade, price, rank, rarity, source, weight, energy, classes,
//                 effects, ability, weapon, look }]
//          weight   tonnes, energy = power consumption, classes = null (all) or list of classes
//          effects  bonuses, all are added to the base value of the vehicle:
//                   hp HP, armor/resist/preview shares, force/blast shares of the factor, spread degrees,
//                   reach metres per AP, fuel, climb degrees, ap, cargo, stability, recoil,
//                   power towed tonnes, supply power, calibres list of the calibres
//          ability  null or { kind, stock, ap, ... }, numbers per kind see abilityText()
//          weapon   null or values like a shell, plus stock per mission, ap per shot and
//                   maxPower = highest power (100 = no limit)
//          look     drawing on the tank, see design section 15
//   componentById(id)         entry or null
//   partsFor(slot)            all parts of a slot in the order of the list
//   slotById(id)              entry or null
//   ABILITIES [{ kind, name, base }]   base = numbers that apply if a source says nothing else
//   abilityOf(source)         complete ability { kind, name, note, stock, ap, … } from a part or a skill
//   abilityText(ability)      effect in words, with the numbers from the data

export const SLOTS = Object.freeze([
    { id: 'kanone', name: 'Hauptwaffe', note: 'Bestimmt Schaden, Rückstoss und welche Kaliber passen.', fixed: true },
    { id: 'neben', name: 'Nebenwaffe', note: 'Zweite Waffe mit eigenem Vorrat, frei wählbar.', fixed: false },
    { id: 'panzerung', name: 'Panzerung', note: 'Mindert Schaden und kostet Gewicht.', fixed: true },
    { id: 'motor', name: 'Motor', note: 'Zieht das Gewicht und liefert den Strom.', fixed: true },
    { id: 'fahrwerk', name: 'Fahrwerk', note: 'Fängt den Rückstoss auf und trägt über Hänge.', fixed: true },
    { id: 'ketten', name: 'Ketten', note: 'Weite, Steigung und Halt.', fixed: true },
    { id: 'ziel', name: 'Zielsystem', note: 'Weniger Streuung oder längere Vorschau.', fixed: true },
    { id: 'lager', name: 'Munitionslager', note: 'Platz für Sondergeschosse.', fixed: true },
    { id: 'tank', name: 'Treibstofftank', note: 'Reicht für die ganze Mission.', fixed: true },
    { id: 'schutz', name: 'Schutzsystem', note: 'Fähigkeiten gegen Treffer, Brand und Sicht.', fixed: false },
    { id: 'modul', name: 'Spezialmodul', note: 'Fähigkeiten und Zugaben für deinen Spielstil.', fixed: false }
].map(Object.freeze));

export const ABILITIES = Object.freeze([
    { kind: 'reparatur', name: 'Feldreparatur', base: { stock: 1, ap: 2, amount: 26 } },
    { kind: 'schild', name: 'Schutzschild', base: { stock: 1, ap: 1, amount: 0.5 } },
    { kind: 'treibstoff', name: 'Reservekanister', base: { stock: 1, ap: 1, amount: 120, reach: 120 } },
    { kind: 'verlegung', name: 'Notfallverlegung', base: { stock: 1, ap: 2, distance: 120 } },
    { kind: 'verstaerkung', name: 'Erdwall', base: { stock: 1, ap: 1, width: 16, height: 42, distance: 58 } },
    { kind: 'zielhilfe', name: 'Feuerleitung', base: { stock: 1, ap: 1, preview: 0.6 } },
    { kind: 'loeschen', name: 'Löschen', base: { stock: 1, ap: 1 } },
    { kind: 'nachladen', name: 'Nachladen', base: { stock: 1, ap: 1, amount: 1 } },
    { kind: 'drohne', name: 'Späherdrohne', base: { stock: 1, ap: 1 } },
    { kind: 'nebel', name: 'Nebelwand', base: { stock: 1, ap: 1, radius: 70, turns: 1 } },
    { kind: 'abfangen', name: 'Abfangladung', base: { stock: 1, ap: 1, amount: 0.6 } },
    { kind: 'ueberladen', name: 'Überladen', base: { stock: 1, ap: 1, amount: 3 } }
].map(entry => {
    Object.freeze(entry.base);
    return Object.freeze(entry);
}));

const HEAVY = Object.freeze(['mittel', 'schwer', 'artillerie', 'spezial']);
const SIEGE = Object.freeze(['schwer', 'artillerie', 'spezial']);
const TECH = Object.freeze(['mittel', 'spezial', 'zukunft']);

const list = [];

/** Fills in what is the same for most parts. */
function part(slot, data) {
    const entry = Object.assign({
        slot: slot, rarity: 'normal', source: 'laden', classes: null, energy: 0, ability: null, weapon: null
    }, data);
    if (entry.effects.calibres) Object.freeze(entry.effects.calibres);
    Object.freeze(entry.effects);
    if (entry.ability) Object.freeze(entry.ability);
    if (entry.weapon) {
        entry.weapon = Object.freeze(Object.assign({
            id: entry.id, name: entry.name, accuracy: 1, calibre: 'leicht', effect: null, maxPower: 100
        }, entry.weapon));
    }
    list.push(Object.freeze(entry));
}

// ---------------------------------------------------------------------------
// Main weapon
// ---------------------------------------------------------------------------

part('kanone', {
    id: 'stutzkanone', name: 'Stutzkanone', note: 'Leicht und zahm, mit wenig Wucht.', look: 'kurz',
    grade: 1, price: 250, rank: 1, weight: 1.8,
    effects: { force: -0.03, spread: 0.2, recoil: 8, calibres: ['leicht', 'mittel'] }
});
part('kanone', {
    id: 'feldkanone', name: 'Feldkanone', note: 'Der verlässliche Massstab für alle anderen.', look: 'kurz',
    grade: 1, price: 350, rank: 1, weight: 3, energy: 1,
    effects: { recoil: 12, calibres: ['leicht', 'mittel'] }
});
part('kanone', {
    id: 'langrohr', name: 'Langrohr', note: 'Ruhige Bahn, lange Vorschau, spürbar schwerer.', look: 'lang',
    grade: 2, price: 1400, rank: 3, weight: 4.2, energy: 2,
    effects: { spread: -0.5, preview: 0.02, recoil: 15, calibres: ['leicht', 'mittel'] }
});
part('kanone', {
    id: 'jagdrohr', name: 'Jagdrohr', note: 'Für den einen Treffer. Enge Wirkung, harter Rückstoss.', look: 'lang',
    grade: 3, price: 3400, rank: 9, weight: 5, energy: 3,
    effects: { force: 0.17, blast: -0.15, spread: -0.65, recoil: 21, calibres: ['leicht', 'mittel'] }
});
part('kanone', {
    id: 'wechselrohr', name: 'Wechselrohr', note: 'Nimmt jedes gewöhnliche Kaliber, glänzt mit keinem.', look: 'lang',
    grade: 3, price: 2600, rank: 7, weight: 5.4, energy: 4,
    effects: { spread: -0.2, recoil: 17, calibres: ['leicht', 'mittel', 'schwer'] }
});
part('kanone', {
    id: 'sturmkanone', name: 'Sturmkanone', note: 'Viel Wucht auf kurze Sicht, braucht festen Stand.', look: 'schwer',
    grade: 2, price: 1700, rank: 4, weight: 5.6, energy: 1, classes: HEAVY,
    effects: { force: 0.07, spread: 0.25, recoil: 21, calibres: ['mittel', 'schwer'] }
});
part('kanone', {
    id: 'bastionskanone', name: 'Bastionskanone', note: 'Das schwerste Rohr. Ohne Stützen schiesst es in die Wolken.', look: 'schwer',
    grade: 4, price: 5400, rank: 13, weight: 9, energy: 3, classes: Object.freeze(['schwer', 'spezial']),
    effects: { force: 0.16, blast: 0.05, spread: 0.35, recoil: 33, calibres: ['mittel', 'schwer'] }
});
part('kanone', {
    id: 'steilhaubitze', name: 'Steilhaubitze', note: 'Breite Wirkung aus der Deckung, mässig genau.', look: 'haubitze',
    grade: 2, price: 1600, rank: 3, weight: 5.4, energy: 1, classes: SIEGE,
    effects: { force: 0.02, blast: 0.12, spread: 0.25, preview: 0.04, recoil: 18, calibres: ['leicht', 'mittel', 'schwer'] }
});
part('kanone', {
    id: 'donnermoerser', name: 'Donnermörser', note: 'Trifft ganze Stellungen, einzelne Panzer nur mit Glück.', look: 'haubitze',
    grade: 4, price: 5000, rank: 12, weight: 8.4, energy: 3, classes: SIEGE,
    effects: { force: 0.06, blast: 0.28, spread: 0.5, preview: 0.04, recoil: 29, calibres: ['mittel', 'schwer'] }
});
part('kanone', {
    id: 'zwillingsrohr', name: 'Zwillingsrohr', note: 'Zwei Rohre, viel Wucht, nur leichte Kaliber.', look: 'zwilling',
    grade: 3, price: 2800, rank: 8, weight: 5.2, energy: 2,
    effects: { force: 0.1, spread: 0.35, recoil: 17, calibres: ['leicht'] }
});
part('kanone', {
    id: 'ringspule', name: 'Ringspule', note: 'Kaum Rückstoss, sehr genau, hungrig nach Strom.', look: 'spule',
    grade: 3, price: 4200, rank: 10, weight: 4.4, energy: 9, classes: TECH,
    effects: { force: 0.02, spread: -0.7, recoil: 4, calibres: ['leicht', 'energie'] }
});
part('kanone', {
    id: 'koppelspule', name: 'Koppelspule', note: 'Verbindet Energiegeschosse mit gewöhnlicher Munition.', look: 'spule',
    grade: 4, price: 5600, rank: 14, weight: 6, energy: 12, classes: TECH,
    effects: { force: 0.05, spread: -0.4, recoil: 12, calibres: ['leicht', 'mittel', 'energie'] }
});
part('kanone', {
    id: 'sternspule', name: 'Sternspule', note: 'Ein Einzelstück aus dem Versuchsbau. Schluckt fast allen Strom.', look: 'spule',
    grade: 4, price: 6000, rank: 16, weight: 5.4, energy: 16, rarity: 'einzigartig', source: 'beute', classes: Object.freeze(['spezial', 'zukunft']),
    effects: { force: 0.12, spread: -0.6, recoil: 6, calibres: ['mittel', 'energie'] }
});
part('kanone', {
    id: 'marschallsrohr', name: 'Marschallsrohr', note: 'Korvins eigene Kanone: alle drei Kaliber, gewaltiger Rückstoss.', look: 'zwilling',
    grade: 4, price: 6000, rank: 16, weight: 8, energy: 4, rarity: 'einzigartig', source: 'beute', classes: HEAVY,
    effects: { force: 0.1, blast: 0.08, spread: -0.1, recoil: 30, calibres: ['leicht', 'mittel', 'schwer'] }
});

// ---------------------------------------------------------------------------
// Secondary weapon
// ---------------------------------------------------------------------------

part('neben', {
    id: 'turmmg', name: 'Turm-MG', note: 'Kleiner Schaden für einen einzigen Punkt.', look: 'mg',
    grade: 1, price: 500, rank: 1, weight: 0.8, effects: {},
    weapon: { direct: 7, blast: 0, radius: 6, crater: 3, burst: 'klein', accuracy: 0.8, stock: 8, ap: 1 }
});
part('neben', {
    id: 'schwermg', name: 'Schweres MG', note: 'Trifft härter, rüttelt aber am Turm.', look: 'mg',
    grade: 3, price: 2200, rank: 8, weight: 1.8, effects: { recoil: 3 },
    weapon: { direct: 11, blast: 0, radius: 6, crater: 4, burst: 'klein', accuracy: 0.8, stock: 7, ap: 1 }
});
part('neben', {
    id: 'granatwerfer', name: 'Granatwerfer', note: 'Kleine Fläche für Ziele hinter einer Kante.', look: 'werfer',
    grade: 2, price: 900, rank: 3, weight: 1.4, effects: {},
    weapon: { direct: 10, blast: 12, radius: 48, crater: 18, burst: 'klein', accuracy: 1.2, stock: 4, ap: 1 }
});
part('neben', {
    id: 'nebelwerfer', name: 'Nebelwerfer', note: 'Blendet den Gegner und lässt die Kanone feuern.', look: 'werfer',
    grade: 2, price: 1100, rank: 4, weight: 1.2, effects: {},
    weapon: {
        direct: 0, blast: 0, radius: 64, crater: 0, burst: 'rauch', harmless: true, accuracy: 1, stock: 2, ap: 1,
        effect: Object.freeze({ kind: 'rauch', turns: 1 })
    }
});
part('neben', {
    id: 'flammenwerfer', name: 'Flammenwerfer', note: 'Setzt in Brand, reicht aber nur ein kurzes Stück.', look: 'flamme',
    grade: 2, price: 1500, rank: 5, weight: 1.8, effects: { resist: -0.04 },
    weapon: {
        direct: 6, blast: 5, radius: 40, crater: 0, burst: 'brand', accuracy: 1.3, stock: 4, ap: 1, maxPower: 50,
        effect: Object.freeze({ kind: 'brand', amount: 5, turns: 2 })
    }
});
part('neben', {
    id: 'raketenrohr', name: 'Raketenrohr', note: 'Zwei starke Raketen, jede kostet so viel Zeit wie ein Schuss.', look: 'rakete',
    grade: 3, price: 2600, rank: 7, weight: 2.4, effects: {},
    weapon: { direct: 36, blast: 32, radius: 66, crater: 38, burst: 'spreng', accuracy: 1.3, stock: 2, ap: 2 }
});
part('neben', {
    id: 'raketenbuendel', name: 'Raketenbündel', note: 'Drei Raketen auf einmal, eher Fläche als Punkt.', look: 'rakete',
    grade: 4, price: 4400, rank: 12, weight: 3.4, energy: 2, effects: {},
    weapon: { direct: 20, blast: 18, radius: 52, crater: 24, burst: 'spreng', accuracy: 1.5, stock: 2, ap: 2, fan: 4 }
});
part('neben', {
    id: 'bolzenwerfer', name: 'Bolzenwerfer', note: 'Treibt schwere Bolzen durch jede Platte.', look: 'werfer',
    grade: 4, price: 3800, rank: 11, weight: 2.2, energy: 2, rarity: 'selten', source: 'beute', effects: {},
    weapon: {
        direct: 14, blast: 0, radius: 6, crater: 4, burst: 'klein', accuracy: 0.6, stock: 4, ap: 1,
        effect: Object.freeze({ kind: 'lanze', pierce: 0.8 })
    }
});

// ---------------------------------------------------------------------------
// Armour
// ---------------------------------------------------------------------------

part('panzerung', {
    id: 'grundpanzer', name: 'Grundpanzerung', note: 'Was die Wanne ab Werk mitbringt.', look: 'blank',
    grade: 1, price: 200, rank: 1, weight: 2, effects: { resist: 0.03 }
});
part('panzerung', {
    id: 'leichtbau', name: 'Leichtbauwanne', note: 'Weniger Stahl, mehr Beweglichkeit.', look: 'blank',
    grade: 2, price: 700, rank: 3, weight: 0.6, effects: { hp: -5, climb: 1 }
});
part('panzerung', {
    id: 'stahlplatten', name: 'Stahlplatten', note: 'Einfach, schwer, wirksam.', look: 'platten',
    grade: 2, price: 900, rank: 2, weight: 5, effects: { hp: 4, armor: 0.035 }
});
part('panzerung', {
    id: 'schuerzen', name: 'Kettenschürzen', note: 'Zusätzliche Bleche vor dem Laufwerk. Bremsen etwas.', look: 'schuerzen',
    grade: 2, price: 800, rank: 2, weight: 3.6, effects: { hp: 7, resist: 0.05, reach: -4 }
});
part('panzerung', {
    id: 'kaefig', name: 'Käfigpanzer', note: 'Hilft gegen Brand, EMP und Sturz, kaum gegen Volltreffer.', look: 'kaefig',
    grade: 2, price: 1000, rank: 4, weight: 2.4, effects: { hp: 2, resist: 0.18 }
});
part('panzerung', {
    id: 'verbundplatten', name: 'Verbundplatten', note: 'Guter Schutz für alle, die ihn tragen können.', look: 'platten',
    grade: 3, price: 2600, rank: 7, weight: 7, classes: HEAVY, effects: { hp: 7, armor: 0.06 }
});
part('panzerung', {
    id: 'keramik', name: 'Keramikkacheln', note: 'Hart und leicht, aber spröde.', look: 'keramik',
    grade: 3, price: 3400, rank: 9, weight: 3.4, effects: { hp: -3, armor: 0.08, resist: -0.05 }
});
part('panzerung', {
    id: 'wallpanzer', name: 'Wallpanzerung', note: 'Eine fahrende Festungsmauer.', look: 'platten',
    grade: 4, price: 5200, rank: 13, weight: 12, classes: Object.freeze(['schwer', 'spezial']),
    effects: { hp: 12, armor: 0.09, stability: 4, reach: -6 }
});
part('panzerung', {
    id: 'spiegelpanzer', name: 'Spiegelpanzer', note: 'Geschichtetes Glas unter Spannung, schützt gegen alles ein wenig.', look: 'keramik',
    grade: 4, price: 5600, rank: 14, weight: 4.6, energy: 5, rarity: 'einzigartig', source: 'beute',
    effects: { hp: 2, armor: 0.07, resist: 0.15 }
});

// ---------------------------------------------------------------------------
// Engine
// ---------------------------------------------------------------------------

part('motor', {
    id: 'kleindiesel', name: 'Kleindiesel', note: 'Sparsam und leicht, für leichte Wannen.', look: 'diesel',
    grade: 1, price: 250, rank: 1, weight: 2, effects: { power: 23, supply: 7, fuel: 20 }
});
part('motor', {
    id: 'felddiesel', name: 'Felddiesel', note: 'Läuft immer, auch mit schlechtem Öl.', look: 'diesel',
    grade: 1, price: 400, rank: 1, weight: 3.2, effects: { power: 34, supply: 9 }
});
part('motor', {
    id: 'lichtmaschine', name: 'Stromdiesel', note: 'Grosse Lichtmaschine statt grosser Kraft.', look: 'diesel',
    grade: 2, price: 1300, rank: 4, weight: 4, effects: { power: 35, supply: 18 }
});
part('motor', {
    id: 'renndiesel', name: 'Renndiesel', note: 'Zieht kräftig und trinkt entsprechend.', look: 'doppelauspuff',
    grade: 2, price: 1200, rank: 3, weight: 3, effects: { power: 41, supply: 8, fuel: -50 }
});
part('motor', {
    id: 'schwerdiesel', name: 'Schwerdiesel', note: 'Gebaut für die schwersten Wannen.', look: 'doppelauspuff',
    grade: 2, price: 1500, rank: 4, weight: 5.6, effects: { power: 52, supply: 12, fuel: -20 }
});
part('motor', {
    id: 'turbine', name: 'Turbine', note: 'Viel Kraft bei wenig Gewicht, grosser Durst.', look: 'turbine',
    grade: 3, price: 3200, rank: 8, weight: 3.4, effects: { power: 55, supply: 13, fuel: -100 }
});
part('motor', {
    id: 'brennzelle', name: 'Brennstoffzelle', note: 'Leise, sparsam und reich an Strom, aber empfindlich.', look: 'reaktor',
    grade: 3, price: 3600, rank: 10, weight: 4.2, effects: { hp: -4, power: 38, supply: 25, fuel: 40 }
});
part('motor', {
    id: 'grossturbine', name: 'Grossturbine', note: 'Bewegt auch eine Festung.', look: 'turbine',
    grade: 4, price: 4800, rank: 13, weight: 6.4, effects: { power: 72, supply: 17, fuel: -80 }
});
part('motor', {
    id: 'kleinreaktor', name: 'Kleinreaktor', note: 'Strom im Überfluss. Heiss, schwer und heikel.', look: 'reaktor',
    grade: 4, price: 5800, rank: 15, weight: 7, effects: { hp: -5, resist: -0.1, power: 48, supply: 32, fuel: 100 }
});
part('motor', {
    id: 'wolfsherz', name: 'Wolfsherz', note: 'Handgebaut in der Werkstadt, ohne schwache Seite.', look: 'doppelauspuff',
    grade: 4, price: 5000, rank: 11, weight: 4.4, rarity: 'einzigartig', source: 'beute',
    effects: { reach: 4, power: 50, supply: 18 }
});

// ---------------------------------------------------------------------------
// Running gear
// ---------------------------------------------------------------------------

part('fahrwerk', {
    id: 'schraubenfedern', name: 'Schraubenfedern', note: 'Einfach und schnell geflickt.', look: 'feder',
    grade: 1, price: 200, rank: 1, weight: 1.8, effects: { stability: 4 }
});
part('fahrwerk', {
    id: 'gelaendeschwinge', name: 'Geländeschwinge', note: 'Langer Federweg für steile Hänge, weicher Stand.', look: 'feder',
    grade: 2, price: 1000, rank: 3, weight: 2.2, effects: { stability: 2, climb: 4, reach: 6 }
});
part('fahrwerk', {
    id: 'balkenfahrwerk', name: 'Balkenfahrwerk', note: 'Steht wie angenagelt und fährt auch so.', look: 'balken',
    grade: 2, price: 800, rank: 2, weight: 4, effects: { hp: 2, stability: 12, reach: -8 }
});
part('fahrwerk', {
    id: 'drehstabwerk', name: 'Drehstäbe', note: 'Guter Mittelweg zwischen Halt und Tempo.', look: 'balken',
    grade: 2, price: 1100, rank: 4, weight: 2.6, effects: { stability: 8, climb: 1 }
});
part('fahrwerk', {
    id: 'hydraulik', name: 'Hydraulik', note: 'Hält das Rohr ruhig, solange Strom fliesst.', look: 'hydraulik',
    grade: 3, price: 2700, rank: 8, weight: 3.2, energy: 3, effects: { stability: 11, climb: 2, spread: -0.15 }
});
part('fahrwerk', {
    id: 'regelwerk', name: 'Regelfahrwerk', note: 'Gleicht jeden Stoss aus. Schwer und stromhungrig.', look: 'hydraulik',
    grade: 4, price: 4800, rank: 13, weight: 4.6, energy: 6, effects: { stability: 19, climb: 2, reach: 6, spread: -0.15 }
});
part('fahrwerk', {
    id: 'gratlaeufer', name: 'Gratläufer', note: 'Aus der Hochalb. Klettert, wo andere umkehren.', look: 'hydraulik',
    grade: 4, price: 3600, rank: 9, weight: 2.4, energy: 2, rarity: 'selten', source: 'beute',
    effects: { stability: 5, climb: 8, reach: 10 }
});

// ---------------------------------------------------------------------------
// Tracks
// ---------------------------------------------------------------------------

part('ketten', {
    id: 'stahlketten', name: 'Stahlketten', note: 'Ersatzglieder gibt es überall.', look: 'normal',
    grade: 1, price: 200, rank: 1, weight: 2, effects: { stability: 1 }
});
part('ketten', {
    id: 'breitketten', name: 'Breitketten', note: 'Mehr Auflage für schwere Wannen, weniger Tempo.', look: 'breit',
    grade: 2, price: 700, rank: 2, weight: 2.8, effects: { stability: 5, climb: 2, reach: -6 }
});
part('ketten', {
    id: 'stollenketten', name: 'Stollenketten', note: 'Beissen sich in Hänge, rattern auf der Ebene.', look: 'stollen',
    grade: 2, price: 750, rank: 2, weight: 2.4, effects: { climb: 5, reach: -4 }
});
part('ketten', {
    id: 'gummiketten', name: 'Gummiketten', note: 'Schnell und ruhig auf flachem Boden.', look: 'leise',
    grade: 2, price: 900, rank: 3, weight: 1.6, effects: { reach: 10, climb: -3, spread: -0.1 }
});
part('ketten', {
    id: 'panzerketten', name: 'Panzerketten', note: 'Schwere Glieder, die auch Feuer und Stürze aushalten.', look: 'breit',
    grade: 3, price: 1900, rank: 7, weight: 3.8, effects: { hp: 4, resist: 0.08, stability: 4, reach: -8 }
});
part('ketten', {
    id: 'verbundketten', name: 'Verbundketten', note: 'Leicht und schnell, aber brennbar.', look: 'normal',
    grade: 3, price: 2400, rank: 9, weight: 1.4, effects: { reach: 15, climb: 1, resist: -0.05 }
});
part('ketten', {
    id: 'fluesterband', name: 'Flüsterband', note: 'Lautlos und erschütterungsfrei, braucht Strom.', look: 'leise',
    grade: 4, price: 4000, rank: 12, weight: 1.6, energy: 3, rarity: 'selten',
    effects: { reach: 17, spread: -0.2, stability: -2 }
});
part('ketten', {
    id: 'eisklauen', name: 'Eisklauen', note: 'Vom Frostkap. Halten selbst auf blankem Eis.', look: 'stollen',
    grade: 4, price: 3200, rank: 10, weight: 2.8, rarity: 'selten', source: 'beute',
    effects: { climb: 9, stability: 7, reach: -8 }
});

// ---------------------------------------------------------------------------
// Target system
// ---------------------------------------------------------------------------

part('ziel', {
    id: 'visier', name: 'Klappvisier', note: 'Zwei Kerben und ein ruhiges Auge.', look: 'visier',
    grade: 1, price: 200, rank: 1, weight: 0.3, effects: { spread: -0.1 }
});
part('ziel', {
    id: 'periskop', name: 'Periskop', note: 'Zeigt mehr von der Bahn, schiesst nicht genauer.', look: 'periskop',
    grade: 2, price: 600, rank: 2, weight: 0.5, energy: 1, effects: { preview: 0.06 }
});
part('ziel', {
    id: 'schnittbild', name: 'Schnittbildoptik', note: 'Misst genau und zeigt nicht weiter.', look: 'optik',
    grade: 2, price: 1200, rank: 4, weight: 0.7, energy: 2, effects: { spread: -0.45 }
});
part('ziel', {
    id: 'bahnradar', name: 'Bahnradar', note: 'Rechnet den halben Flug voraus.', look: 'radar',
    grade: 3, price: 2700, rank: 7, weight: 1.4, energy: 6, effects: { spread: -0.1, preview: 0.15 }
});
part('ziel', {
    id: 'waermeoptik', name: 'Wärmeoptik', note: 'Zielt ruhig und zeigt etwas mehr Bahn.', look: 'optik',
    grade: 3, price: 2900, rank: 9, weight: 0.9, energy: 4, effects: { spread: -0.55, preview: 0.05 }
});
part('ziel', {
    id: 'feuerleitrechner', name: 'Feuerleitrechner', note: 'Das Beste, wenn der Strom reicht.', look: 'radar',
    grade: 4, price: 5400, rank: 14, weight: 1.8, energy: 10, effects: { spread: -0.7, preview: 0.14 }
});
part('ziel', {
    id: 'adlerauge', name: 'Adlerauge', note: 'Eine alte Linse von unerreichtem Schliff, ganz ohne Strom.', look: 'periskop',
    grade: 4, price: 4200, rank: 10, weight: 0.6, rarity: 'einzigartig', source: 'beute',
    effects: { spread: -0.4, preview: 0.08 }
});

// ---------------------------------------------------------------------------
// Ammunition store
// ---------------------------------------------------------------------------

part('lager', {
    id: 'munitionskiste', name: 'Munitionskiste', note: 'Platz für das Nötigste.', look: 'kiste',
    grade: 1, price: 200, rank: 1, weight: 0.8, effects: { cargo: 10 }
});
part('lager', {
    id: 'grosskiste', name: 'Grosskiste', note: 'Viel Platz, steht aber offen.', look: 'kiste',
    grade: 2, price: 600, rank: 2, weight: 1.6, effects: { cargo: 18, resist: -0.04 }
});
part('lager', {
    id: 'nasstrommel', name: 'Nasstrommel', note: 'Wassermantel gegen Brand.', look: 'trommel',
    grade: 2, price: 900, rank: 4, weight: 1.8, effects: { cargo: 12, resist: 0.1 }
});
part('lager', {
    id: 'panzermagazin', name: 'Panzermagazin', note: 'Hinter eigenem Stahl, darum schwer.', look: 'magazin',
    grade: 2, price: 1100, rank: 5, weight: 2.4, effects: { cargo: 14, hp: 4 }
});
part('lager', {
    id: 'leichtmagazin', name: 'Leichtmagazin', note: 'Viel Platz bei wenig Gewicht.', look: 'magazin',
    grade: 3, price: 2000, rank: 8, weight: 0.8, effects: { cargo: 18, hp: -2 }
});
part('lager', {
    id: 'grossmagazin', name: 'Grossmagazin', note: 'Für lange Einsätze gegen viele Gegner.', look: 'magazin',
    grade: 3, price: 2600, rank: 9, weight: 2.8, effects: { cargo: 30, hp: -3 }
});
part('lager', {
    id: 'ladeautomat', name: 'Ladeautomat', note: 'Ein Aktionspunkt mehr je Zug, höchstens fünf. Fasst wenig.', look: 'trommel',
    grade: 4, price: 6000, rank: 14, weight: 4.4, energy: 6, rarity: 'selten', effects: { ap: 1, cargo: 8, hp: -4 }
});

// ---------------------------------------------------------------------------
// Fuel tank
// ---------------------------------------------------------------------------

part('tank', {
    id: 'innentank', name: 'Innentank', note: 'Gut geschützt und bald leer.', look: 'intern',
    grade: 1, price: 200, rank: 1, weight: 0.8, effects: { fuel: 80 }
});
part('tank', {
    id: 'heckfaesser', name: 'Heckfässer', note: 'Weite Fahrt für wenig Geld, brennt gut.', look: 'faesser',
    grade: 2, price: 400, rank: 2, weight: 1.8, effects: { fuel: 200, resist: -0.08 }
});
part('tank', {
    id: 'doppeltank', name: 'Doppeltank', note: 'Mehr Reserve im Innern der Wanne.', look: 'intern',
    grade: 2, price: 700, rank: 3, weight: 1.7, effects: { fuel: 150 }
});
part('tank', {
    id: 'panzertank', name: 'Panzertank', note: 'Zelle mit eigener Wand gegen Feuer.', look: 'panzertank',
    grade: 2, price: 1000, rank: 5, weight: 2.2, effects: { fuel: 100, hp: 2, resist: 0.08 }
});
part('tank', {
    id: 'leichttank', name: 'Leichttank', note: 'Dünne Haut, viel Inhalt, kaum Gewicht.', look: 'intern',
    grade: 3, price: 1900, rank: 8, weight: 0.7, effects: { fuel: 150, hp: -2 }
});
part('tank', {
    id: 'langstreckentank', name: 'Langstreckentank', note: 'Für Fahrer, die nie stillstehen.', look: 'panzertank',
    grade: 3, price: 2500, rank: 9, weight: 3, effects: { fuel: 260 }
});
part('tank', {
    id: 'druckzelle', name: 'Druckzelle', note: 'Speist den Motor mit Überdruck. Schneller Antritt.', look: 'panzertank',
    grade: 4, price: 3900, rank: 12, weight: 1.4, energy: 3, rarity: 'selten', effects: { fuel: 160, reach: 10 }
});

// ---------------------------------------------------------------------------
// Protection system
// ---------------------------------------------------------------------------

part('schutz', {
    id: 'nebelbecher', name: 'Nebelbecher', note: 'Hüllt den eigenen Panzer ein.', look: 'nebel',
    grade: 1, price: 600, rank: 2, weight: 0.6, effects: {},
    ability: { kind: 'nebel', stock: 4, ap: 1, radius: 70, turns: 1 }
});
part('schutz', {
    id: 'nebelgenerator', name: 'Nebelgenerator', note: 'Sechs breite Wolken, dafür schwer.', look: 'nebel',
    grade: 3, price: 2100, rank: 8, weight: 1.6, energy: 2, effects: {},
    ability: { kind: 'nebel', stock: 6, ap: 1, radius: 90, turns: 1 }
});
part('schutz', {
    id: 'loeschanlage', name: 'Löschanlage', note: 'Löscht Brand und gibt gesperrte Module frei.', look: 'loescher',
    grade: 2, price: 800, rank: 3, weight: 0.8, energy: 1, effects: { resist: 0.08 },
    ability: { kind: 'loeschen', stock: 2, ap: 1 }
});
part('schutz', {
    id: 'splitterschutz', name: 'Splitterschutz', note: 'Matten im Innenraum. Wirkt immer, ohne Knopfdruck.', look: 'loescher',
    grade: 2, price: 1300, rank: 5, weight: 1.6, effects: { hp: 12, resist: 0.15 }
});
part('schutz', {
    id: 'abfangwerfer', name: 'Abfangwerfer', note: 'Schwächt den nächsten Volltreffer um die Hälfte.', look: 'aktiv',
    grade: 3, price: 2800, rank: 8, weight: 1.6, energy: 3, effects: {},
    ability: { kind: 'abfangen', stock: 2, ap: 1, amount: 0.5 }
});
part('schutz', {
    id: 'schildprojektor', name: 'Schildprojektor', note: 'Halbiert für kurze Zeit jeden Schaden.', look: 'schild',
    grade: 3, price: 3200, rank: 9, weight: 1.8, energy: 5, effects: {},
    ability: { kind: 'schild', stock: 2, ap: 1, amount: 0.5 }
});
part('schutz', {
    id: 'doppelschild', name: 'Doppelschild', note: 'Vier Ladungen, doppelter Hunger nach Strom.', look: 'schild',
    grade: 4, price: 5500, rank: 14, weight: 2.8, energy: 10, effects: {},
    ability: { kind: 'schild', stock: 4, ap: 1, amount: 0.5 }
});
part('schutz', {
    id: 'waechterauge', name: 'Wächterauge', note: 'Fängt fast alles ab, was die Torwache je gesehen hat.', look: 'aktiv',
    grade: 4, price: 5200, rank: 12, weight: 2, energy: 6, rarity: 'einzigartig', source: 'beute', effects: { resist: 0.05 },
    ability: { kind: 'abfangen', stock: 3, ap: 1, amount: 0.75 }
});

// ---------------------------------------------------------------------------
// Special module
// ---------------------------------------------------------------------------

part('modul', {
    id: 'werkzeugkran', name: 'Werkzeugkran', note: 'Flickt die Wanne mitten im Gefecht.', look: 'kran',
    grade: 1, price: 700, rank: 1, weight: 1.4, effects: {},
    ability: { kind: 'reparatur', stock: 1, ap: 2, amount: 28 }
});
part('modul', {
    id: 'werkstattkran', name: 'Werkstattkran', note: 'Reicht für zwei Reparaturen, wiegt viel.', look: 'kran',
    grade: 3, price: 2900, rank: 9, weight: 3, energy: 2, effects: {},
    ability: { kind: 'reparatur', stock: 2, ap: 2, amount: 20 }
});
part('modul', {
    id: 'bergewinde', name: 'Bergewinde', note: 'Zieht den Panzer aus jeder Klemme und fängt Stürze ab.', look: 'kran',
    grade: 2, price: 1100, rank: 4, weight: 1.4, energy: 1, effects: { hp: 8, climb: 4, resist: 0.12 },
    ability: { kind: 'verlegung', stock: 2, ap: 1, distance: 120 }
});
part('modul', {
    id: 'raeumspaten', name: 'Räumspaten', note: 'Wirft in einem Zug eine Deckung auf.', look: 'spaten',
    grade: 2, price: 900, rank: 2, weight: 1.4, effects: { stability: 2 },
    ability: { kind: 'verstaerkung', stock: 3, ap: 1, width: 16, height: 42, distance: 58 }
});
part('modul', {
    id: 'kanister', name: 'Reservekanister', note: 'Zwei Schübe Treibstoff für den richtigen Moment.', look: 'ersatz',
    grade: 1, price: 400, rank: 1, weight: 0.8, effects: {},
    ability: { kind: 'treibstoff', stock: 2, ap: 1, amount: 150, reach: 150 }
});
part('modul', {
    id: 'ersatzmagazin', name: 'Ersatzmagazin', note: 'Holt ein verschossenes Sondergeschoss zurück.', look: 'ersatz',
    grade: 2, price: 1400, rank: 5, weight: 1.4, effects: { cargo: 4 },
    ability: { kind: 'nachladen', stock: 3, ap: 1, amount: 1 }
});
part('modul', {
    id: 'funkpeiler', name: 'Funkpeiler', note: 'Ein Beobachter weist den nächsten Schuss ein.', look: 'funk',
    grade: 2, price: 1600, rank: 5, weight: 0.8, energy: 2, effects: {},
    ability: { kind: 'zielhilfe', stock: 3, ap: 1, preview: 0.6 }
});
part('modul', {
    id: 'langmast', name: 'Langmast', note: 'Dauernde Verbindung zum Beobachter, wirkt immer.', look: 'funk',
    grade: 2, price: 1200, rank: 4, weight: 1, energy: 2, effects: { preview: 0.2, spread: -0.3 }
});
part('modul', {
    id: 'spaeherdrohne', name: 'Späherdrohne', note: 'Verfolgt die Bahn bis zum Einschlag.', look: 'drohne',
    grade: 3, price: 2800, rank: 8, weight: 1, energy: 4, effects: {},
    ability: { kind: 'drohne', stock: 3, ap: 1 }
});
part('modul', {
    id: 'zusatzbatterie', name: 'Zusatzbatterie', note: 'Mehr Strom für hungrige Technik.', look: 'batterie',
    grade: 2, price: 1100, rank: 4, weight: 1.8, effects: { supply: 7 }
});
part('modul', {
    id: 'stossbatterie', name: 'Stossbatterie', note: 'Zwei Züge mit doppeltem Schuss.', look: 'batterie',
    grade: 4, price: 4600, rank: 13, weight: 2.4, energy: 2, effects: {},
    ability: { kind: 'ueberladen', stock: 2, ap: 1, amount: 2 }
});
part('modul', {
    id: 'erdstuetzen', name: 'Erdstützen', note: 'Fester Stand für grosse Rohre, langsames Verlegen.', look: 'stuetzen',
    grade: 2, price: 1000, rank: 3, weight: 2, effects: { stability: 14, force: 0.06, spread: -0.3, reach: -8 }
});
part('modul', {
    id: 'ersatzglieder', name: 'Ersatzglieder', note: 'Kettenglieder an der Wanne, Schutz nebenbei.', look: 'ersatz',
    grade: 1, price: 500, rank: 2, weight: 1.6, effects: { hp: 10 }
});
part('modul', {
    id: 'schwarmdrohnen', name: 'Schwarmdrohnen', note: 'Fünf Späher aus Korvins Beständen.', look: 'drohne',
    grade: 4, price: 5000, rank: 13, weight: 1.6, energy: 5, rarity: 'selten', source: 'beute', effects: { preview: 0.03 },
    ability: { kind: 'drohne', stock: 5, ap: 1 }
});

export const COMPONENTS = Object.freeze(list);

// The workshop does thousands of lookups per page, a search through the list would be noticeable.
const BY_ID = Object.create(null);
for (const entry of COMPONENTS) BY_ID[entry.id] = entry;

export function componentById(id) {
    return BY_ID[id] || null;
}

export function partsFor(slot) {
    return COMPONENTS.filter(entry => entry.slot === slot);
}

export function slotById(id) {
    for (const slot of SLOTS) if (slot.id === id) return slot;
    return null;
}

export function abilityOf(source) {
    for (const entry of ABILITIES) {
        if (entry.kind !== source.kind) continue;
        const full = Object.assign({ kind: entry.kind, name: entry.name, note: '' }, entry.base, source);
        full.note = abilityText(full);
        return full;
    }
    return null;
}

export function abilityText(ability) {
    switch (ability.kind) {
    case 'reparatur':
        return 'Gibt ' + ability.amount + ' Lebenspunkte zurück.';
    case 'schild':
        return 'Mindert Treffer und Druckwellen bis zu deinem nächsten Zug um ' + Math.round(ability.amount * 100) + ' %.';
    case 'treibstoff':
        return ability.amount + ' Treibstoff und ' + ability.reach + ' Meter Fahrt in diesem Zug.';
    case 'verlegung':
        return 'Versetzt den Panzer mindestens ' + ability.distance + ' Meter weit an eine sichere Stelle.';
    case 'verstaerkung':
        return 'Wirft vor dir einen ' + ability.height + ' Meter hohen Wall auf.';
    case 'zielhilfe':
        return 'Der nächste Schuss fliegt ohne Streuung, die Vorschau zeigt ' + Math.round(ability.preview * 100) + ' %.';
    case 'loeschen':
        return 'Löscht den Brand und gibt gesperrte Module frei.';
    case 'nachladen':
        return ability.amount === 1 ? 'Gibt ein verschossenes Sondergeschoss zurück.'
            : 'Gibt ' + ability.amount + ' verschossene Sondergeschosse zurück.';
    case 'drohne':
        return 'Zeigt in diesem Zug die ganze Flugbahn.';
    case 'nebel':
        return ability.turns === 1 ? 'Rauch um den eigenen Panzer für einen gegnerischen Zug.'
            : 'Rauch um den eigenen Panzer für ' + ability.turns + ' gegnerische Züge.';
    case 'abfangen':
        return 'Der nächste Volltreffer macht ' + Math.round(ability.amount * 100) + ' % weniger Schaden.';
    case 'ueberladen':
        return ability.amount + ' Aktionspunkte mehr in diesem Zug, und die Kanone schiesst zweimal.';
    default:
        return '';
    }
}
