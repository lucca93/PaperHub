// Contracts: repeatable templates per faction and kind, four fixed series of five contracts, additional conditions, wanted posters.
// Numbers (count, reward, reputation): ../balance/auftrag.mjs
//
// Substitutions in the text: {n} count · {gegner} {gegnern} plural of the target · {ziel} name on the wanted poster · {ware} required resources
//   {in} "in the Salt pans" · {In} at the start of a sentence · {nach} "into the Salt pans" · {name} name of the player character
// place, say: name and image of the special location on the route map (data for trip.mission) · scene: image · task: what has to be done there
//   guard: the find or the puzzle is guarded, you fight first · ward: what has to be protected on an escort (faehigkeiten.mjs WARDS), otherwise a wagon

export const KINDS = [
    { id: "jagd", name: "Jagd", verb: "Besondere Gegner besiegen", sign: "ziel" }, { id: "sammeln", name: "Lieferung", verb: "Material sammeln", sign: "kiste" },
    { id: "bergen", name: "Bergung", verb: "Ausrüstung bergen", sign: "rucksack" }, { id: "schutz", name: "Geleit", verb: "Händler schützen", sign: "schild" },
    { id: "erobern", name: "Eroberung", verb: "Stützpunkte erobern", sign: "fahne" }, { id: "retten", name: "Rettung", verb: "Überlebende finden", sign: "hand" },
    { id: "daten", name: "Sicherung", verb: "Forschungsdaten sichern", sign: "buch" }
]

// place phrases in the sentence
export const WHERE = {
    rosthain: ["in Rosthain", "nach Rosthain"], kraehenwald: ["im Krähenwald", "in den Krähenwald"], gleis7: ["im Güterbahnhof Sieben", "zum Güterbahnhof Sieben"], salz: ["in den Salzpfannen", "in die Salzpfannen"],
    eisenmund: ["im Hüttenwerk Eisenmund", "ins Hüttenwerk Eisenmund"], halmen: ["im Versunkenen Halmen", "ins Versunkene Halmen"], dornwall: ["in Fort Dornwall", "nach Fort Dornwall"], glasfelder: ["in den Gläsernen Feldern", "in die Gläsernen Felder"],
    graupass: ["auf dem Graupass", "auf den Graupass"], morgenrot: ["im Institut Morgenrot", "ins Institut Morgenrot"], tiefenruh: ["im Bunker Tiefenruh", "in den Bunker Tiefenruh"], nadel: ["in der Nadel", "in die Nadel"], grauzone: ["in der Grauzone", "in die Grauzone"]
}
// plural: nominative and dative. name: what common parlance calls the one you know (wanted poster)
export const PREY = {
    aschhund: ["Aschhunde", "Aschhunden", "Hinkebein"], borkenkeiler: ["Borkenkeiler", "Borkenkeilern", "Die Schubkarre"], spuckkroete: ["Spuckkröten", "Spuckkröten", "Madame Galle"], krallenlaeufer: ["Krallenläufer", "Krallenläufern", "Der Lange"],
    motten: ["Mottenschwärme", "Mottenschwärmen", "Das Nachthemd"], moosmutter: ["Moosmütter", "Moosmüttern", "Grossmutter"], glashirsch: ["Glashirsche", "Glashirschen", "Kronleuchter"], pluenderer: ["Plünderer", "Plünderern", "Zinseszins"],
    rostschuetzin: ["Rostschützinnen", "Rostschützinnen", "Dreizehn Kerben"], brandwerfer: ["Brandwerfer", "Brandwerfern", "Onkel Phosphor"], tuersteher: ["Türsteher", "Türstehern", "Kein Eintritt"], fernblick: ["Fernblicke", "Fernblicken", "Der Nachbar"],
    kettenboss: ["Kettenhauptleute", "Kettenhauptleuten", "Das Megafon"], deserteur: ["Deserteure", "Deserteuren", "Hauptmann Niemand"], kehrdrohne: ["Kehrdrohnen", "Kehrdrohnen", "Nummer Sieben"], wachgeschuetz: ["Wachgeschütze", "Wachgeschützen", "Dauerauftrag"],
    schreiter: ["Schreiter", "Schreitern", "Der Möbelpacker"], flickspinne: ["Flickspinnen", "Flickspinnen", "Stopfnadel"], rollbombe: ["Rollbomben", "Rollbomben", "Das Osterei"], aschekind: ["Aschekinder", "Aschekindern", "Der Ministrant"],
    tonrufer: ["Tonrufer", "Tonrufern", "Sechs Uhr früh"], gluttraeger: ["Glutträger", "Glutträgern", "Grillmeister"]
}

// Additional conditions: whoever meets them gets more. Whoever misses them is still paid. at: number from QUEST_EXTRA, {at} in the text
export const EXTRAS = [
    { id: "ohnemittel", text: "Verwende auf der Expedition, die das Ziel bringt, im Kampf kein Verbrauchsmaterial." },
    { id: "leben", text: "Kehre danach mit mindestens {at} % der Lebenspunkte heim." },
    { id: "rasch", text: "Erreiche das Ziel spätestens am {at}. Tag nach der Annahme." },
    { id: "zuende", text: "Geh die Expedition, die das Ziel bringt, bis ans Ende ihres Wegs." },
    { id: "elite", text: "Besiege auf derselben Expedition einen Elitegegner." },
    { id: "nahkampf", text: "Besiege auf derselben Expedition mindestens {at} Gegner im Nahkampf." },
    { id: "zuegig", text: "Kein Kampf derselben Expedition dauert länger als {at} Runden." },
    { id: "ohnerast", text: "Verzichte auf derselben Expedition auf jeden Rastplatz." }
]

