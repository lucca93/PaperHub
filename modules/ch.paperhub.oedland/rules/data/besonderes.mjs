// Random bonus values (bonuses), legendary traits and unique items.

// Rarity. sign: shape of the symbol in the interface, so that it is recognisable without colour.
export const RARITIES = [
    { id: 0, name: "Gewöhnlich", colour: "#6F6A60", sign: "kreis", affixes: 0 },
    { id: 1, name: "Ungewöhnlich", colour: "#3F7A2A", sign: "dreieck", affixes: 1 },
    { id: 2, name: "Selten", colour: "#1F5FA3", sign: "raute", affixes: 2 },
    { id: 3, name: "Episch", colour: "#6F2F98", sign: "fuenfeck", affixes: 3 },
    { id: 4, name: "Legendär", colour: "#C4600A", sign: "stern", affixes: 4 },
    { id: 5, name: "Einzigartig", colour: "#A81C16", sign: "sonne", affixes: 3 }
]

// Bonuses. on: "w" weapon, "g" clothing and backpack, "z" accessory · range: value from … to at level 1 · grow: increase per level (share)
// Names appear after the designation: "Short-circuit of rest"
const A = (id, name, on, stat, lo, hi, grow, weight, only) => ({ id, name, on, stat, lo, hi, grow, weight, only: only || null })
export const AFFIXES = [
    A("wucht", "der Wucht", "w", "dmg", 4, 9, 0.01, 10), A("ruhe", "der Ruhe", "w", "acc", 3, 7, 0.005, 10), A("schaerfe", "der Schärfe", "w", "crit", 2, 5, 0.01, 9),
    A("grausam", "der Härte", "w", "critd", 8, 18, 0.01, 7), A("stich", "des Bohrers", "w", "pierce", 5, 12, 0.01, 7), A("weite", "der Weite", "w", "range", 1, 1, 0, 3, ["pistole", "gewehr", "flinte", "auto", "energie", "improv", "exper"]),
    A("fuelle", "der Fülle", "w", "mag", 15, 35, 0, 6, ["pistole", "gewehr", "flinte", "auto", "energie", "improv", "exper"]), A("dauer", "der Dauer", "w", "wear", -30, -15, 0, 6), A("durst", "des Durstes", "w", "lebens", 2, 4, 0.01, 4),
    A("glut", "der Glut", "w", "brand", 6, 14, 0.01, 5), A("dorn", "des Dorns", "w", "blut", 6, 14, 0.01, 5), A("natter", "der Natter", "w", "giftc", 6, 14, 0.01, 5), A("blitz", "des Blitzes", "w", "schockc", 5, 11, 0.01, 4),
    A("sparsam", "des Sparers", "w", "sparen", 6, 14, 0, 5, ["pistole", "gewehr", "flinte", "auto", "energie", "improv", "exper"]), A("jagd", "der Jagd", "w", "dmg_tier", 8, 18, 0.01, 5), A("schrott", "des Verschrotters", "w", "dmg_masch", 8, 18, 0.01, 5), A("fehde", "der Fehde", "w", "dmg_mensch", 8, 18, 0.01, 5),
    A("schutz", "des Schutzes", "g", "armorp", 5, 12, 0.005, 10), A("leben", "des Lebens", "g", "hp", 4, 9, 0.12, 10), A("last", "des Trägers", "g", "trag", 2, 5, 0.01, 7), A("schatten", "des Schattens", "g", "schleich", 2, 5, 0.01, 5),
    A("wind", "des Windes", "g", "ausw", 1, 3, 0.01, 7), A("asbest", "des Ofens", "g", "res_feuer", 4, 10, 0.005, 5), A("kroete", "der Kröte", "g", "res_gift", 4, 10, 0.005, 5), A("blei", "des Bleis", "g", "res_strahl", 4, 10, 0.005, 6), A("gummi", "des Gummis", "g", "res_energie", 4, 10, 0.005, 5),
    A("heiler", "der Genesung", "g", "heil", 4, 9, 0.005, 5), A("griff", "des Griffs", "g", "reloadc", 4, 9, 0, 4), A("sammler", "des Sammlers", "g", "fund", 3, 7, 0.005, 5), A("lehrer", "des Lehrers", "g", "xp", 2, 5, 0, 4),
    A("auge", "des Auges", "z", "acc", 2, 4, 0.005, 8), A("zahn", "des Zahns", "z", "crit", 2, 4, 0.01, 8), A("herz", "des Herzens", "z", "hp", 5, 10, 0.12, 8), A("glueck", "des Glücks", "z", "fund", 4, 9, 0.005, 8), A("faust", "der Faust", "z", "dmg", 2, 5, 0.005, 7), A("handel", "des Feilschens", "z", "handel", 1, 3, 0, 5)
]

