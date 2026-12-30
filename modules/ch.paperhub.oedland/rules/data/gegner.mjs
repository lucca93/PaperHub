// All opponents: 22 ordinary and 12 bosses, plus elite traits, turrets and mercenaries. Values apply to level 1.
//   forms: name with article in nominative, accusative, dative · fam: tier, mensch, maschine, asche · role: behaviour (ROLE in ../balance/kampf.mjs)
//   hp, armor, ausw, ap · threat: threat, 1 = looter. Groups are composed by it, experience and loot follow it
//   res: protection in percent in addition to the family · traits: peculiarities (TRAITS below) · text: behaviour in one sentence · fall: sentence on victory
//
// attacks (skills). kind:
//   nah, fern      immediately. range, best, shots, fx { condition: [chance, strength] }, push, pull
//   sprung         like nah, but with a run-up over reach squares
//   gross          announced: the squares (form) are fixed one round in advance and always hit
//                  form { kind: kreis|ring|linie|kegel|reihen|spalten|kreuz|diagonal|schach|streu|spur|haelfte, … }, zone leaves squares behind, rush: runs along the line
//   heilen, staerken, rufen, panzern, versetzen     help and movement
//   zuenden        rolling bomb
//   wait: rounds until the next use · first: at the earliest in this round
//   plan: intent as shown on the opponent's card · hit, miss: sentence parts after the name

const skill = (kind, id, name, rest) => Object.assign({ kind, id, name }, rest)
const nah = (id, name, ap, dmg, acc, rest) => skill("nah", id, name, Object.assign({ ap, dmg, acc, range: 1, best: 1 }, rest))
const fern = (id, name, ap, dmg, acc, range, best, rest) => skill("fern", id, name, Object.assign({ ap, dmg, acc, range, best }, rest))
const gross = (id, name, ap, dmg, form, rest) => skill("gross", id, name, Object.assign({ ap, dmg, form, wait: 3 }, rest))
const sprung = (id, name, ap, dmg, acc, reach, rest) => skill("sprung", id, name, Object.assign({ ap, dmg, acc, reach, range: 1, best: 1, wait: 3 }, rest))

const F = (id, name, forms, fam, role, hp, armor, ausw, ap, threat, rest) => Object.assign({ id, name, forms, fam, role, hp, armor, ausw, ap, threat, res: {}, traits: [] }, rest)

