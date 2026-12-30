// IRON WALL campaign: the player's vehicles and their classes.
//
//   CLASSES  [{ id, name, note }]
//   VEHICLES [{ id, name, klass, role, note, pro, contra, price, rank, source, collect, base, plugs, start, size }]
//            source  'laden' or 'beute' (only as a reward), collect = collector's item
//            base    bare hull without components, units like the effects in components.mjs,
//                    plus chassis = weight of the hull in tonnes
//            plugs   free slots { neben, schutz, modul }
//            start   basic equipment of the eight fixed slots
//   vehicleById(id), classById(id)   entry or null
//
// What finally applies in battle is calculated by fleet.mjs from hull, parts and skills.

export const CLASSES = Object.freeze([
    { id: 'leicht', name: 'Leichter Panzer', note: 'Vier Aktionspunkte und weite Wege, dafür dünne Haut.' },
    { id: 'mittel', name: 'Mittlerer Panzer', note: 'Von allem genug, für jede Mission brauchbar.' },
    { id: 'schwer', name: 'Schwerer Panzer', note: 'Hält aus, was andere zerlegt, und kommt kaum vom Fleck.' },
    { id: 'artillerie', name: 'Artilleriepanzer', note: 'Lange Vorschau und breite Wirkung aus sicherer Entfernung.' },
    { id: 'spezial', name: 'Spezialfahrzeug', note: 'Viele Modulplätze für ungewöhnliche Pläne.' },
    { id: 'zukunft', name: 'Versuchspanzer', note: 'Viel Strom, neue Waffen, hohe Preise.' }
].map(Object.freeze));

const LIGHT = { kanone: 'stutzkanone', motor: 'kleindiesel', panzerung: 'grundpanzer', fahrwerk: 'schraubenfedern',
    ketten: 'stahlketten', ziel: 'visier', lager: 'munitionskiste', tank: 'innentank' };
const MEDIUM = Object.assign({}, LIGHT, { kanone: 'feldkanone', motor: 'felddiesel' });
const HEAVY = Object.assign({}, LIGHT, { kanone: 'sturmkanone', motor: 'schwerdiesel', panzerung: 'stahlplatten',
    fahrwerk: 'balkenfahrwerk', ketten: 'breitketten' });
const SIEGE = Object.assign({}, MEDIUM, { kanone: 'steilhaubitze', fahrwerk: 'balkenfahrwerk' });

function vehicle(data) {
    const entry = Object.assign({ source: 'laden', collect: false, size: 1 }, data);
    Object.freeze(entry.base);
    Object.freeze(entry.plugs);
    Object.freeze(entry.start);
    return Object.freeze(entry);
}

/** Basic equipment with individual other parts. */
function adapted(start, changes) {
    return Object.assign({}, start, changes);
}

