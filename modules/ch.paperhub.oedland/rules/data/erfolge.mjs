// Achievements, counters and collection. Evaluated in ../erfolge.mjs, rewards per weight in ../balance/auftrag.mjs (FEAT_PAY, FEAT_GIFT).
//
// achievement: { id, group, name, text, say, weight, need }   text: condition · say: sentence shown after reaching it · weight 1 to 4: effort
// need:   { stat, at } counter · { level } · { attr } · { keystone } talent of the last row · { mastery } points · { regions } areas visited · { bosses, stage } areas whose boss fell at this level
//         { found, at } entries of the collection ("weapons" …, at 0 = all) · { rarity } best item ever found · { quality } grade of a module · { set } worn pieces of a set · { full } weapon with this many modules of grade 3 or higher
//         { worn } all eleven slots at least this rare · { rooms, stage } · { room, stage } · { projects } (0 = all) · { plans } · { money } · { rank, factions } · { rivals } both rivals at least at this rank
//         { series } completed series · { quests } completed contracts · { done, at } completed contracts of one kind · { kinds } this many of each kind · { chapter } completed chapters · { ending } · { notes } (0 = all) · { zone }
// What can be repeated without effort (swapping modules, resting, favourites, fleeing, turning back immediately) counts nowhere.

export const FEAT_GROUPS = [
    { id: "weg", name: "Unterwegs" }, { id: "wesen", name: "Du selbst" }, { id: "kampf", name: "Kampf" }, { id: "stuecke", name: "Ausrüstung" }, { id: "werk", name: "Werkstatt" },
    { id: "basis", name: "Posten 9" }, { id: "handel", name: "Handel" }, { id: "leute", name: "Leute" }, { id: "geschichte", name: "Geschichte" }, { id: "sammlung", name: "Sammlung" }, { id: "grau", name: "Grauzone" }
]

