// Clothing, backpacks, accessories, equipment sets, consumables and resources.
// Keys of the values: ../werte.mjs (STATS). All figures apply to level 1 and ordinary make.

export const GEAR_SLOTS = [
    { id: "helm", name: "Helm" }, { id: "koerper", name: "Oberkörper" }, { id: "hose", name: "Hose" }, { id: "hand", name: "Handschuhe" },
    { id: "schuh", name: "Schuhe" }, { id: "ruck", name: "Rucksack" }, { id: "zub", name: "Zubehör" }
]
// Slots on the character in order of display. Weapons: prim, sek, nah. Accessories fit into zub1 and zub2.
export const EQUIP = ["helm", "koerper", "hose", "hand", "schuh", "ruck", "prim", "sek", "nah", "zub1", "zub2"]

// armor: armour · kg · dur: durability (0 = does not wear out) · stats: fixed values · set: belongs to this set
const G = (id, name, slot, from, armor, kg, dur, stats, set, text) => ({ id, name, slot, from, armor, kg, dur, stats, set: set || null, text })

export const GEAR = [
    // helmets
    G("k_muetze", "Wollmütze", "helm", 1, 2, 0.2, 60, { res_gift: 2 }, null, "Hält warm. Mehr hat sie nie behauptet."),
    G("k_schweiss", "Schweisserhelm", "helm", 4, 7, 1.8, 110, { res_feuer: 8, acc: -1 }, null, "Ein Schlitz Welt genügt."),
    G("k_kapuze", "Läuferkapuze", "helm", 3, 4, 0.4, 80, { schleich: 4, ausw: 1 }, "laeufer", "Schatten zum Umhängen."),
    G("k_maske", "Filtermaske", "helm", 8, 5, 0.9, 85, { res_gift: 8, res_strahl: 6 }, "strahlen", "Riecht nach Gummi und nach gestern."),
    G("k_stahl", "Wachthelm", "helm", 12, 11, 2.0, 140, { hpp: 2 }, "wacht", "Die Nummer innen gehört jemand anderem."),
    G("k_brille", "Mechanikerbrille", "helm", 10, 5, 0.5, 75, { acc: 3, rep: 5 }, "mechaniker", "Vier Linsen, fünf davon gesprungen."),
    G("k_schaedel", "Keilerschädel", "helm", 16, 10, 2.4, 120, { dmg_nah: 5 }, "keiler", "Der Vorbesitzer war grösser."),
    // upper body
    G("t_jacke", "Flickenjacke", "koerper", 1, 5, 1.5, 80, {}, null, "Aus drei Jacken und einem Vorhang."),
    G("t_mantel", "Läufermantel", "koerper", 3, 8, 1.9, 95, { schleich: 5, ausw: 2 }, "laeufer", "Lang genug, um darunter zu verschwinden."),
    G("t_leder", "Lederharnisch", "koerper", 6, 12, 3.6, 120, {}, null, "Genietet, gewachst, geerbt."),
    G("t_overall", "Werkstattoverall", "koerper", 10, 11, 2.6, 110, { rep: 8, trag: 3 }, "mechaniker", "Neunzehn Taschen. In einer ist ein Bonbon."),
    G("t_anzug", "Strahlenanzug", "koerper", 9, 9, 3.8, 90, { res_strahl: 16, res_gift: 8 }, "strahlen", "Gelb, damit man dich findet."),
    G("t_platten", "Plattenweste", "koerper", 12, 18, 6.2, 150, { ausw: -1 }, "wacht", "Sechs Kilo Vorsicht."),
    G("t_keiler", "Keilerpanzer", "koerper", 16, 20, 7.0, 140, { dmg_nah: 6, hpp: 3 }, "keiler", "Rinde, Horn und schlechte Laune."),
    G("t_mesh", "Vorzeitgewebe", "koerper", 24, 17, 1.8, 120, { ausw: 3, res_energie: 8 }, null, "Leicht wie ein Hemd. Niemand kann es nähen."),
    // trousers
    G("b_cord", "Cordhose", "hose", 1, 3, 0.8, 70, {}, null, "Braun. War schon immer braun."),
    G("b_laeufer", "Läuferhose", "hose", 3, 5, 0.9, 85, { ausw: 2 }, "laeufer", "Knie aus Fahrradschlauch."),
    G("b_strahlen", "Dichthose", "hose", 9, 6, 1.6, 85, { res_strahl: 9, res_feuer: 3 }, "strahlen", "Raschelt bei jedem Schritt."),
    G("b_taschen", "Taschenhose", "hose", 10, 7, 1.3, 95, { trag: 4 }, "mechaniker", "Wer sucht, der findet Schrauben."),
    G("b_wacht", "Plattenhose", "hose", 12, 11, 3.4, 130, {}, "wacht", "Hinsetzen will geplant sein."),
    G("b_keiler", "Borkenbeine", "hose", 16, 12, 4.0, 125, { hpp: 2 }, "keiler", "Knarren wie ein alter Wald."),
    // gloves
    G("h_fingerlos", "Fingerlose", "hand", 1, 1, 0.1, 60, { acc: 1 }, null, "Die Finger waren schon weg, als ich sie fand."),
    G("h_laeufer", "Seilhandschuhe", "hand", 3, 3, 0.2, 75, { crit: 1 }, "laeufer", "Greifen, wo nichts zu greifen ist."),
    G("h_strahlen", "Gummihandschuhe", "hand", 9, 3, 0.4, 70, { res_gift: 5, res_strahl: 5 }, "strahlen", "Quietschen verrät dich höchstens beim Abwasch."),
    G("h_mech", "Magnethandschuhe", "hand", 10, 4, 0.6, 85, { rep: 6, reloadc: 8 }, "mechaniker", "Schrauben kommen von selbst."),
    G("h_wacht", "Panzerhandschuhe", "hand", 12, 7, 1.2, 120, { dmg_nah: 2 }, "wacht", "Zum Händeschütteln ungeeignet."),
    G("h_keiler", "Krallenhandschuhe", "hand", 16, 6, 1.0, 110, { dmg_nah: 6 }, "keiler", "Die Krallen sind echt."),
    // shoes
    G("s_turn", "Turnschuhe", "schuh", 1, 1, 0.4, 60, { ausw: 1 }, null, "Zwei linke, aber schnelle."),
    G("s_laeufer", "Läuferstiefel", "schuh", 3, 3, 0.7, 85, { tempo: 1 }, "laeufer", "Weiche Sohlen, weite Wege."),
    G("s_strahlen", "Bleisohlen", "schuh", 9, 5, 2.0, 95, { res_strahl: 8 }, "strahlen", "Bodenhaftung im wörtlichen Sinn."),
    G("s_mech", "Stahlkappen", "schuh", 10, 6, 1.6, 110, { trag: 3 }, "mechaniker", "Bestehen jeden Hammer."),
    G("s_wacht", "Marschstiefel", "schuh", 12, 8, 1.8, 130, { hpp: 1 }, "wacht", "Kennen nur eine Richtung."),
    G("s_keiler", "Hufstiefel", "schuh", 16, 8, 2.1, 120, { ausw: 1, dmg_nah: 3 }, "keiler", "Hinterlassen verwirrende Spuren."),
    // backpacks
    G("r_beutel", "Umhängebeutel", "ruck", 1, 0, 0.4, 0, { trag: 5 }, null, "Ein Kissenbezug mit Ehrgeiz."),
    G("r_kurier", "Kurierrucksack", "ruck", 4, 1, 1.0, 0, { trag: 9, ausw: 1 }, null, "Post kommt keine mehr. Der Rucksack schon."),
    G("r_wander", "Wanderrucksack", "ruck", 8, 1, 1.8, 0, { trag: 14 }, null, "Mit Trinkbecher am Karabiner."),
    G("r_wacht", "Tornister", "ruck", 13, 3, 2.6, 0, { trag: 18, armor: 1 }, null, "Klappt zu wie ein Befehl."),
    G("r_kiepe", "Händlerkiepe", "ruck", 17, 2, 3.4, 0, { trag: 26, ausw: -2, handel: 2 }, null, "Wer sie trägt, wird angesprochen."),
    G("r_gestell", "Tragegestell", "ruck", 22, 4, 3.0, 0, { trag: 30 }, null, "Federt. Seufzt. Hält."),
    // accessories
    G("z_kompass", "Kompass ohne Norden", "zub", 2, 0, 0.1, 0, { sicht: 4 }, null, "Zeigt zuverlässig dorthin, wo etwas liegt."),
    G("z_flach", "Flachmann", "zub", 3, 0, 0.3, 0, { heil: 8 }, null, "Leer, aber beruhigend."),
    G("z_geiger", "Knackzähler", "zub", 6, 0, 0.4, 0, { res_strahl: 10, sicht: 2 }, null, "Knackt, wenn du gehen solltest."),
    G("z_guertel", "Patronengurt", "zub", 7, 1, 0.6, 0, { reloadc: 12 }, null, "Alles griffbereit, nichts bequem."),
    G("z_kette", "Hundezahnkette", "zub", 5, 0, 0.1, 0, { crit: 3 }, null, "Zwölf Zähne, zwölf Geschichten."),
    G("z_brief", "Ungeöffneter Brief", "zub", 9, 0, 0, 0, { xp: 5 }, null, "Adressiert an dich. Datiert vor deiner Geburt."),
    G("z_uhr", "Stehende Uhr", "zub", 11, 0, 0.1, 0, { apstart: 1 }, null, "Zehn vor vier. Immer."),
    G("z_wuerfel", "Bleiwürfel", "zub", 10, 0, 0.1, 0, { fund: 8 }, null, "Fallen gern auf die richtige Seite."),
    G("z_spritze", "Notspritze", "zub", 13, 0, 0.2, 0, { heil: 6, hpp: 3 }, null, "Einmal verwendet, vierzigmal gewaschen."),
    G("z_schild", "Ärmelschild", "zub", 15, 5, 1.4, 0, { ausw: 2 }, null, "Ein Verkehrsschild. «Halt»."),
    G("z_linse", "Splitterlinse", "zub", 18, 0, 0.1, 0, { critd: 12 }, null, "Zeigt die Welt von ihrer dünnsten Stelle."),
    G("z_kern", "Handwärmer", "zub", 23, 0, 0.8, 0, { dmg_energie: 7, res_energie: 6 }, null, "Warm, seit sechzig Jahren.")
]

