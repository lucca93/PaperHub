// IRON WALL campaign: opponents, bosses and buildings.
//
// Opponents drive the same vehicles with the same parts as the player, their stats are calculated by statsOf().
// Only bosses and buildings bring their own base values.
//
//   LEVELS  [{ id, name }]          levels of the computer opponents, from weak to strong
//   STYLES  [{ id, name, note }]    playing style in words for the briefing
//   TRAITS  [{ id, note }]          peculiarities that the computer opponent takes into account
//   FOES    [{ id, name, title, vehicle, fit, perks, shells, paint, camo, emblem, level, style, traits, note }]
//           fit      changes to the vehicle's basic equipment, plus neben, schutz, modul
//           shells   load, standard shells are always included
//   BOSSES  [{ id, name, title, stats, shells, paint, …, boss, note, weakness }]
//           boss     { rules, phases }, see below
//   foeById(id)                     opponent or boss, otherwise null
//   isBoss(id)
//   loadoutOf(foe)                  complete equipment of an opponent
//   refit(vehicle, loadout, steps, shells)  swaps as many parts for better ones as the installation allows.
//           The load still fits into the barrel and the store afterwards
//   buildStats(kind, tier)          stats of a building at a level from 1 to 10
//
// Rules of a boss (boss.rules), each with text for briefing and battle:
//   front     { factor, steep }     direct hits coming in flatter than steep degrees count only factor
//   anfaellig { shells, factor }    these shells do more damage
//   takt      { every, open, closed }   in every every-th round damage counts open, otherwise closed
//   speisung  { build, factor }     as long as a building of this kind stands on its side, damage counts only factor
//   sturz     { factor }            fall damage is multiplied
//   kruste    { shells, factor, turns } damage counts only factor until one of these shells hits,
//                                   then in full for turns rounds
// Phases (boss.phases), as soon as the hit points fall below the share at, once each:
//   { at, text, ap, wave }          ap additional action points, wave calls the next wave

import { vehicleById } from './vehicles.mjs';
import { componentById, partsFor } from './components.mjs';
import { fits, fitsShells, statsOf, ratingOf } from './fleet.mjs';

export const LEVELS = Object.freeze([
    { id: 'anfaenger', name: 'Anfänger' },
    { id: 'fortgeschritten', name: 'Fortgeschritten' },
    { id: 'veteran', name: 'Veteran' },
    { id: 'elite', name: 'Elite' }
].map(Object.freeze));

export const STYLES = Object.freeze([
    { id: 'offensiv', name: 'Offensiv', note: 'Rückt heran und schiesst, wo immer es geht.' },
    { id: 'defensiv', name: 'Defensiv', note: 'Sucht Deckung und schützt sich vor dem Schuss.' },
    { id: 'mobil', name: 'Mobil', note: 'Wechselt nach fast jedem Schuss die Stellung.' },
    { id: 'artillerie', name: 'Artillerie', note: 'Hält Abstand und schiesst in hohem Bogen.' },
    { id: 'stationaer', name: 'Stationär', note: 'Bleibt stehen und schiesst sich ein.' }
].map(Object.freeze));

export const TRAITS = Object.freeze([
    { id: 'sparsam', note: 'Hebt Sondermunition für sichere Treffer auf.' },
    { id: 'verschwender', note: 'Verschiesst das Beste zuerst.' },
    { id: 'ungestuem', note: 'Fährt heran, auch wenn es ihn Lebenspunkte kostet.' },
    { id: 'scheu', note: 'Weicht zurück, sobald er unter die Hälfte fällt.' },
    { id: 'graeber', note: 'Wirft früh einen Wall auf.' },
    { id: 'brandstifter', note: 'Bevorzugt alles, was brennt.' },
    { id: 'stoerer', note: 'Blendet und lähmt, bevor er trifft.' },
    { id: 'kletterer', note: 'Sucht den höchsten Punkt.' },
    { id: 'maulwurf', note: 'Schiesst lieber den Boden weg als den Panzer.' },
    { id: 'geduldig', note: 'Schiesst nur, wenn der Schuss gut liegt.' }
].map(Object.freeze));

function foe(data) {
    const entry = Object.assign({ perks: [], shells: {}, paint: 'garde', camo: 'keine', emblem: 'wolf', traits: [] }, data);
    entry.fit = Object.freeze(Object.assign({ neben: '', schutz: [], modul: [] }, data.fit));
    Object.freeze(entry.fit.schutz);
    Object.freeze(entry.fit.modul);
    Object.freeze(entry.perks);
    Object.freeze(entry.shells);
    Object.freeze(entry.traits);
    return Object.freeze(entry);
}

