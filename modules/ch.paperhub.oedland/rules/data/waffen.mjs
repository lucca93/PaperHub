// All weapons. Values apply to level 1 and common quality, ../gegenstand.mjs scales them up.
// Everything is invented and follows only the game rules.

// Weapon classes. slots: module slots in display order. hand: where it is carried.
export const CLASSES = [
    { id: "pistole", name: "Pistole", many: "Pistolen", slots: ["optik", "lauf", "griff", "magazin", "gehaeuse", "spezial"], hand: ["prim", "sek"], skill: "fernkampf" },
    { id: "gewehr", name: "Gewehr", many: "Gewehre", slots: ["optik", "lauf", "griff", "magazin", "schaft", "gehaeuse", "spezial"], hand: ["prim", "sek"], skill: "fernkampf" },
    { id: "flinte", name: "Schrotflinte", many: "Schrotflinten", slots: ["optik", "lauf", "griff", "magazin", "schaft", "gehaeuse", "spezial"], hand: ["prim", "sek"], skill: "fernkampf" },
    { id: "auto", name: "Automatische Waffe", many: "Automatische Waffen", slots: ["optik", "lauf", "griff", "magazin", "schaft", "gehaeuse", "spezial"], hand: ["prim", "sek"], skill: "fernkampf" },
    { id: "energie", name: "Energiewaffe", many: "Energiewaffen", slots: ["optik", "lauf", "griff", "schaft", "gehaeuse", "energie", "spezial"], hand: ["prim", "sek"], skill: "technik" },
    { id: "nah", name: "Nahkampfwaffe", many: "Nahkampfwaffen", slots: ["griff", "gehaeuse", "spezial"], hand: ["nah"], skill: "nahkampf" },
    { id: "improv", name: "Improvisierte Waffe", many: "Improvisierte Waffen", slots: ["optik", "griff", "magazin", "gehaeuse", "spezial"], hand: ["prim", "sek"], skill: "technik" },
    { id: "exper", name: "Experimentelle Waffe", many: "Experimentelle Waffen", slots: ["optik", "griff", "gehaeuse", "energie", "spezial"], hand: ["prim", "sek"], skill: "technik" }
]

// Damage types
export const DAMAGE = [
    { id: "wucht", name: "Wucht" }, { id: "energie", name: "Energie" }, { id: "feuer", name: "Feuer" }, { id: "gift", name: "Gift" }
]

// Ammunition. n: amount per pack at the trader
export const AMMO = [
    { id: "kurz", name: "Kurzpatronen", n: 20, value: 1 }, { id: "lang", name: "Langpatronen", n: 12, value: 2 }, { id: "schrot", name: "Schrotpatronen", n: 10, value: 2 },
    { id: "zelle", name: "Energiezellen", n: 10, value: 3 }, { id: "bolzen", name: "Bolzen", n: 16, value: 1 }
]

// from: found from this region level · dmg: average damage per hit · spread: ± share · shots: hit rolls per attack · use: ammunition per attack
// ap: action points · acc: accuracy % · crit % · critd: bonus to critical damage % · range: tiles · best: ideal distance up to tile
// mag: magazine · reload: AP to reload · kg · dur: durability · trait: special property (TRAITS)
const W = (id, name, cls, from, dtype, ammo, dmg, spread, shots, use, ap, acc, crit, critd, range, best, mag, reload, kg, dur, trait, text) =>
    ({ id, name, cls, from, dtype, ammo, dmg, spread, shots, use, ap, acc, crit, critd, range, best, mag, reload, kg, dur, trait: trait || null, text })