// equipment sets: effect from 2, 3 and 5 pieces worn. fx: see ../balance/kampf.mjs SET_FX
export const SETS = [
    { id: "laeufer", name: "Läufer", text: "Die Boten zwischen den Siedlungen. Wer sie sah, war schon überholt.", steps: [{ n: 2, stats: { ausw: 3 } }, { n: 3, stats: { schleich: 6, crit: 3 } }, { n: 5, stats: { tempo: 1 }, fx: "windlauf" }] },
    { id: "strahlen", name: "Gelbe Kolonne", text: "Sie räumten auf, als alle anderen gingen.", steps: [{ n: 2, stats: { res_strahl: 12 } }, { n: 3, stats: { res_gift: 12, hpp: 5 } }, { n: 5, stats: { res_feuer: 10 }, fx: "abkling" }] },
    { id: "mechaniker", name: "Freie Werkstatt", text: "Reparieren, was andere wegwerfen. Auch Leute.", steps: [{ n: 2, stats: { rep: 12 } }, { n: 3, stats: { reloadc: 12, trag: 6 } }, { n: 5, stats: { dmg_energie: 8 }, fx: "handgriff" }] },
    { id: "wacht", name: "Graue Wacht", text: "Ordnung ist, was übrig bleibt, wenn man nicht weicht.", steps: [{ n: 2, stats: { armorp: 8 } }, { n: 3, stats: { hpp: 6 } }, { n: 5, stats: { acc: 4 }, fx: "bollwerk" }] },
    { id: "keiler", name: "Keilerblut", text: "Der Wald hat zurückgeschlagen. Du trägst, was davon übrig ist.", steps: [{ n: 2, stats: { dmg_nah: 8 } }, { n: 3, stats: { hpp: 6, lebens: 2 } }, { n: 5, stats: { critd: 15 }, fx: "raserei" }] }
]
export const SET_FX = {
    windlauf: { name: "Windlauf", text: "Die ersten zwei Felder jeder Runde kosten keine Aktionspunkte." },
    abkling: { name: "Abklingbecken", text: "Strahlung und Gift heilen dich mit einem Teil ihres Schadens." },
    handgriff: { name: "Blinder Handgriff", text: "Einmal je Runde ist Nachladen kostenlos." },
    bollwerk: { name: "Bollwerk", text: "In Deckung erleidest du ein Viertel weniger Schaden." },
    raserei: { name: "Raserei", text: "Nach einem besiegten Gegner im Nahkampf erhältst du zwei Aktionspunkte, einmal je Runde." }
}