// Templates. prey: preferred opponent families, wanted: a single named elite opponent at a special location
const T = (id, faction, kind, who, title, text, done, more) => Object.assign({ id, faction, kind, who, title, text, done, task: null, place: null, say: null, scene: null, puzzle: null, guard: false, wanted: false, prey: null }, more || {})
export const TEMPLATES = [
    // ---- Chain guild
    T("g_jagd1", "gilde", "jagd", "n_oda", "Wegzoll",
        "«{n} {gegner} {in}, und alle halten sich für eine Zollstation. Ich habe nichts gegen Zoll, Schatz. Ich habe etwas gegen Konkurrenz.» Oda zahlt pro Kopf und will die Köpfe ausdrücklich nicht sehen.",
        "Oda streicht die Strecke im Buch von Rot auf Schwarz und vergisst, dir das Kleingeld vorzuzählen. Absichtlich.", { prey: ["mensch"] }),
    T("g_jagd2", "gilde", "jagd", "n_varga", "Steckbrief: «{ziel}»",
        "Varga schiebt dir ein Blatt über den Tisch, darauf ein schlechtes Bild und eine gute Summe. «{ziel}» treibt sich {in} herum und hat dreimal nicht bezahlt. «Beim ersten Mal ist es Not, beim zweiten Mal Frechheit. Beim dritten Mal ist es Werbung.»",
        "Varga nimmt das Blatt zurück und legt es auf einen Stapel. Der Stapel ist hoch und sehr ordentlich.", { wanted: true, prey: ["mensch"], task: "kampf", scene: "strasse", place: "Stammplatz von «{ziel}»", say: "Leere Dosen im Halbkreis, in der Mitte ein Sessel. Wer hier sitzt, erwartet Besuch und freut sich nicht darüber." }),
    T("g_sam1", "gilde", "sammeln", "n_oda", "Lieferverzug",
        "«Ich habe {ware} versprochen, und zwar jemandem, der zweimal fragt, bevor er schiesst. Er hat schon einmal gefragt.» Oda legt Marken auf den Tisch, nimmt zwei zurück, legt eine wieder hin.",
        "Die Ware geht noch in derselben Stunde weiter. Wohin, sagt Oda nicht. Sie sagt nur, dass jetzt wieder höflich gefragt wird."),
    T("g_sam2", "gilde", "sammeln", "n_varga", "Kleine Verknappung",
        "Varga möchte, dass {ware} für etwa zwei Wochen vom Markt verschwinden. «Das ist kein Betrug. Ich wecke nur das Interesse.» Du sollst liefern und nicht darüber reden. Das Nichtreden ist im Preis enthalten.",
        "Drei Tage später kostet alles das Doppelte. Varga schickt dir eine Flasche und keinen Absender."),
    T("g_ber1", "gilde", "bergen", "n_oda", "Das blaue Band",
        "Ein Karren der Gilde steht {in}, die Räder ab, die Ladung dran. «Der Fahrer ist wohlauf, er sitzt nebenan und weint. Die Kiste mit dem blauen Band ist nicht wohlauf. Bring mir die Kiste. Und schau nicht hinein, es würde dir nur leidtun.»",
        "Oda löst das Band, sieht hinein und knüpft es wieder zu. «Alles da», sagt sie. Du hörst, dass sie zum ersten Mal seit Langem ausatmet.", { task: "fund", scene: "haendler", place: "Karren ohne Räder", say: "Die Plane ist festgezurrt. Die Kiste mit dem blauen Band liegt zuunterst, wie immer in solchen Fällen." }),
    T("g_ber2", "gilde", "bergen", "n_varga", "Das Pfand",
        "Jemand hat bei Varga ein Pfand hinterlegt, und jemand anderes hat es aus ihrem Tresor geholt. Jetzt liegt es {in}. «Ich will es nicht behalten», sagt sie. «Ich will nur, dass man weiss, dass ich es wieder habe.»",
        "Varga stellt das Pfand ins Fenster, mit Preisschild. Der Preis ist absurd. Das ist die Nachricht.", { task: "fund", guard: true, scene: "keller", place: "Fremder Tresorraum", say: "Ein Vorhang statt einer Tür, dahinter Regale voller Dinge, die anderen Leuten fehlen. Jemand passt darauf auf." }),
    T("g_sch1", "gilde", "schutz", "n_oda", "Der langsame Wagen",
        "Ein Wagenzug der Gilde muss {in} rasten, weil ein Rad gewechselt wird. «Eine Viertelstunde», sagt Oda. «In einer Viertelstunde kann man eine Firma gründen oder ausgeraubt werden. Sorg dafür, dass es bei der Firma bleibt.»",
        "Das Rad sitzt. Der Fahrer schenkt dir das alte. Du weisst nicht, was du damit sollst, aber er sieht so zufrieden aus.", { task: "kampf", scene: "haendler", place: "Rastender Wagenzug", say: "Drei Wagen, ein Wagenheber, viel Gefluche. Am Rand des Lichts zählt jemand die Wagen mit." }),
    T("g_sch2", "gilde", "schutz", "n_varga", "Diskrete Kundschaft",
        "In der Sänfte sitzt jemand, dessen Namen du nicht erfährst. «Du wirst dich fragen, wer das ist», sagt Varga. «Frag dich leise.» {In} wartet die Übergabe, und dort wartet erfahrungsgemäss nicht nur eine Partei.",
        "Aus der Sänfte reicht eine behandschuhte Hand eine Münze, die nirgends mehr gilt. Du behältst sie trotzdem.", { task: "kampf", scene: "bruecke", place: "Ort der Übergabe", ward: "saenfte", say: "Die Sänfte steht mitten auf dem Platz. Der Vorhang bewegt sich. Die Büsche auch." }),
    T("g_ero1", "gilde", "erobern", "n_varga", "Vermietet ist vermietet",
        "«Das Haus gehört mir», sagt Varga und meint eine befestigte Stellung {in}. «Die jetzigen Bewohner haben keinen Vertrag. Ich habe ihnen einen angeboten. Sie haben ihn zurückgeschickt, mit dem Boten daran.»",
        "Am Tag darauf hängt ein Schild an der Tür: «Lager zu vermieten. Ruhige Lage.»", { task: "kampf", scene: "haus", place: "Besetztes Lagerhaus", say: "Sandsäcke in den Fenstern, Wäsche auf der Leine. Man hat sich hier eingerichtet und möchte bleiben." }),
    T("g_ero2", "gilde", "erobern", "n_oda", "Die zweite Schranke",
        "Auf der Strecke steht {in} eine Schranke, die gestern noch nicht dort stand. «Der Betrag ist fair», sagt Oda. «Das ist es ja. Wenn die Leute erst einmal merken, dass Zoll auch fair geht, bin ich in einem Jahr fertig.»",
        "Oda lässt die Schranke abbauen und hebt die Preistafel auf. «Zum Studium», sagt sie.", { task: "kampf", scene: "strasse", place: "Neue Zollschranke", say: "Ein Balken, ein Fass, ein Tarif mit Kinderermässigung. Dahinter Leute, die ihre Geschäftsidee verteidigen werden." }),
    T("g_ret1", "gilde", "retten", "n_oda", "Der Lehrling",
        "«Er ist vierzehn und wollte beweisen, dass er allein liefern kann», sagt Oda. «Er kann es. Er ist {in} angekommen, nur zurück ist er nicht.» Sie zählt etwas, das keine Marken sind. «Zieh es mir ab. Aber bring ihn.»",
        "Der Lehrling hat die Quittung dabei, unterschrieben und trocken. Oda liest sie sehr lange, bis ihr Auge wieder zu gebrauchen ist.", { task: "kampf", scene: "keller", place: "Verriegelter Keller", say: "Hinter der Tür sagt eine Stimme das Einmaleins auf, um nicht zu weinen. Vor der Tür scharrt etwas." }),
    T("g_ret2", "gilde", "retten", "n_varga", "Zahlungsunfähig",
        "Ein Schuldner der Gilde hat sich {in} so gut versteckt, dass er nicht mehr herausfindet. «Tot zahlt er nicht», sagt Varga. «Verletzt zahlt er spät. Bring ihn mir in dem Zustand, in dem er unterschreiben kann.»",
        "Varga erlässt ihm die Hälfte. Die andere Hälfte heisst jetzt anders und läuft länger.", { task: "raetsel", puzzle: "schalter", scene: "tresor", place: "Schutzraum von innen", say: "Er hat die Stahltür hinter sich zugezogen und das Licht ausgemacht, um Strom zu sparen. Jetzt geht beides nicht mehr." }),
    T("g_dat1", "gilde", "daten", "n_oda", "Alte Preise",
        "{In} steht noch der Rechner eines Grosshandels, mit allen Preisen von damals. «Weisst du, was ein Kaffee gekostet hat? Ich auch nicht. Aber wer es weiss, dem glauben die Leute alles andere auch.»",
        "Ein Kaffee kostete vier Marken zwanzig. Oda sitzt eine Weile vor der Zahl, als wäre es ein Gedicht.", { task: "raetsel", puzzle: "schloss", scene: "labor", place: "Kontor eines Grosshandels", say: "Der Bildschirm fragt nach einem Kennwort, höflich, seit einundsechzig Jahren." }),
    T("g_dat2", "gilde", "daten", "n_varga", "Wetten auf Regen",
        "Varga verkauft Wetterwetten und verliert ungern. {In} hat eine Messstation überlebt, die jeden Tag aufzeichnet. «Ich möchte nicht wissen, wie das Wetter wird», sagt sie. «Ich möchte es als Einzige wissen.»",
        "Die Kurven zeigen Regen, immer zur selben Stunde, über fünfzig Jahre. Varga schliesst das Wettbüro und eröffnet ein Geschäft für Schirme.", { task: "raetsel", puzzle: "rohre", scene: "funkmast", place: "Vergessene Messstation", say: "Der Zeiger kratzt noch, aber das Papier ist alle. Erst muss der Druck in den Leitungen wieder stimmen." }),

    // ---- Brick bandage
    T("z_jagd1", "ziegel", "jagd", "n_jarek", "Gezählt für März",
        "«{n} {gegner}. Sie kommen {in} aus dem Gestrüpp und holen, was wir für März gezählt haben.» Jarek hat eine Liste, was fehlt. Es stehen auch zwei Hunde darauf, mit Namen.",
        "Jarek hängt die Liste ab. Die beiden Namen schneidet er vorher heraus und legt sie zu den warmen Steinen auf den Ofen.", { prey: ["tier"] }),
    T("z_jagd2", "ziegel", "jagd", "n_hedwig", "Steckbrief: «{ziel}»",
        "«Was wir wieder loswerden wollen, bekommt bei uns keinen Namen», sagt Hedwig. «Das da {in} heisst inzwischen ‹{ziel}›. Die Kinder spielen es nach. Also wird es Zeit.»",
        "Die Kinder spielen jetzt dich. Ein Mädchen mit Topf auf dem Kopf gewinnt meistens.", { wanted: true, prey: ["tier"], task: "kampf", scene: "wald", place: "Revier von «{ziel}»", say: "Kein Vogel, kein Halm, der sich bewegt. Auf dem Boden liegen Dinge, die Kinder verlieren, wenn sie rennen." }),
    T("z_sam1", "ziegel", "sammeln", "n_jarek", "Für die Nordwand",
        "«{ware}. Nicht für mich, für die Nordwand. Sie hat einen Riss, und durch den Riss sieht man den Wald.» Jarek macht mit der Hand vor, wie breit. Beim Abschied macht er es noch einmal vor, etwas breiter.",
        "Der Riss ist zu. Auf der Innenseite hat jemand den Wald aufgemalt, damit er nicht fehlt."),
    T("z_sam2", "ziegel", "sammeln", "n_hedwig", "Die Kiste mit dem Schlitz",
        "Im Versammlungshaus steht eine Kiste, in die wirft, wer etwas entbehren kann. Für den Winter fehlen {ware}. «Es ist freiwillig», sagt Hedwig. «Wir schauen nur alle, wer hingeht.»",
        "Beim Einwerfen schaut niemand hin. Alle schauen sehr deutlich nicht hin. Am Abend steht ein Topf vor deiner Tür."),
    T("z_ber1", "ziegel", "bergen", "n_jarek", "Eingemauert",
        "«Mein Grossvater hat sein bestes Werkzeug {in} eingemauert, damit es keiner stiehlt. Gute Idee. Er ist vor dem Auspacken gestorben.» Jarek zeichnet die Wand auf, Stein für Stein. «Der richtige sieht ein wenig stolz aus.»",
        "Jarek wiegt die Kelle in der Hand und mauert damit sofort drei Steine, irgendwohin, in den Hof. Sie stehen seither dort. Niemand fragt.", { task: "fund", scene: "werkhalle", place: "Grossvaters Wand", say: "Eine Wand, die nichts trägt und niemanden schützt, aber sehr gut gemauert ist. Der dritte Stein von links sitzt eine Spur zu gerade." }),
    T("z_ber2", "ziegel", "bergen", "n_hedwig", "Glocke, gebraucht",
        "Eine der Siedlungen hat beim Umzug ihre Alarmglocke verloren. Sie liegt {in}, halb im Boden. «Ohne Glocke merken wir erst beim Frühstück, dass etwas ist», sagt Hedwig. «Das ist zu spät und verdirbt das Frühstück.»",
        "Zur Probe wird einmal geläutet. Im ganzen Tal stehen Leute auf und ziehen Schuhe an. Hedwig ist sehr zufrieden.", { task: "fund", guard: true, scene: "schrein", place: "Gestürzter Glockenstuhl", say: "Die Glocke liegt auf der Seite, und etwas hat darin geschlafen. Es ist noch warm. Es ist noch hier." }),
    T("z_sch1", "ziegel", "schutz", "n_hedwig", "Saatgut",
        "Der Händler mit dem Saatgut kommt {in} nicht weiter. «Auf dem Wagen liegt nächstes Jahr», sagt Hedwig. «Er fährt nicht schneller, als ich gehe, und er redet mit den Säcken. Pass auf beide auf.»",
        "Der Händler zählt die Säcke, dann zählt er sie noch einmal beim Namen. Keiner fehlt.", { task: "kampf", scene: "haendler", place: "Wagen mit Saatgut", say: "Der Händler hat die Säcke zugedeckt und sich davorgesetzt, mit einem Besen. Er ist entschlossen, den Besen zu benutzen." }),
    T("z_sch2", "ziegel", "schutz", "n_jarek", "Der Ofensetzer",
        "«Es gibt noch einen, der Kachelöfen bauen kann, und der sitzt {in} fest, mitsamt Kacheln», sagt Jarek. «Händler nennt er sich. Ich nenne ihn den Winter. Wenn er nicht ankommt, haben wir einen.»",
        "Am selben Abend steht der erste Ofen. Er zieht. Jarek sieht hinein, als liefe dort etwas Spannendes.", { task: "kampf", scene: "bruecke", place: "Karren voller Kacheln", ward: "karren", say: "Jede Kachel ist einzeln in Stroh gewickelt. Der Ofensetzer selbst nicht, er steht vorn und ruft, man solle bitte leise schiessen." }),
    T("z_ero1", "ziegel", "erobern", "n_jarek", "Guter Boden",
        "«{In} ist Lehm unter dem Schutt. Fetter Lehm. Und oben drauf sitzt ein Haufen Gesindel und merkt es nicht einmal.» Jarek hat die Grundmauern bereits gezeichnet. Die Vertreibung überlässt er dir, das ist nicht sein Fach.",
        "Noch bevor der Rauch weg ist, steckt Jarek vier Pflöcke und spannt eine Schnur. «Hier die Küche», sagt er.", { task: "kampf", scene: "strasse", place: "Lager auf dem Lehm", say: "Zelte, ein Feuer, ein Wachposten, der gähnt. Unter seinen Stiefeln liegt eine Siedlung für zweihundert Leute, sagt Jarek." }),
    T("z_ero2", "ziegel", "erobern", "n_hedwig", "Die Mühle",
        "{In} steht eine Mühle, die noch dreht, und darin sitzen Leute, die kein Korn haben. «Wir haben Korn und keine Mühle», sagt Hedwig. «Ich habe ihnen vorgerechnet, dass das zusammenpasst. Sie haben aus dem Fenster geantwortet, mit Schrot.»",
        "Das erste Mehl ist grau und ein wenig nach Pulver. Es wird trotzdem ein Kuchen daraus.", { task: "kampf", scene: "werkhalle", place: "Besetzte Mühle", say: "Das Rad dreht sich leer und seufzt dabei. Hinter jedem Fenster steht jemand, der auf etwas wartet, das nicht du bist." }),
    T("z_ret1", "ziegel", "retten", "n_hedwig", "Pilze",
        "Fünf Leute sind {nach} gegangen, um Pilze zu suchen. «Ich habe gesagt, dort gibt es keine», sagt Hedwig. «Sie haben gesagt, darum sucht dort auch niemand.» Sie hat fünf Teller auf den Tisch gestellt und räumt sie nicht weg.",
        "Fünf Teller, fünf Leute und ein Korb voller Pilze. Hedwig prüft jeden einzelnen. Auch die Leute.", { task: "kampf", scene: "wald", place: "Der umstellte Baum", say: "Fünf Menschen sitzen auf einem Ast, der für drei gewachsen ist. Unten wird gewartet, geduldig und mit Speichel." }),
    T("z_ret2", "ziegel", "retten", "n_jarek", "Klopfzeichen",
        "«Eingestürzt», sagt Jarek. «{In}. Zwei drunter. Sie klopfen, also sind sie zu zweit, einer allein klopft anders.» Er gibt dir einen Hammer. «Klopf zurück. Dann wissen sie, dass jemand zählt.»",
        "Der eine sagt danke, der andere sagt nichts und hält einfach deinen Ärmel fest, bis zum Tor.", { task: "raetsel", puzzle: "rohre", scene: "keller", place: "Eingestürzter Gang", say: "Zwischen den Steinen laufen Leitungen, und eine davon führt Luft zu ihnen. Wenn du herausfindest, welche, halten sie durch, bis der Schutt weg ist." }),
    T("z_dat1", "ziegel", "daten", "n_jarek", "Bodenkarten",
        "«Vor dem Ton hat jemand das ganze Land angebohrt und aufgeschrieben, was drunter ist», sagt Jarek. Das Archiv liegt {in}. «Ich baue seit vierzig Jahren auf Verdacht. Ich möchte einmal in meinem Leben auf Wissen bauen.»",
        "Jarek breitet die Karten auf dem Boden aus und kriecht darauf herum wie ein Kind. Zweimal hört man ihn lachen.", { task: "raetsel", puzzle: "schloss", scene: "tresor", place: "Archiv der Vermessung", say: "Stahlschränke, Kartenrollen, ein Zeichenschloss. Jemand hat auf das Schloss geschrieben: «Bitte Hände waschen.»" }),
    T("z_dat2", "ziegel", "daten", "n_hedwig", "Verzeichnis der Brunnen",
        "Die alte Wasserbehörde kannte jeden Brunnen des Landes mit Tiefe und Güte. Ihre Schränke stehen noch {in}. «Wir haben neun», sagt Hedwig. «Es waren einmal vierhundert. Die anderen sind ja nicht weggelaufen.»",
        "Hedwig liest die Namen der Brunnen vor, abends, statt einer Geschichte. Nach der vierten Seite schlafen alle, ganz ohne Ton.", { task: "raetsel", puzzle: "rohre", guard: true, scene: "amt", place: "Amt für Wasser", say: "Der Aktenraum steht unter Wasser, sinnigerweise. Erst muss es ablaufen. Vorher müssen die gehen, die darin wohnen." }),

    // ---- Lamp orders
    T("l_jagd1", "lampe", "jagd", "n_fenna", "Bitte nicht durchlöchert",
        "«Ich brauche die Speicher von {n} {gegnern}, also, nicht durchlöchert, obwohl, durchlöchert geht auch, nur nicht verbrannt.» {In} laufen sie noch nach dem alten Plan, und Fenna möchte wissen, wer ihn zuletzt geändert hat.",
        "Fenna sortiert die Speicher nach Einschusslöchern. «Das hier», sagt sie zu einem besonders kaputten, «das hier ist interessant.»", { prey: ["maschine"] }),
    T("l_jagd2", "lampe", "jagd", "n_lucian", "Steckbrief: «{ziel}»",
        "Im Register des Ordens gibt es ein Kapitel mit der Überschrift «Bedauerliches». «{ziel}», gesichtet {in}, steht dort zweimal. «Einmal wegen der Dinge, die geschehen sind», sagt Lucian. «Einmal, weil wir sie hätten verhindern können.»",
        "Lucian macht hinter den ersten Eintrag einen Haken. Den zweiten lässt er stehen.", { wanted: true, prey: ["maschine", "asche", "tier"], task: "kampf", scene: "sturm", place: "Letzte Sichtung von «{ziel}»", say: "Jemand vom Orden hat hier ein Fähnchen in den Boden gesteckt, mit Datum und Uhrzeit. Vom Jemand ist nur das Fähnchen übrig." }),
    T("l_sam1", "lampe", "sammeln", "n_fenna", "Für den zweiten Versuch",
        "«Für den Versuch brauche ich {ware}, also eigentlich die Hälfte, aber die andere Hälfte geht beim ersten Mal immer kaputt.» Fenna hat seit gestern keine Augenbrauen mehr. Sie erwähnt es nicht, also erwähnst du es auch nicht.",
        "Man hört den Knall bis zu dir. Kurz darauf kommt eine Karte: «Hat funktioniert. Beim dritten Mal.»"),
    T("l_sam2", "lampe", "sammeln", "n_lucian", "Abschrift in Metall",
        "Papier hält hundert Jahre, Metall hält länger. Der Orden giesst seine wichtigsten Seiten um und bittet um {ware}. «Wir haben abgestimmt, welche Seiten wichtig sind», sagt Lucian. Die Laterne flackert. «Es gab eine Rauferei.»",
        "Die erste Platte ist fertig. Es ist ein Rezept für Brot. «Es war knapp», sagt Lucian, «aber wir haben uns richtig entschieden.»"),
    T("l_ber1", "lampe", "bergen", "n_lucian", "Leihfrist",
        "Der Orden hat vor neunzehn Jahren ein Messgerät verliehen. Die Person hat sich damit {in} niedergelassen und ist nicht mehr zu sprechen. «Die Gebühr erlassen wir», sagt Lucian. «Das Gerät hätten wir gern.»",
        "Im Gehäuse steckt ein Zettel: «Verzeihung für die Verspätung. Es war so schön, etwas zu wissen.» Lucian heftet ihn an die Leihkarte.", { task: "fund", scene: "haus", place: "Einsames Haus mit Antenne", say: "Neunzehn Kalender an der Wand, jeder Tag ein Messwert. Das Gerät steht auf dem Nachttisch, abgestaubt." }),
    T("l_ber2", "lampe", "bergen", "n_fenna", "Es summt in Fis",
        "«Da liegt etwas {in}, das kein Institut gebaut hat und keine Armee, und es summt in Fis.» Fenna hat ein Kissen dabei, um es darauf zu transportieren. «Nicht schütteln. Und wenn es aufhört zu summen, also, dann bitte rennen.»",
        "Es summt inzwischen in G. Fenna hält das für ein Kompliment.", { task: "fund", guard: true, scene: "labor", place: "Summender Kasten", say: "Rund um den Kasten liegt kein Staub. Was sich hier herumtreibt, macht einen Bogen darum. Um dich nicht." }),
    T("l_sch1", "lampe", "schutz", "n_lucian", "Der Bücherwagen",
        "Zweimal im Jahr kommt eine Händlerin, die nur Bücher führt. «Sie verlangt nichts», sagt Lucian. «Sie fragt nur jedes Mal ab, was man aus dem letzten behalten hat.» Diesmal sitzt sie {in} fest. «Ich habe gelernt. Ich wäre bereit.»",
        "Die Händlerin prüft auch dich. Du bestehst knapp. Zur Belohnung darfst du an einem Einband riechen.", { task: "kampf", scene: "haendler", place: "Wagen voller Bücher", say: "Sie hat die dicksten Bände als Brustwehr gestapelt. «Band sieben bis zwölf», ruft sie. «Die liest ohnehin niemand.»" }),
    T("l_sch2", "lampe", "schutz", "n_fenna", "Röhren, sehr dünn",
        "«Neunzig Glasröhren», sagt Fenna. «Handgeblasen, unersetzlich, und der Händler fährt damit {in} über Kopfsteinpflaster, weil dort der Ausblick so schön ist.» Sie hält sich die Ohren zu, nur bei der Vorstellung.",
        "Achtundachtzig sind ganz. Fenna begräbt die anderen zwei hinter dem Labor, mit einer kleinen Rede.", { task: "kampf", scene: "bruecke", place: "Wagen auf Kopfsteinpflaster", say: "Aus dem Wagen klirrt es bei jedem Schritt. Wer Ohren hat, weiss jetzt, dass hier etwas Wertvolles steht." }),
    T("l_ero1", "lampe", "erobern", "n_fenna", "Relais Vier",
        "«Von Relais Vier hört man das halbe Land, also man würde es hören, wenn nicht Leute {in} im Schaltraum Fleisch räuchern würden.» Fenna spricht das Wort Fleisch aus, als sei es ein Kurzschluss.",
        "Der Schaltraum riecht noch immer nach Schinken. Fenna schreibt in den Bericht: «Störgeräusche behoben.»", { task: "kampf", scene: "funkmast", place: "Relais Vier", say: "Zwischen den Schalttafeln hängen Würste. Die Männer darunter wirken satt, bewaffnet und unmusikalisch." }),
    T("l_ero2", "lampe", "erobern", "n_lucian", "Lesesaal, zweckentfremdet",
        "{In} liegt ein alter Lesesaal. Die Leute, die jetzt dort hausen, heizen mit den Regalen. «Mit den Regalen», sagt Lucian leise. «Bei den Büchern sind sie noch nicht. Sie müssen dazu ans andere Ende des Raums. Ich bitte dich, dass sie dort nicht ankommen.»",
        "Es fehlen elf Regale und kein einziges Buch. Lucian sitzt eine Stunde auf dem Boden dazwischen, ohne zu lesen.", { task: "kampf", scene: "haus", place: "Der kalte Lesesaal", say: "Es riecht nach verbranntem Lack. Hinten im Dunkeln stehen noch acht Regale, vorn steht der Ofen, dazwischen stehen sie." }),
    T("l_ret1", "lampe", "retten", "n_lucian", "Feldforschung",
        "Zwei Novizen sollten {in} drei Tage lang Vögel zählen. «Es war als leichte Übung gedacht», sagt Lucian. «Vor sechs Tagen.» Die Laterne brennt, aber er sieht nicht hin. «Es gibt dort keine Vögel. Das hätten sie mir melden sollen.»",
        "«Null», sagt die eine Novizin zur Begrüssung. «Wir haben dreimal nachgezählt.» Lucian trägt die Null ein, eigenhändig, in Schönschrift.", { task: "kampf", scene: "wald", place: "Beobachtungszelt", say: "Ein Zelt, ein Fernrohr, zwei Köpfe. Was sie beobachten, hat inzwischen angefangen, zurückzuschauen." }),
    T("l_ret2", "lampe", "retten", "n_fenna", "Unter Glas",
        "«Mein alter Lehrer», sagt Fenna, und dann eine ganze Weile nichts. «Er hat sich {in} in eine Druckkammer eingeschlossen, um etwas zu messen. Das Ventil klemmt. Er schreibt mir Zettel und hält sie ans Fenster. Auf dem letzten steht: Keine Eile. Also, bitte beeil dich.»",
        "Der alte Mann kommt heraus, blinzelt und korrigiert als Erstes Fennas Haltung. Sie strahlt.", { task: "raetsel", puzzle: "rohre", scene: "labor", place: "Druckkammer mit Fenster", say: "Hinter dem Glas sitzt ein alter Mann und liest. Er blickt auf, hebt einen Zettel: «Zuerst das blaue Ventil. Glaube ich.»" }),
    T("l_dat1", "lampe", "daten", "n_lucian", "Band 14",
        "Die Institutsprotokolle umfassen dreissig Bände. Der Orden besitzt neunundzwanzig. «Band 14 fehlt seit jeher», sagt Lucian. «Man hat mir beigebracht, das nicht zu erwähnen. Er liegt {in}.» Die Laterne brennt ruhig. «Ich erwähne es hiermit.»",
        "Lucian stellt den Band in die Lücke. Er passt nicht, die anderen haben sich in all den Jahren breit gemacht. Es dauert, bis sie rücken.", { task: "raetsel", puzzle: "schloss", scene: "tresor", place: "Giftschrank", say: "Ein Schrank im Schrank im Schrank. Auf dem innersten steht: «Nur mit Unterschrift.» Die Unterschrift ist ein Zeichenschloss." }),
    T("l_dat2", "lampe", "daten", "n_fenna", "Rohdaten",
        "«{In} läuft noch ein Rechner und misst, seit damals, ohne dass jemand die Werte abholt», sagt Fenna. «Stell dir vor, du schreibst jeden Tag einen Brief und niemand …» Sie schiebt die Lupe hinunter, obwohl es nichts zu sehen gibt. «Hol sie einfach ab.»",
        "Fenna liest die ganze Nacht. Am Morgen schickt sie dem Rechner über Funk eine einzige Zeile zurück: «Angekommen.»", { task: "raetsel", puzzle: "schalter", guard: true, scene: "labor", place: "Einsamer Messrechner", say: "Ein grünes Licht blinkt geduldig. Um den Rechner herum haben sich Dinge eingenistet, die Wärme mögen." }),

    // ---- Grey guard
    T("w_jagd1", "wacht", "jagd", "n_brack", "Die Linie",
        "«{n} {gegner}. {In}. Stören die Linie.» Brack meint eine Linie, die es nur auf seiner Karte gibt. Er hat sie so oft nachgezogen, dass man sie im Papier fühlen kann.",
        "Brack zieht die Linie nach, vier Fingerbreit weiter vorn. Mehr Lob gibt es nicht, und es ist ziemlich viel.", { prey: ["asche", "mensch"] }),
    T("w_jagd2", "wacht", "jagd", "n_oberst", "Steckbrief: «{ziel}»",
        "«Man führt ‹{ziel}› seit vier Jahren als erledigt», sagt Tarn. «Man möchte, dass die Akte stimmt.» Der Aufenthalt ist bekannt: {in}. Zwei Trupps haben ihn bestätigt. Einer davon ist zurück.",
        "Tarn schliesst die Akte. Sie war bereits geschlossen. Jetzt liegt seine Hand darauf, und das ist der Unterschied.", { wanted: true, prey: ["mensch", "asche", "maschine"], task: "kampf", scene: "strasse", place: "Stellung von «{ziel}»", say: "Auf der Mauer sind zwei Reihen Striche. Die eine zählt Tage. Die andere hört bei neun auf, bis jetzt." }),
    T("w_sam1", "wacht", "sammeln", "n_brack", "Nachschub",
        "Brack liest von einem Zettel ab. «{ware}.» Er dreht den Zettel um. Hinten steht nichts, er sieht trotzdem eine Weile hin. «Früher kam das mit dem Zug.»",
        "Brack prüft jedes Stück und legt es an seinen Platz. Der Platz war all die Zeit freigehalten, beschriftet und leer."),
    T("w_sam2", "wacht", "sammeln", "n_oberst", "Inventur",
        "«Laut Bestandesliste verfügt die Wacht über ausreichend Material», sagt Tarn. «Man möchte, dass das bis Freitag wahr wird.» Es fehlen {ware}. Welcher Tag heute ist, weiss niemand, aber Freitag klingt dringend.",
        "Die Liste stimmt. Tarn unterschreibt, legt den Stift genau parallel zur Tischkante und sagt nach einer Pause: «Schönes Wochenende.»"),
    T("w_ber1", "wacht", "bergen", "n_brack", "Nummer 1147",
        "Jede Waffe der Wacht hat eine Nummer. Nummer 1147 fehlt seit dem Frühling. {In} hat jemand sie abgelegt und ist weitergegangen. «Den Mann sucht keiner», sagt Brack. «Die Nummer schon. So ist das geregelt.» Er sagt es, als hätte er die Regelung nicht gemacht.",
        "Die Waffe ist geputzt, die Patronen sind herausgenommen, daneben lag ein gefaltetes Hemd. Brack faltet das Hemd neu, obwohl es schon gefaltet war.", { task: "fund", scene: "abgelegt", place: "Abgelegte Ausrüstung", say: "Ein Gewehr, an einen Stein gelehnt, wie man einen Schirm abstellt. Jemand ist ohne weitergegangen, geradeaus, nach den Spuren." }),
    T("w_ber2", "wacht", "bergen", "n_oberst", "Regimentskasse",
        "Eine Kiste mit dem Siegel des alten Regiments ist {in} aufgetaucht, in falschen Händen. «Es ist kein Geld darin», sagt Tarn. «Man wird Ihnen das dort bestreiten. Es sind Briefe. Man hat sie seinerzeit nicht zugestellt, aus Gründen der Moral.»",
        "Tarn nimmt einen Brief heraus und legt ihn zurück. Dann nimmt er ihn noch einmal heraus. Am nächsten Tag reiten Boten in alle Richtungen, auf Fahrrädern.", { task: "fund", guard: true, scene: "zug", place: "Kiste mit Siegel", say: "Sie haben die Kiste noch nicht aufbekommen und es ihr übel genommen. Das Siegel hat drei Beulen und ist noch ganz." }),
    T("w_sch1", "wacht", "schutz", "n_brack", "Proviant",
        "«Händler. Bringt Zwiebeln. Steht {in} und kommt nicht weiter.» Brack prüft sein Magazin, obwohl er nicht mitkommt. «Truppe hält ohne Munition neun Tage. Ohne Zwiebeln drei.»",
        "Der Händler salutiert falsch herum. Brack korrigiert ihn nicht. Es gibt Suppe.", { task: "kampf", scene: "haendler", place: "Zwiebelwagen", say: "Der Wagen steht quer, der Händler darunter. Die Zwiebeln hat er mit einer Plane zugedeckt, sich selbst nicht." }),
    T("w_sch2", "wacht", "schutz", "n_oberst", "Unterhändler",
        "Ein Händler trägt einen Brief der Wacht zum Ziegelbund. Einen freundlichen. «Man hat so etwas seit elf Jahren nicht geschrieben und möchte den Text nicht wiederholen müssen», sagt Tarn. {In} soll es Leute geben, denen ein freundlicher Brief das Geschäft verdirbt.",
        "Die Antwort des Bunds ist ein Kürbis. Tarn stellt ihn auf den Schreibtisch und dreht ihn so, dass man die gute Seite sieht.", { task: "kampf", scene: "bruecke", place: "Händler mit Aktentasche", ward: "haendler", say: "Er hat sich die Tasche ans Handgelenk gekettet und den Schlüssel verschluckt. «Zur Sicherheit», sagt er, nicht mehr ganz überzeugt." }),
    T("w_ero1", "wacht", "erobern", "n_brack", "Höhe 40",
        "«{In}. Höhe 40. Haben wir viermal genommen und dreimal verloren.» Brack rechnet nach. «Viermal verloren.» Er sagt nicht, warum die Höhe wichtig ist. Er zeigt auf die Karte, wo die Linie einen Knick hat, und der Knick sieht aus wie ein schlechtes Gewissen.",
        "Fünfmal genommen. Brack schickt diesmal Leute mit Möbeln.", { task: "kampf", scene: "gipfel", place: "Höhe 40", say: "Alte Gräben, neue Bewohner. Im Sandsack neben dir stecken Kugeln aus vier verschiedenen Jahren." }),
    T("w_ero2", "wacht", "erobern", "n_oberst", "Vorposten, erneut",
        "«Der Vorposten {in} hat sich zuletzt vor zwei Jahren gemeldet», sagt Tarn. «Der Wortlaut war: Alles ruhig. Seither ist er feindlich.» Er rückt die Mütze gerade. «Man wünscht, dass es dort wieder ruhig wird. Im ersten Sinn.»",
        "Im Funkbuch des Postens steht auf der letzten Seite hundertmal «Alles ruhig», in immer kleinerer Schrift. Tarn behält das Buch.", { task: "kampf", scene: "funkmast", place: "Verlorener Vorposten", say: "Die Flagge hängt noch, verkehrt herum. Wer jetzt hier sitzt, hat sich an die Schiessscharten gewöhnt." }),
    T("w_ret1", "wacht", "retten", "n_brack", "Vermisst",
        "«Vermisst heisst nicht gefallen», sagt Brack. «Gefallen ist eine andere Liste.» Drei Leute vom Spähtrupp, zuletzt gesehen {in}. Er hat ihre Namen mit Bleistift notiert und den Radiergummi weggeworfen.",
        "Drei Namen, jetzt mit Tinte. Brack bläst sie trocken, länger als nötig.", { task: "kampf", scene: "verletzt", place: "Eingekesselter Spähtrupp", say: "Aus dem Graben winkt eine Hand, erst zögernd, dann mit dem ganzen Arm. Zwischen euch steht, was sie dort unten hält." }),
    T("w_ret2", "wacht", "retten", "n_oberst", "Nicht im Protokoll",
        "«Eine Person hat ihren Posten verlassen und sich {in} eingeschlossen», sagt Tarn. «Nach Vorschrift gibt es dafür ein Verfahren.» Das Glasauge sieht geradeaus, das andere zum Fenster. «Man hat die Vorschrift verlegt. Bringen Sie sie nach Hause. Die Person. Sie ist neunzehn.»",
        "Im Dienstbuch steht für diese Woche: «Urlaub.» Die Schrift ist die des Obersts.", { task: "raetsel", puzzle: "schalter", scene: "keller", place: "Von innen verriegelt", say: "«Gehen Sie weg», sagt jemand hinter der Stahltür. Dann: «Haben Sie etwas zu essen?» Dann geht das Licht aus, auf beiden Seiten." }),
    T("w_dat1", "wacht", "daten", "n_oberst", "Funkschlüssel",
        "Jemand gibt über die alten Kanäle der Wacht Befehle durch, und die Schlüssel dazu liegen {in}, in einem Rechner, den niemand abgeschaltet hat. «Man möchte wissen, welche Befehle von uns sind», sagt Tarn. «Auch rückwirkend.»",
        "Tarn liest die Liste zweimal. Dann lässt er drei Kasernen umbenennen und schläft, so hört man, zum ersten Mal durch.", { task: "raetsel", puzzle: "schloss", guard: true, scene: "labor", place: "Alte Funkzentrale", say: "Vierzig Lämpchen, eines davon blinkt im Takt deines Atems. Die Wachen davor gehören zu niemandem, aber sie wachen." }),
    T("w_dat2", "wacht", "daten", "n_brack", "Personalakten",
        "«Akten. {In}. Trockener Raum, elf Schränke.» Brack sucht nach einem Wort und findet es nicht im Dienstwortschatz. «Von den Leuten gibt es sonst nichts mehr. Nur, wie gross sie waren. Und welche Schuhe.»",
        "Brack liest die Akten im Stehen, eine pro Abend. Bei Schuhgrösse 36 sagt er den Namen laut.", { task: "raetsel", puzzle: "schalter", scene: "tresor", place: "Aktenkammer", say: "Die Tür öffnet nur, wenn der ganze Flur beleuchtet ist. So stand es in der Vorschrift, und die Vorschrift hat überlebt." })
]