export const FOES = [
    // ---- Animals and mutants
    F("aschhund", "Aschhund", ["Der Aschhund", "den Aschhund", "dem Aschhund"], "tier", "rudel", 21, 0, 8, 7, 0.7, {
        traits: ["rudel"], text: "Kreist dich mit anderen ein und beisst umso sicherer, je mehr sie sind.", fall: "Der Aschhund legt sich hin, als wäre er nur müde.",
        skills: [
            nah("biss", "Biss", 3, 4.4, 72, { fx: { blut: [18, 1] }, plan: "Fletscht die Zähne und will zubeissen.", hit: ["verbeisst sich in deiner Wade", "reisst an deinem Ärmel und findet Haut"], miss: "schnappt ins Leere" }),
            sprung("satz", "Satz", 4, 5.4, 70, 3, { plan: "Duckt sich zum Sprung.", hit: "springt dich an und wirft dich fast um", miss: "springt vorbei und rutscht im Staub" })
        ] }),
    F("borkenkeiler", "Borkenkeiler", ["Der Borkenkeiler", "den Borkenkeiler", "dem Borkenkeiler"], "tier", "brocken", 50, 14, 0, 6, 1.6, {
        res: { wucht: 10 }, text: "Scharrt erst, rennt dann in gerader Linie. Wer nicht mehr dort steht, hat gewonnen.", fall: "Der Borkenkeiler bricht ein. Rinde splittert, dann ist es still im Holz.",
        skills: [
            nah("hauer", "Hauer", 3, 7, 70, { fx: { blut: [25, 1] }, plan: "Senkt die Hauer auf Kniehöhe.", hit: ["reisst dir mit den Hauern das Bein auf", "hebt dich kurz vom Boden"], miss: "pflügt neben dir die Erde um" }),
            gross("anlauf", "Anlauf", 4, 15, { kind: "linie", w: 1 }, { rush: true, push: 1, plan: "Scharrt. Gleich rennt er die markierte Linie entlang.", hit: "rennt dich um", say: "prescht los, blind und gerade" })
        ] }),
    F("spuckkroete", "Spuckkröte", ["Die Spuckkröte", "die Spuckkröte", "der Spuckkröte"], "tier", "schuetze", 28, 4, 0, 5, 1.1, {
        res: { gift: 80 }, text: "Bleibt auf Abstand und spuckt Gift. Aus der Nähe ist sie vor allem gross.", fall: "Die Spuckkröte fällt in sich zusammen wie ein leerer Schlauch.",
        skills: [
            fern("spucke", "Giftspucke", 4, 4.6, 74, 6, 4, { dtype: "gift", fx: { gift: [60, 1.4] }, plan: "Bläht die Säcke und zielt mit dem Maul.", hit: ["spuckt dir quer über die Brust", "trifft dich mit etwas Grünem, das zischt"], miss: "spuckt daneben, das Gras stirbt trotzdem" }),
            gross("schwall", "Giftschwall", 4, 6, { kind: "kreis", r: 1, at: "ziel" }, { dtype: "gift", zone: "gift", reach: 6, first: 2, plan: "Würgt einen ganzen Schwall hoch. Er landet auf den markierten Feldern.", hit: "deckt dich mit Schleim ein", say: "würgt einen Schwall aus, der liegen bleibt und dampft" }),
            nah("zunge", "Zungenhieb", 3, 5.8, 66, { plan: "Rollt die Zunge ein.", hit: "peitscht dir die Zunge ins Gesicht", miss: "leckt an einem Stein" })
        ] }),
    F("krallenlaeufer", "Krallenläufer", ["Der Krallenläufer", "den Krallenläufer", "dem Krallenläufer"], "tier", "flanke", 31, 2, 14, 8, 1.3, {
        traits: ["ruecken"], text: "Kommt immer von der Seite, die du gerade nicht deckst.", fall: "Der Krallenläufer faltet die langen Arme und fällt darüber.",
        skills: [
            nah("krallen", "Krallen", 3, 4.8, 76, { fx: { blut: [30, 1] }, plan: "Schleicht seitlich und spreizt die Krallen.", hit: ["zieht dir vier saubere Striche über den Rücken", "greift nach deinem Gesicht und bekommt die Schulter"], miss: "kratzt Funken aus dem Boden" }),
            sprung("ueberwurf", "Überwurf", 4, 7, 74, 5, { over: true, plan: "Misst den Abstand für einen weiten Sprung.", hit: "fällt von oben über dich her", miss: "landet neben dir, viel zu nahe" })
        ] }),
    F("motten", "Mottenschwarm", ["Der Mottenschwarm", "den Mottenschwarm", "dem Mottenschwarm"], "tier", "schwarm", 25, 0, 20, 8, 0.9, {
        res: { wucht: 25, feuer: -40 }, traits: ["schwarm", "fliegt"], text: "Eine Wolke, die an dir klebt. Je weniger Falter, desto schwächer. Feuer und Explosionen räumen auf.", fall: "Die letzten Falter taumeln zu Boden und sehen dich mit falschen Augen an.",
        skills: [
            nah("staub", "Flügelstaub", 3, 1.9, 78, { shots: 3, fx: { blind: [22, 1] }, plan: "Wogt heran, tausend Flügel, ein Wille.", hit: ["setzt sich auf dich und frisst Stoff, dann Haut", "kriecht dir unter den Kragen"], miss: "wirbelt um dich herum und findet keinen Anfang" })
        ] }),
    F("moosmutter", "Moosmutter", ["Die Moosmutter", "die Moosmutter", "der Moosmutter"], "tier", "helfer", 54, 6, 0, 5, 1.7, {
        res: { gift: 90, wucht: 12 }, text: "Heilt alles, was neben ihr atmet. Ausser dir. Zuerst sie, dann den Rest.", fall: "Die Moosmutter sinkt ein. Nach einer Weile ist sie nur noch ein Hügel.",
        skills: [
            skill("heilen", "pollen", "Heilpollen", { ap: 3, part: 0.2, reach: 4, fams: ["tier"], wait: 1, plan: "Schüttelt Pollen los. Wunden schliessen sich darin.", say: "stäubt Pollen über" }),
            gross("sporen", "Sporenfeld", 4, 6, { kind: "kreis", r: 1, at: "ziel" }, { dtype: "gift", zone: "gift", reach: 5, first: 2, plan: "Die Pilze auf ihrem Rücken öffnen sich in Richtung der markierten Felder.", hit: "hüllt dich in Sporen", say: "atmet aus, und die Luft wird grün" }),
            nah("ranken", "Ranken", 3, 6, 70, { fx: { fessel: [20, 1] }, plan: "Streckt Ranken nach dir aus.", hit: "schlingt dir Ranken um die Beine", miss: "greift nach dem Platz, an dem du standst" }),
            fern("dorn", "Dornenwurf", 4, 4.6, 70, 5, 3, { plan: "Löst ein paar Dornen aus dem Pelz.", hit: "schickt dir eine Handvoll Dornen", miss: "wirft Dornen ins Leere" })
        ] }),
    F("glashirsch", "Glashirsch", ["Der Glashirsch", "den Glashirsch", "dem Glashirsch"], "tier", "stuermer", 39, 8, 8, 8, 1.5, {
        res: { energie: 45, feuer: 30, wucht: -10 }, traits: ["splitter"], text: "Nimmt Anlauf, stösst zu und zerspringt am Ende. Geh dann besser nicht in die Nähe.", fall: "Der Glashirsch zerspringt, und einen Augenblick lang ist es sehr hell.",
        skills: [
            nah("geweih", "Geweihstoss", 4, 7.4, 74, { fx: { blut: [35, 1.2] }, plan: "Neigt das Geweih, das Licht bricht sich darin.", hit: ["treibt dir eine gläserne Spitze in die Seite", "stösst zu und lässt einen Splitter stecken"], miss: "stösst vorbei, es klirrt" }),
            sprung("ansturm", "Heller Anlauf", 5, 10, 72, 5, { push: 1, plan: "Tritt zurück und nimmt Mass für den Anlauf.", hit: "rennt durch das Licht und in dich hinein", miss: "rauscht an dir vorbei wie ein fallender Schrank" })
        ] }),
    // ---- Rust gang and other people
    F("pluenderer", "Plünderer", ["Der Plünderer", "den Plünderer", "dem Plünderer"], "mensch", "stuermer", 28, 6, 4, 6, 1, {
        text: "Läuft auf dich zu und schlägt zu. Kommt er nicht heran, wirft er, was herumliegt.", fall: "Der Plünderer setzt sich hin, sucht etwas in seiner Jacke und findet es nicht mehr.",
        skills: [
            nah("zange", "Rohrzange", 3, 5, 72, { plan: "Schlägt sich die Rohrzange in die Handfläche.", hit: ["trifft dich mit der Rohrzange", "zieht dir die Zange über die Rippen"], miss: "haut eine Delle in die Luft" }),
            fern("wurf", "Schraubenwurf", 3, 2.8, 66, 4, 2, { plan: "Kramt eine faustgrosse Schraube hervor.", hit: "wirft dir eine Schraube an den Kopf", miss: "wirft eine Schraube weit daneben" })
        ] }),
    F("rostschuetzin", "Rostschützin", ["Die Rostschützin", "die Rostschützin", "der Rostschützin"], "mensch", "schuetze", 23, 3, 6, 6, 1.1, {
        text: "Sucht Deckung, zielt sauber, wechselt die Stellung.", fall: "Die Rostschützin lehnt das Gewehr noch an die Wand, bevor sie fällt.",
        skills: [
            fern("schuss", "Gewehrschuss", 4, 6.4, 72, 7, 5, { plan: "Legt auf dich an.", hit: ["trifft dich mit einem sauberen Schuss", "schiesst durch deine Jacke und durch dich"], miss: "schiesst, der Putz neben dir springt ab" }),
            nah("kolben", "Kolbenhieb", 3, 4, 66, { plan: "Dreht das Gewehr um.", hit: "schlägt dir den Kolben gegen das Kinn", miss: "holt mit dem Kolben aus und verliert fast das Gleichgewicht" })
        ] }),
    F("brandwerfer", "Brandwerfer", ["Der Brandwerfer", "den Brandwerfer", "dem Brandwerfer"], "mensch", "werfer", 27, 4, 4, 6, 1.3, {
        res: { feuer: 40 }, text: "Wirft Flaschen dorthin, wo du stehst. Eine Runde später brennt es dort.", fall: "Der Brandwerfer fällt auf seine letzte Flasche. Sie bleibt heil.",
        skills: [
            gross("flasche", "Brandflasche", 4, 7, { kind: "kreis", r: 1, at: "ziel" }, { dtype: "feuer", zone: "feuer", wait: 2, reach: 6, fx: { brand: [45, 1] }, plan: "Zündet einen Lappen an. Die Flasche fliegt auf die markierten Felder.", hit: "trifft dich mit einem Schwall brennendem Öl", say: "wirft, Glas klirrt, dann brennt es" }),
            fern("scherbe", "Leere Flasche", 3, 3, 68, 5, 3, { plan: "Wiegt eine leere Flasche in der Hand.", hit: "zerschlägt eine Flasche an deiner Schulter", miss: "wirft eine Flasche gegen die Wand hinter dir" }),
            nah("messer", "Schürzenmesser", 3, 4.4, 70, { fx: { blut: [20, 1] }, plan: "Greift unter die Schürze.", hit: "sticht zu, kurz und ohne ein Wort", miss: "sticht daneben" })
        ] }),
    F("tuersteher", "Türsteher", ["Der Türsteher", "den Türsteher", "dem Türsteher"], "mensch", "brocken", 46, 14, 0, 5, 1.7, {
        traits: ["schild", "deckt"], text: "Schiebt eine Autotür vor sich her. Schüsse aus der Ferne prallen halb ab, und wer hinter ihm steht, hat Deckung.", fall: "Die Autotür fällt zuerst. Der Türsteher überlegt es sich und folgt ihr.",
        skills: [
            nah("tuer", "Türschlag", 3, 6.6, 72, { push: 1, plan: "Hebt die Tür an und tritt näher.", hit: ["schlägt dir die Autotür vor die Brust", "rammt dich mit der Kante"], miss: "lässt die Tür ins Leere krachen" }),
            fern("bolzen", "Fensterschuss", 4, 4, 62, 5, 3, { plan: "Kurbelt das Fenster herunter und steckt einen Lauf durch.", hit: "schiesst durch das offene Autofenster", miss: "schiesst durch das Fenster, leider ist es zu" })
        ] }),
    F("fernblick", "Fernblick", ["Der Fernblick", "den Fernblick", "dem Fernblick"], "mensch", "scharf", 22, 2, 8, 5, 1.5, {
        traits: ["netz"], text: "Zielt eine ganze Runde lang und trifft dann. Unterbrich die Sichtlinie oder ihn.", fall: "Unter dem Tarnnetz bewegt sich nichts mehr. Es sieht aus wie vorher.",
        skills: [
            skill("fern", "ziel", "Ruhiger Schuss", { ap: 4, dmg: 13, acc: 96, range: 9, best: 9, aim: true, wait: 2, crit: 12, plan: "Hat dich im Glas. Nächste Runde fällt der Schuss, wenn er dich dann noch sieht.", hit: ["drückt ab. Du hörst es erst danach", "trifft dich, bevor der Knall ankommt"], miss: "schiesst, und etwas pfeift an deinem Ohr vorbei" }),
            fern("hastig", "Hastiger Schuss", 4, 5, 62, 8, 6, { plan: "Reisst das lange Rohr herum.", hit: "schiesst aus der Bewegung und trifft trotzdem", miss: "schiesst aus der Bewegung und trifft einen Vogel" }),
            nah("pistole", "Notwehr", 3, 4.6, 68, { plan: "Lässt das Gewehr los und greift zum Messer.", hit: "sticht nach dir, ungeübt, aber mit Erfolg", miss: "stolpert über das eigene Netz" })
        ] }),
    F("kettenboss", "Kettenhauptmann", ["Der Kettenhauptmann", "den Kettenhauptmann", "dem Kettenhauptmann"], "mensch", "rufer", 42, 9, 4, 6, 2, {
        text: "Ruft Leute herbei und brüllt sie nach vorn. Mit der Kette holt er dich dazu.", fall: "Der Kettenhauptmann sagt noch etwas ins Megafon. Es ist nicht eingeschaltet.",
        skills: [
            skill("rufen", "verstaerkung", "Verstärkung", { ap: 4, who: ["pluenderer"], n: 1, most: 2, wait: 4, first: 2, plan: "Hebt das Megafon. Gleich kommt jemand dazu.", say: "brüllt ins Megafon, und jemand antwortet" }),
            skill("staerken", "anfeuern", "Anfeuern", { ap: 3, status: "zorn", turns: 2, reach: 5, wait: 3, plan: "Holt Luft für eine Ansprache. Danach schlagen alle härter zu.", say: "verspricht allen doppelten Anteil" }),
            nah("kette", "Kettenhieb", 3, 6, 72, { range: 3, best: 3, pull: 2, plan: "Lässt die Kette kreisen.", hit: ["wickelt dir die Kette um den Arm und zieht", "trifft dich mit dem schweren Ende"], miss: "lässt die Kette über deinen Kopf pfeifen" })
        ] }),
    F("deserteur", "Deserteur", ["Der Deserteur", "den Deserteur", "dem Deserteur"], "mensch", "schuetze", 33, 10, 6, 7, 1.5, {
        text: "Hat das Schiessen gelernt und das Gehorchen verlernt. Kurze Feuerstösse, eine Granate gegen Deckung.", fall: "Der Deserteur salutiert, aus Gewohnheit, und fällt aus der Reihe.",
        skills: [
            fern("stoss", "Feuerstoss", 4, 2.9, 64, 6, 4, { shots: 3, plan: "Nimmt dich ins Visier, Finger am Abzug.", hit: ["jagt dir einen Feuerstoss entgegen", "schiesst kurz, genau und dreimal"], miss: "schiesst dir einen Halbkreis in den Boden" }),
            gross("granate", "Granate", 4, 9.5, { kind: "kreis", r: 1, at: "ziel" }, { wait: 4, reach: 6, first: 2, dug: true, plan: "Zieht den Ring. Die Granate rollt auf die markierten Felder.", hit: "erwischt dich mit der Granate", say: "wirft, zählt und duckt sich", breaks: true }),
            nah("bajonett", "Bajonett", 3, 5.4, 72, { fx: { blut: [25, 1] }, plan: "Pflanzt das Bajonett auf.", hit: "sticht zu, wie man es ihm beigebracht hat", miss: "sticht ins Leere und flucht vorschriftsgemäss" })
        ] }),
    // ---- Machines
    F("kehrdrohne", "Kehrdrohne", ["Die Kehrdrohne", "die Kehrdrohne", "der Kehrdrohne"], "maschine", "stuermer", 26, 8, 2, 7, 0.9, {
        text: "Hält dich für Schmutz. Fährt heran, bürstet und wirbelt Staub auf.", fall: "Die Kehrdrohne dreht sich noch zweimal um sich selbst und hinterlässt einen sauberen Kreis.",
        skills: [
            nah("buersten", "Bürsten", 3, 2.3, 78, { shots: 2, fx: { blind: [12, 1] }, plan: "Senkt die Bürsten. «Bitte Platz machen», steht auf dem Gehäuse.", hit: ["bürstet dir die Haut vom Schienbein", "fährt über deine Stiefel und dann höher"], miss: "bürstet sehr gründlich den Boden" })
        ] }),
    F("wachgeschuetz", "Wachgeschütz", ["Das Wachgeschütz", "das Wachgeschütz", "dem Wachgeschütz"], "maschine", "waechter", 32, 12, 0, 4, 1.4, {
        traits: ["fest"], text: "Steht, dreht sich, schiesst auf alles in Sicht. Alle paar Runden bestreicht es einen ganzen Streifen.", fall: "Das Wachgeschütz senkt den Lauf. Die Linse bleibt offen.",
        skills: [
            fern("salve", "Salve", 4, 3.4, 70, 9, 6, { shots: 2, plan: "Die Linse hat dich erfasst.", hit: ["schickt dir eine Salve", "tackert zwei Löcher in deine Richtung"], miss: "schiesst dorthin, wo du eben noch warst" }),
            gross("streifen", "Sperrfeuer", 4, 9, { kind: "linie", w: 3 }, { wait: 3, first: 2, plan: "Der Lauf läuft warm. Es bestreicht gleich den markierten Streifen.", hit: "erwischt dich im Sperrfeuer", say: "zieht einen Strich aus Blei" })
        ] }),
    F("schreiter", "Schreiter", ["Der Schreiter", "den Schreiter", "dem Schreiter"], "maschine", "brocken", 66, 18, 0, 6, 2.1, {
        text: "Ein Lastenläufer ohne Last. Stampft alles um sich herum nieder, aber er holt dazu lange aus.", fall: "Der Schreiter geht in die Knie wie jemand, der endlich absetzen darf.",
        skills: [
            nah("gabel", "Gabelstoss", 4, 9.6, 70, { plan: "Fährt die Ladegabel aus.", hit: ["schiebt dir die Ladegabel in die Seite", "hebt dich an und stellt dich falsch wieder ab"], miss: "gabelt ein Stück Boden auf" }),
            gross("stampfer", "Stampfer", 5, 15, { kind: "ring", from: 0, to: 1 }, { near: 2, fx: { schock: [40, 1] }, plan: "Hebt ein Bein. Es kommt auf den markierten Feldern herunter.", hit: "stampft, und der Boden schlägt zurück", say: "stampft auf, dass die Schrauben springen" }),
            fern("niete", "Nietenwurf", 4, 4.6, 66, 6, 4, { plan: "Lädt eine Niete in den Montagearm.", hit: "schiesst dir eine glühende Niete an die Schulter", miss: "nietet etwas hinter dir fest" })
        ] }),
    F("flickspinne", "Flickspinne", ["Die Flickspinne", "die Flickspinne", "der Flickspinne"], "maschine", "helfer", 25, 6, 10, 7, 1.3, {
        text: "Repariert andere Maschinen schneller, als du sie zerlegst. Allein wird sie bissig.", fall: "Die Flickspinne zieht die Beine an, wie es echte tun.",
        skills: [
            skill("heilen", "flicken", "Flicken", { ap: 3, part: 0.24, reach: 2, fams: ["maschine"], wait: 0, plan: "Sucht im Bauch nach dem passenden Ersatzteil.", say: "schweisst neues Blech auf" }),
            fern("funke", "Schweissbogen", 4, 4.6, 74, 4, 3, { dtype: "energie", fx: { schock: [28, 1] }, plan: "Der Schweissarm sprüht in deine Richtung.", hit: ["zieht dir einen Lichtbogen über den Arm", "schweisst dir fast den Stiefel zu"], miss: "schweisst Luft an Luft" })
        ] }),
    F("rollbombe", "Rollbombe", ["Die Rollbombe", "die Rollbombe", "der Rollbombe"], "maschine", "sprenger", 19, 4, 6, 9, 1, {
        traits: ["bombe"], text: "Rollt heran, piept und geht hoch. Vorher kaputt geht sie ebenfalls hoch, nur woanders.", fall: "Die Rollbombe piept ein letztes Mal.",
        skills: [
            skill("zuenden", "zuenden", "Zündung", { ap: 3, dmg: 9, r: 1, dtype: "feuer", plan: "Piept schneller. Sie geht am Ende dieser Runde hoch.", go: "Rollt auf dich zu und will neben dir zünden.", hit: "geht hoch", say: "geht hoch, das Echo hat noch Zeit" })
        ] }),
    // ---- Ash children
    F("aschekind", "Aschekind", ["Das Aschekind", "das Aschekind", "dem Aschekind"], "asche", "stuermer", 27, 3, 10, 7, 1.1, {
        traits: ["rausch"], text: "Kommt mit verbundenen Augen und findet dich trotzdem. Verletzt kämpft es doppelt so wild.", fall: "Das Aschekind summt noch einen Takt weiter, dann nicht mehr.",
        skills: [
            nah("sichel", "Sichel", 3, 5, 74, { fx: { blut: [35, 1.1] }, plan: "Hebt die Sichel im Takt eines Liedes.", hit: ["zieht die Sichel durch, fast zärtlich", "schneidet einen Bogen durch deine Seite"], miss: "mäht Staub" }),
            sprung("taumel", "Taumel", 4, 5.6, 72, 4, { plan: "Taumelt, und du weisst nicht, wohin.", hit: "ist plötzlich bei dir, die Sichel zuerst", miss: "taumelt an dir vorbei" })
        ] }),
    F("tonrufer", "Tonrufer", ["Der Tonrufer", "den Tonrufer", "dem Tonrufer"], "asche", "rufer", 35, 5, 4, 6, 1.8, {
        text: "Läutet die Glocke auf seinem Rücken. Es kommt immer jemand, und dir wird schwindlig.", fall: "Der Tonrufer fällt auf die Glocke. Sie schlägt ein einziges Mal.",
        skills: [
            skill("rufen", "laeuten", "Läuten", { ap: 4, who: ["aschekind"], n: 1, most: 2, wait: 4, first: 2, plan: "Greift nach dem Glockenseil. Jemand wird es hören.", say: "läutet, und aus dem Grau kommt Antwort" }),
            gross("schlag", "Glockenschlag", 4, 8, { kind: "kreuz", len: 3, at: "ziel" }, { dtype: "energie", reach: 7, wait: 3, fx: { schock: [50, 1] }, plan: "Holt zum grossen Schlag aus. Der Klang läuft die markierten Felder entlang.", hit: "lässt dir die Zähne klingen", say: "schlägt die Glocke, die Luft wird fest" }),
            fern("summen", "Summton", 4, 4.4, 76, 5, 4, { dtype: "energie", plan: "Summt den Ton. Er sitzt sofort hinter deiner Stirn.", hit: ["summt, und dir läuft Blut aus der Nase", "trifft einen Ton, der dir wehtut"], miss: "summt falsch" })
        ] }),
    F("gluttraeger", "Glutträger", ["Der Glutträger", "den Glutträger", "dem Glutträger"], "asche", "werfer", 37, 7, 0, 5, 1.6, {
        res: { feuer: 60 }, traits: ["glutspur"], text: "Schwingt ein Kohlenbecken und lässt Glut liegen, wo er geht. Dein Platz wird langsam kleiner.", fall: "Das Kohlenbecken kippt. Der Glutträger legt sich dazu.",
        skills: [
            gross("becken", "Glutregen", 4, 8, { kind: "streu", n: 5, at: "ziel" }, { dtype: "feuer", zone: "feuer", wait: 2, reach: 6, fx: { brand: [50, 1.1] }, plan: "Schwingt das Becken im Kreis. Die Glut fällt auf die markierten Felder.", hit: "überschüttet dich mit Glut", say: "schleudert Glut in hohem Bogen" }),
            fern("kohle", "Kohlenwurf", 4, 4.4, 70, 5, 3, { dtype: "feuer", fx: { brand: [30, 1] }, plan: "Nimmt eine Kohle in die blosse Hand.", hit: "wirft dir eine glühende Kohle in den Kragen", miss: "wirft eine Kohle, sie verlischt im Flug" }),
            nah("schwung", "Kettenschwung", 3, 5.4, 70, { dtype: "feuer", fx: { brand: [25, 1] }, plan: "Lässt das Becken an der Kette kreisen.", hit: "trifft dich mit dem heissen Becken", miss: "schwingt das Becken knapp vorbei" })
        ] }),

    // ---- Bosses. phases: from this share of health on, order applies (sequence of the big attacks), "angriff" = ordinary attack, gain changes values, say is shown in the history
    F("b_zahn", "Alter Zahn", ["Alter Zahn", "Alten Zahn", "Altem Zahn"], "tier", "stuermer", 98, 6, 6, 8, 6, {
        boss: true, traits: ["schild"], text: "Das Verkehrsschild in seinem Rücken hält Schüsse aus der Ferne ab. Er holt weit aus und ruft das Rudel, wenn es eng wird.", fall: "Alter Zahn setzt sich, wie er sich tausendmal gesetzt hat. Das Schild klappert, dann hört es auf.",
        skills: [
            nah("reisszahn", "Reisszahn", 3, 6, 74, { fx: { blut: [35, 1.2] }, plan: "Zeigt den einen Zahn, den er noch hat.", hit: ["schlägt den einen Zahn in dich, und einer genügt", "schüttelt dich wie ein nasses Tuch"], miss: "beisst in sein eigenes Echo" }),
            gross("hatz", "Hatz", 4, 14, { kind: "linie", w: 3 }, { rush: true, push: 1, plan: "Nimmt Anlauf. Alles auf der markierten Bahn wird überrannt.", hit: "überrennt dich", say: "hetzt los, das Schild scheppert hinterher" }),
            skill("rufen", "geheul", "Geheul", { ap: 4, who: ["aschhund"], n: 2, most: 3, wait: 4, plan: "Legt den Kopf in den Nacken. Das Rudel hört ihn.", say: "heult, und zwei Schatten lösen sich aus den Autos" }),
            gross("pranke", "Rundbiss", 4, 11, { kind: "ring", from: 1, to: 1 }, { near: 1, plan: "Dreht sich auf der Stelle. Wer daneben steht, wird gebissen.", hit: "erwischt dich im Drehen", say: "wirbelt herum" })
        ],
        phases: [
            { at: 1, order: ["hatz", "angriff", "pranke", "angriff"] },
            { at: 0.6, order: ["geheul", "hatz", "angriff", "pranke"], say: "Alter Zahn blutet und wird wieder jung." },
            { at: 0.28, order: ["hatz", "pranke"], gain: { ap: 1, dmg: 12 }, say: "Alter Zahn hört auf zu knurren. Das ist schlimmer." }
        ] }),
    F("b_borke", "Borkenkönig", ["Der Borkenkönig", "den Borkenkönig", "dem Borkenkönig"], "tier", "brocken", 112, 16, 0, 7, 6.5, {
        boss: true, res: { wucht: 8 }, traits: ["wurzelt"], text: "Halb Keiler, halb Baum. Im Gebüsch wächst er nach. Brennt er, wächst nichts.", fall: "Der Borkenkönig bleibt stehen. Nach einer Weile merkst du, dass er jetzt nur noch ein Baum ist.",
        skills: [
            nah("stoss", "Kronenstoss", 4, 8.6, 70, { push: 1, plan: "Neigt die Krone aus Ästen.", hit: ["stösst dir einen Ast in die Seite", "schiebt dich vor sich her wie Laub"], miss: "bricht sich einen Ast ab" }),
            gross("walze", "Umgefallener Wald", 4, 15, { kind: "linie", w: 3 }, { rush: true, push: 2, plan: "Neigt sich vor wie ein fallender Baum. Die markierte Bahn wird gleich gerodet.", hit: "rollt über dich hinweg", say: "bricht durch, Holz und Tier und Lärm" }),
            gross("wurzeln", "Wurzelschlag", 4, 8, { kind: "streu", n: 9, at: "ziel" }, { zone: "busch", fx: { frost: [100, 1] }, plan: "Die Erde beult sich. Aus den markierten Feldern brechen Wurzeln.", hit: "schlingt dir eine Wurzel um den Knöchel", say: "treibt Wurzeln aus dem Boden, und Laub schliesst sich darüber" }),
            gross("eicheln", "Eichelhagel", 4, 10, { kind: "ring", from: 2, to: 3 }, { plan: "Schüttelt die Krone. Nur ganz nahe oder weit weg bleibt man trocken.", hit: "bewirft dich mit faustgrossen Eicheln", say: "schüttelt sich, und es hagelt Holz" })
        ],
        phases: [
            { at: 1, order: ["walze", "wurzeln", "angriff"] },
            { at: 0.55, order: ["wurzeln", "walze", "eicheln"], say: "Die Rinde platzt auf. Darunter ist mehr Rinde." },
            { at: 0.25, order: ["walze", "eicheln"], gain: { dmg: 15, armor: -40 }, say: "Der Borkenkönig verliert die Borke. Was darunter liegt, ist rot und schnell." }
        ] }),
    F("b_schaffner", "Der Schaffner", ["Der Schaffner", "den Schaffner", "dem Schaffner"], "mensch", "rufer", 118, 10, 4, 7, 6.8, {
        boss: true, text: "Er pfeift, und ein Zug fährt über das Gleis, auf dem du stehst. Er meint es höflich. Geh zur Seite.", fall: "Der Schaffner nimmt die Mütze ab. «Endstation», sagt er und hat recht.",
        skills: [
            nah("kelle", "Signalkelle", 3, 6.6, 74, { push: 1, plan: "Hebt die Kelle. «Zurücktreten, bitte.»", hit: ["weist dich mit der Kelle zurück", "locht dir die Schulter wie eine Fahrkarte"], miss: "winkt einen Zug durch, der nicht kommt" }),
            fern("laterne", "Signallaterne", 4, 5.4, 76, 7, 5, { dtype: "feuer", fx: { blind: [40, 1] }, plan: "Dreht die Laterne auf dich. Rot heisst Halt.", hit: ["blendet dich, dann brennt es", "hält dir das rote Licht mitten ins Gesicht"], miss: "leuchtet neben dir ein leeres Gleis aus" }),
            gross("zug", "Durchfahrt", 4, 17, { kind: "spalten", n: 2 }, { push: 0, plan: "Pfeift. Auf den markierten Gleisen fährt gleich ein Zug durch.", hit: "lässt dich vom Zug erfassen", say: "senkt die Kelle, und ein Güterzug ohne Fahrer rauscht durch" }),
            gross("doppelzug", "Zwei Züge", 5, 17, { kind: "spalten", n: 4 }, { plan: "Pfeift zweimal. Zwei Gleise, zwei Züge, wenig Platz.", hit: "lässt dich vom Gegenzug erfassen", say: "gibt beide Gleise frei" }),
            skill("rufen", "kontrolle", "Fahrkartenkontrolle", { ap: 4, who: ["pluenderer", "rostschuetzin"], n: 1, most: 2, wait: 4, plan: "Winkt nach hinten: «Wir hätten hier jemanden ohne Fahrschein.»", say: "ruft das Zugpersonal" })
        ],
        phases: [
            { at: 1, order: ["zug", "angriff", "kontrolle", "zug"] },
            { at: 0.6, order: ["doppelzug", "angriff", "kontrolle"], say: "«Wir haben Verspätung», sagt der Schaffner, und seine Stimme kommt jetzt aus allen Lautsprechern." },
            { at: 0.28, order: ["doppelzug", "zug"], gain: { dmg: 10 }, say: "Der Schaffner reisst den Fahrplan entzwei. Ab jetzt fährt alles gleichzeitig." }
        ] }),
    F("b_witwe", "Die Salzwitwe", ["Die Salzwitwe", "die Salzwitwe", "der Salzwitwe"], "tier", "flanke", 116, 14, 8, 8, 7, {
        boss: true, res: { gift: 90, feuer: 15 }, text: "Sie verschwindet im Salz und kommt unter dir wieder heraus. Ihr Stachel reicht zwei Felder weit.", fall: "Die Salzwitwe rollt sich ein. Der Wind trägt sie ab, Schicht um Schicht.",
        skills: [
            nah("stachel", "Stachel", 3, 5.6, 76, { range: 2, best: 2, dtype: "gift", fx: { gift: [60, 1.3] }, plan: "Der Schwanz steht hoch über ihr und zittert.", hit: ["sticht über ihren eigenen Kopf hinweg zu", "setzt dir den Stachel zwischen zwei Rippen"], miss: "sticht ein Loch in den Boden, tief wie ein Brunnen" }),
            gross("aufbruch", "Aufbruch", 4, 15, { kind: "kreis", r: 1, at: "ziel" }, { emerge: true, fx: { blind: [50, 1] }, plan: "Gräbt sich ein. Unter den markierten Feldern knirscht es.", hit: "bricht unter dir durch die Kruste", say: "taucht unter und bricht anderswo wieder auf" }),
            gross("salzregen", "Salzregen", 4, 10, { kind: "streu", n: 14, at: "ziel" }, { plan: "Reibt die Hinterbeine. Auf die markierten Felder fällt gleich Salz, in Brocken.", hit: "deckt dich mit Salzbrocken ein", say: "wirft Salz in den Himmel, und es kommt zurück" }),
            skill("rufen", "brut", "Brut", { ap: 4, who: ["motten"], n: 1, most: 2, wait: 4, plan: "Öffnet einen Kokon. Darin flattert es.", say: "reisst einen Kokon auf" }),
            skill("panzern", "kruste", "Salzkruste", { ap: 3, status: "eisen", turns: 2, wait: 4, plan: "Wälzt sich im Salz. Danach ist sie schwerer zu verletzen.", say: "zieht eine frische Kruste an" })
        ],
        phases: [
            { at: 1, order: ["aufbruch", "angriff", "salzregen"] },
            { at: 0.6, order: ["brut", "aufbruch", "salzregen", "kruste"], say: "Die Salzwitwe singt. Es klingt wie Glas, das man mit nassem Finger reibt." },
            { at: 0.28, order: ["aufbruch", "salzregen"], gain: { ap: 1, dmg: 12 }, say: "Risse laufen durch ihre Kruste. Dahinter glänzt etwas Lebendiges, das Angst hat." }
        ] }),
    F("b_schmelz", "Schmelzmeister", ["Der Schmelzmeister", "den Schmelzmeister", "dem Schmelzmeister"], "maschine", "brocken", 128, 20, 0, 6, 7.4, {
        boss: true, res: { feuer: 70 }, text: "Giesst flüssiges Metall in geraden Bahnen und lässt den Boden brennen. Am Ende glüht er selbst und ist weich.", fall: "Der Schmelzmeister erstarrt mitten in der Bewegung. Auf der Anzeige steht: «Schicht beendet».",
        skills: [
            nah("hammer", "Schmiedehammer", 4, 9.6, 70, { fx: { schock: [30, 1] }, plan: "Der Hammerarm fährt hoch und rastet ein.", hit: ["schlägt dich breiter, als du warst", "prüft dich auf Härte"], miss: "prägt eine Nummer in den Boden" }),
            gross("abstich", "Abstich", 4, 14, { kind: "linie", w: 3 }, { dtype: "feuer", zone: "feuer", fx: { brand: [60, 1] }, plan: "Kippt die Kelle an. Durch die markierte Rinne läuft gleich Metall.", hit: "giesst dich fast in Form", say: "giesst, und der Boden wird zur Rinne" }),
            gross("schlacke", "Schlackewurf", 4, 10, { kind: "kreis", r: 1, at: "ziel" }, { dtype: "feuer", zone: "feuer", plan: "Schöpft Schlacke. Sie fliegt auf die markierten Felder.", hit: "trifft dich mit Schlacke", say: "wirft eine Kelle Schlacke" }),
            gross("rost", "Glühender Rost", 4, 11, { kind: "schach" }, { dtype: "feuer", plan: "Der Boden knackt. Jede zweite Platte wird gleich glühen.", hit: "lässt die Platte unter dir glühen", say: "heizt den Boden, Platte um Platte" })
        ],
        phases: [
            { at: 1, order: ["abstich", "angriff", "schlacke", "angriff"] },
            { at: 0.6, order: ["rost", "abstich", "schlacke"], say: "«Temperatur ausserhalb der Vorgabe», meldet der Schmelzmeister und klingt zufrieden." },
            { at: 0.3, order: ["rost", "abstich"], gain: { armor: -70, dmg: 18, ap: 1 }, say: "Der Panzer des Schmelzmeisters läuft in Tropfen herunter. Jetzt ist er weich, und jetzt ist er schnell." }
        ] }),
    F("b_vael", "Kantor Vael", ["Kantor Vael", "Kantor Vael", "Kantor Vael"], "asche", "rufer", 120, 8, 8, 7, 7.4, {
        boss: true, text: "Sein Choral trifft jedes zweite Feld, die Gegenstimme dann die anderen. Hör zu, dann weisst du, wohin.", fall: "Kantor Vael hält den Ton, bis er ihn loslassen darf. Danach hört man den Regen.",
        skills: [
            nah("stab", "Stimmstab", 3, 6.4, 74, { fx: { schock: [25, 1] }, plan: "Hebt den Stab wie ein Dirigent.", hit: ["schlägt dir den Takt auf den Schädel", "stimmt dich mit dem Stab um einen Ton tiefer"], miss: "dirigiert ins Leere" }),
            fern("psalm", "Psalm", 4, 6, 78, 7, 5, { dtype: "energie", plan: "Öffnet den Mund. Der Schalltrichter auf seiner Schulter dreht sich zu dir.", hit: ["singt eine einzige Silbe, und sie geht durch dich hindurch", "trifft den Ton und dich"], miss: "singt über dich hinweg" }),
            gross("choral", "Choral", 4, 13, { kind: "schach" }, { dtype: "energie", then: "gegenstimme", plan: "Hebt beide Arme. Der Choral trifft gleich jedes zweite Feld.", hit: "singt dich in die Knie", say: "singt, und jedes zweite Feld bebt" }),
            gross("gegenstimme", "Gegenstimme", 4, 13, { kind: "schach", other: true }, { dtype: "energie", plan: "Atmet ein. Die Gegenstimme trifft gleich die anderen Felder.", hit: "trifft dich mit der Gegenstimme", say: "lässt die Gegenstimme folgen" }),
            gross("stille", "Grosse Pause", 4, 9, { kind: "ring", from: 0, to: 3 }, { dtype: "energie", fx: { schock: [100, 1] }, plan: "Legt den Finger an die Lippen. Rund um ihn wird es gleich still.", hit: "nimmt dir für einen Augenblick jedes Geräusch", say: "macht eine Pause, und sie tut weh" }),
            skill("rufen", "gemeinde", "Gemeinde", { ap: 4, who: ["aschekind"], n: 1, most: 2, wait: 4, plan: "Winkt in die leeren Bänke. Sie sind nicht leer.", say: "ruft die Gemeinde nach vorn" })
        ],
        phases: [
            { at: 1, order: ["choral", "gegenstimme", "angriff", "gemeinde"] },
            { at: 0.6, order: ["stille", "choral", "gegenstimme", "gemeinde"], say: "Vael singt zweistimmig, obwohl er allein ist." },
            { at: 0.28, order: ["choral", "gegenstimme", "stille"], gain: { dmg: 14 }, say: "Vael öffnet die Augen. Sie sind voller Asche, und er sieht dich." }
        ] }),
    F("b_rhun", "Kommandantin Rhun", ["Kommandantin Rhun", "Kommandantin Rhun", "Kommandantin Rhun"], "mensch", "schuetze", 118, 17, 4, 7, 7.8, {
        boss: true, text: "Führt wie nach Lehrbuch: niederhalten, eindecken, nachrücken. Der Exopanzer hält viel aus, bis er es nicht mehr tut.", fall: "Der Exopanzer kniet sich hin. Kommandantin Rhun gibt den letzten Befehl, und er gilt ihr selbst.",
        skills: [
            fern("mg", "Schulterwaffe", 4, 3.4, 70, 7, 5, { shots: 3, plan: "Die Schulterwaffe läuft an.", hit: ["hält dich mit der Schulterwaffe nieder", "schreibt dir einen Strich quer über die Deckung"], miss: "zersägt den Sandsack vor dir" }),
            nah("faust", "Panzerfaust", 3, 7.6, 74, { push: 2, plan: "Ballt den mechanischen Handschuh.", hit: ["schlägt zu, mit der Kraft von vier Motoren", "wirft dich zwei Schritte zurück"], miss: "schlägt ein Loch in die Mauer" }),
            gross("raketen", "Steilfeuer", 4, 13, { kind: "streu", n: 4, r: 1, at: "ziel" }, { breaks: true, plan: "Klappen öffnen sich am Rücken. Raketen fallen auf die markierten Felder.", hit: "erwischt dich mit einer Rakete", say: "feuert steil nach oben, und oben überlegt es sich anders" }),
            gross("kegel", "Niederhalten", 4, 12, { kind: "kegel", len: 6 }, { fx: { mark: [100, 2] }, plan: "Setzt den Fuss fest auf. Der ganze markierte Fächer wird gleich beschossen.", hit: "hält dich im Kreuzfeuer fest", say: "bestreicht den halben Hof" }),
            skill("rufen", "nachruecken", "Nachrücken", { ap: 4, who: ["deserteur"], n: 1, most: 2, wait: 4, plan: "Hebt zwei Finger. Irgendwo laden zwei Leute durch.", say: "befiehlt nachzurücken, und man gehorcht noch immer" }),
            skill("panzern", "abschirmen", "Abschirmen", { ap: 3, status: "eisen", turns: 2, wait: 4, plan: "Dreht die starke Seite des Panzers zu dir.", say: "schliesst die Platten" })
        ],
        phases: [
            { at: 1, order: ["kegel", "angriff", "raketen", "nachruecken"] },
            { at: 0.6, order: ["raketen", "abschirmen", "kegel", "nachruecken"], say: "«Stellung halten», sagt Rhun. Es ist niemand mehr da, der sie halten könnte." },
            { at: 0.28, order: ["raketen", "kegel"], gain: { armor: -45, dmg: 15, ap: 1 }, say: "Eine Platte fällt ab, dann die nächste. Rhun geht jetzt selbst voran." }
        ] }),
    F("b_glas", "Glasmantel", ["Der Glasmantel", "den Glasmantel", "dem Glasmantel"], "tier", "werfer", 126, 12, 8, 7, 8, {
        boss: true, res: { energie: 50, feuer: 40, wucht: -12, strahl: 90 }, traits: ["spiegel"], text: "Wirft Licht in Kreuzen und Ringen und einen Teil jedes Schusses zurück. Wo er lange steht, strahlt der Boden.", fall: "Der Glasmantel wird durchsichtig, dann leer. In den Splittern siehst du noch eine Weile dein Gesicht.",
        skills: [
            nah("scherbe", "Scherbenhand", 3, 6.8, 76, { fx: { blut: [45, 1.3] }, plan: "Seine Finger werden länger und dünner.", hit: ["streicht dir über die Wange, und sie klafft", "schneidet, ohne dass du es zuerst merkst"], miss: "zerbricht einen Finger und lässt ihn nachwachsen" }),
            fern("strahl", "Gebündeltes Licht", 4, 7, 78, 8, 6, { dtype: "feuer", fx: { brand: [35, 1] }, plan: "Sammelt Licht hinter der Brust.", hit: ["schreibt mit Licht auf deine Jacke", "brennt dir ein sauberes kleines Loch"], miss: "bringt neben dir den Sand zum Schmelzen" }),
            gross("prisma", "Prisma", 4, 14, { kind: "diagonal", len: 8, at: "ziel" }, { dtype: "energie", plan: "Dreht sich ins Licht. Es bricht gleich über die markierten Schrägen.", hit: "zerlegt dich in Farben", say: "bricht das Licht in zwei Klingen" }),
            gross("scherbenring", "Scherbenring", 4, 13, { kind: "ring", from: 2, to: 4 }, { fx: { blut: [70, 1.2] }, plan: "Der Mantel hebt sich. Sicher ist nur, wer ganz nahe oder weit weg steht.", hit: "wirft dir eine Handvoll Klingen zu", say: "schüttelt den Mantel aus" }),
            gross("nachgluehen", "Nachglühen", 4, 8, { kind: "streu", n: 7, at: "ziel" }, { dtype: "energie", zone: "strahlung", plan: "Unter den markierten Feldern beginnt es zu leuchten.", hit: "lässt dich von innen leuchten", say: "lässt den Boden nachglühen" })
        ],
        phases: [
            { at: 1, order: ["prisma", "angriff", "nachgluehen"] },
            { at: 0.6, order: ["scherbenring", "prisma", "nachgluehen"], say: "Der Glasmantel bekommt einen Sprung. Dahinter steht noch einer." },
            { at: 0.28, order: ["prisma", "scherbenring"], gain: { ap: 1, dmg: 14 }, say: "Er hat jetzt dein Gesicht. Es sieht müde aus." }
        ] }),
    F("b_winter", "Der Wintervater", ["Der Wintervater", "den Wintervater", "dem Wintervater"], "mensch", "scharf", 122, 12, 6, 7, 8.2, {
        boss: true, res: { energie: 20 }, text: "Er zielt lange und trifft über das ganze Feld. Bleib nicht auf der markierten Linie, und bleib nicht stehen.", fall: "Der Wintervater legt das Gewehr quer über die Knie und schaut ins Tal. Er schaut noch, als er schon fort ist.",
        skills: [
            fern("finger", "Langer Finger", 4, 8.4, 80, 9, 8, { fx: { frost: [35, 1] }, plan: "Schiebt den Riegel zurück, langsam, damit du es hörst.", hit: ["zeigt auf dich, und es trifft", "schiesst, und die Kälte kommt vor dem Schmerz"], miss: "schiesst dir den Atem vom Mund" }),
            nah("beil", "Eisbeil", 3, 7.4, 74, { fx: { frost: [40, 1] }, plan: "Zieht ein Beil aus den Fellen.", hit: ["schlägt mit dem Beil zu, als wärst du Brennholz", "trifft dich mit dem Rücken des Beils, aus Nachsicht"], miss: "spaltet einen Eisbrocken" }),
            gross("linie", "Ein Schuss", 5, 19, { kind: "linie", w: 1 }, { fx: { frost: [100, 1] }, plan: "Legt an und hört auf zu atmen. Die markierte Linie ist gleich keine gute Gegend.", hit: "trifft dich mitten auf der Linie", say: "schiesst einmal. Der Berg schiesst zurück" }),
            gross("lawine", "Schneebrett", 4, 13, { kind: "reihen", n: 3 }, { fx: { frost: [100, 1] }, plan: "Hebt den Kopf zum Hang. Über die markierten Reihen kommt gleich der Schnee.", hit: "lässt dich vom Schnee mitnehmen", say: "ruft den Hang herunter" }),
            skill("rufen", "meute", "Meute", { ap: 4, who: ["aschhund"], n: 2, most: 3, wait: 4, plan: "Pfeift durch die Zähne. Im Schneetreiben antwortet es.", say: "pfeift, und zwei Hunde kommen durch den Schnee" })
        ],
        phases: [
            { at: 1, order: ["linie", "angriff", "lawine", "meute"] },
            { at: 0.6, order: ["lawine", "linie", "meute"], say: "Es beginnt zu schneien. Der Wintervater nickt, als hätte er es bestellt." },
            { at: 0.28, order: ["linie", "lawine"], gain: { ap: 1, dmg: 12 }, say: "Der Wintervater steht auf. Er hatte die ganze Zeit gesessen." }
        ] }),
    F("b_null", "Prüfling 0", ["Prüfling 0", "Prüfling 0", "Prüfling 0"], "mensch", "schuetze", 124, 10, 16, 7, 8.4, {
        boss: true, res: { energie: 40 }, text: "Trifft dich dort, wo du gerade warst. Deine letzten Schritte sind gefährlicher als seine.", fall: "Prüfling 0 legt sich übereinander, bis nur noch eine Person daliegt. Sie atmet aus, zum ersten Mal.",
        skills: [
            fern("riss", "Haarriss", 4, 7.4, 78, 7, 5, { dtype: "energie", plan: "Hebt die Hand, zweimal, leicht versetzt.", hit: ["reisst einen Spalt auf, und du bist auf beiden Seiten", "trifft dich, bevor die Hand oben ist"], miss: "trifft jemanden, der du vorhin warst" }),
            nah("griff", "Kalter Griff", 3, 7, 76, { dtype: "energie", fx: { schock: [40, 1] }, plan: "Greift nach dir durch sich selbst hindurch.", hit: ["legt dir eine Hand auf die Brust, und sie geht zu tief", "hält dich fest, für die Dauer eines Fehlers"], miss: "greift eine Sekunde zu früh" }),
            gross("spur", "Wiederholung", 4, 14, { kind: "spur" }, { dtype: "energie", fx: { schock: [60, 1] }, plan: "Spult zurück. Jedes Feld, auf dem du zuletzt warst, geschieht gleich noch einmal.", hit: "lässt dich denselben Fehler zweimal machen", say: "wiederholt deine letzten Schritte, ohne dich zu fragen" }),
            gross("kreuz", "Überlagerung", 4, 14, { kind: "kreuz", len: 8, at: "ziel" }, { dtype: "energie", plan: "Steht an zwei Orten. Dazwischen verlaufen die markierten Linien.", hit: "faltet dich an der falschen Stelle", say: "legt zwei Räume übereinander" }),
            gross("haelfte", "Halbes Protokoll", 5, 13, { kind: "haelfte" }, { dtype: "energie", plan: "Streicht eine Hälfte des Raums durch. Steh auf der anderen.", hit: "streicht dich mit durch", say: "löscht die halbe Seite" }),
            skill("versetzen", "sprungstelle", "Sprungstelle", { ap: 2, wait: 2, plan: "Flackert. Gleich steht er anderswo.", say: "war nie dort, wo er eben stand" })
        ],
        phases: [
            { at: 1, order: ["spur", "angriff", "kreuz", "sprungstelle"] },
            { at: 0.6, order: ["haelfte", "spur", "sprungstelle", "kreuz"], say: "«Das hatten wir schon», sagt Prüfling 0. «Diesmal gewinnst du nicht.»" },
            { at: 0.28, order: ["kreuz", "haelfte", "spur"], gain: { ap: 1, dmg: 14 }, say: "Drei Prüflinge schauen dich an. Zwei davon sehen traurig aus." }
        ] }),
    F("b_hausm", "Der Hausmeister", ["Der Hausmeister", "den Hausmeister", "dem Hausmeister"], "maschine", "brocken", 140, 22, 0, 7, 8.8, {
        boss: true, text: "Räumt den Saal in Hälften und Streifen. Er hat für jede Tür einen Schlüssel und für dich einen Eimer.", fall: "Der Hausmeister hängt den Schlüsselbund an den Haken. Das Licht im Flur geht aus, Lampe um Lampe.",
        skills: [
            nah("arme", "Viele Arme", 4, 3.6, 74, { shots: 3, plan: "Vier Arme wischen, zwei greifen.", hit: ["wischt dich mit drei Armen gleichzeitig", "räumt dich zur Seite und noch einmal zur Seite"], miss: "poliert die Stelle, an der du standst" }),
            fern("schluessel", "Schlüsselwurf", 4, 6.4, 74, 6, 4, { fx: { fessel: [40, 1] }, plan: "Sucht am Bund einen schweren Schlüssel aus.", hit: ["nagelt dir den Mantel mit einem Schlüssel an den Boden", "wirft, und der Schlüssel dreht sich in dir um"], miss: "wirft einen Schlüssel, irgendwo geht eine Tür auf" }),
            gross("feudel", "Grossreinemachen", 5, 14, { kind: "haelfte" }, { plan: "Fährt die breiten Wischer aus. Die markierte Hälfte wird gleich geputzt.", hit: "wischt mit dir den Boden", say: "putzt den halben Saal in einem Zug" }),
            gross("bohnern", "Bohnern", 4, 13, { kind: "reihen", n: 3 }, { push: 1, plan: "Setzt die Walze auf. Sie rollt über die markierten Reihen.", hit: "bohnert über dich hinweg", say: "zieht eine glänzende Bahn" }),
            gross("lauge", "Lauge", 4, 9, { kind: "streu", n: 8, at: "ziel" }, { dtype: "gift", zone: "gift", plan: "Kippt den Eimer. Auf den markierten Feldern bleibt etwas Scharfes stehen.", hit: "giesst dir Lauge über die Stiefel", say: "kippt Lauge aus, es riecht nach Zitrone und Ende" }),
            skill("rufen", "putzkolonne", "Putzkolonne", { ap: 4, who: ["kehrdrohne"], n: 1, most: 2, wait: 4, plan: "Drückt einen Knopf. Eine Klappe in der Wand öffnet sich.", say: "ruft die Putzkolonne" })
        ],
        phases: [
            { at: 1, order: ["bohnern", "angriff", "lauge", "putzkolonne"] },
            { at: 0.6, order: ["feudel", "lauge", "bohnern", "putzkolonne"], say: "«Nachtruhe», sagt der Hausmeister und dimmt das Licht. «Sie sind noch auf.»" },
            { at: 0.28, order: ["feudel", "bohnern"], gain: { ap: 1, dmg: 14, armor: -30 }, say: "Der Hausmeister lässt die Schlüssel fallen und nimmt alle Hände frei." }
        ] }),
    F("b_nadel", "Nadelherz", ["Das Nadelherz", "das Nadelherz", "dem Nadelherz"], "maschine", "waechter", 150, 16, 0, 8, 9.4, {
        boss: true, res: { energie: 25 }, traits: ["fest"], text: "Es rührt sich nicht. Es schlägt in Ringen, einmal nahe, einmal fern. Lern den Takt.", fall: "Das Nadelherz setzt einen Schlag aus. Dann noch einen. Du zählst mit, bis nichts mehr zu zählen ist.",
        skills: [
            fern("faser", "Kabelpeitsche", 4, 7.2, 78, 9, 6, { pull: 2, plan: "Ein Kabel hebt den Kopf und wittert.", hit: ["schlägt mit einem Kabel zu und zieht dich näher", "bohrt dir ein loses Ende in den Arm"], miss: "peitscht Funken aus dem Boden" }),
            gross("puls", "Naher Schlag", 4, 15, { kind: "ring", from: 0, to: 3 }, { dtype: "energie", push: 1, plan: "Zieht sich zusammen. Der nächste Schlag trifft alles in seiner Nähe.", hit: "drückt dir das Herz in den falschen Takt", say: "schlägt, und die Nähe wird unmöglich" }),
            gross("fernpuls", "Ferner Schlag", 4, 15, { kind: "ring", from: 4, to: 8 }, { dtype: "energie", plan: "Dehnt sich aus. Der nächste Schlag trifft alles, was weit weg steht.", hit: "holt dich in der Ferne ein", say: "schlägt, und nur die Nähe bleibt verschont" }),
            gross("obertoene", "Obertöne", 4, 13, { kind: "schach" }, { dtype: "energie", plan: "Summt in zwei Tönen. Jedes zweite Feld wird gleich mitschwingen.", hit: "lässt dich mitschwingen, bis etwas reisst", say: "singt, und der Boden singt mit" }),
            gross("kabel", "Kabelgewitter", 4, 12, { kind: "streu", n: 5, r: 1, at: "ziel" }, { fx: { frost: [80, 1] }, plan: "Kabel lösen sich von der Decke, über den markierten Feldern.", hit: "begräbt dich unter Kabeln", say: "lässt seine Kabel fallen" }),
            skill("rufen", "pilger", "Pilger", { ap: 4, who: ["aschekind", "aschekind", "tonrufer"], n: 1, most: 2, wait: 4, plan: "Ruft ohne Stimme. Unten auf der Treppe setzt sich jemand in Bewegung.", say: "ruft, und die Pilger kommen" })
        ],
        phases: [
            { at: 1, order: ["puls", "fernpuls", "angriff", "pilger"] },
            { at: 0.6, order: ["obertoene", "puls", "fernpuls", "pilger", "kabel"], say: "Das Nadelherz schlägt schneller. Draussen gehen in der Ebene alle Uhren einen Augenblick lang." },
            { at: 0.28, order: ["puls", "kabel", "fernpuls", "obertoene"], gain: { dmg: 15 }, say: "Zwischen den Schlägen hörst du deinen Namen. Es hat ihn von dir gelernt." }
        ] })
]