// consumables. from: from this area level · ap: cost in combat · stack: at most per belt pouch (0 = does not fit into the belt) · value: trade value · act: effect
const U = (id, name, from, ap, stack, value, act, text) => ({ id, name, from, ap, stack, value, act, text })
export const USES = [
    U("binde", "Verband", 1, 2, 5, 8, { heal: 0.22 }, "Stoppt Blutungen und heilt etwas."),
    U("tasche", "Arzttasche", 8, 3, 3, 26, { heal: 0.5 }, "Stoppt Blutungen und heilt kräftig."),
    U("salbe", "Moossalbe", 4, 2, 4, 14, { regen: 0.08, turns: 4 }, "Heilt über mehrere Runden."),
    U("jod", "Jodtropfen", 5, 2, 4, 14, { rad: -30, cure: "gift" }, "Senkt Strahlung, beendet Vergiftung."),
    U("wachmacher", "Wachmacher", 6, 1, 3, 22, { ap: 3 }, "Gibt sofort Aktionspunkte, einmal je Runde."),
    U("eisen", "Eisentrank", 10, 2, 3, 24, { buff: "eisen", turns: 3 }, "Mehr Rüstung für einige Runden."),
    U("adler", "Adlertropfen", 11, 2, 3, 24, { buff: "adler", turns: 3 }, "Mehr Präzision und kritische Treffer für einige Runden."),
    U("zorn", "Kesselbrand", 13, 2, 3, 24, { buff: "zorn", turns: 3 }, "Mehr Schaden, weniger Ausweichen."),
    U("rauch", "Rauchdose", 5, 2, 3, 18, { zone: "rauch", radius: 1 }, "Eine Wolke, durch die man schlecht trifft."),
    U("splitter", "Splitterdose", 4, 3, 4, 20, { blast: 1.5, dtype: "wucht", radius: 1 }, "Schaden im Umkreis von einem Feld."),
    U("brandsatz", "Brandflasche", 7, 3, 4, 22, { blast: 0.7, dtype: "feuer", radius: 1, zone: "feuer" }, "Setzt Felder in Brand."),
    U("stoerdose", "Störladung", 14, 3, 3, 30, { blast: 1.1, dtype: "energie", radius: 1, stun: "maschine" }, "Legt Maschinen lahm."),
    U("koeder", "Köder", 9, 2, 3, 16, { lure: 1 }, "Lenkt Tiere und Mutanten eine Runde lang ab."),
    U("flick", "Flickzeug", 3, 3, 3, 18, { repair: 25 }, "Stellt Haltbarkeit der gehaltenen Waffe her."),
    U("ration", "Eintopfdose", 1, 0, 0, 7, { food: 1 }, "Vorrat für unterwegs und zum Ausruhen.")
]