// fixed series: five contracts per faction, unlocked by reputation (SERIES_FROM). region, lv: where and how hard
//   kind as above. sammeln names mats, jagd without wanted names enemy and n. fight: fixed opponents at the special location
export const SERIES = {
    gilde: {
        name: "Offene Posten", text: "Jemand in der Gilde verkauft die Strecken der eigenen Wagen.",
        steps: [
            { id: "rg1", kind: "schutz", region: "gleis7", lv: 6, who: "n_oda", title: "Der vierte Wagen",
                text: "«Dreimal im selben Monat, dreimal dieselbe Strecke, dreimal wussten sie, welcher Wagen», sagt Oda. Das gesunde Auge liegt auf dem Kassenbuch. «Einmal ist Pech. Zweimal ist Rosthain. Dreimal ist jemand, der meine Handschrift lesen kann. Fahr mit dem vierten Wagen. Sag niemandem, welcher das ist. Auch mir nicht.»",
                done: "Sie kamen trotzdem, und sie kamen pünktlich. Einer trug ein Stück Papier bei sich: deine Strecke, sauber abgeschrieben, auf Gildenpapier mit Wasserzeichen.",
                scene: "haendler", place: "Der vierte Wagen", say: "Auf dem Bock sitzt ein Fahrer, der dich nicht fragt, wer du bist. Er zeigt nur mit dem Kinn auf die Böschung. Dort bewegt sich das Gras gegen den Wind.", fight: [{ id: "pluenderer" }, { id: "pluenderer" }, { id: "rostschuetzin" }] },
            { id: "rg2", kind: "daten", region: "salz", lv: 10, who: "n_oda", title: "Wasserzeichen",
                text: "«Vier Leute bekommen dieses Papier», sagt Oda und hält es gegen die Lampe. «Ich. Varga. Der alte Kassier, der seit März tot ist. Und wer immer seinen Schlüssel geerbt hat.» In den Salzpfannen hat die Rostbande einen Briefkasten, einen ausgeschlachteten Geldtransporter. «Dort liegen die Quittungen. Niemand verkauft etwas ohne Quittung. Das ist ja das Schlimme an uns.»",
                done: "Neunzehn Quittungen, alle mit einem K unterschrieben. Oda legt sie nebeneinander, nach Datum. Die älteste ist elf Jahre alt. An dem Tag, sagt sie, hatte sie noch zwei Augen.",
                task: "raetsel", puzzle: "schloss", scene: "tresor", place: "Briefkasten der Rostbande", say: "Im Führerhaus nistet ein Vogel, im Tresor nistet ein Geschäft. Das Schloss ist neuer als der Wagen." },
            { id: "rg3", kind: "erobern", region: "eisenmund", lv: 14, who: "n_oda", title: "Strecke neun",
                text: "«Es war Strecke neun», sagt Oda, und sie sagt es ohne Preis davor und dahinter. «Vier Wagen. Ich war die Einzige, die noch etwas sehen konnte, halb. Man sagte mir: Pech.» In Eisenmund sitzt die Truppe von damals noch immer, älter und bequemer. «Ich will keine Rache, die ist unverkäuflich. Ich will wissen, wer ihnen damals die Uhrzeit gab.»",
                done: "Der Älteste von ihnen lacht nicht mehr, als er Odas Namen hört. Er sagt, sie hätten nie jemanden aus der Gilde bestochen. Die Gilde habe sie bezahlt.",
                scene: "werkhalle", place: "Winterlager der alten Bande", say: "Sie haben sich Sessel gebaut, aus den Sitzen von vier Wagen. Auf einer Lehne klebt noch das Zeichen der Gilde.", fight: [{ id: "tuersteher" }, { id: "brandwerfer" }, { id: "rostschuetzin" }, { id: "kettenboss", elite: true }] },
            { id: "rg4", kind: "jagd", region: "halmen", lv: 18, who: "n_varga", title: "Vargas Angebot",
                text: "Varga lässt dich holen, bevor du Oda berichten kannst. Kein Wein diesmal. «K steht für Kettengilde», sagt sie. «Als es zu viele Wagen gab, sanken die Preise. Wir haben ein paar Strecken verschenkt, an Leute, die uns dafür in Ruhe liessen. Neunzehnmal. Ohne das gäbe es heute keine Gilde.» Der Mann, der für sie unterschrieb, will jetzt reden, gegen Geld. Er versteckt sich in Halmen, gut bewacht. «Ich bezahle dich dafür, dass er es nicht tut. Oda würde dich dafür bezahlen, dass er es tut. Geh hin und sag mir danach, für wen.»",
                done: "Du hast ihn reden lassen. Er hatte alles aufgeschrieben, elf Jahre lang, für den Fall. Varga nimmt deine Antwort entgegen wie eine Rechnung, die sie erwartet hat, und bezahlt sie sofort.",
                task: "kampf", scene: "hotel", place: "Zimmer mit Seeblick", say: "Im obersten Stock des Hotels brennt Licht. Der Schreiber hat sein ganzes Honorar in Leibwächter gesteckt. Sie wissen noch nicht, dass es das letzte war.", fight: [{ id: "tuersteher" }, { id: "fernblick" }, { id: "kettenboss", elite: true }] },
            { id: "rg5", kind: "retten", region: "graupass", lv: 25, who: "n_oda", title: "Offene Posten",
                text: "Der Schreiber ist fort. Varga hat ihn auf den Graupass bringen lassen, «zu seiner Sicherheit», und dort oben hat noch niemand Sicherheit gefunden. Oda hat zum ersten Mal seit Jahren das Kopftuch abgenommen. «Ohne ihn ist das Heft nur Papier. Mit ihm ist es das Ende der Gilde. Bring ihn her, und dann rechne ich.»",
                done: "Oda und Varga sitzen sich gegenüber, der Schreiber dazwischen, halb erfroren. Oda liest das Heft vor, alle neunzehn Strecken, mit den Namen der Fahrer. Dann schliesst sie es. «Das ist mehr wert, solange ich es nicht benutze», sagt sie. «Du bleibst Meisterin, Varga. Ich sage dir nur ab jetzt, wie.» Später stellt sie dir ihren alten Rucksack hin. «Leer», sagt sie. «Abgesehen von allem.»",
                scene: "gipfel", place: "Schutzhütte ohne Ofen", say: "Vor der Tür stehen Vargas Leute und frieren aus Pflichtgefühl. Hinter der Tür hustet jemand, der zu viel aufgeschrieben hat.", fight: [{ id: "fernblick" }, { id: "deserteur" }, { id: "deserteur" }, { id: "tuersteher", elite: true }] }
        ]
    },
    ziegel: {
        name: "Dreizehn Steine", text: "In der Gründungsmauer stecken zwölf Steine. Der Platz für den dreizehnten ist leer.",
        steps: [
            { id: "rz1", kind: "bergen", region: "kraehenwald", lv: 6, who: "n_jarek", title: "Der leere Platz",
                text: "Jede Siedlung hat einen Stein in die Gründungsmauer gesetzt. Es sind zwölf Steine, und daneben ist ein Loch, das jemand mit Moos zugestopft hat. «Ich komme jeden Morgen daran vorbei», sagt Jarek. «Seit neun Jahren sage ich mir, es zieht nicht.» Der dreizehnte Stein liegt im Krähenwald. Er weiss auch, wo. Er hat ihn selbst dorthin getragen.",
                done: "Auf dem Stein steht OBERTAL. Jarek wischt die Erde aus den Buchstaben, mit dem Daumen, einen nach dem anderen. «Mein Bruder hat ihn gehauen», sagt er. «Ich habe die Nummer sieben gehauen. Er war immer der Bessere.»",
                task: "fund", scene: "wald", place: "Stein unter der Buche", say: "Zwischen den Wurzeln liegt ein behauener Block, mit der Schrift nach unten. Jemand hat ihn hingelegt, nicht hingeworfen." },
            { id: "rz2", kind: "daten", region: "salz", lv: 10, who: "n_jarek", title: "Sechs zu sechs",
                text: "«Obertal hat vor neun Jahren um Aufnahme gebeten. Die Schlafseuche ging um. Wir haben abgestimmt, zwölf Siedlungen, eine Stimme jede», sagt Jarek. «Am Morgen hiess es: abgelehnt. Mehr hat man uns nie gesagt.» Das Protokoll trug damals ein Bote fort. Sein Wagen liegt in den Salzpfannen. «Ich habe für sie gestimmt. Ich möchte wissen, wer nicht.»",
                done: "Sechs dafür, sechs dagegen. Darunter, in einer Schrift, die jedes Kind im Bund vom Speiseplan kennt: «Bei Gleichstand entscheidet die Sprecherin.» Jarek faltet das Blatt so klein, bis es nicht mehr kleiner geht.",
                task: "raetsel", puzzle: "schloss", scene: "strasse", place: "Wagen des Boten", say: "Der Bote sitzt noch am Steuer, die Kuriertasche auf den Knien. Er hat sie verschlossen, weil sich das so gehört." },
            { id: "rz3", kind: "retten", region: "halmen", lv: 15, who: "n_hedwig", title: "Obertal",
                text: "Hedwig hackt Holz, das längst klein genug ist. «Ja», sagt sie, bevor du fragst. «Es war meine Stimme. Wir hatten Brot für vierhundert und waren vierhundert.» Der nächste Hieb geht daneben. «Seit gestern haben wir Funkverkehr aus Halmen. Jemand ruft Obertal, und jemand antwortet. Sie leben. Einige. Geh hin. Ich würde selbst gehen, aber ich glaube nicht, dass sie mir die Tür aufmachen.»",
                done: "Elf leben noch. Sie wohnen im obersten Stock eines Hauses, dessen untere drei unter Wasser stehen, und haben auf jeder Fensterbank Tomaten. Als sie das Zeichen des Bunds sehen, stellt sich ein alter Mann davor. «Zu spät», sagt er, und dann, weil er Jareks Augen hat: «Wie geht es ihm?»",
                scene: "wasser", place: "Haus mit Tomaten", say: "Aus dem fünften Stock hängt eine Leiter. Darunter kreist, was nicht klettern kann, und lernt es gerade.", fight: [{ id: "krallenlaeufer" }, { id: "krallenlaeufer" }, { id: "spuckkroete" }] },
            { id: "rz4", kind: "sammeln", region: "eisenmund", lv: 19, who: "n_jarek", title: "Mörtel", mats: { stahl: 30, polymer: 22 },
                text: "Der Bund hat noch einmal abgestimmt. Hedwig hat das Ergebnis selbst vorgelesen und sich dann hingesetzt, was sie sonst nie tut. Zwölf zu null. «Elf Leute, das ist ein Haus», sagt Jarek. «Ein gutes. Mit Werkbank.» Er hat die Pläne schon gezeichnet. Dem Datum nach vor neun Jahren.",
                done: "Das Haus steht. Es ist etwas zu gross geraten, und die Tür ist etwas zu breit. «Falls es mehr werden», sagt Jarek. An der Werkbank hängt ein Meissel, für einen Linkshänder." },
            { id: "rz5", kind: "schutz", region: "dornwall", lv: 21, who: "n_hedwig", title: "Dreizehn",
                text: "Die elf aus Obertal müssen an Dornwall vorbei, und Dornwall lässt niemanden vorbei. «Ich gehe diesmal mit», sagt Hedwig. Sie hat eine Heugabel dabei und den Stein, in ein Tischtuch gewickelt. «Ich habe sie einmal vor einem Tor stehen lassen. Ich stelle mich jetzt davor.»",
                done: "Der alte Mann setzt den Stein selbst. Jarek hält die Kelle, sie reden die ganze Zeit über Mörtel. Hedwig steht dabei, bis er fertig ist, und sagt dann zwei Wörter, die beim Bund sonst niemand laut sagt. Er nickt. Am Abend gibt man dir den Hammer, mit dem alle dreizehn gesetzt wurden. «Wir brauchen ihn nicht mehr», sagt Jarek. «Die Mauer ist fertig.»",
                scene: "strasse", place: "Durchgang unter der Mauer", ward: "leute", say: "Elf Menschen mit Tomatenstöcken im Arm, und Hedwig davor, die Heugabel quer. Von der Mauer herunter fragt jemand nach einer Parole. «Rüben», ruft Hedwig.", fight: [{ id: "deserteur" }, { id: "deserteur" }, { id: "wachgeschuetz" }, { id: "tuersteher", elite: true }] }
        ]
    },
    lampe: {
        name: "Was fehlt", text: "Aus dem Archiv des Ordens sind Seiten herausgeschnitten. Sauber, mit Lineal.",
        steps: [
            { id: "rl1", kind: "bergen", region: "kraehenwald", lv: 6, who: "n_fenna", title: "Saubere Schnitte",
                text: "«Ich habe etwas gefunden, also, ich habe etwas nicht gefunden», sagt Fenna. In einundvierzig Büchern des Ordens fehlen Seiten, immer aus demselben Jahr. «Herausgeschnitten, mit Lineal. Wer stiehlt, reisst. Wer schneidet, hat Zeit und ein schlechtes Gewissen.» Sie hat Leim an den Rändern gefunden, aus Harz. So kocht man ihn nur in einer Hütte im Krähenwald.",
                done: "In der Hütte liegt eine Buchbinderpresse und darunter, vergessen oder hinterlegt, eine einzelne Seite. Die Gründungsurkunde des Ordens. Drei Namen, drei Unterschriften, und dahinter bei allen drei derselbe Beruf: Institut Morgenrot.",
                task: "fund", scene: "haus", place: "Hütte des Buchbinders", say: "Es riecht nach Harz und Geduld. Der Leimtopf ist eingetrocknet, der Pinsel steckt noch darin, senkrecht." },
            { id: "rl2", kind: "retten", region: "salz", lv: 10, who: "n_fenna", title: "Die Kopistin",
                text: "«Wir heissen also nicht nach einer Lampe, die leuchtet», sagt Fenna, «wir heissen nach einer, die jemand hat brennen lassen, als er ging.» Eine Kopistin hat damals alles abgeschrieben, bevor geschnitten wurde. Sie wurde danach «zur Erholung» in die Salzpfannen geschickt. «Das ist dreissig Jahre her. Dort erholt sich niemand. Aber irgendwer kauft dort Tinte.»",
                done: "Sie ist achtzig, hat drei Finger voller Tinte und keine Überraschung im Gesicht. «Dreissig Jahre», sagt sie, «und dann kommt jemand mit einer Waffe statt mit einer Frage.» Sie kocht dir Tee. Die Abschrift hat sie auf ihre Vorhänge geschrieben, innen.",
                scene: "haus", place: "Haus mit weissen Vorhängen", say: "Mitten im Salz steht ein Haus mit einer Türglocke. Es ist umstellt von Dingen, die noch nie eine Türglocke gehört haben.", fight: [{ id: "krallenlaeufer" }, { id: "motten" }, { id: "fernblick" }] },
            { id: "rl3", kind: "daten", region: "eisenmund", lv: 14, who: "n_lucian", title: "Gegenprobe",
                text: "Lucian hört zu, bis Fenna fertig ist, und löscht die Laterne. «Die Vorhänge einer alten Frau», sagt er, «sind keine Quelle.» Es ist sehr dunkel. Man hört ihn ein Streichholz suchen. «In Eisenmund hat man die Lohnlisten des Instituts aufbewahrt. Wenn die drei Namen darauf stehen, dann stimmt es.» Das Streichholz brennt. «Ich weiss, dass sie darauf stehen. Hol die Listen trotzdem. Es soll jemand anderes sein, der es beweist.»",
                done: "Sie stehen darauf. Lohnklasse vier, Abteilung Abstimmung, Eintrag für den Tag nach dem Ton: «unentschuldigt». Fenna liest es vor. Lucian lässt die Laterne brennen und sieht sehr alt aus.",
                task: "raetsel", puzzle: "schalter", scene: "tresor", place: "Lohnbüro, unteres Archiv", say: "Karteikästen bis zur Decke, und das Licht geht nur an, wenn man die Schalter in der Reihenfolge drückt, die der letzte Buchhalter für witzig hielt." },
            { id: "rl4", kind: "jagd", region: "glasfelder", lv: 20, who: "n_fenna", title: "Jemand räumt auf",
                text: "«Die Vorhänge sind verbrannt», sagt Fenna, ohne einen einzigen Nebensatz. «Die Kopistin lebt. Sie sagt, es waren welche von uns.» Drei Brüder des Ordens sind mit den restlichen Seiten {nach} unterwegs, um sie dort zu vernichten, und haben sich dafür Begleitung gekauft. «Ich habe mit ihnen gefrühstückt. Jahrelang. Ich weiss, wie sie den Tee trinken.»",
                done: "Zwei der drei haben sich hingesetzt, als alles vorbei war, und die Seiten festgehalten, damit sie nicht wegfliegen. «Wir wollten nur, dass es aufhört zu fehlen», sagt der eine. «Wenn niemand weiss, dass etwas fehlt, fehlt es nicht.» Es sind neunundsechzig Blätter. Die Schnittkanten passen.",
                task: "kampf", scene: "sturm", place: "Feuerstelle im Glas", say: "Der Stapel liegt schon auf dem Holz. Der Wind ist auf deiner Seite, das Streichholz geht dreimal aus. Dann sehen sie dich.", fight: [{ id: "fernblick" }, { id: "deserteur" }, { id: "gluttraeger", elite: true }] },
            { id: "rl5", kind: "bergen", region: "morgenrot", lv: 27, who: "n_lucian", title: "Lesestunde",
                text: "«Ich habe sie herausgeschnitten», sagt Lucian. Die Laterne steht zwischen euch und brennt. «Ich war vierundzwanzig und hatte die ruhigste Hand. Man sagte mir, es sei zum Schutz des Ordens. Ich habe drei Wochen gebraucht und jede Seite gelesen.» Eine fehlt noch, die letzte. Er hat sie damals nicht zu den anderen gelegt, sondern dorthin zurückgebracht, wo sie herkam: ins Institut. «Hol sie bitte. Dann lese ich vor. Alles. Allen.»",
                done: "Es ist der Dienstplan vom Tag des Tons. Drei Namen, Nachmittagsschicht, und daneben, nachträglich, von drei verschiedenen Händen: «Wir hätten bleiben müssen.» Lucian liest siebzig Seiten, vom Mittag bis in die Nacht. Niemand geht. Als er fertig ist, nimmt er die Lampe von der Decke des Archivs, die nie ausgehen darf, bläst sie aus und gibt sie dir. «Sie war nie für uns», sagt er. «Sie war für die, die weggegangen sind.»",
                task: "fund", guard: true, scene: "labor", place: "Spind Nummer 3", say: "Drei Spinde nebeneinander, drei Kittel. Im dritten hängt am Haken eine einzelne Seite, mit einer Wäscheklammer. Der Flur davor ist nicht so leer, wie er klingt." }
        ]
    },
    wacht: {
        name: "Anwesenheit", text: "Bracks Zug hatte zweiunddreissig Leute. Er ruft jeden Abend alle auf.",
        steps: [
            { id: "rw1", kind: "bergen", region: "gleis7", lv: 6, who: "n_brack", title: "Zweiunddreissig",
                text: "Jeden Abend um neun steht Brack im Hof und liest Namen vor. Zweiunddreissig. Nach jedem wartet er. Einer antwortet, das ist er selbst. «Dritter Zug», sagt er zu dir. «Gleis 7. Elf Marken müssen dort liegen, wo der Wasserturm stand. Ich weiss, dass sie tot sind. Ich will es nur nicht jeden Abend raten.»",
                done: "Elf Erkennungsmarken, auf einen Draht gefädelt, damit keine verloren geht. Jemand vom Zug muss das noch getan haben. Brack zählt sie, hängt sie an den Haken neben der Tür und macht am Abend elf Pausen weniger.",
                task: "fund", guard: true, scene: "wasserturm", place: "Wo der Wasserturm stand", say: "Ein Kreis aus Beton, darin Gras. Am Rand hängt ein Draht, und der Draht klimpert. Die Plünderer daneben haben ihn für ein Windspiel gehalten und mögen es." },
            { id: "rw2", kind: "retten", region: "salz", lv: 11, who: "n_brack", title: "Neun, vierzehn, zweiundzwanzig",
                text: "«Drei sind weggegangen. Im zweiten Winter, nachts. Neun, vierzehn, zweiundzwanzig.» Brack sagt die Nummern wie Vornamen. «Sind Händler geworden, hört man. In den Salzpfannen. Sitzen in der Klemme.» Er sieht an dir vorbei. «Fahnenflucht verjährt nicht. Durst auch nicht. Kümmer dich um den Durst.»",
                done: "Vierzehn und Zweiundzwanzig sind verheiratet, Neun führt die Bücher. Als du sagst, wer dich schickt, stehen alle drei auf, ohne es zu merken. Zweiundzwanzig gibt dir etwas für ihn mit: seinen eigenen Löffel, den er damals überall gesucht hat.",
                scene: "strasse", place: "Belagerter Lastwagen", say: "Auf dem Dach des Lastwagens liegen drei Leute, Rücken an Rücken, jeder deckt ein Drittel der Welt. So lernt man das nur an einem Ort.", fight: [{ id: "krallenlaeufer" }, { id: "krallenlaeufer" }, { id: "rollbombe" }] },
            { id: "rw3", kind: "jagd", region: "eisenmund", lv: 15, who: "n_brack", title: "Feldwebel Kloos",
                text: "«Nummer zwei», sagt Brack. «Kloos. Feldwebel. Hat mir das Schiessen beigebracht und das Suppekochen.» Kloos führt heute eine Bande in Eisenmund und nimmt den Leuten die Winterkohle ab. «Er wird dir anbieten, dass ihr redet. Er redet gut. Nimm an, wenn du kannst.» Brack lädt ein Magazin und legt es vor dich hin. «Und nimm das mit, falls er zu gut redet.»",
                done: "Er redete sehr gut, bis zuletzt, auch noch im Liegen. «Sag ihm, die Suppe war immer zu dünn», sagte er. Du sagst es Brack. Er steht lange in der Küche und wirft dann eine Zwiebel mehr hinein.",
                task: "kampf", scene: "werkhalle", place: "Kohlenlager von Kloos", say: "Er sitzt am Feuer, mit dem Rücken zu dir, und sagt: «Dritter Zug geht rechts herum, links knirscht der Kies.» Dann steht er auf. «Setz dich doch», sagt er. Um ihn herum entsichern Leute.", fight: [{ id: "deserteur", elite: true }, { id: "brandwerfer" }, { id: "tuersteher" }] },
            { id: "rw4", kind: "erobern", region: "dornwall", lv: 20, who: "n_oberst", title: "Fünfzehn unter Dornwall",
                text: "Tarn hat Bracks Liste vor sich, mit einem Kaffeering darauf. «Fünfzehn weitere wurden in Dornwall bestattet. So hat man es dem Waffenmeister mitgeteilt.» Das Glasauge sieht dich an, das andere nicht. «Man hat sie nicht bestattet. Man hat sie eingemauert, in der Ostbastion, als die Decke kam, und es dann Bestattung genannt. Ich habe unterschrieben. Nehmen Sie die Bastion. Ich möchte es ihm selbst zeigen.»",
                done: "Tarn und Brack stehen eine Stunde vor der Mauer. Keiner sagt etwas. Dann nimmt Tarn einen Vorschlaghammer von der Schulter eines Rekruten, legt die Mütze ab und fängt an. Nach dem dritten Stein hilft Brack.",
                scene: "tresor", place: "Ostbastion", say: "Die Mauer hier ist neuer als der Rest und schlechter verputzt. Davor haben sich Leute verschanzt, die nicht wissen, was sie bewachen.", fight: [{ id: "deserteur" }, { id: "wachgeschuetz" }, { id: "fernblick" }, { id: "schreiter", elite: true }] },
            { id: "rw5", kind: "schutz", region: "graupass", lv: 25, who: "n_brack", title: "Letzter Appell",
                text: "«Eins fehlt noch», sagt Brack. Elf Marken, drei Desertierte, Kloos, fünfzehn aus der Mauer, er selbst. Das sind einunddreissig. «Nummer einunddreissig. Lörtscher, Sanität. Lebt. Lebt oben am Pass und verbindet Leute, egal welche. Kommt nicht herunter, weil dann keiner oben ist.» Er hat gepackt. Alles, was er besitzt, passt in einen Beutel. «Heute Abend mache ich den Appell dort. Halt uns für eine Viertelstunde die Leute vom Leib.»",
                done: "Zweiunddreissig Namen, laut, gegen den Wind. Hinter elf klimpert Draht. Hinter drei rauscht ein Funkgerät. Hinter fünfzehn ist es still, aber jetzt ist es die richtige Stille. «Lörtscher», ruft Brack. «Hier», sagt eine alte Frau und wischt sich die Hände ab. Tarn steht am Rand, ohne Mütze, und meldet: «Zug vollzählig.» Brack hat keine Liste mehr. Er gibt dir die Waffe, auf der alle Namen stehen. Er macht das sehr schnell, damit man sein Gesicht nicht sieht.",
                scene: "gipfel", place: "Lazarett am Pass", ward: "lazarett", say: "Ein Zelt mit einem roten Lappen, davor ein kleiner Hof aus festgetretenem Schnee. Brack stellt sich hin, die Fersen zusammen. Unten am Hang kommen Leute, die nichts von Appellen halten.", fight: [{ id: "aschhund" }, { id: "aschhund" }, { id: "fernblick" }, { id: "borkenkeiler", elite: true }] }
        ]
    }
}

const TEMPLATE_BY = {}, KIND_BY = {}, EXTRA_BY = {}, SERIES_BY = {}
for (const one of TEMPLATES) TEMPLATE_BY[one.id] = one
for (const one of KINDS) KIND_BY[one.id] = one
for (const one of EXTRAS) EXTRA_BY[one.id] = one
for (const faction of Object.keys(SERIES)) SERIES[faction].steps.forEach((one, at) => { SERIES_BY[one.id] = { faction, at, step: one } })
const own = (table, id) => Object.prototype.hasOwnProperty.call(table, id) ? table[id] : null
export const template = id => own(TEMPLATE_BY, id)
export const questKind = id => own(KIND_BY, id)
export const extraRule = id => own(EXTRA_BY, id)
// { faction, at: 0–4, step } or null
export const seriesStep = id => own(SERIES_BY, id)