const F = (id, group, weight, name, need, text, say) => ({ id, group, weight, name, need, text, say })
export const FEATS = [
    // ---- On the way
    F("w_heim", "weg", 1, "Wieder da", { stat: "heimgekehrt", at: 1 }, "Kehre von einer Expedition zurück.", "Die Tür klemmt, der Ofen ist aus. Noch nie sah beides so gut aus."),
    F("w_25", "weg", 2, "Eingelaufene Sohlen", { stat: "heimgekehrt", at: 25 }, "Kehre von 25 Expeditionen zurück.", "Die Stiefel passen jetzt. Leider sind sie auch durch."),
    F("w_75", "weg", 3, "Das Land kennt deinen Schritt", { stat: "heimgekehrt", at: 75 }, "Kehre von 75 Expeditionen zurück.", "In Rosthain dreht sich kein Hund mehr nach dir um."),
    F("w_500", "weg", 3, "Luftlinie ist für Vögel", { stat: "etappen", at: 500 }, "Lege 500 Etappen zurück.", "Auf der Karte ist es eine Handbreit. Karten lügen aus Höflichkeit."),
    F("w_zwoelf", "weg", 2, "Zwölf Stempel", { regions: 12 }, "Betritt alle zwölf Gebiete diesseits der Grauzone.", "Du warst überall, wo man nicht hinsollte."),
    F("w_serie", "weg", 2, "Zehnmal der Heimweg", { stat: "beste_reihe", at: 10 }, "Kehre zehnmal hintereinander zurück, ohne zu scheitern.", "Ilke hat dein Bett an jemand anderen vergeben. Sie nennt es ein Kompliment."),
    F("w_zwei", "weg", 2, "Zweiter Blick", { bosses: 1, stage: 2 }, "Besiege einen Endgegner auf Gefahrenstufe II.", "Beim ersten Mal war es Glück. Beim zweiten Mal war es Mittwoch."),
    F("w_drei", "weg", 3, "Dritter Gang", { bosses: 1, stage: 3 }, "Besiege einen Endgegner auf Gefahrenstufe III.", "Weiter oben hört die Skala auf. Sie hört, wie du kommst."),
    F("w_alle", "weg", 4, "Nichts mehr zu fürchten", { bosses: 12, stage: 3 }, "Besiege alle zwölf Endgegner diesseits der Grauzone auf Gefahrenstufe III.", "Du gehst abends spazieren. Die anderen bleiben drinnen, deinetwegen."),

    // ---- Yourself
    F("c_10", "wesen", 1, "Kein blutiger Anfang mehr", { level: 10 }, "Erreiche Stufe 10.", "Man fragt dich nach dem Weg. Du weisst ihn."),
    F("c_25", "wesen", 2, "Halb Mensch, halb Gerücht", { level: 25 }, "Erreiche Stufe 25.", "In der Geschichte, die sie über dich erzählen, bist du grösser."),
    F("c_40", "wesen", 4, "Ausgelernt", { level: 40 }, "Erreiche Stufe 40.", "Es gibt nichts mehr, was man dir beibringen könnte. Es gibt nur noch Übung."),
    F("c_stein", "wesen", 3, "Eine Sache richtig", { keystone: 1 }, "Lerne ein Talent der letzten Reihe.", "Andere können vieles. Du kannst das."),
    F("c_attr", "wesen", 2, "Einseitig begabt", { attr: 12 }, "Bring ein Attribut auf 12.", "Der Rest von dir gibt sich Mühe, mitzukommen."),
    F("c_meister", "wesen", 3, "Danach ging es weiter", { mastery: 10 }, "Verdiene zehn Punkte Meisterschaft.", "Zehn kleine Verbesserungen, die ausser dir niemand bemerkt. Und deine Gegner, kurz."),

    // ---- Combat
    F("k_100", "kampf", 1, "Hundert Meinungsverschiedenheiten", { stat: "besiegt", at: 100 }, "Besiege 100 Gegner.", "Neunundneunzig davon hätten auch vorbeigehen können."),
    F("k_1000", "kampf", 3, "Vierstellig", { stat: "besiegt", at: 1000 }, "Besiege 1’000 Gegner.", "Nele hat mitgezählt. Du hattest sie gebeten, damit aufzuhören."),
    F("k_tier", "kampf", 2, "Schonzeit vorbei", { stat: "besiegt_tier", at: 150 }, "Besiege 150 Tiere und Mutanten.", "Der Wald macht dir Platz. Er macht es widerwillig."),
    F("k_mensch", "kampf", 2, "Argumente ausgetauscht", { stat: "besiegt_mensch", at: 150 }, "Besiege 150 menschliche Gegner.", "Die Rostbande hat jetzt offene Stellen."),
    F("k_masch", "kampf", 2, "Ausser Betrieb", { stat: "besiegt_maschine", at: 150 }, "Besiege 150 Maschinen.", "Sie hatten sechzig Jahre lang keinen Feierabend. Gern geschehen."),
    F("k_asche", "kampf", 2, "Chorprobe beendet", { stat: "besiegt_asche", at: 100 }, "Besiege 100 Gegner aus den Reihen der Aschekinder.", "Man summt in deiner Nähe nicht mehr."),
    F("k_nah", "kampf", 2, "Auf Armlänge", { stat: "nahkampf", at: 100 }, "Besiege 100 Gegner mit einer Nahkampfwaffe.", "Du weisst jetzt, was sie zu Mittag hatten."),
    F("k_elite", "kampf", 2, "Besondere Kundschaft", { stat: "elite", at: 25 }, "Besiege 25 Elitegegner.", "Sie waren gepanzert, rasend oder beides. Jetzt sind sie Schrott, Leder oder beides."),
    F("k_heil", "kampf", 2, "Kein Kratzer", { stat: "unberuehrt", at: 5 }, "Gewinne fünf Kämpfe gegen mindestens drei Gegner, ohne getroffen zu werden.", "Ilke hat dich trotzdem untersucht. Aus Prinzip."),
    F("k_knapp", "kampf", 2, "Eine Handbreit", { stat: "knapp", at: 1 }, "Gewinne einen Kampf mit höchstens einem Zehntel deiner Lebenspunkte.", "Du hast danach eine Weile auf dem Boden gesessen und den Himmel gelobt."),
    F("k_leer", "kampf", 3, "Mit leeren Taschen", { stat: "boss_ohne", at: 3 }, "Besiege drei Endgegner, ohne im Kampf ein Mittel zu verwenden.", "Der Gürtel blieb zu. Er drückte nur ein wenig."),
    F("k_rasch", "kampf", 3, "Kurzer Prozess", { stat: "boss_rasch", at: 1 }, "Besiege einen Endgegner in höchstens vier Runden.", "Er hatte noch eine Rede vorbereitet."),
    F("k_zwoelf", "kampf", 3, "Zwölf leere Throne", { bosses: 12, stage: 1 }, "Besiege die Endgegner aller zwölf Gebiete diesseits der Grauzone.", "Überall ist jetzt eine Stelle frei, um die sich niemand bewirbt."),

    // ---- Equipment
    F("a_selten", "stuecke", 1, "Glück im Schutt", { rarity: 2 }, "Finde ein seltenes Stück.", "Du hast es dreimal ausgepackt, bevor du zu Hause warst."),
    F("a_episch", "stuecke", 2, "Zu schade zum Benutzen", { rarity: 3 }, "Finde ein episches Stück.", "Du benutzt es natürlich trotzdem."),
    F("a_legende", "stuecke", 3, "Davon wird man reden", { rarity: 4 }, "Finde ein legendäres Stück.", "Moos hat es gesehen und eine Minute lang keinen Preis genannt."),
    F("a_einzig", "stuecke", 3, "Gibt es nur einmal", { found: "uniques", at: 1 }, "Finde einen einzigartigen Gegenstand.", "Jemand hat ihm einen Namen gegeben. Er hört darauf."),
    F("a_sechs", "stuecke", 4, "Die mit den Namen", { found: "uniques", at: 6 }, "Finde sechs einzigartige Gegenstände.", "In deinem Lager stehen sechs Geschichten, und jede glaubt, sie sei die wichtigste."),
    F("a_set", "stuecke", 3, "Aus einem Guss", { set: 5 }, "Trage fünf Teile desselben Sets.", "Zum ersten Mal seit einundsechzig Jahren passt bei jemandem die Hose zur Jacke."),
    F("a_voll", "stuecke", 2, "Ausgebaut", { full: 5 }, "Bau an eine Waffe fünf Module von mindestens Güte 3.", "Die ursprüngliche Waffe ist irgendwo da drin."),
    F("a_guete", "stuecke", 3, "Auf den Zehntel genau", { quality: 5 }, "Besitze ein Modul der besten Güte.", "Es rastet ein mit einem Geräusch, für das es kein Wort gibt. Fenna hat eines vorgeschlagen."),
    F("a_garderobe", "stuecke", 3, "Bessere Kreise", { worn: 2 }, "Trage auf allen elf Plätzen mindestens seltene Ausrüstung.", "Am Tor von Gleis 7 hat man dich gesiezt."),

    // ---- Workshop
    F("h_10", "werk", 1, "Selbst gemacht", { stat: "gebaut", at: 10 }, "Stelle zehn Waffen, Module oder Kleidungsstücke her.", "Man sieht es ihnen an. Du findest das gut."),
    F("h_zerlegt", "werk", 2, "Alles ist Material", { stat: "zerlegt", at: 150 }, "Zerlege 150 Gegenstände.", "Du siehst einen Stuhl und denkst: vier Schrauben, etwas Stoff."),
    F("h_heben", "werk", 2, "Mitgewachsen", { stat: "gehoben", at: 20 }, "Hebe in der Schmiede zwanzigmal die Stufe eines Gegenstands.", "Manche tauschen ihre Sachen aus. Du erziehst sie."),
    F("h_edel", "werk", 3, "Aus Stahl wird Name", { stat: "veredelt", at: 3 }, "Hebe in der Schmiede dreimal die Seltenheit eines Gegenstands.", "Der Amboss klingt seither anders. Zufrieden, würdest du sagen, wenn dich jemand fragte."),
    F("h_plan", "werk", 2, "Blaupausen", { plans: 20 }, "Lerne zwanzig Baupläne.", "Die Wand über der Werkbank hält nur noch, weil so viel an ihr hängt."),

    // ---- Post 9
    F("b_alle", "basis", 2, "Neun Zimmer, kein Bad", { rooms: 9, stage: 1 }, "Richte alle neun Räume ein.", "Marit hatte einen Ofen und ein Bett. Du hast jetzt eine Hausordnung."),
    F("b_strom", "basis", 3, "Es werde heller", { room: "generator", stage: 5 }, "Bau den Generator ganz aus.", "Man sieht dein Fenster vom Pass aus. Das ist schön und nicht nur klug."),
    F("b_drei", "basis", 3, "Mehr als ein Unterschlupf", { rooms: 9, stage: 3 }, "Bring alle neun Räume mindestens auf Stufe 3.", "Jarek war da und hat eine Stunde lang nichts bemängelt."),
    F("b_ganz", "basis", 4, "Eine Adresse", { rooms: 9, stage: 5 }, "Bau alle neun Räume ganz aus.", "Es gibt jetzt Leute, die Posten 9 sagen und eine Himmelsrichtung meinen."),
    F("b_acht", "basis", 2, "Aus Neugier", { projects: 8 }, "Schliesse acht Forschungsprojekte ab.", "Zwei davon hast du sogar verstanden, bevor sie funktionierten."),
    F("b_wissen", "basis", 4, "Alle Fragen beantwortet", { projects: 0 }, "Schliesse alle Forschungsprojekte ab.", "Fenna hat dir neue Fragen geschickt. Nummeriert."),

    // ---- Trading
    F("e_kauf", "handel", 2, "Stammkundschaft", { stat: "ausgegeben", at: 4000 }, "Gib bei Händlern insgesamt 4’000 Marken aus.", "Oda hat dir einen Stuhl hingestellt. Er kostet nichts. Du hast nachgefragt."),
    F("e_verkauf", "handel", 3, "Ein Lebenswerk in Schrott", { stat: "eingenommen", at: 12000 }, "Nimm durch Verkäufe insgesamt 12’000 Marken ein.", "Halb Gleis 7 trägt deine alten Hosen."),
    F("e_reich", "handel", 3, "Schwere Taschen", { money: 4000 }, "Besitze 4’000 Marken auf einmal.", "Du hast sie gezählt, dann gestapelt, dann noch einmal gezählt. Es ist sehr still gewesen dabei."),

    // ---- People
    F("f_vier", "leute", 2, "In vier Büchern", { rank: 2, factions: 4 }, "Sei bei allen vier Fraktionen mindestens «Bekannt».", "Jede hält dich für einen Sonderfall. Man hat sich darüber sogar unterhalten."),
    F("f_bund", "leute", 3, "Beinahe Familie", { rank: 5, factions: 1 }, "Sei bei einer Fraktion «Verbündet».", "Sie haben dir einen Schlüssel gegeben. Zu welcher Tür, wollen sie dir noch sagen."),
    F("f_stuhl", "leute", 4, "Zwischen zwei Stühlen", { rivals: 4 }, "Sei bei zwei Rivalen zugleich «Vertraut».", "Beide wissen es. Beide tun, als wüssten sie es nicht. So beginnt Frieden."),
    F("f_reihe", "leute", 2, "Bis zum Schluss zugehört", { series: 1 }, "Schliesse die feste Reihe einer Fraktion ab.", "Es war ihre Geschichte. Du kommst jetzt darin vor."),
    F("f_reihen", "leute", 4, "Vier Schlüsse", { series: 4 }, "Schliesse die Reihen aller vier Fraktionen ab.", "Neunzehn Strecken, dreizehn Steine, siebzig Seiten, zweiunddreissig Namen. Du hast alles behalten."),
    F("f_25", "leute", 2, "Verlässlich", { quests: 25 }, "Erledige 25 Aufträge.", "Am Brett hängt ein Zettel, auf dem nur steht: «Du weisst schon.»"),
    F("f_100", "leute", 4, "Wer sonst", { quests: 100 }, "Erledige 100 Aufträge.", "Sie schreiben die Bitten jetzt in der zweiten Person."),
    F("f_sieben", "leute", 2, "Für alles zu haben", { kinds: 3 }, "Erledige von jeder der sieben Auftragsarten drei.", "«Das war nicht abwertend gemeint», sagt Oda. «Das war ein Angebot.»"),
    F("f_retten", "leute", 3, "Vollzählig", { done: "retten", at: 12 }, "Bring zwölfmal Überlebende heim.", "In zwölf Häusern steht ein Teller mehr auf dem Tisch. Man hat dich zu allen eingeladen, am selben Abend."),

    // ---- Story
    F("g_1", "geschichte", 1, "Es hat geknackt", { chapter: 1 }, "Schliesse das erste Kapitel ab.", "Das Möbel spricht. Du sprichst inzwischen zurück, wenn niemand da ist."),
    F("g_4", "geschichte", 2, "Hinter der Mauer", { chapter: 4 }, "Schliesse das vierte Kapitel ab.", "Vierzig Kilometer Beton, und das Wichtige passte in eine Hosentasche."),
    F("g_7", "geschichte", 3, "Zehn vor vier", { ending: true }, "Bring die Hauptgeschichte zu einem Ende.", "Irgendwer musste sich entscheiden. Du warst gerade da."),
    F("g_8", "geschichte", 3, "Einundfünfzig", { chapter: 8 }, "Schliesse den Epilog ab.", "Tick."),

    // ---- Collection
    F("s_zehn", "sammlung", 1, "Fremde Handschrift", { notes: 10 }, "Finde zehn Notizen.", "Keiner von ihnen wusste, dass du es lesen würdest. Zwei haben es gehofft."),
    F("s_alle", "sammlung", 3, "Einundsechzig Jahre am Stück", { notes: 0 }, "Finde alle Notizen.", "Nebeneinandergelegt ergeben sie keinen Plan. Aber sie ergeben Leute."),
    F("s_waffen", "sammlung", 2, "Waffenschrank mit Meinung", { found: "weapons", at: 25 }, "Besitze im Lauf deines Lebens 25 verschiedene Waffen.", "Brack hat sie angesehen und bei sieben genickt."),
    F("s_waffenalle", "sammlung", 4, "Vollständiger Katalog", { found: "weapons", at: 0 }, "Besitze im Lauf deines Lebens jede Waffe einmal.", "Der Katalog dazu wurde vor einundsechzig Jahren gedruckt. Du hast die Druckfehler korrigiert."),
    F("s_module", "sammlung", 3, "Schublade voller Möglichkeiten", { found: "mods", at: 45 }, "Besitze im Lauf deines Lebens 45 verschiedene Module.", "Die Schublade geht nicht mehr zu. Die Schublade daneben auch nicht."),
    F("s_kleider", "sammlung", 3, "Nichts anzuziehen", { found: "gear", at: 35 }, "Besitze im Lauf deines Lebens 35 verschiedene Kleidungsstücke und Zubehör.", "Du stehst davor und nimmst wieder die alte Jacke."),
    F("s_gegner", "sammlung", 2, "Bestimmungsbuch", { found: "enemies", at: 22 }, "Besiege 22 verschiedene Arten von Gegnern.", "Fenna hat dein Notizheft binden lassen. Kapitel vier riecht noch."),
    F("s_mittel", "sammlung", 2, "Hausapotheke", { found: "uses", at: 0 }, "Besitze im Lauf deines Lebens jedes Verbrauchsmaterial einmal.", "Ilke hat zwei Etiketten vertauscht vorgefunden und sehr lange geschwiegen."),

    // ---- Grey area
    F("z_1", "grau", 2, "Jenseits der Kohle", { zone: 1 }, "Bezwinge die erste Tiefe der Grauzone.", "Moos hat die Karte ergänzt. Mit Bleistift, falls es sich wieder ändert."),
    F("z_5", "grau", 3, "Fünf Tagesmärsche tief", { zone: 5 }, "Bezwinge die fünfte Tiefe der Grauzone.", "Dort draussen war jemand, den du kanntest. Beinahe."),
    F("z_15", "grau", 4, "Wo die Wege aufgeben", { zone: 15 }, "Bezwinge die fünfzehnte Tiefe der Grauzone.", "Der Kompass zeigt auf dich. Du hast ihn umgedreht. Er zeigt auf dich."),
    F("z_25", "grau", 4, "Noch jemand da?", { zone: 25 }, "Bezwinge die fünfundzwanzigste Tiefe der Grauzone.", "Du hast gefragt. Etwas hat höflich gewartet, bis du fertig warst.")
]