// peculiarities of ordinary opponents and bosses
export const TRAITS_FOE = {
    rudel: { name: "Rudel", text: "Trifft besser für jedes andere Tier, das neben dir steht." },
    ruecken: { name: "Offene Seite", text: "Richtet mehr Schaden an, wenn du ohne Deckung stehst." },
    schwarm: { name: "Schwarm", text: "Wird schwächer, je weniger davon übrig ist. Explosionen treffen ihn doppelt." },
    fliegt: { name: "Fliegt", text: "Schlamm, Gebüsch, Minen und brennender Boden halten ihn nicht auf." },
    splitter: { name: "Zerspringt", text: "Beim Tod fliegen Splitter auf die Nachbarfelder." },
    schild: { name: "Schild", text: "Schüsse aus drei oder mehr Feldern richten weniger Schaden an." },
    deckt: { name: "Wandelnde Deckung", text: "Verbündete auf den Nachbarfeldern haben halbe Deckung." },
    netz: { name: "Tarnnetz", text: "Schwerer zu treffen, solange er sich nicht bewegt hat." },
    fest: { name: "Fest montiert", text: "Kann sich nicht bewegen und nicht verschoben werden." },
    bombe: { name: "Sprengladung", text: "Explodiert, wenn sie zerstört wird. Das trifft alle, auch ihre Freunde." },
    rausch: { name: "Rausch", text: "Unter 40 % Leben richtet es deutlich mehr Schaden an." },
    glutspur: { name: "Glutspur", text: "Hinterlässt Feuer, wo er geht." },
    wurzelt: { name: "Verwurzelt", text: "Heilt zu Rundenbeginn im Gebüsch, solange er nicht brennt." },
    spiegel: { name: "Spiegelnd", text: "Wirft einen Teil des Schadens von Schüssen zurück." }
}