export const VEHICLES = Object.freeze([
    // --- light ------------------------------------------------------------
    {
        id: 'luchs', name: 'Luchs', klass: 'leicht', role: 'Leicht und beweglich',
        note: 'Schnell am Hang, schnell wieder weg.',
        pro: 'Hat nach dem Schuss noch zwei Aktionspunkte.', contra: 'Zwei gute Treffer, und es wird eng.',
        price: 1500, rank: 1,
        base: { hp: 84, armor: 0, resist: 0.05, force: 1.02, blast: 1, spread: 2.1, preview: 0.22,
            reach: 104, fuel: 300, climb: 38, ap: 4, cargo: 2, chassis: 11, stability: 5 },
        plugs: { neben: 1, schutz: 0, modul: 1 }, start: LIGHT
    },
    {
        id: 'hermelin', name: 'Hermelin', klass: 'leicht', role: 'Späher',
        note: 'Sieht weit und bleibt selten lange stehen.',
        pro: 'Lange Vorschau und ruhiges Rohr.', contra: 'Keine Nebenwaffe und wenig Wucht.',
        price: 4200, rank: 4,
        base: { hp: 80, armor: 0, resist: 0.08, force: 0.95, blast: 1, spread: 1.6, preview: 0.3,
            reach: 116, fuel: 340, climb: 37, ap: 4, cargo: 4, chassis: 10.4, stability: 5 },
        plugs: { neben: 0, schutz: 1, modul: 2 }, start: LIGHT
    },
    {
        id: 'sperber', name: 'Sperber', klass: 'leicht', role: 'Jäger',
        note: 'Gebaut, um einmal zu treffen und zu verschwinden.',
        pro: 'Trifft hart für sein Gewicht.', contra: 'Bleibt trotz des Preises dünnwandig.',
        price: 13500, rank: 10,
        base: { hp: 90, armor: 0.02, resist: 0.08, force: 1.12, blast: 0.95, spread: 1.6, preview: 0.24,
            reach: 110, fuel: 290, climb: 36, ap: 4, cargo: 5, chassis: 12.4, stability: 8 },
        plugs: { neben: 1, schutz: 1, modul: 1 },
        start: adapted(LIGHT, { kanone: 'langrohr', motor: 'felddiesel', ketten: 'gummiketten' })
    },
    {
        id: 'nachtfalter', name: 'Nachtfalter', klass: 'leicht', role: 'Schleicher',
        note: 'Ein Prototyp der Garde, nie in Serie gebaut.',
        pro: 'Fünf Aktionspunkte je Zug.', contra: 'Schwache Kanone und die dünnste Haut von allen.',
        price: 12000, rank: 8, source: 'beute', collect: true,
        base: { hp: 72, armor: 0, resist: 0.24, force: 0.86, blast: 0.95, spread: 1.7, preview: 0.26,
            reach: 84, fuel: 360, climb: 36, ap: 5, cargo: 2, chassis: 10, stability: 5 },
        plugs: { neben: 1, schutz: 2, modul: 1 }, start: adapted(LIGHT, { ketten: 'gummiketten' })
    },
    // --- medium -----------------------------------------------------------
    {
        id: 'keiler', name: 'Keiler', klass: 'mittel', role: 'Ausgewogen',
        note: 'Ohne Schwäche, für jedes Gelände.',
        pro: 'Verzeiht Fehler.', contra: 'Glänzt nirgends.',
        price: 1500, rank: 1,
        base: { hp: 100, armor: 0.05, resist: 0.07, force: 1, blast: 1, spread: 2.1, preview: 0.22,
            reach: 88, fuel: 220, climb: 34, ap: 3, cargo: 4, chassis: 18, stability: 8 },
        plugs: { neben: 1, schutz: 1, modul: 1 }, start: MEDIUM
    },
    {
        id: 'gams', name: 'Gams', klass: 'mittel', role: 'Gebirgsjäger',
        note: 'Wo die Karte steil wird, fühlt er sich wohl.',
        pro: 'Klettert steiler als alle anderen.', contra: 'Kleines Lager, kein Schutzsystem.',
        price: 4800, rank: 5,
        base: { hp: 98, armor: 0.04, resist: 0.14, force: 1.01, blast: 1, spread: 1.9, preview: 0.24,
            reach: 90, fuel: 270, climb: 41, ap: 3, cargo: 2, chassis: 15.6, stability: 11 },
        plugs: { neben: 1, schutz: 0, modul: 2 }, start: adapted(MEDIUM, { ketten: 'stollenketten' })
    },
    {
        id: 'hirsch', name: 'Hirsch', klass: 'mittel', role: 'Schlachtpanzer',
        note: 'Der Panzer, den die Garde gern selbst gebaut hätte.',
        pro: 'Genug Plätze für jeden Plan.', contra: 'Teuer im Kauf und durstig.',
        price: 14000, rank: 11,
        base: { hp: 108, armor: 0.05, resist: 0.1, force: 1.07, blast: 1, spread: 1.8, preview: 0.24,
            reach: 84, fuel: 180, climb: 33, ap: 3, cargo: 8, chassis: 19.5, stability: 11 },
        plugs: { neben: 1, schutz: 1, modul: 2 },
        start: adapted(MEDIUM, { motor: 'renndiesel', fahrwerk: 'drehstabwerk', panzerung: 'stahlplatten' })
    },
    {
        id: 'graubart', name: 'Graubart', klass: 'mittel', role: 'Veteran',
        note: 'Stand dreissig Jahre im Moor und sprang beim ersten Versuch an.',
        pro: 'Dicker Guss und ein riesiges Lager.', contra: 'Ausgeleiertes Rohr, müde Federn.',
        price: 9000, rank: 6, source: 'beute', collect: true,
        base: { hp: 122, armor: 0.06, resist: 0.16, force: 1.05, blast: 1.05, spread: 2.9, preview: 0.2,
            reach: 72, fuel: 260, climb: 31, ap: 3, cargo: 16, chassis: 20.5, stability: 9 },
        plugs: { neben: 1, schutz: 0, modul: 1 }, start: adapted(MEDIUM, { tank: 'heckfaesser' })
    },
    // --- heavy ------------------------------------------------------------
    {
        id: 'wisent', name: 'Wisent', klass: 'schwer', role: 'Schwer gepanzert',
        note: 'Steckt viel ein und lässt sich Zeit.',
        pro: 'Viel Panzerung für wenig Geld.', contra: 'Schwache Kanone, kurze Wege.',
        price: 4000, rank: 3,
        base: { hp: 114, armor: 0.07, resist: 0.12, force: 0.84, blast: 1, spread: 2, preview: 0.22,
            reach: 68, fuel: 200, climb: 29, ap: 3, cargo: 6, chassis: 28, stability: 12 },
        plugs: { neben: 1, schutz: 1, modul: 1 }, start: HEAVY
    },
    {
        id: 'auerochs', name: 'Auerochs', klass: 'schwer', role: 'Durchbrecher',
        note: 'Fährt geradeaus, bis etwas nachgibt.',
        pro: 'Schwere Kanone hinter schwerem Stahl.', contra: 'Trifft auf Distanz schlecht.',
        price: 8800, rank: 7,
        base: { hp: 118, armor: 0.08, resist: 0.14, force: 0.98, blast: 1.05, spread: 2.5, preview: 0.2,
            reach: 60, fuel: 200, climb: 29, ap: 3, cargo: 8, chassis: 30, stability: 14 },
        plugs: { neben: 1, schutz: 1, modul: 1 }, start: HEAVY
    },
    {
        id: 'findling', name: 'Findling', klass: 'schwer', role: 'Rollende Festung',
        note: 'Wo er steht, verläuft die Front.',
        pro: 'Hält länger durch als jeder andere.', contra: 'Fast unbeweglich.',
        price: 19000, rank: 13,
        base: { hp: 122, armor: 0.1, resist: 0.2, force: 0.9, blast: 1.05, spread: 2, preview: 0.22,
            reach: 46, fuel: 140, climb: 25, ap: 3, cargo: 10, chassis: 32.5, stability: 18 },
        plugs: { neben: 1, schutz: 2, modul: 1 }, start: adapted(HEAVY, { ziel: 'periskop' })
    },
    // --- artillery --------------------------------------------------------
    {
        id: 'kranich', name: 'Kranich', klass: 'artillerie', role: 'Artillerie',
        note: 'Grössere Wirkung und längere Vorschau, sehr langsam.',
        pro: 'Sieht, wohin der Schuss geht.', contra: 'Wer ihn erreicht, hat leichtes Spiel.',
        price: 3800, rank: 3,
        base: { hp: 92, armor: 0, resist: 0.06, force: 1.04, blast: 1.05, spread: 1.7, preview: 0.32,
            reach: 52, fuel: 120, climb: 28, ap: 3, cargo: 8, chassis: 17, stability: 10 },
        plugs: { neben: 0, schutz: 1, modul: 1 }, start: SIEGE
    },
    {
        id: 'reiher', name: 'Reiher', klass: 'artillerie', role: 'Fernschütze',
        note: 'Wartet still und trifft dann genau.',
        pro: 'Kleinste Streuung seiner Klasse.', contra: 'Zerbrechlich und ohne Nebenwaffe.',
        price: 8200, rank: 7,
        base: { hp: 94, armor: 0, resist: 0.08, force: 1.16, blast: 1.02, spread: 1, preview: 0.4,
            reach: 58, fuel: 140, climb: 29, ap: 3, cargo: 8, chassis: 16.4, stability: 14 },
        plugs: { neben: 0, schutz: 1, modul: 2 }, start: SIEGE
    },
    {
        id: 'rohrdommel', name: 'Rohrdommel', klass: 'artillerie', role: 'Belagerung',
        note: 'Räumt Stellungen, ohne sie je zu sehen.',
        pro: 'Breiteste Wirkung im ganzen Angebot.', contra: 'Muss vor dem Feind in Stellung sein.',
        price: 18000, rank: 13,
        base: { hp: 104, armor: 0.03, resist: 0.12, force: 1.13, blast: 1.2, spread: 1.9, preview: 0.34,
            reach: 44, fuel: 140, climb: 26, ap: 3, cargo: 14, chassis: 21, stability: 18 },
        plugs: { neben: 1, schutz: 1, modul: 2 }, start: adapted(SIEGE, { motor: 'renndiesel' })
    },
    {
        id: 'donnerkeil', name: 'Donnerkeil', klass: 'artillerie', role: 'Eisenbahngeschütz',
        note: 'Eine Küstenkanone auf Ketten. Es gibt nur diese eine.',
        pro: 'Kein anderer Panzer trifft so hart.', contra: 'Zwei Aktionspunkte: schiessen oder fahren.',
        price: 16000, rank: 12, source: 'beute', collect: true,
        base: { hp: 106, armor: 0.05, resist: 0.14, force: 1.42, blast: 1.15, spread: 2.1, preview: 0.32,
            reach: 50, fuel: 140, climb: 25, ap: 2, cargo: 12, chassis: 26, stability: 20 },
        plugs: { neben: 0, schutz: 1, modul: 1 }, start: adapted(SIEGE, { motor: 'schwerdiesel' })
    },
    // --- special ----------------------------------------------------------
    {
        id: 'maulwurf', name: 'Maulwurf', klass: 'spezial', role: 'Pionier',
        note: 'Gräbt sich ein, bevor andere zielen.',
        pro: 'Drei Modulplätze und fester Stand.', contra: 'Kurzsichtig, mit bescheidener Kanone.',
        price: 5200, rank: 5,
        base: { hp: 106, armor: 0.05, resist: 0.2, force: 0.94, blast: 1.05, spread: 2.3, preview: 0.18,
            reach: 66, fuel: 200, climb: 36, ap: 3, cargo: 6, chassis: 18.6, stability: 18 },
        plugs: { neben: 0, schutz: 1, modul: 3 }, start: adapted(MEDIUM, { ketten: 'breitketten' })
    },
    {
        id: 'salamander', name: 'Salamander', klass: 'spezial', role: 'Feuerfest',
        note: 'Am Kesselberg gebaut, von Lava unbeeindruckt.',
        pro: 'Widersteht Brand, Sturz und Lava.', contra: 'Die Hitzehaut hält kaum Volltreffer auf.',
        price: 8600, rank: 8,
        base: { hp: 104, armor: 0, resist: 0.42, force: 1, blast: 1.05, spread: 2, preview: 0.22,
            reach: 82, fuel: 240, climb: 37, ap: 3, cargo: 8, chassis: 17.6, stability: 11 },
        plugs: { neben: 1, schutz: 2, modul: 2 }, start: adapted(MEDIUM, { panzerung: 'kaefig' })
    },
    {
        id: 'molch', name: 'Molch', klass: 'spezial', role: 'Bergepanzer',
        note: 'Fährt durch Furten und kommt immer nach Hause.',
        pro: 'Vier Aktionspunkte und drei Module.', contra: 'Die Kanone ist eher ein Zugeständnis.',
        price: 12500, rank: 10,
        base: { hp: 98, armor: 0.03, resist: 0.3, force: 0.94, blast: 1, spread: 2, preview: 0.24,
            reach: 80, fuel: 380, climb: 36, ap: 4, cargo: 10, chassis: 17, stability: 10 },
        plugs: { neben: 0, schutz: 1, modul: 3 }, start: adapted(MEDIUM, { motor: 'lichtmaschine' })
    },
    // --- future -----------------------------------------------------------
    {
        id: 'polarlicht', name: 'Polarlicht', klass: 'zukunft', role: 'Energieträger',
        note: 'Schiesst fast ohne Knall.',
        pro: 'Die Ringspule gehört zur Grundausstattung.', contra: 'Ohne Energiegeschosse nur Mittelmass.',
        price: 16500, rank: 12,
        base: { hp: 100, armor: 0.04, resist: 0.2, force: 1.09, blast: 1, spread: 1.7, preview: 0.28,
            reach: 82, fuel: 240, climb: 34, ap: 3, cargo: 10, chassis: 16.5, stability: 8 },
        plugs: { neben: 1, schutz: 2, modul: 2 },
        start: adapted(MEDIUM, { kanone: 'ringspule', motor: 'brennzelle' })
    },
    {
        id: 'quecksilber', name: 'Quecksilber', klass: 'zukunft', role: 'Blitzläufer',
        note: 'Steht nie dort, wo du ihn zuletzt gesehen hast.',
        pro: 'Der schnellste Panzer in Varland.', contra: 'Kleines Lager, wenig Lebenspunkte.',
        price: 21000, rank: 15,
        base: { hp: 98, armor: 0.04, resist: 0.16, force: 1.14, blast: 0.95, spread: 1.6, preview: 0.26,
            reach: 128, fuel: 380, climb: 40, ap: 4, cargo: 4, chassis: 14.5, stability: 9 },
        plugs: { neben: 1, schutz: 1, modul: 2 },
        start: adapted(MEDIUM, { motor: 'brennzelle', ketten: 'gummiketten' })
    },
    {
        id: 'gewitter', name: 'Gewitter', klass: 'zukunft', role: 'Sturmspitze',
        note: 'Der letzte Entwurf des Versuchsbaus, noch warm von der Werkbank.',
        pro: 'Vier Aktionspunkte und die Wucht eines Schweren.', contra: 'Unruhiger Stand, jede Ladung zählt.',
        price: 26000, rank: 17,
        base: { hp: 102, armor: 0.03, resist: 0.12, force: 1.14, blast: 1.08, spread: 1.9, preview: 0.26,
            reach: 76, fuel: 200, climb: 33, ap: 4, cargo: 5, chassis: 20, stability: 5 },
        plugs: { neben: 1, schutz: 2, modul: 2 },
        start: adapted(MEDIUM, { kanone: 'ringspule', motor: 'brennzelle', panzerung: 'stahlplatten' })
    }
].map(vehicle));

function find(list, id) {
    for (const entry of list) if (entry.id === id) return entry;
    return null;
}

export function vehicleById(id) {
    return find(VEHICLES, id);
}

export function classById(id) {
    return find(CLASSES, id);
}