// Counters that are shown in the statistics. group: section · unit: suffix
export const COUNTERS = [
    { id: "heimgekehrt", group: "weg", name: "Heimgekehrt" }, { id: "ans_ziel", group: "weg", name: "Davon bis ans Ziel" }, { id: "gescheitert", group: "weg", name: "Gescheitert" }, { id: "etappen", group: "weg", name: "Etappen" },
    { id: "beste_reihe", group: "weg", name: "Längste Reihe ohne Niederlage" }, { id: "raetsel", group: "weg", name: "Rätsel gelöst" }, { id: "ereignisse", group: "weg", name: "Begegnungen" }, { id: "funde", group: "weg", name: "Gegenstände gefunden" },
    { id: "kaempfe", group: "kampf", name: "Kämpfe" }, { id: "siege", group: "kampf", name: "Davon gewonnen" }, { id: "geflohen", group: "kampf", name: "Davon geflohen" }, { id: "besiegt", group: "kampf", name: "Gegner besiegt" }, { id: "besiegt_tier", group: "kampf", name: "Tiere und Mutanten" },
    { id: "besiegt_mensch", group: "kampf", name: "Menschen" }, { id: "besiegt_maschine", group: "kampf", name: "Maschinen" }, { id: "besiegt_asche", group: "kampf", name: "Aschekinder" }, { id: "elite", group: "kampf", name: "Elitegegner" }, { id: "bosse", group: "kampf", name: "Endgegner" },
    { id: "nahkampf", group: "kampf", name: "Im Nahkampf besiegt" }, { id: "unberuehrt", group: "kampf", name: "Kämpfe ohne Treffer" },
    { id: "gebaut", group: "werk", name: "Hergestellt" }, { id: "zerlegt", group: "werk", name: "Zerlegt" }, { id: "verbunden", group: "werk", name: "Module verbunden" }, { id: "gehoben", group: "werk", name: "Stufen gehoben" }, { id: "veredelt", group: "werk", name: "Seltenheit gehoben" },
    { id: "ausgegeben", group: "handel", name: "Ausgegeben", unit: " Marken" }, { id: "eingenommen", group: "handel", name: "Eingenommen", unit: " Marken" }, { id: "lohn", group: "handel", name: "Lohn aus Aufträgen", unit: " Marken" }, { id: "abgelehnt", group: "handel", name: "Aufträge aufgegeben" }
]
export const COUNTER_GROUPS = [{ id: "weg", name: "Unterwegs" }, { id: "kampf", name: "Kampf" }, { id: "werk", name: "Werkstatt" }, { id: "handel", name: "Handel" }]

const BY_ID = {}
for (const one of FEATS) BY_ID[one.id] = one
export const feat = id => Object.prototype.hasOwnProperty.call(BY_ID, id) ? BY_ID[id] : null