// Legendary traits: every legendary item has exactly one. Numbers in ../balance/gegenstand.mjs LEGEND.
export const LEGENDS = [
    { id: "nachhall", on: "w", name: "Nachhall", text: "Kritische Treffer treffen einen zweiten Gegner im Umkreis von zwei Feldern." },
    { id: "ernte", on: "w", name: "Ernte", text: "Ein besiegter Gegner lädt das Magazin zur Hälfte nach." },
    { id: "letzte", on: "w", name: "Letzte Kugel", text: "Der letzte Schuss im Magazin richtet deutlich mehr Schaden an." },
    { id: "erste", on: "w", name: "Erstes Wort", text: "Der erste Treffer auf einen unverletzten Gegner ist immer kritisch." },
    { id: "henker", on: "w", name: "Schlussstrich", text: "Gegner mit wenig Lebenspunkten nehmen deutlich mehr Schaden." },
    { id: "wut", on: "w", name: "Offene Rechnung", text: "Je weniger Lebenspunkte du hast, desto mehr Schaden richtest du an." },
    { id: "feder", on: "w", name: "Leichte Hand", text: "Nach einem kritischen Treffer erhältst du einen Aktionspunkt, höchstens zweimal je Runde." },
    { id: "kettenglied", on: "w", name: "Kettenglied", text: "Jeder besiegte Gegner erhöht deinen Schaden bis zum Ende des Kampfs." },
    { id: "zweithaut", on: "g", name: "Zweite Haut", text: "Der erste Treffer jedes Kampfs richtet nur ein Viertel des Schadens an." },
    { id: "standfest", on: "g", name: "Standfest", text: "Wer sich in seiner Runde nicht bewegt, erhält mehr Rüstung." },
    { id: "phoenix", on: "g", name: "Noch nicht", text: "Einmal je Expedition überlebst du einen tödlichen Treffer mit einem Viertel der Lebenspunkte." },
    { id: "echo", on: "g", name: "Widerhall", text: "Ein Teil des erlittenen Nahkampfschadens trifft den Angreifer." },
    { id: "wanderer", on: "g", name: "Wandersegen", text: "Jeder Weg auf einer Expedition heilt dich etwas." },
    { id: "goldzahn", on: "z", name: "Goldzahn", text: "Besiegte Menschen hinterlassen mehr Marken." },
    { id: "ruhepuls", on: "z", name: "Ruhepuls", text: "Übrige Aktionspunkte am Rundenende werden zu Ausweichen." },
    { id: "zweitschlag", on: "z", name: "Zweitschlag", text: "Fähigkeiten sind eine Runde früher wieder bereit." }
]