export const WEAPONS = [
    // Pistols
    W("p_kurz", "Kurzgriff", "pistole", 1, "wucht", "kurz", 13.5, 0.2, 1, 1, 3, 78, 8, 50, 5, 3, 8, 2, 1.1, 90, null, "Schlicht, zuverlässig, in jeder Werkstatt zu flicken."),
    W("p_wespe", "Wespe", "pistole", 3, "wucht", "kurz", 9.6, 0.2, 1, 1, 2, 74, 9, 50, 4, 2, 10, 2, 0.8, 80, "flink", "Leicht genug für den Ärmel. Sticht oft statt tief."),
    W("p_doppel", "Doppelzunge", "pistole", 6, "wucht", "kurz", 11.5, 0.25, 2, 2, 4, 70, 8, 50, 4, 2, 12, 2, 1.5, 80, null, "Zwei Läufe, ein Abzug, doppelte Meinung."),
    W("p_grenzer", "Grenzer", "pistole", 8, "wucht", "kurz", 16.5, 0.18, 1, 1, 4, 82, 16, 75, 6, 4, 6, 3, 1.6, 110, null, "Trommelrevolver der alten Grenzposten. Sechs ehrliche Antworten."),
    W("p_hammer", "Hammerkopf", "pistole", 14, "wucht", "lang", 26.5, 0.22, 1, 1, 5, 72, 12, 60, 5, 3, 5, 3, 2.1, 100, "stoss", "Der Rückstoss stellt die Frage, wer hier wen hält."),
    // Rifles
    W("g_foerster", "Förster", "gewehr", 1, "wucht", "lang", 21, 0.15, 1, 1, 5, 84, 12, 60, 8, 6, 4, 3, 3.8, 100, null, "Repetierbüchse mit Nussholzschaft. Riecht nach Harz und Regen."),
    W("g_steppe", "Steppenläufer", "gewehr", 5, "wucht", "lang", 17.5, 0.18, 1, 1, 4, 79, 11, 55, 7, 5, 8, 3, 3.2, 95, null, "Unterhebler für Leute, die beim Gehen schiessen."),
    W("g_wacht", "Wachtmeister", "gewehr", 10, "wucht", "lang", 16.5, 0.15, 1, 1, 4, 83, 10, 50, 7, 5, 10, 3, 4.2, 120, null, "Dienstgewehr der Grauen Wacht, nummeriert und gezählt."),
    W("g_langohr", "Langohr", "gewehr", 13, "wucht", "lang", 18, 0.12, 1, 1, 5, 88, 15, 70, 9, 8, 5, 3, 4.4, 95, null, "Hört nichts, trifft alles."),
    W("g_nadel", "Nadelstich", "gewehr", 20, "wucht", "lang", 25, 0.1, 1, 1, 7, 92, 20, 90, 9, 9, 3, 4, 5.6, 85, "geduld", "Für Menschen mit viel Zeit und einem einzigen Wunsch."),
    // Shotguns
    W("f_scheune", "Scheunentor", "flinte", 2, "wucht", "schrot", 29, 0.35, 1, 1, 5, 80, 6, 40, 3, 1, 2, 2, 3.4, 95, null, "Zwei Rohre. Danach ist die Diskussion vorbei oder du lädst nach."),
    W("f_pump", "Pumpwerk", "flinte", 7, "wucht", "schrot", 26.5, 0.3, 1, 1, 5, 78, 7, 40, 4, 2, 5, 3, 3.6, 105, null, "Das Geräusch allein hat schon Streit geschlichtet."),
    W("f_besen", "Kehrbesen", "flinte", 12, "wucht", "schrot", 22.5, 0.3, 1, 1, 5, 82, 5, 40, 3, 2, 6, 3, 4.1, 95, "faecher", "Kehrt drei Felder breit."),
    W("f_stoss", "Stossgebet", "flinte", 18, "wucht", "schrot", 34, 0.3, 1, 2, 6, 80, 8, 45, 3, 2, 8, 3, 4.8, 90, "stoss", "Wer es hört, tritt einen Schritt zurück. Unfreiwillig."),
    // Automatic weapons
    W("a_stotter", "Stotterer", "auto", 4, "wucht", "kurz", 10, 0.25, 3, 3, 5, 67, 5, 40, 5, 3, 18, 3, 2.9, 75, null, "Billig gestanzt. Sagt alles dreimal."),
    W("a_naeh", "Nähmaschine", "auto", 9, "wucht", "kurz", 9.2, 0.2, 3, 3, 5, 72, 6, 40, 5, 3, 24, 3, 3.1, 95, null, "Setzt saubere Stiche."),
    W("a_kolonne", "Kolonne", "auto", 15, "wucht", "lang", 10, 0.2, 3, 3, 6, 76, 8, 45, 7, 5, 24, 3, 4.3, 110, null, "Sturmgewehr der letzten Armee. Marschiert im Takt."),
    W("a_horn", "Hornisse", "auto", 19, "wucht", "kurz", 7.5, 0.25, 4, 4, 5, 69, 8, 40, 4, 2, 32, 3, 2.6, 85, "flink", "Klein, wütend, nie allein."),
    W("a_mahl", "Mahlwerk", "auto", 24, "wucht", "lang", 11, 0.2, 5, 5, 8, 70, 6, 40, 7, 4, 50, 5, 8.2, 130, "schwer", "Drei Leute trugen es. Du bist einer."),
    // Energy weapons
    W("e_glimmer", "Glimmer", "energie", 8, "energie", "zelle", 12.5, 0.12, 1, 1, 3, 80, 7, 50, 5, 4, 8, 3, 1.4, 70, "durch", "Handlampe, die jemand zu Ende gedacht hat."),
    W("e_bogen", "Lichtbogen", "energie", 14, "energie", "zelle", 22, 0.2, 1, 2, 5, 84, 5, 40, 4, 3, 10, 3, 3.9, 75, "kette", "Springt weiter, wenn es ihm gefällt."),
    W("e_brenn", "Brennglas", "energie", 18, "feuer", "zelle", 18.5, 0.15, 1, 1, 5, 82, 8, 50, 6, 5, 6, 3, 4.0, 70, "brand", "Bündelt, was von der Sonne übrig ist."),
    W("e_kalt", "Kaltlicht", "energie", 21, "energie", "zelle", 16.5, 0.12, 1, 1, 4, 83, 7, 50, 6, 4, 8, 3, 3.6, 75, "frost", "Leuchtet nicht. Es nimmt nur Wärme weg."),
    W("e_sonne", "Sonnenstab", "energie", 27, "energie", "zelle", 31.5, 0.15, 1, 3, 7, 86, 12, 70, 8, 7, 9, 4, 6.8, 80, "durch", "Ein Pylon in Kleinformat. Die Beschriftung rät ab."),
    // Melee weapons
    W("n_messer", "Feldmesser", "nah", 1, "wucht", null, 7.4, 0.2, 1, 0, 2, 90, 14, 70, 1, 1, 0, 0, 0.6, 100, null, "Schneidet Brot, Seil und Verhandlungen."),
    W("n_brech", "Brecheisen", "nah", 1, "wucht", null, 13, 0.25, 1, 0, 3, 86, 7, 50, 1, 1, 0, 0, 2.4, 150, "ruest", "Öffnet Türen. Und Argumente."),
    W("n_machete", "Buschmachete", "nah", 6, "wucht", null, 11, 0.2, 1, 0, 3, 86, 12, 55, 1, 1, 0, 0, 1.4, 110, "blut", "Für Dickicht aller Art."),
    W("n_speer", "Leitungsspeer", "nah", 9, "wucht", null, 16.5, 0.18, 1, 0, 4, 85, 11, 55, 2, 2, 0, 0, 2.6, 105, null, "Ein Rohr, eine Spitze, zwei Felder Abstand."),
    W("n_vorschlag", "Vorschlag", "nah", 13, "wucht", null, 23.5, 0.3, 1, 0, 5, 78, 9, 60, 1, 1, 0, 0, 5.8, 140, "betaeub", "Zehn Pfund Überzeugung an einem Eschenstiel."),
    W("n_strom", "Stromstab", "nah", 17, "energie", null, 11.5, 0.15, 1, 0, 3, 86, 8, 50, 1, 1, 0, 0, 1.9, 80, "schock", "Viehtreiber aus dem Schlachthof, neu verdrahtet."),
    // Improvised weapons
    W("i_nagel", "Nagelwerfer", "improv", 1, "wucht", "bolzen", 13.5, 0.3, 1, 1, 3, 70, 9, 50, 4, 2, 10, 2, 2.2, 60, "blut", "Baustelle, letzter Arbeitstag."),
    W("i_rohr", "Rohrbüchse", "improv", 2, "wucht", "schrot", 43, 0.45, 1, 1, 6, 72, 6, 40, 3, 1, 1, 2, 2.8, 45, null, "Man hält sie weit weg vom Gesicht."),
    W("i_bolzen", "Bolzenschleuder", "improv", 5, "wucht", "bolzen", 19, 0.18, 1, 1, 5, 83, 16, 75, 6, 5, 1, 1, 2.9, 80, "leise", "Blattfeder, Drahtseil, Geduld. Niemand hört sie."),
    W("i_flasche", "Flaschenwerfer", "improv", 9, "feuer", "bolzen", 23, 0.25, 1, 2, 5, 76, 4, 40, 5, 4, 4, 3, 3.5, 55, "lache", "Pfandflaschen finden hier ihre Bestimmung."),
    W("i_saege", "Schrottsäge", "improv", 12, "wucht", "bolzen", 20.5, 0.35, 1, 1, 5, 80, 10, 50, 1, 1, 12, 3, 5.2, 60, "blut", "Laut, schwer, unhöflich. Sehr nahe zu verwenden."),
    // Experimental weapons
    W("x_reson", "Resonator", "exper", 22, "energie", "zelle", 18.5, 0.15, 1, 2, 5, 100, 0, 0, 5, 5, 8, 3, 4.6, 60, "ton", "Der Lange Ton, in ein Gehäuse gesperrt. Mauern sind ihm egal."),
    W("x_faden", "Fadenwerfer", "exper", 20, "gift", "zelle", 19.5, 0.15, 1, 1, 4, 84, 6, 40, 5, 4, 8, 3, 3.2, 60, "fessel", "Spinnt. Im wörtlichen Sinn."),
    W("x_faust", "Schwerefaust", "exper", 25, "wucht", "zelle", 28, 0.2, 1, 2, 5, 85, 8, 50, 4, 3, 8, 3, 5.0, 65, "sog", "Zieht heran, was weglaufen wollte."),
    W("x_chor", "Splitterchor", "exper", 28, "energie", "zelle", 10.5, 0.2, 3, 3, 6, 82, 10, 50, 6, 5, 12, 4, 4.4, 60, "sprung", "Jeder Splitter kennt den nächsten."),
    W("x_zeit", "Zeitglas", "exper", 31, "energie", "zelle", 23, 0.1, 1, 2, 5, 86, 14, 70, 6, 5, 6, 3, 3.0, 55, "zeit", "Nach einem Treffer fehlt den anderen ein Augenblick. Du hast ihn.")
]