export const FOES = Object.freeze([
    // --- Border marker: border guard, poorly trained ------------------------
    foe({
        id: 'grob', name: 'Rekrut Grob', title: 'Posten am Weg', vehicle: 'keiler', level: 'anfaenger', style: 'stationaer',
        paint: 'oliv', emblem: 'stern', fit: {},
        note: 'Bleibt stehen, wo man ihn hinstellt, und zielt nach Gefühl.'
    }),
    foe({
        id: 'lenz', name: 'Fahrer Lenz', title: 'Meldefahrer', vehicle: 'luchs', level: 'anfaenger', style: 'mobil',
        paint: 'sand', emblem: 'blitz', fit: {}, traits: ['scheu'],
        note: 'Fährt lieber, als er zielt. Ist er getroffen, sucht er das Weite.'
    }),
    foe({
        id: 'wachtel', name: 'Korporal Wachtel', title: 'Grabenbauer', vehicle: 'keiler', level: 'anfaenger', style: 'defensiv',
        paint: 'oliv', camo: 'flecken', emblem: 'baer', shells: { spreng: 1 }, traits: ['graeber'],
        fit: { modul: ['raeumspaten'] },
        note: 'Wirft zuerst einen Wall auf und denkt danach nach. Steile Bögen verderben ihm die Freude.'
    }),
    foe({
        id: 'moos', name: 'Zollwart Moos', title: 'Schlagbaum', vehicle: 'wisent', level: 'anfaenger', style: 'stationaer',
        paint: 'rost', emblem: 'steinbock', shells: { stoss: 1 }, fit: {},
        note: 'Sein Wisent hält viel aus und trifft wenig. Zeit ist seine beste Waffe.'
    }),
    foe({
        id: 'sander-jung', name: 'Leutnant Sander', title: 'Der Ehrgeizige', vehicle: 'keiler', level: 'fortgeschritten', style: 'offensiv',
        camo: 'streifen', emblem: 'adler', shells: { spreng: 2, mehrfach: 1 }, traits: ['ungestuem'],
        fit: { neben: 'turmmg', ziel: 'schnittbild' },
        note: 'Will befördert werden und greift darum immer an. Man sieht sich wieder.'
    }),
    // --- Foliage: foresters and poachers in Korvin's pay ---------------------
    foe({
        id: 'fichtner', name: 'Förster Fichtner', title: 'Kennt jeden Hang', vehicle: 'gams', level: 'fortgeschritten', style: 'defensiv',
        paint: 'tanne', camo: 'flecken', emblem: 'steinbock', shells: { abprall: 2 }, traits: ['kletterer', 'graeber'],
        fit: { fahrwerk: 'gelaendeschwinge', modul: ['raeumspaten'] },
        note: 'Steht oben und hinter Holz. Seine Abpraller kommen den Hang herunter.'
    }),
    foe({
        id: 'harz', name: 'Köhler Harz', title: 'Riecht nach Rauch', vehicle: 'keiler', level: 'fortgeschritten', style: 'offensiv',
        paint: 'rost', camo: 'flecken', emblem: 'blitz', shells: { brand: 2 }, traits: ['brandstifter', 'ungestuem'],
        fit: { neben: 'flammenwerfer', motor: 'renndiesel' },
        note: 'Will nahe heran, dorthin reicht sein Flammenwerfer. Halte Abstand.'
    }),
    foe({
        id: 'kauz', name: 'Vetter Kauz', title: 'Schiesst aus dem Dickicht', vehicle: 'kranich', level: 'fortgeschritten', style: 'artillerie',
        paint: 'tanne', camo: 'wolken', emblem: 'adler', shells: { splitter: 2, rauch: 1 }, traits: ['stoerer'],
        fit: { ziel: 'periskop', schutz: ['nebelbecher'] },
        note: 'Blendet dich mit Rauch und streut Splitter. Wer ihn erreicht, hat gewonnen.'
    }),
    foe({
        id: 'eule', name: 'Die Eule', title: 'Meisterin des ersten Schusses', vehicle: 'reiher', level: 'veteran', style: 'stationaer',
        paint: 'nacht', camo: 'splitter', emblem: 'adler', shells: { bohr: 2, leucht: 1 }, traits: ['geduldig'],
        fit: { ziel: 'schnittbild', modul: ['funkpeiler'] },
        note: 'Trifft früh und genau, bleibt aber stehen. Ihr Reiher ist zerbrechlich.'
    }),
    // --- Sea of Dunes: mercenaries ------------------------------------------
    foe({
        id: 'samum', name: 'Samum', title: 'Staub am Horizont', vehicle: 'luchs', level: 'fortgeschritten', style: 'mobil',
        paint: 'sand', camo: 'streifen', emblem: 'blitz', shells: { mehrfach: 2 },
        fit: { neben: 'turmmg', ketten: 'gummiketten', modul: ['kanister'] },
        note: 'Kein zweiter Schuss fällt vom selben Ort. Warte, bis ihm der Treibstoff ausgeht.'
    }),
    foe({
        id: 'skorpa', name: 'Skorpa', title: 'Zwei Rohre, ein Gedanke', vehicle: 'keiler', level: 'fortgeschritten', style: 'offensiv',
        paint: 'sand', camo: 'splitter', emblem: 'wolf', shells: { splitter: 2, abprall: 1 }, traits: ['verschwender'],
        fit: { kanone: 'zwillingsrohr', fahrwerk: 'drehstabwerk', motor: 'renndiesel' },
        note: 'Das Zwillingsrohr schlägt hart zu, streut aber. Auf weite Sicht ist sie schwach.'
    }),
    foe({
        id: 'glasauge', name: 'Glasauge', title: 'Rechnet laut mit', vehicle: 'kranich', level: 'veteran', style: 'artillerie',
        paint: 'sand', camo: 'flecken', emblem: 'stern', shells: { gelaende: 1, spreng: 2 }, traits: ['maulwurf', 'sparsam'],
        fit: { ziel: 'bahnradar', motor: 'lichtmaschine', schutz: ['nebelbecher'] },
        note: 'Sein Bahnradar sieht jede Kurve voraus. Er sprengt lieber den Boden als die Wanne.'
    }),
    foe({
        id: 'brack', name: 'Quartierin Brack', title: 'Hütet das Wasser', vehicle: 'maulwurf', level: 'fortgeschritten', style: 'defensiv',
        paint: 'sand', emblem: 'baer', shells: { bohr: 1 }, traits: ['graeber', 'sparsam'],
        fit: { schutz: ['loeschanlage'], modul: ['werkzeugkran', 'raeumspaten'] },
        note: 'Gräbt sich ein und flickt ihre Wanne. Nur ein rascher Angriff hilft.'
    }),
    // --- Workplace: works defence -------------------------------------------
    foe({
        id: 'nieter', name: 'Meister Nieter', title: 'Vorarbeiter', vehicle: 'auerochs', level: 'fortgeschritten', style: 'offensiv',
        paint: 'stahl', emblem: 'steinbock', shells: { stoss: 2, spreng: 1 }, traits: ['ungestuem'],
        fit: { neben: 'granatwerfer' },
        note: 'Fährt langsam geradeaus und schiebt dich mit Stossgeschossen vom Platz.'
    }),
    foe({
        id: 'schlacke', name: 'Schlacke', title: 'Steht wie eine Wand', vehicle: 'wisent', level: 'veteran', style: 'stationaer',
        paint: 'rost', camo: 'flecken', emblem: 'baer', shells: { gelaende: 2 }, traits: ['maulwurf'],
        fit: { panzerung: 'schuerzen', schutz: ['abfangwerfer'] },
        note: 'Fängt den ersten Volltreffer ab. Ein billiger Schuss zuerst spart den teuren.'
    }),
    foe({
        id: 'volt', name: 'Technikerin Volt', title: 'Nimmt dir den Strom', vehicle: 'polarlicht', level: 'veteran', style: 'defensiv',
        paint: 'stahl', camo: 'raster', emblem: 'blitz', shells: { emp: 2 }, traits: ['stoerer'],
        fit: { schutz: ['loeschanlage'], modul: ['zusatzbatterie'] },
        note: 'EMP nimmt dir Aktionspunkte und sperrt Module. Widerstand oder eine Löschanlage schützt.'
    }),
    foe({
        id: 'hub', name: 'Kranführer Hub', title: 'Flickt schneller, als du triffst', vehicle: 'maulwurf', level: 'veteran', style: 'defensiv',
        paint: 'stahl', camo: 'streifen', emblem: 'steinbock', shells: { stoss: 0, bohr: 2 }, traits: ['graeber'],
        fit: { panzerung: 'stahlplatten', motor: 'renndiesel', schutz: ['splitterschutz'], modul: ['werkstattkran', 'erdstuetzen'] },
        note: 'Hat zwei Reparaturen an Bord. Spare deine stärksten Geschosse für den Schluss.'
    }),
    foe({
        id: 'puffer', name: 'Rangierer Puffer', title: 'Pünktlich wie die Bahn', vehicle: 'hirsch', level: 'fortgeschritten', style: 'offensiv',
        paint: 'stahl', emblem: 'wolf', shells: { spreng: 2, bohr: 1 }, traits: ['sparsam'],
        fit: { neben: 'turmmg', modul: ['kanister'] },
        note: 'Ein guter Panzer mit einem mittelmässigen Schützen. Beides kann sich ändern.'
    }),
    // --- High alpine: mountain troops --------------------------------------------
    foe({
        id: 'zinne', name: 'Bergführerin Zinne', title: 'Immer eine Seillänge höher', vehicle: 'gams', level: 'veteran', style: 'mobil',
        paint: 'schnee', camo: 'splitter', emblem: 'steinbock', shells: { abprall: 2, bohr: 0 }, perks: ['sparsame-fahrt', 'gelaendegang'],
        traits: ['kletterer'], fit: { fahrwerk: 'gratlaeufer', motor: 'renndiesel', tank: 'doppeltank', modul: ['bergewinde'] },
        note: 'Klettert über Hänge, die du nicht fährst. Erwische sie in der Senke.'
    }),
    foe({
        id: 'lawine', name: 'Lawine', title: 'Das Geröll gehört ihr', vehicle: 'kranich', level: 'veteran', style: 'artillerie',
        paint: 'schnee', emblem: 'baer', shells: { gelaende: 3 }, traits: ['maulwurf', 'verschwender'],
        fit: { fahrwerk: 'drehstabwerk', ziel: 'periskop', lager: 'grosskiste', modul: ['erdstuetzen'] },
        note: 'Reisst dir den Hang unter den Ketten weg. Steh nie unter einer Kante.'
    }),
    foe({
        id: 'hirt', name: 'Der Hirt', title: 'War schon vor dem Wall da', vehicle: 'graubart', level: 'veteran', style: 'defensiv',
        paint: 'oliv', camo: 'wolken', emblem: 'steinbock', shells: { spreng: 3, brand: 1 }, traits: ['geduldig', 'sparsam'],
        fit: { ziel: 'schnittbild', modul: ['werkzeugkran'] },
        note: 'Sein alter Guss hält viel aus, das Rohr ist ausgeleiert. Auf Distanz bist du im Vorteil.'
    }),
    // --- Old Town: guard among the ruins --------------------------------------------
    foe({
        id: 'erker', name: 'Schützin Erker', title: 'Fenster im dritten Stock', vehicle: 'sperber', level: 'elite', style: 'stationaer',
        camo: 'splitter', emblem: 'adler', shells: { lanze: 2 }, perks: ['ruhige-hand', 'weitblick'], traits: ['geduldig'],
        fit: { kanone: 'jagdrohr', fahrwerk: 'drehstabwerk', ziel: 'schnittbild', motor: 'renndiesel' },
        note: 'Eine Lanze von ihr zählt wie zwei Treffer. Bleib nie zwei Züge in ihrer Sicht.'
    }),
    foe({
        id: 'moertel', name: 'Mörtel', title: 'Bricht jede Mauer', vehicle: 'auerochs', level: 'veteran', style: 'offensiv',
        paint: 'stahl', camo: 'flecken', emblem: 'baer', shells: { bohr: 3 }, traits: ['ungestuem'],
        fit: { ziel: 'schnittbild', neben: 'granatwerfer', schutz: ['loeschanlage'] },
        note: 'Seine Bohrgeschosse kommen durch die Mauer, hinter der du stehst.'
    }),
    foe({
        id: 'ratte', name: 'Die Ratte', title: 'Kommt aus dem Keller', vehicle: 'nachtfalter', level: 'veteran', style: 'mobil',
        paint: 'nacht', camo: 'raster', emblem: 'wolf', shells: { rauch: 1 }, traits: ['stoerer', 'scheu'],
        fit: { neben: 'turmmg', schutz: ['nebelbecher', 'loeschanlage'], modul: ['bergewinde'] },
        note: 'Fünf Aktionspunkte und kaum Panzerung. Ein grosser Radius findet auch sie.'
    }),
    foe({
        id: 'staub', name: 'Archivar Staub', title: 'Hat jeden Winkel notiert', vehicle: 'reiher', level: 'veteran', style: 'artillerie',
        paint: 'stahl', emblem: 'stern', shells: { splitter: 2, leucht: 2 }, traits: ['sparsam'],
        fit: { ziel: 'bahnradar', motor: 'lichtmaschine', schutz: ['nebelbecher'], modul: ['langmast'] },
        note: 'Beleuchtet dich zuerst und schiesst dann genau. Wer sich bewegt, entwertet seine Notizen.'
    }),
    // --- Frozen cape: northern watch -------------------------------------------------
    foe({
        id: 'firn', name: 'Späherin Firn', title: 'Spuren im Neuschnee', vehicle: 'hermelin', level: 'veteran', style: 'mobil',
        paint: 'schnee', camo: 'wolken', emblem: 'flocke', shells: { mehrfach: 1, leucht: 1 }, perks: ['ruhige-hand'],
        traits: ['geduldig'], fit: { kanone: 'langrohr', motor: 'felddiesel', ketten: 'eisklauen', schutz: ['nebelbecher'], modul: ['funkpeiler'] },
        note: 'Ihre Eisklauen halten, wo du rutschst. Zerstöre das Eis unter ihr.'
    }),
    foe({
        id: 'drift', name: 'Kapitän Drift', title: 'Wartet auf die Flut', vehicle: 'molch', level: 'veteran', style: 'defensiv',
        paint: 'stahl', camo: 'wolken', emblem: 'adler', shells: { stoss: 0, spreng: 3 }, traits: ['geduldig'],
        fit: { schutz: ['loeschanlage'], modul: ['werkzeugkran', 'bergewinde'] },
        note: 'Hat für alles ein Modul und zieht sich aus jeder Klemme. Nur viel Schaden auf einmal hilft.'
    }),
    foe({
        id: 'bleich', name: 'Oberst Bleich', title: 'Der letzte Pfeiler', vehicle: 'findling', level: 'elite', style: 'stationaer',
        camo: 'splitter', emblem: 'baer', shells: { stoss: 2, spreng: 2 }, perks: ['dichte-naehte', 'schraege-platten'],
        fit: { ziel: 'schnittbild', motor: 'schwerdiesel', schutz: ['abfangwerfer'], modul: ['erdstuetzen'] },
        note: 'Rührt sich nicht und hält fast alles aus. Nimm ihm den Boden oder die Panzerung.'
    }),
    // --- Kesselberg and staff -----------------------------------------------------
    foe({
        id: 'glut', name: 'Glut', title: 'Badet in der Lava', vehicle: 'salamander', level: 'elite', style: 'offensiv',
        paint: 'rost', camo: 'flecken', emblem: 'blitz', shells: { brand: 3 }, perks: ['dichte-naehte', 'abgehaertet'],
        traits: ['brandstifter', 'ungestuem'],
        fit: { neben: 'flammenwerfer', motor: 'renndiesel', schutz: ['loeschanlage', 'splitterschutz'], modul: ['werkzeugkran'] },
        note: 'Feuer und Lava schaden ihm kaum. Volltreffer dagegen gehen tief.'
    }),
    foe({
        id: 'asche', name: 'Major Asche', title: 'Schon wieder weg', vehicle: 'quecksilber', level: 'elite', style: 'mobil',
        paint: 'nacht', camo: 'wolken', emblem: 'blitz', shells: { lanze: 1, abprall: 1 }, perks: ['sparsame-fahrt', 'flotte-fahrt'],
        fit: { neben: 'schwermg', ziel: 'schnittbild', schutz: ['nebelbecher'], modul: ['kanister'] },
        note: 'Schiesst und verschwindet im selben Zug. Splitter und Streuladungen holen ihn ein.'
    }),
    foe({
        id: 'lorn', name: 'Gardist Lorn', title: 'Rechter Flügel', vehicle: 'hirsch', level: 'elite', style: 'offensiv',
        camo: 'streifen', emblem: 'adler', shells: { bohr: 2, spreng: 2 }, perks: ['ruhige-hand', 'dichte-naehte'],
        fit: { kanone: 'sturmkanone', ziel: 'schnittbild', neben: 'granatwerfer', schutz: ['abfangwerfer'], modul: ['erdstuetzen'] },
        note: 'Greift an, während Vell deckt. Allein ist er nur halb so gefährlich.'
    }),
    foe({
        id: 'vell', name: 'Gardistin Vell', title: 'Linker Flügel', vehicle: 'sperber', level: 'elite', style: 'mobil',
        camo: 'streifen', emblem: 'adler', shells: { lanze: 1, spreng: 1 }, perks: ['ruhige-hand'],
        fit: { neben: 'turmmg', ziel: 'schnittbild', schutz: ['nebelbecher'], modul: ['raeumspaten'] },
        note: 'Deckt Lorn und zieht sich hinter Rauch zurück. Nimm sie zuerst.'
    }),
    foe({
        id: 'groll', name: 'Kanonier Groll', title: 'Ein Schuss, ein Donner', vehicle: 'donnerkeil', level: 'elite', style: 'artillerie',
        emblem: 'baer', shells: { spreng: 2, gelaende: 1 }, traits: ['geduldig'],
        fit: { ziel: 'periskop', schutz: ['nebelbecher'], modul: ['erdstuetzen'] },
        note: 'Trifft er, zählt es anderthalbfach. Er kann nur schiessen oder fahren, nie beides.'
    }),
    foe({
        id: 'sander', name: 'Hauptmann Sander', title: 'Alter Bekannter', vehicle: 'hirsch', level: 'elite', style: 'offensiv',
        camo: 'splitter', emblem: 'adler', shells: { lanze: 2, brand: 1, spreng: 1 },
        perks: ['ruhige-hand', 'fester-stand', 'doppelte-ladung'],
        fit: { kanone: 'langrohr', panzerung: 'verbundplatten', motor: 'schwerdiesel', neben: 'schwermg', ziel: 'schnittbild',
            schutz: ['abfangwerfer'], modul: ['werkzeugkran', 'ersatzglieder'] },
        note: 'Hat aus jeder Niederlage gelernt. Sein Angriff kennt jetzt auch den Rückzug.'
    }),
    foe({
        id: 'kray', name: 'Adjutant Kray', title: 'Führt aus, was Korvin denkt', vehicle: 'gewitter', level: 'elite', style: 'offensiv',
        camo: 'raster', emblem: 'stern', shells: { energie: 1, emp: 1 }, perks: ['ruhige-hand', 'fester-stand'], traits: ['verschwender'],
        fit: { schutz: ['loeschanlage', 'nebelbecher'], modul: ['ersatzmagazin'] },
        note: 'Eröffnet mit Energiegeschossen. Übersteh die ersten Züge, dann ist sein Lager leer.'
    })
]);