// Elite traits from danger level II, in the grey area and for elite opponents. Numbers: ELITE in ../balance/kampf.mjs
//   display: "Awfull, armoured" · not: does not suit these families
export const ELITES = [
    { id: "gepanzert", name: "gepanzert", text: "Deutlich mehr Rüstung. Durchschlag und Energie helfen." },
    { id: "rasend", name: "rasend", text: "Ein Aktionspunkt mehr und härtere Schläge." },
    { id: "zaeh", name: "zäh", text: "Viel mehr Leben." },
    { id: "nachwachsend", name: "nachwachsend", text: "Heilt jede Runde etwas. Brand und Gift verhindern es." },
    { id: "giftig", name: "giftig", text: "Angriffe vergiften." },
    { id: "glut", name: "glühend", text: "Angriffe setzen in Brand, Feuer schadet kaum. Beim Tod brennt der Boden.", not: ["maschine"] },
    { id: "geladen", name: "geladen", text: "Angriffe betäuben. Beim Tod entlädt sich der Rest auf die Nachbarfelder." },
    { id: "huschend", name: "huschend", text: "Weicht viel besser aus." },
    { id: "spiegelnd", name: "spiegelnd", text: "Wirft einen Teil des Schadens von Schüssen zurück." },
    { id: "anfuehrend", name: "anführend", text: "Stachelt alle anderen an. Sie schlagen härter zu." },
    { id: "verhuellt", name: "verhüllt", text: "Der erste Treffer richtet nur die Hälfte an." },
    { id: "splitternd", name: "splitternd", text: "Zerspringt beim Tod und trifft die Nachbarfelder." }
]