// Unique items. base: base form · fx: trait (numbers in ../balance/gegenstand.mjs UNIQUE) · source: where it can be found
// stats are added to the rolled bonuses. story appears in the single view. gift: only available as a faction reward, never as a find.
export const UNIQUES = [
    { id: "u_mira", kind: "w", base: "p_grenzer", name: "Miras Versprechen", from: 4, stats: { crit: 8, acc: 5 }, fx: "sechste", fxText: "Jeder sechste Schuss trifft immer und kritisch.", source: "Rosthain, Alter Zahn", story: "Mira hielt den Grenzposten elf Jahre lang allein. In den Griff ritzte sie eine Kerbe für jeden Winter, in dem niemand kam. Der letzte Schnitt ist frisch." },
    { id: "u_heimweh", kind: "w", base: "g_foerster", name: "Heimweh", from: 7, stats: { dmg: 10, wear: -40 }, fx: "heimweh", fxText: "Mehr Schaden, je weiter der Weg der Expedition schon ist.", source: "Krähenwald, Borkenkönig", story: "Der letzte Förster des Krähenwalds schrieb jeden Abend die Namen der Bäume auf. Als das Papier ausging, nahm er den Schaft." },
    { id: "u_fahrplan", kind: "w", base: "f_pump", name: "Letzter Aufruf", from: 9, stats: { dmg: 12, near: 10 }, fx: "schaffner", fxText: "Der erste Angriff jeder Runde stösst das Ziel zwei Felder zurück.", source: "Güterbahnhof Sieben, Der Schaffner", story: "«Bitte zurücktreten», steht auf dem Lauf, in der Schrift der alten Bahn. Der Schaffner meinte es immer höflich." },
    { id: "u_salz", kind: "w", base: "n_speer", name: "Tränensalz", from: 12, stats: { blut: 20, crit: 5 }, fx: "salz", fxText: "Richtet gegen blutende Ziele die Hälfte mehr Schaden an.", source: "Salzpfannen, Die Salzwitwe", story: "Aus dem Stachel der Witwe geschnitzt. In der Wunde wächst Salz, und das Salz erinnert sich." },
    { id: "u_schmelz", kind: "w", base: "n_vorschlag", name: "Feierabend", from: 15, stats: { dmg: 14, brand: 25 }, fx: "feierabend", fxText: "Schläge gegen betäubte Ziele sind immer kritisch, auch noch in der Runde danach.", source: "Hüttenwerk Eisenmund, Schmelzmeister", story: "Der Hammer hing sechzig Jahre lang neben der Stechuhr. Jemand hat ihn jede Nacht um sechs abgenommen und wieder hingehängt." },
    { id: "u_kantor", kind: "w", base: "x_reson", name: "Kantors Atem", from: 18, stats: { dmg: 15, sparen: 20 }, fx: "choral", fxText: "Jeder Treffer im selben Kampf macht den nächsten stärker.", source: "Halmen, Kantor Vael", story: "Vael sang gegen den Ton an, bis er nicht mehr wusste, welche Stimme die eigene war. Das Gerät weiss es auch nicht." },
    { id: "u_rhun", kind: "w", base: "g_wacht", name: "Rhuns Befehl", from: 21, stats: { acc: 8, pierce: 15 }, fx: "befehl", fxText: "Feuerbereitschaft schiesst zweimal. Braucht das gleichnamige Talent.", source: "Fort Dornwall, Kommandantin Rhun", story: "Die Kommandantin gab in dreissig Jahren einen einzigen falschen Befehl. Sie hat ihn auf die Kolbenplatte gravieren lassen." },
    { id: "u_glas", kind: "w", base: "e_brenn", name: "Mittagslicht", from: 24, stats: { dmg: 14, brand: 20 }, fx: "mittag", fxText: "Brennende Gegner stecken Gegner auf den Nachbarfeldern an.", source: "Gläserne Felder, Glasmantel", story: "Am Tag des Tons stand die Sonne über den Feldern drei Stunden lang still. Ein Stück davon ist hier drin." },
    { id: "u_winter", kind: "w", base: "g_nadel", name: "Wintervaters Finger", from: 27, stats: { critd: 40, frostc: 60 }, fx: "winter", fxText: "Verlangsamte Ziele trifft jeder Schuss kritisch, auch noch in der Runde danach.", source: "Graupass, Der Wintervater", story: "Er zeigte damit auf Wanderer. Mehr war meistens nicht nötig." },
    { id: "u_null", kind: "w", base: "x_zeit", name: "Prüfling Null", from: 30, stats: { crit: 10, dmg: 16 }, fx: "schleife", fxText: "Einmal je Kampf beginnt nach deiner Runde sofort noch eine.", source: "Institut Morgenrot, Prüfling 0", story: "Protokoll, Zeile 1: Der Prüfling behauptet, wir hätten dieses Gespräch schon geführt. Protokoll, Zeile 1: Der Prüfling behauptet, wir hätten" },
    { id: "u_naht", kind: "g", base: "t_mantel", name: "Mantel der tausend Nähte", from: 12, stats: { ausw: 5, schleich: 8, hpp: 5 }, fx: "naht", fxText: "Nutzt sich nie ab und heilt nach jedem Kampf etwas.", source: "Seltener Fund in Verstecken", story: "Jede Siedlung hat einen Stich hinzugefügt. Der Ziegelbund einen roten, die Gilde einen doppelten, die Wacht einen geraden." },
    { id: "u_gelb", kind: "g", base: "k_maske", name: "Gesicht der Kolonne", from: 19, stats: { res_strahl: 25, res_gift: 20, hpp: 6 }, fx: "kolonne", fxText: "Auf verstrahlten Feldern richtest du mehr Schaden an.", source: "Gläserne Felder, Verstecke", story: "Innen kleben sieben Namen übereinander. Die Maske ging immer an die Person, die als Nächste hineinging." },
    { id: "u_glocke", kind: "g", base: "z_uhr", name: "Uhr, die geht", from: 22, stats: { apstart: 1, crit: 4 }, fx: "uhrwerk", fxText: "In jeder dritten Runde erhältst du zwei zusätzliche Aktionspunkte.", source: "Händlerin Oda, sehr selten", story: "Seit dem Tag des Tons stehen alle Uhren auf zehn vor vier. Diese hier geht. Sie geht rückwärts." },
    { id: "u_hausm", kind: "g", base: "r_gestell", name: "Gestell des Hausmeisters", from: 34, stats: { trag: 20, sicht: 10, fund: 10 }, fx: "schluessel", fxText: "Öffnet jedes Versteck ohne Probe.", source: "Bunker Tiefenruh, Der Hausmeister", story: "Daran hängen vierhundertelf Schlüssel. Zu jedem gehört eine Tür, hinter jeder Tür ein Bett, und in keinem schläft noch jemand." },
    { id: "u_dornwall", kind: "g", base: "t_platten", name: "Dornwalls letzte Tür", from: 26, stats: { armorp: 20, hpp: 8 }, fx: "tuer", fxText: "Der erste Angriff jedes Gegners in einem Kampf richtet nur den halben Schaden an.", source: "Fort Dornwall, Verstecke", story: "Aus dem Tor des Forts geschnitten, nachdem es gefallen war. Es soll nicht noch einmal nachgeben." },
    { id: "u_nadel", kind: "g", base: "z_kern", name: "Nadelherz", from: 36, stats: { dmg: 12, res_energie: 20, res_strahl: 20 }, fx: "nadelherz", fxText: "Jeder dritte Treffer sendet den Ton aus und trifft alle Gegner im Umkreis von zwei Feldern.", source: "Die Nadel, letzter Kampf", story: "Es schlägt. Langsam, einmal in der Stunde. Wenn du es hältst, hörst du auf zu zählen." },
    { id: "u_gilde", kind: "g", base: "r_kiepe", name: "Odas ganzer Laden", from: 14, gift: true, stats: { trag: 14, handel: 3, fund: 10 }, fx: "laden", fxText: "Nutzt sich nie ab. Der erste Griff an den Gürtel kostet in jedem Kampf keine Aktionspunkte.", source: "Letzter Auftrag der Reihe «Offene Posten»", story: "Zwei Deckel, elf Fächer, ein doppelter Boden. Im doppelten Boden liegt ein Zettel: «Falls du das hier findest, bist du gut. Leg es zurück.»" },
    { id: "u_ziegel", kind: "w", base: "n_vorschlag", name: "Grundsteinleger", from: 14, gift: true, stats: { dmg: 14, crit: 6 }, fx: "grundstein", fxText: "Der erste Treffer jeder Runde hält das Ziel an seinem Platz fest.", source: "Letzter Auftrag der Reihe «Dreizehn Steine»", story: "Mit diesem Hammer wurde in jeder Siedlung des Bunds der erste Stein gesetzt. Der Stiel ist fünfmal ersetzt worden, der Kopf zweimal. Es ist trotzdem derselbe." },
    { id: "u_lampe", kind: "w", base: "e_glimmer", name: "Ewiges Licht", from: 14, gift: true, stats: { dmg: 12, sparen: 25 }, fx: "licht", fxText: "Der erste Treffer jeder Runde blendet das Ziel.", source: "Letzter Auftrag der Reihe «Was fehlt»", story: "Die Lampe über dem Archiv ging in einundsechzig Jahren nie aus. Lucian hat sie abgenommen, ausgeblasen und dir gegeben. «Es ist hell genug», sagte er." },
    { id: "u_wacht", kind: "w", base: "a_kolonne", name: "Letzter Appell", from: 16, gift: true, stats: { acc: 8, dmg: 10 }, fx: "appell", fxText: "Mehr Schaden für jeden weiteren Gegner, der noch steht.", source: "Letzter Auftrag der Reihe «Anwesenheit»", story: "Auf dem Gehäuse sind zweiunddreissig Namen eingraviert. Hinter siebenundzwanzig steht ein Kreuz, hinter fünf ein Haken. Einer davon gehört Brack. Er fand, du solltest es tragen." }
]

const index = list => { const out = {}; for (const one of list) out[one.id] = one; return out }
const AFF = index(AFFIXES), LEG = index(LEGENDS), UNI = index(UNIQUES)
const own = (table, id) => Object.prototype.hasOwnProperty.call(table, id) ? table[id] : null
export const affix = id => own(AFF, id)
export const legend = id => own(LEG, id)
export const unique = id => own(UNI, id)