// ---------------------------------------------------------------------------
// Bosses
// ---------------------------------------------------------------------------

function boss(data, values) {
    const stats = Object.assign({
        hp: 200, armor: 0.1, resist: 0.3, force: 1, blast: 1, spread: 1.75, preview: 0.3, reach: 40, fuel: 200, climb: 28,
        ap: 3, cargo: 30, load: 40, power: 40, ratio: 1, energy: 0, supply: 20, recoil: 0, stability: 20, size: 1.3,
        calibres: ['leicht', 'mittel', 'schwer', 'energie'], weapon: null, abilities: []
    }, values);
    const entry = Object.assign({ perks: [], shells: {}, paint: 'garde', camo: 'keine', emblem: 'adler', traits: [], vehicle: null }, data);
    entry.stats = stats;
    return deepFreeze(entry);
}

function deepFreeze(value) {
    if (typeof value !== 'object' || value === null || Object.isFrozen(value)) return value;
    for (const key of Object.keys(value)) deepFreeze(value[key]);
    return Object.freeze(value);
}

export const BOSSES = Object.freeze([
    boss({
        id: 'torwart', name: 'Der Torwart', title: 'Wächter der Grenzmark', level: 'fortgeschritten', style: 'stationaer',
        shells: { spreng: 3, stoss: 2 },
        note: 'Ein Festungstor auf Ketten. Die Bugplatte ist so dick wie ein Haus, das Dach nicht.',
        weakness: 'Schiess in steilem Bogen: Von oben zählt jeder Treffer voll.',
        boss: {
            rules: [{ kind: 'front', factor: 0.4, steep: 50, text: 'Volltreffer flacher als 50 Grad verlieren 60 % ihrer Wirkung.' }],
            phases: [{ at: 0.5, ap: 0, wave: false, text: 'Die Bugplatte reisst, der Torwart fährt an.' }]
        }
    }, { hp: 175, armor: 0.06, force: 0.85, spread: 3, ap: 3, reach: 32, size: 1.3 }),
    boss({
        id: 'waldschrat', name: 'Der Waldschrat', title: 'Herr des Nebelwalds', level: 'veteran', style: 'defensiv',
        paint: 'tanne', camo: 'wolken', emblem: 'tanne', shells: { splitter: 3, rauch: 3, abprall: 2 }, traits: ['stoerer', 'graeber'],
        note: 'Halb Panzer, halb Dickicht. Er hüllt sich in Nebel und trägt Holz als Panzerung.',
        weakness: 'Holz brennt: Brandgeschosse und Flammenwerfer wirken doppelt.',
        boss: {
            rules: [{ kind: 'anfaellig', shells: ['brand', 'flammenwerfer'], factor: 2, text: 'Alles, was brennt, schadet ihm doppelt.' }],
            phases: [{ at: 0.5, ap: 0, wave: true, text: 'Aus dem Unterholz rückt Verstärkung an.' }]
        }
    }, {
        hp: 205, armor: 0.12, resist: 0.1, force: 0.9, spread: 2.3, climb: 34, reach: 46,
        abilities: [{ kind: 'nebel', name: 'Nebelwand', stock: 4, ap: 1, radius: 90, turns: 1 },
            { kind: 'verstaerkung', name: 'Erdwall', stock: 2, ap: 1, width: 16, height: 42, distance: 58 }]
    }),
    boss({
        id: 'duenenfuerst', name: 'Der Dünenfürst', title: 'Reitet auf dem Sand', level: 'veteran', style: 'mobil',
        paint: 'sand', camo: 'streifen', emblem: 'blitz', shells: { mehrfach: 4, streu: 2, spreng: 1 }, traits: ['kletterer'],
        note: 'Lang, schnell und hochbeinig. Er wechselt nach jedem Schuss die Düne.',
        weakness: 'Hoch gebaut fällt er schwer: Ein Sturz kostet ihn dreimal so viel.',
        boss: {
            rules: [{ kind: 'sturz', factor: 3, text: 'Sturzschaden zählt dreifach.' }],
            phases: [{ at: 0.4, ap: 1, wave: false, text: 'Der Dünenfürst wirft Ballast ab und wird schneller.' }]
        }
    }, { hp: 180, armor: 0.05, resist: 0.05, force: 0.9, spread: 2.4, climb: 40, reach: 95, fuel: 900, size: 1.25 }),
    boss({
        id: 'hochofen', name: 'Der Hochofen', title: 'Herz der Werkstadt', level: 'veteran', style: 'offensiv',
        paint: 'rost', emblem: 'steinbock', shells: { brand: 5, spreng: 3 }, traits: ['brandstifter'],
        note: 'Eine fahrende Schmelze. Jede dritte Runde öffnet er die Klappen, um Druck abzulassen.',
        weakness: 'Spare deine besten Schüsse für die Runde mit offenen Klappen.',
        boss: {
            rules: [{ kind: 'takt', every: 3, open: 1.8, closed: 0.6, text: 'Jede dritte Runde sind die Klappen offen: Schaden × 1.8, sonst × 0.6.' }],
            phases: [{ at: 0.35, ap: 1, wave: false, text: 'Der Kessel steht unter Überdruck.' }]
        }
    }, { hp: 235, armor: 0.1, resist: 0.6, force: 0.95, spread: 2.1, reach: 40 }),
    boss({
        id: 'ruinenkoenig', name: 'Der Ruinenkönig', title: 'Regiert über Schutt', level: 'elite', style: 'stationaer',
        paint: 'stahl', camo: 'raster', emblem: 'stern', shells: { bohr: 4, emp: 2, spreng: 2 }, traits: ['geduldig'],
        note: 'Aus drei Wracks zusammengeschweisst. Zwei Generatoren speisen sein Schildfeld.',
        weakness: 'Zerstöre zuerst die Generatoren, erst dann fällt der Schild.',
        boss: {
            rules: [{ kind: 'speisung', build: 'generator', factor: 0.25, text: 'Solange ein Generator läuft, zählt nur ein Viertel des Schadens.' }],
            phases: [{ at: 0.5, ap: 0, wave: true, text: 'Der König ruft seine Leibwache aus den Kellern.' }]
        }
    }, {
        hp: 190, armor: 0.1, resist: 0.3, force: 0.9, spread: 1.9, reach: 30,
        abilities: [{ kind: 'reparatur', name: 'Feldreparatur', stock: 1, ap: 2, amount: 30 }]
    }),
    boss({
        id: 'eiskoloss', name: 'Der Eiskoloss', title: 'Schläft im Packeis', level: 'elite', style: 'offensiv',
        paint: 'schnee', camo: 'splitter', emblem: 'baer', shells: { stoss: 4, gelaende: 2, spreng: 2 },
        note: 'Ein Eisbrecher auf Ketten, überzogen mit einer meterdicken Kruste.',
        weakness: 'Brand oder Energie schmilzt die Kruste. Danach zählt zwei Runden lang jeder Treffer voll.',
        boss: {
            rules: [{ kind: 'kruste', shells: ['brand', 'energie', 'flammenwerfer'], factor: 0.45, turns: 2,
                text: 'Die Eiskruste hält 55 % ab, bis Brand oder Energie sie für zwei Runden schmilzt.' }],
            phases: [{ at: 0.4, ap: 1, wave: false, text: 'Der Koloss bricht sich frei.' }]
        }
    }, { hp: 205, armor: 0.1, resist: 0.4, force: 0.95, spread: 2, reach: 42, size: 1.4 }),
    boss({
        id: 'korvin', name: 'Marschall Korvin', title: 'Der Eisenwall', level: 'elite', style: 'offensiv',
        paint: 'krone', emblem: 'adler', shells: { lanze: 3, bohr: 3, spreng: 4, emp: 2, energie: 2 }, traits: ['sparsam'],
        note: 'Der letzte Abschnitt des Walls, auf Ketten gestellt. Er kämpft in drei Abschnitten und ruft zweimal die Garde.',
        weakness: 'EMP und Lanzen brechen das Schildfeld für zwei Runden, und Volltreffer von oben umgehen den Bug.',
        boss: {
            rules: [
                { kind: 'kruste', shells: ['emp', 'lanze'], factor: 0.6, turns: 2, text: 'Das Schildfeld hält 40 % ab, bis ein EMP- oder Lanzengeschoss es für zwei Runden löscht.' },
                { kind: 'front', factor: 0.6, steep: 45, text: 'Volltreffer flacher als 45 Grad verlieren 40 % ihrer Wirkung.' }
            ],
            phases: [
                { at: 0.66, ap: 0, wave: true, text: 'Korvin ruft die Garde.' },
                { at: 0.33, ap: 1, wave: true, text: 'Korvin setzt alles auf den letzten Abschnitt.' }
            ]
        }
    }, {
        hp: 265, armor: 0.1, resist: 0.35, force: 0.95, blast: 1.05, spread: 1.9, preview: 0.4, reach: 46, size: 1.4,
        abilities: [{ kind: 'schild', name: 'Schutzschild', stock: 1, ap: 1, amount: 0.5 },
            { kind: 'reparatur', name: 'Feldreparatur', stock: 1, ap: 2, amount: 35 }]
    })
]);