// resources. rare: from which area level more common · value: trade value
export const MATS = [
    { id: "schrott", name: "Schrott", value: 1, from: 1 }, { id: "stoff", name: "Stoff", value: 1.5, from: 1 }, { id: "leder", name: "Leder", value: 2, from: 1 },
    { id: "chemie", name: "Chemie", value: 3, from: 3 }, { id: "stahl", name: "Stahl", value: 3, from: 5 }, { id: "polymer", name: "Polymer", value: 4, from: 8 },
    { id: "feinteile", name: "Feinteile", value: 5, from: 6 }, { id: "elektronik", name: "Elektronik", value: 6, from: 10 }, { id: "energiekern", name: "Energiekern", many: "Energiekerne", value: 18, from: 16 },
    { id: "legierung", name: "Legierung", value: 24, from: 20 }, { id: "tonkristall", name: "Tonkristall", many: "Tonkristalle", value: 45, from: 26 }, { id: "echosplitter", name: "Echosplitter", value: 90, from: 36 }
]

const index = list => { const out = {}; for (const one of list) out[one.id] = one; return out }
const GEAR_BY = index(GEAR), USE_BY = index(USES), MAT_BY = index(MATS), SET_BY = index(SETS)
const own = (table, id) => Object.prototype.hasOwnProperty.call(table, id) ? table[id] : null
export const gear = id => own(GEAR_BY, id)
export const use = id => own(USE_BY, id)
export const mat = id => own(MAT_BY, id)
export const matWord = (id, n) => { const one = mat(id); return n !== 1 && one.many ? one.many : one.name }
export const setOf = id => own(SET_BY, id)