// allies of the player character
export const ALLIES = {
    geschuetz: { id: "geschuetz", name: "Dein Geschütz", forms: ["Dein Geschütz", "dein Geschütz", "deinem Geschütz"], fam: "maschine", text: "Schiesst selbständig auf den Gegner, den es am besten trifft.", fall: "Dein Geschütz kippt um und beschwert sich nicht." },
    soeldner: { id: "soeldner", name: "Söldner", forms: ["Der Söldner", "den Söldner", "dem Söldner"], fam: "mensch", text: "Kämpft für dich, solange die Marken reichen.", fall: "Der Söldner geht zu Boden. Sein Vertrag regelt diesen Fall." }
}

const index = list => { const out = {}; for (const one of list) out[one.id] = one; return out }
const FOE_BY = index(FOES), ELITE_BY = index(ELITES)
const own = (table, id) => Object.prototype.hasOwnProperty.call(table, id) ? table[id] : null
export const foe = id => own(FOE_BY, id) || own(ALLIES, id)
// Second sentence for opponents you meet often. fallOf alternates by the number in the fight, so two identical ones side by side do not fall identically
const FALL_TOO = {
    aschhund: "Der Aschhund knurrt noch einmal, schon ohne Überzeugung.", borkenkeiler: "Der Borkenkeiler rutscht aus und bleibt liegen, wo die Furche endet.", spuckkroete: "Die Spuckkröte schluckt, zum ersten Mal, und kippt.",
    krallenlaeufer: "Der Krallenläufer tastet nach einem Schatten, der nicht mehr seiner ist.", motten: "Der Schwarm zerfällt in lauter einzelne Falter, und einzeln sind sie nichts.", moosmutter: "Die Moosmutter atmet Sporen aus und dann nichts mehr.",
    pluenderer: "Der Plünderer sagt «Moment», aber es kommt keiner mehr.", rostschuetzin: "Die Rostschützin zählt noch ihre Patronen. Es sind genug übrig.", brandwerfer: "Dem Brandwerfer geht das Feuer aus, dann die Luft.", tuersteher: "Der Türsteher gibt den Weg frei.",
    fernblick: "Oben blitzt noch einmal Glas in der Sonne, dann nicht mehr.", deserteur: "Der Deserteur legt die Waffe ab, ordentlich, und sich daneben.",
    kehrdrohne: "Die Kehrdrohne meldet «Behälter voll» und schaltet sich ab.", wachgeschuetz: "Das Wachgeschütz klickt leer weiter, immer langsamer.", schreiter: "Im Schreiter fällt etwas Schweres um, und er steht still.", flickspinne: "Die Flickspinne sucht noch das passende Teil für sich selbst.",
    rollbombe: "Die Rollbombe rollt aus und hat vergessen, wofür.", aschekind: "Vom Aschekind bleibt ein kleiner grauer Haufen, noch warm.", tonrufer: "Dem Tonrufer bricht die Stimme, und der Rest folgt.", gluttraeger: "Der Glutträger verlischt von den Händen her."
}
export const fallOf = (id, n) => n % 2 && own(FALL_TOO, id) || foe(id).fall
export const eliteTrait = id => own(ELITE_BY, id)
export const isBoss = id => { const one = own(FOE_BY, id); return !!(one && one.boss) }
export const skillOf = (kind, id) => { const one = foe(kind); return one && one.skills ? one.skills.find(s => s.id === id) || null : null }