export function foeById(id) {
    for (const entry of FOES) if (entry.id === id) return entry;
    for (const entry of BOSSES) if (entry.id === id) return entry;
    return null;
}

export function isBoss(id) {
    return BOSSES.some(entry => entry.id === id);
}

export function loadoutOf(entry) {
    const vehicle = vehicleById(entry.vehicle);
    return Object.assign({ neben: '' }, vehicle.start, entry.fit, { schutz: entry.fit.schutz.slice(), modul: entry.fit.modul.slice() });
}

// Store and tank are missing: they change nothing about an opponent's combat rating.
const REFIT_SLOTS = ['motor', 'ziel', 'panzerung', 'fahrwerk', 'kanone', 'ketten'];
const refitted = {};

function energyLeft(vehicle, loadout) {
    const stats = statsOf(vehicle, loadout, null, null);
    return stats.supply - stats.energy;
}

export function refit(vehicle, loadout, steps, shells) {
    const key = JSON.stringify([vehicle.id, loadout, steps, shells]);
    if (refitted[key] === undefined) refitted[key] = refitNow(vehicle, loadout, steps, shells);
    return refitted[key];
}

function refitNow(vehicle, loadout, steps, shells) {
    const best = Object.assign({}, loadout, { schutz: loadout.schutz.slice(), modul: loadout.modul.slice() });
    let rating = ratingOf(statsOf(vehicle, best, null, shells));
    let left = steps, idle = 0;
    for (let n = 0; left > 0 && idle < REFIT_SLOTS.length; n += 1) {
        const slot = REFIT_SLOTS[n % REFIT_SLOTS.length];
        const now = componentById(best[slot]), spare = energyLeft(vehicle, best);
        let id = '';
        for (const part of partsFor(slot)) {
            if (part === now || part.grade < now.grade || part.grade > 2 + steps / 2 || part.rarity === 'einzigartig') continue;
            if (part.classes !== null && !part.classes.includes(vehicle.klass)) continue;
            const supply = (part.effects.supply || 0) - (now.effects.supply || 0);
            if (spare + supply - part.energy + now.energy < 0) continue;
            best[slot] = part.id;
            const stats = statsOf(vehicle, best, null, shells), value = ratingOf(stats);
            if (value > rating && fitsShells(stats, shells).length === 0 && fits(vehicle, best, null).length === 0) {
                rating = value;
                id = part.id;
            }
        }
        best[slot] = id === '' ? now.id : id;
        idle = id === '' ? idle + 1 : 0;
        if (id !== '') left -= 1;
    }
    return deepFreeze(best);
}

// ---------------------------------------------------------------------------
// Buildings
// ---------------------------------------------------------------------------

//                    hit points, increase per level, armour, resistance
const BUILD_BASE = Object.freeze({
    basis: [150, 12, 0.05, 0.5],
    bunker: [80, 7, 0.22, 0.6],
    depot: [55, 6, 0, 0.05],
    funkmast: [34, 4, 0, 0.3],
    generator: [48, 6, 0.05, 0.2],
    geschuetzturm: [58, 6, 0.1, 0.4]
});

export function buildStats(kind, tier) {
    const base = BUILD_BASE[kind];
    const gun = kind === 'geschuetzturm';
    return {
        hp: base[0] + base[1] * (tier - 1), armor: base[2], resist: base[3],
        force: gun ? 0.6 + 0.03 * tier : 1, blast: 1, spread: gun ? Math.max(1.6, 3.5 - 0.175 * tier) : 1, preview: 0.22,
        reach: 0, fuel: 0, climb: 0, ap: gun ? 2 : 0, cargo: 0, load: 1, power: 1, ratio: 1, energy: 0, supply: 0,
        recoil: 0, stability: 40, size: 1, calibres: ['leicht'], weapon: null, abilities: []
    };
}