// Special properties of weapons. Numbers are in ../balance/gegenstand.mjs under TRAIT.
export const TRAITS = {
    flink: { name: "Flink", text: "Waffenwechsel zu dieser Waffe kostet nichts." },
    stoss: { name: "Rückstoss", text: "Treffer schieben das Ziel ein Feld zurück, sofern dort Platz ist." },
    geduld: { name: "Geduld", text: "Mehr Präzision und Schaden, wenn du dich in dieser Runde nicht bewegt hast." },
    faecher: { name: "Fächer", text: "Trifft auch die beiden Felder neben dem Ziel mit halbem Schaden." },
    schwer: { name: "Schwer", text: "Bewegen kostet das erste Mal je Runde einen Aktionspunkt mehr." },
    durch: { name: "Durchdringend", text: "Ignoriert die Hälfte der Rüstung." },
    kette: { name: "Lichtbogen", text: "Springt auf einen zweiten Gegner im Umkreis von zwei Feldern über, mit halbem Schaden." },
    brand: { name: "Brand", text: "Kann das Ziel in Brand setzen." },
    frost: { name: "Frost", text: "Kann das Ziel verlangsamen." },
    ruest: { name: "Rüstungsbrecher", text: "Senkt mit jedem Treffer die Rüstung des Ziels." },
    blut: { name: "Reissend", text: "Kann eine Blutung verursachen." },
    betaeub: { name: "Betäubend", text: "Kann das Ziel eine Runde lang Aktionspunkte kosten." },
    schock: { name: "Schock", text: "Trifft Maschinen besonders hart und kann betäuben." },
    leise: { name: "Lautlos", text: "Alarmiert keine unbeteiligten Gegner. Aus dem Verborgenen kritisch." },
    lache: { name: "Brandlache", text: "Hinterlässt am Ziel eine brennende Lache." },
    ton: { name: "Der Ton", text: "Verfehlt nie und ignoriert Deckung. Trifft nie kritisch, dafür wird zusätzliche Präzision und kritische Chance teilweise zu Schaden." },
    fessel: { name: "Fesselnd", text: "Das Ziel kann sich in seiner nächsten Runde nicht bewegen." },
    sog: { name: "Sog", text: "Zieht das Ziel bis zu zwei Felder heran." },
    sprung: { name: "Chor", text: "Jeder weitere Splitter sucht sich ein anderes Ziel in der Nähe." },
    zeit: { name: "Geborgte Zeit", text: "Besiegt dieser Angriff ein Ziel, erhältst du Aktionspunkte zurück." }
}

const BY_ID = {}, CLASS_BY_ID = {}
for (const one of WEAPONS) BY_ID[one.id] = one
for (const one of CLASSES) CLASS_BY_ID[one.id] = one
const own = (table, id) => Object.prototype.hasOwnProperty.call(table, id) ? table[id] : null
export const weapon = id => own(BY_ID, id)
export const weaponClass = id => own(CLASS_BY_ID, id)
export const ammoOf = id => AMMO.find(one => one.id === id) || null
