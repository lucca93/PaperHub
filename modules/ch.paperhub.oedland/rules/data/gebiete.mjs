// The thirteen areas, special expeditions and rules of the grey area. Numbers on dangers, loot and opponent count: ../balance/tour.mjs.
//   from, to: opponent level at level I · ground: floor in combat · enemies: [id, weight] · boss: final boss
//   danger: peculiarity of the area, its rule sentence is built from the numbers (dangerText in tour.mjs)
//   loot: focus. kinds weights for weapon, module, clothing · classes, slots: preferred weapon types and slots · mods: preferred modules, slots or ids (otherwise all that fit classes)
//         wear: preferred clothing in half of these finds, sets or ids · more: there is more of this, keys from LOOT_MORE · mats: weights of the resources
//   places: names of the locations per type · goals: destinations at the end of the path [name, sentence] · den: location of the final boss [name, sentence]

export const REGIONS = [
    {
        id: "rosthain", name: "Rosthain", sort: "Verlassene Vorstadt", from: 1, to: 4, ground: "strasse", boss: "b_zahn",
        enemies: [["aschhund", 5], ["pluenderer", 4], ["kehrdrohne", 3], ["rostschuetzin", 2]],
        text: "Reihenhäuser mit Hecken, die niemand mehr schneidet. In den Briefkästen steckt die Post vom letzten Nachmittag. An der Endstation wartet ein Bus seit einundsechzig Jahren auf Fahrgäste.",
        danger: { id: "boeden", name: "Morsche Böden", text: "Sechzig Winter haben an den Balken genagt." },
        loot: { text: "Pistolen, einfache Kleidung, Schrott und Stoff", kinds: { w: 4, m: 3, g: 5 }, classes: ["pistole", "improv", "gewehr", "nah"], slots: ["koerper", "hose", "ruck"], mats: { schrott: 6, stoff: 5, leder: 3, chemie: 1 } },
        places: {
            kampf: ["Buswendeplatz", "Parkhaus Nord", "Hof hinter der Bäckerei", "Kreuzung Lindenweg", "Pausenplatz", "Gartencenter"],
            fund: ["Garage mit Schildersammlung", "Quartierapotheke", "Reihenhaus Nummer 14", "Getränkemarkt", "Dachboden mit Modelleisenbahn", "Postfiliale"],
            ereignis: ["Endstation", "Spielstrasse", "Vorgarten mit Zwergen", "Litfasssäule"],
            raetsel: ["Trafohäuschen", "Quartierbank", "Heizkeller der Siedlung"],
            rast: ["Waschküche", "Wintergarten", "Luftschutzkeller"],
            versteck: ["Doppelter Boden im Kiosk", "Zugemauerte Garage"]
        },
        goals: [["Wasserturm", "Von oben sieht man die ganze Vorstadt. Im Pumpenraum hat jemand Vorräte für einen Winter gestapelt, der ohne ihn kam."],
            ["Einkaufszentrum Sonnenhof", "Die Rolltreppe steht. Im Lager hinter dem Schuhgeschäft ist das Gitter noch zu, das Schloss aber müde."],
            ["Feuerwehrdepot", "Zwei rote Wagen, vollgetankt mit Staub. In den Spinden hängt alles an seinem Haken."]],
        den: ["Schrottplatz am Bahndamm", "Zwischen den Autos liegen Knochen, sauber nach Grösse sortiert. Etwas atmet, und es klappert dabei wie ein Schild im Wind."]
    },
    {
        id: "kraehenwald", name: "Krähenwald", sort: "Wald", from: 3, to: 7, ground: "wald", boss: "b_borke",
        enemies: [["aschhund", 4], ["borkenkeiler", 3], ["spuckkroete", 3], ["motten", 3], ["pluenderer", 2]],
        text: "Ein Forst, der seine Reihen vergessen hat. Zwischen den Stämmen steht ein Pylon, von Efeu geknebelt. Die Krähen sitzen alle in dieselbe Richtung gedreht.",
        danger: { id: "dickicht", name: "Dickicht", text: "Man hört hier alles kommen, nur nie rechtzeitig." },
        loot: { text: "Gewehre, Läuferkleidung, Leder und Holzgriffe", mods: ["r_holz", "r_leder", "r_gummi"], kinds: { w: 4, m: 3, g: 5 }, classes: ["gewehr", "improv", "nah"], slots: ["helm", "schuh", "hose"], mats: { leder: 6, stoff: 4, chemie: 3, schrott: 3 } },
        places: {
            kampf: ["Holzlagerplatz", "Suhle", "Hohlweg", "Umgestürzte Eiche", "Wildwechsel", "Lichtung der Krähen"],
            fund: ["Forsthütte", "Hochsitz", "Zeltlager der Pfadfinder", "Bienenhaus", "Rucksack in einer Astgabel", "Altes Sägewerk"],
            ereignis: ["Wegkreuz", "Steg über den Bach", "Pilzring", "Waldkapelle"],
            raetsel: ["Schaltkasten am Pylon", "Forstamt, Keller", "Pumpwerk im Erlengrund"],
            rast: ["Köhlerplatz", "Felsdach", "Wurzelhöhle"],
            versteck: ["Hohler Stamm mit Türchen", "Dachsbau, innen gekachelt"]
        },
        goals: [["Fuss des Waldpylons", "Das Gras wächst hier in Kreisen. Die Wartungsluke steht einen Spalt offen, und darin liegt mehr, als hineinpassen dürfte."],
            ["Jagdschloss Krähenruh", "Zwölf Geweihe an der Wand, dreizehn helle Flecken. Im Waffenzimmer fehlt nur, was man sofort greifen konnte."],
            ["Lager der Holzfäller", "Die Äxte stecken noch im Klotz. Im Bauwagen brennt eine Lampe, und niemand kann sagen, wer sie füllt."]],
        den: ["Die Königseiche", "Der Boden ist aufgewühlt wie nach einem Panzer. Der grösste Baum der Lichtung hebt den Kopf."]
    },
    {
        id: "gleis7", name: "Güterbahnhof Sieben", sort: "Händlerstation, besetzt", from: 5, to: 9, ground: "gleise", boss: "b_schaffner",
        enemies: [["pluenderer", 5], ["rostschuetzin", 4], ["brandwerfer", 3], ["tuersteher", 2], ["kettenboss", 1]],
        text: "Früher tauschte hier das halbe Land. Jetzt hält die Rostbande die Waggons und lässt sich jedes Gleis bezahlen. Die Lautsprecher sagen noch immer Verspätungen an.",
        danger: { id: "pfiff", name: "Signalpfiffe", text: "Jeder Schuss wird weitergepfiffen." },
        loot: { text: "Schrotflinten, automatische Waffen, Magazine und Marken", mods: ["magazin"], kinds: { w: 5, m: 4, g: 3 }, classes: ["flinte", "auto", "pistole"], slots: ["koerper", "zub", "hand"], mats: { schrott: 6, stahl: 4, stoff: 3, leder: 3 } },
        places: {
            kampf: ["Stellwerk Süd", "Verladerampe", "Tankwagengleis", "Lokschuppen", "Zollschranke der Bande", "Fussgängertunnel"],
            fund: ["Postwaggon", "Kühlwagen, abgetaut", "Bahnhofsbuffet", "Schliessfächer", "Lagerhalle C", "Kleiderkammer der Bahn"],
            ereignis: ["Gleis 7", "Wartesaal zweiter Klasse", "Drehscheibe", "Bahnübergang ohne Schranke"],
            raetsel: ["Fahrkartentresor", "Weichensteuerung", "Kesselraum"],
            rast: ["Schlafwagen", "Bremserhäuschen", "Heizerstube"],
            versteck: ["Hohlraum unter dem Prellbock", "Verplombter Waggon"]
        },
        goals: [["Kassenhaus der Bande", "Auf dem Tisch liegen drei Buchhaltungen, jede mit einem anderen Ergebnis. Dahinter steht, worum es ging."],
            ["Zug 4711", "Ein ganzer Güterzug, abfahrbereit. Im letzten Wagen hat die Rostbande abgelegt, was sie noch nicht verteilt hat."],
            ["Alte Gildenwaage", "Hier wog die Kettengilde einst jede Kiste. Die Gewichte sind weg, die Kisten nicht."]],
        den: ["Führerstand der Rangierlok", "Eine Signallaterne schwenkt langsam von links nach rechts. «Der Zugang ist beendet», sagt eine höfliche Stimme."]
    },
    {
        id: "salz", name: "Salzpfannen", sort: "Ebene mit Autobahn", from: 8, to: 12, ground: "salz", boss: "b_witwe",
        enemies: [["krallenlaeufer", 4], ["motten", 3], ["fernblick", 3], ["rollbombe", 3], ["glashirsch", 2]],
        text: "Ein See, der eines Sommers gegangen ist. Die Autobahn führt schnurgerade hindurch, vierspurig, voll besetzt und still. Mittags sieht man Wasser, wo keines ist.",
        danger: { id: "durst", name: "Durst", text: "Die Luft trinkt mit." },
        loot: { text: "Gewehre, Zieloptik, Rucksäcke und Chemie", mods: ["optik"], kinds: { w: 4, m: 4, g: 4 }, classes: ["gewehr", "pistole", "nah"], slots: ["ruck", "zub", "helm"], mats: { chemie: 6, polymer: 4, stahl: 3, feinteile: 3 } },
        places: {
            kampf: ["Raststätte Weitblick", "Brückenpfeiler 9", "Karambolage", "Trockener Hafen", "Salzmühle", "Notlandebahn"],
            fund: ["Reisecar aus dem Süden", "Pannenhilfe-Wagen", "Zollhaus", "Wohnwagen mit Gardinen", "Funkwagen", "Tankstelle ohne Preise"],
            ereignis: ["Notrufsäule 212", "Badesteg", "Fata Morgana", "Autobahnkapelle"],
            raetsel: ["Solepumpwerk", "Geldtransporter", "Verkehrsleitzentrale"],
            rast: ["Schatten eines Tanklasters", "Bootshaus", "Unterführung"],
            versteck: ["Kofferraum mit doppelter Wand", "Salzkaverne"]
        },
        goals: [["Pumpstation am Seegrund", "Ganz unten steht noch eine Handbreit Wasser. Darum herum liegt, was Leute zurückliessen, um leichter dorthin zu kommen."],
            ["Konvoi der Vermessung", "Sechs Lastwagen im Kreis, wie zum Schutz. Die Kisten tragen das Zeichen des Instituts."],
            ["Aussichtsturm Fernsicht", "Einwurf eine Marke, sagt das Fernrohr. Unter der Plattform wohnte jemand, der gern zusah."]],
        den: ["Die weisse Mulde", "Das Salz ist hier zu Fäden gezogen und singt im Wind. In der Mitte sitzt, was die Fäden zieht."]
    },
    {
        id: "eisenmund", name: "Hüttenwerk Eisenmund", sort: "Fabrik", from: 10, to: 15, ground: "halle", boss: "b_schmelz",
        enemies: [["kehrdrohne", 4], ["schreiter", 3], ["flickspinne", 3], ["rollbombe", 3], ["brandwerfer", 2]],
        text: "Das Werk hat nie aufgehört. Es giesst Träger, prüft sie, verwirft sie und schmilzt sie wieder ein. Über dem Tor steht noch die Zahl der unfallfreien Tage, und sie steigt.",
        danger: { id: "hitze", name: "Glühende Luft", text: "Dichtungen werden weich, Fett wird Wasser." },
        loot: { text: "Automatische Waffen, Läufe, Gehäuse, Stahl", mods: ["lauf", "gehaeuse"], kinds: { w: 4, m: 5, g: 3 }, classes: ["auto", "nah", "flinte"], slots: ["koerper", "hand", "schuh"], mats: { stahl: 6, feinteile: 4, schrott: 4, polymer: 2, elektronik: 2 } },
        places: {
            kampf: ["Walzstrasse", "Giesshalle", "Kranbahn", "Kokshalde", "Prüfstand", "Schlackenbahn"],
            fund: ["Werkzeugausgabe", "Umkleide der Frühschicht", "Meisterbüro", "Ersatzteillager", "Kantine", "Labor der Güteprüfung"],
            ereignis: ["Stechuhr", "Pausenhof", "Leitstand", "Förderband 3"],
            raetsel: ["Kühlwasserverteiler", "Lohnbüro", "Schaltwarte"],
            rast: ["Kaltes Ofenrohr", "Betriebssanität", "Pförtnerloge"],
            versteck: ["Leere Gussform", "Spind ohne Nummer"]
        },
        goals: [["Hochofen Zwei", "Er schläft, warm wie ein Tier. In der Abstichrinne ist etwas erstarrt, das kein Eisen ist."],
            ["Verladehalle", "Hundertzwanzigtausend Träger, versandfertig. Zwischen ihnen haben Leute gewohnt, lange und ordentlich."],
            ["Musterkammer", "Von allem, was das Werk je baute, hängt hier ein Stück. Auch von Dingen, die in keinem Katalog standen."]],
        den: ["Giessplatz Null", "Eine Kelle so gross wie ein Zimmer schwenkt herum. Auf dem Bedienfeld blinkt: «Material erkannt»."]
    },
    {
        id: "halmen", name: "Versunkenes Halmen", sort: "Überflutete Stadt", from: 13, to: 18, ground: "flut", boss: "b_vael",
        enemies: [["spuckkroete", 3], ["krallenlaeufer", 3], ["aschekind", 4], ["tonrufer", 2], ["gluttraeger", 3]],
        text: "Bis zum zweiten Stock steht das Wasser, darüber beginnt die Stadt. Boote hängen an Ampeln. Abends singen die Aschekinder auf den Dächern, und unten im Wasser antwortet etwas.",
        danger: { id: "nebel", name: "Seenebel", text: "Man sieht die nächste Hauswand, dann nichts, dann die Hauswand von hinten." },
        loot: { text: "Energiewaffen, Gift- und Brandmodule, Schutzkleidung", mods: ["m_gift", "m_brand"], kinds: { w: 4, m: 4, g: 5 }, classes: ["energie", "improv", "pistole"], slots: ["helm", "koerper", "hose"], mats: { polymer: 5, chemie: 5, elektronik: 3, stoff: 3, feinteile: 2 } },
        places: {
            kampf: ["Dach des Warenhauses", "Hochbahntrasse", "Marktplatz unter Wasser", "Brücke aus Türen", "Parkdeck 4", "Glockenturm"],
            fund: ["Hotelzimmer 612", "Bibliothek, oberer Stock", "Zahnarztpraxis", "Treibende Barke", "Musikschule", "Kaufhaus, Abteilung Winter"],
            ereignis: ["Bootsanleger Rathaus", "Aschealtar", "Ampelkreuzung", "Theaterdach"],
            raetsel: ["Schleusenhaus", "Museumsdepot", "Wasserwerk"],
            rast: ["Gewächshaus auf dem Dach", "Kinosaal, Rang", "Turmuhrstube"],
            versteck: ["Tresorraum mit Luftblase", "Beichtstuhl"]
        },
        goals: [["Konzerthaus", "Im Saal stehen die Notenständer im Halbkreis, gestimmt auf einen einzigen Ton. Die Garderobe ist voll und trocken."],
            ["Rathaus, dritter Stock", "Das Standesamt führte Buch bis 15.49 Uhr. Im Aktenlift hat jemand Besseres als Akten versenkt."],
            ["Hafenspeicher", "Die Ratten sind gegangen, die Säcke geblieben. Im obersten Boden hängen Dinge an Fleischerhaken, zum Glück nur Ausrüstung."]],
        den: ["Die Kathedrale", "Hunderte Kerzen, alle auf gleicher Höhe abgebrannt. Vorne hebt ein Mann die Arme, ohne sich umzudrehen."]
    },
    {
        id: "dornwall", name: "Fort Dornwall", sort: "Militärruine", from: 16, to: 21, ground: "fort", boss: "b_rhun",
        enemies: [["deserteur", 4], ["fernblick", 3], ["wachgeschuetz", 3], ["tuersteher", 2], ["schreiter", 2]],
        text: "Die Mauer hielt dreissig Jahre gegen alles, was von aussen kam. Dann stritten sie drinnen über den richtigen Befehl. Die Flagge wird immer noch jeden Morgen gehisst, von einer Winde mit Zeitschaltuhr.",
        danger: { id: "minen", name: "Minengürtel", text: "Der Plan dazu ging mit dem letzten Pionier verloren." },
        loot: { text: "Gewehre, Wachtausrüstung, Munition und Legierung", more: ["ammo"], kinds: { w: 5, m: 4, g: 5 }, classes: ["gewehr", "auto", "flinte"], slots: ["helm", "koerper", "hose", "schuh"], mats: { stahl: 5, feinteile: 4, elektronik: 3, energiekern: 1, legierung: 1 } },
        places: {
            kampf: ["Exerzierplatz", "Bastion Nord", "Fahrzeughalle", "Schiessstand", "Drahtverhau", "Kasernenflur"],
            fund: ["Munitionsbunker 2", "Offiziersmesse", "Kleiderlager", "Lazarettzelt", "Poststelle", "Arrestzelle 6"],
            ereignis: ["Fahnenmast", "Gräberfeld", "Funkstube", "Tor Ost"],
            raetsel: ["Waffenkammer", "Fernmeldezentrale", "Pumpenraum des Grabens"],
            rast: ["Wachstube", "Panzerwrack mit Ofen", "Kapelle des Forts"],
            versteck: ["Schacht hinter dem Altar", "Zugeschütteter Unterstand"]
        },
        goals: [["Kommandobunker", "An der Wand hängt die Karte mit den Nadeln. Eine rote steckt mitten im eigenen Fort."],
            ["Arsenal Drei", "Alles ist nummeriert und quittiert. Die letzte Unterschrift ist ein langer Strich."],
            ["Flugfeld", "Eine Maschine steht mit laufenden Lichtern bereit. Fliegen wird sie nie, aber beladen ist sie."]],
        den: ["Innerer Ring", "«Parole», sagt eine Frauenstimme aus dem Lautsprecher. Es ist egal, was du antwortest."]
    },
    {
        id: "glasfelder", name: "Gläserne Felder", sort: "Verstrahltes Land", from: 19, to: 24, ground: "glas", boss: "b_glas",
        enemies: [["glashirsch", 4], ["krallenlaeufer", 3], ["moosmutter", 3], ["motten", 3], ["aschekind", 2]],
        text: "Drei Stunden stand hier die Sonne still, dann war der Weizen Glas. Er steht noch, jede Ähre, und klirrt bei jedem Wind. Wer barfuss käme, hinterliesse eine schöne Spur.",
        danger: { id: "strahlung", name: "Nachglühen", text: "Die Felder geben zurück, was sie damals bekamen." },
        loot: { text: "Energiewaffen, Spezialmodule, Schutz vor Strahlung", mods: ["spezial"], wear: ["strahlen", "z_geiger"], kinds: { w: 4, m: 5, g: 4 }, classes: ["energie", "exper", "nah"], slots: ["helm", "koerper", "zub"], mats: { energiekern: 3, legierung: 2, elektronik: 4, chemie: 3, polymer: 3 } },
        places: {
            kampf: ["Klirrender Acker", "Verschmolzenes Dorf", "Glasdüne", "Siloplatz", "Weg der Hirsche", "Krater mit Spiegelrand"],
            fund: ["Bauernhof ohne Schatten", "Messwagen", "Umspannwerk", "Schulbus, halb Glas", "Kolonnenzelt", "Keller unter der Mühle"],
            ereignis: ["Vogelscheuche", "Brunnen", "Hochsitz aus Glas", "Prozessionsweg"],
            raetsel: ["Relaisstation", "Bleikammer", "Berieselungsanlage"],
            rast: ["Bleiwagen der Kolonne", "Brunnenschacht", "Kartoffelkeller"],
            versteck: ["Hohle Glaswand", "Vergrabener Schutzraum"]
        },
        goals: [["Messpunkt Mittag", "Hier traf es zuerst. Die Geräte rundum zeigen auf die Mitte, und in der Mitte steht eine Kiste, die es damals noch nicht gab."],
            ["Genossenschaftssilo", "Vierzig Meter Glas in Form von Korn. Unten hat sich eine Räumkolonne eingerichtet und nie abgemeldet."],
            ["Haus Zur Linde", "Die Familie sitzt am Tisch, durchsichtig und vollzählig. Der Keller blieb gewöhnlich. Du gehst leise."]],
        den: ["Das Auge des Feldes", "Die Halme neigen sich, obwohl kein Wind geht. Was aufsteht, hat dein Gesicht, in tausend Splittern."]
    },
    {
        id: "graupass", name: "Graupass", sort: "Gebirge", from: 22, to: 27, ground: "schnee", boss: "b_winter",
        enemies: [["aschhund", 3], ["borkenkeiler", 3], ["fernblick", 4], ["deserteur", 3], ["glashirsch", 2]],
        text: "Hinter dem Pass soll es besser sein. Das sagen alle, die nicht hinübergingen. Die Wegstangen tragen Stoffstreifen, einen für jede Person, die oben geblieben ist.",
        danger: { id: "kaelte", name: "Kälte", text: "Der Wind sucht jede Naht und findet sie." },
        loot: { text: "Scharfschützengewehre, Pelz, Panzer und Legierung", kinds: { w: 4, m: 4, g: 5 }, classes: ["gewehr", "nah", "energie"], slots: ["koerper", "schuh", "hand", "ruck"], mats: { leder: 4, legierung: 3, stahl: 4, energiekern: 2, elektronik: 2 } },
        places: {
            kampf: ["Lawinengalerie", "Kehre 11", "Zahnradbahn", "Gletscherzunge", "Zollstation", "Geröllkar"],
            fund: ["Berghütte", "Seilbahngondel", "Wetterstation", "Abgestürzter Hubschrauber", "Schmugglerdepot", "Hospiz"],
            ereignis: ["Gipfelkreuz", "Hängebrücke", "Passhöhe", "Steinmann"],
            raetsel: ["Seilbahnwinde", "Radarkuppel", "Staumauer, Kontrollgang"],
            rast: ["Biwakschachtel", "Eishöhle", "Stall mit Heu"],
            versteck: ["Spalte mit Leiter", "Nische hinter dem Marienbild"]
        },
        goals: [["Bergstation", "Die letzte Gondel kam oben an, das weiss man. Im Restaurant ist für zweihundert gedeckt."],
            ["Tunnel zum Südportal", "Er ist zugemauert, von der anderen Seite. Davor hat eine Karawane alles abgeladen, was sie nicht mehr tragen wollte."],
            ["Kaverne der Landesverteidigung", "Eine Tür im Fels, bemalt wie Fels. Innen riecht es nach Bohnerwachs und Bereitschaft."]],
        den: ["Die Schulter", "Oben auf dem Grat sitzt einer in Fellen und hat dich schon gestern gesehen. Er legt das Gewehr auf, ohne Eile."]
    },
    {
        id: "morgenrot", name: "Institut Morgenrot", sort: "Forschungsanlage", from: 25, to: 30, ground: "labor", boss: "b_null",
        enemies: [["wachgeschuetz", 3], ["flickspinne", 3], ["schreiter", 3], ["rollbombe", 3], ["krallenlaeufer", 3]],
        text: "Die Eingangshalle verspricht Wetter für alle. Das Licht geht an, sobald du einen Raum betrittst, und bleibt hinter dir brennen. Auf jedem Schreibtisch steht eine Tasse, in jeder ein Rand.",
        danger: { id: "alarm", name: "Hausalarm", text: "Das Gebäude verzeiht keine falschen Eingaben." },
        loot: { text: "Experimentelle Waffen, Energieversorgung, Baupläne", mods: ["energie"], more: ["plan"], kinds: { w: 4, m: 6, g: 3 }, classes: ["exper", "energie", "auto"], slots: ["koerper", "zub", "helm"], mats: { elektronik: 5, energiekern: 4, legierung: 3, polymer: 3, tonkristall: 1 } },
        places: {
            kampf: ["Eingangshalle", "Versuchsfeld C", "Kabelschacht", "Schallkammer", "Laderampe", "Ringkorridor"],
            fund: ["Büro der Direktion", "Materialausgabe", "Kryolager", "Personalrestaurant", "Prototypenregal", "Hausdruckerei"],
            ereignis: ["Aufzug 2", "Beobachtungsraum", "Garten im Innenhof", "Archiv"],
            raetsel: ["Schleuse Blau", "Rechnerraum", "Klimazentrale"],
            rast: ["Ruheraum der Nachtschicht", "Dunkelkammer", "Kinderhort"],
            versteck: ["Raum ohne Nummer", "Zwischendecke"]
        },
        goals: [["Hörsaal Eins", "Die letzte Folie ist noch aufgelegt: «Fragen?» In der ersten Reihe liegt eine Aktentasche mit angekettetem Griff."],
            ["Modellhalle", "Das ganze Netz im Massstab eins zu tausend. Ein Turm im Modell leuchtet, und es ist nicht der, den du erwartet hast."],
            ["Tresor der Prototypen", "Dreissig Fächer, jedes mit einem Namen. Vier davon sind Vornamen."]],
        den: ["Kammer Null", "Hinter der Scheibe schwebt jemand und winkt, bevor du eintrittst. Dann noch einmal, als wärst du schon gegangen."]
    },
    {
        id: "tiefenruh", name: "Bunker Tiefenruh", sort: "Bunker", from: 28, to: 34, ground: "bunker", boss: "b_hausm",
        enemies: [["kehrdrohne", 3], ["wachgeschuetz", 3], ["moosmutter", 3], ["tonrufer", 2], ["flickspinne", 3]],
        text: "Vierhundertelf Betten, alle gemacht. Hier wollte jemand den Weltuntergang ausschlafen und hat an alles gedacht, nur nicht daran, wer weckt. Es riecht nach Seife.",
        danger: { id: "dunkel", name: "Lichtsparbetrieb", text: "Der Bunker spart Strom, seit niemand mehr liest." },
        loot: { text: "Beste Kleidung, hochwertige Module, Vorräte", more: ["use", "fine"], kinds: { w: 4, m: 5, g: 6 }, classes: ["auto", "exper", "flinte"], slots: ["koerper", "helm", "ruck", "zub"], mats: { legierung: 4, energiekern: 4, elektronik: 3, tonkristall: 1, polymer: 2 } },
        places: {
            kampf: ["Schlafsaal 3", "Hauptgang", "Pilzkeller", "Generatorhalle", "Fahrzeugschleuse", "Wäscherei"],
            fund: ["Vorratskammer", "Zahnarztstuhl", "Spielzimmer", "Kleiderausgabe", "Bibliothek", "Quartier des Verwalters"],
            ereignis: ["Schlafsaal 1", "Speisesaal", "Andachtsraum", "Tafel mit den Namen"],
            raetsel: ["Hauptschalttafel", "Luftfilter", "Tresor der Verwaltung"],
            rast: ["Bett 212", "Sauna", "Telefonzelle"],
            versteck: ["Hinter der Bücherwand", "Schacht im Putzraum"]
        },
        goals: [["Tür 411", "Die letzte Tür des Flurs. Dahinter ein Bett, frisch bezogen, und auf dem Kissen liegt ein Schildchen ohne Namen."],
            ["Notausgang Wald", "Eine Leiter, neunzig Meter, und oben eine Luke aus Tageslicht. Unten stapelt sich, was niemand hinauftragen konnte."],
            ["Kühlhalle", "Vorräte für vierhundertelf Menschen und hundert Jahre. Jemand hat sauber abgestrichen, was fehlt: nichts."]],
        den: ["Hausmeisterei", "Viele Arme sortieren viele Schlüssel. Einer davon passt offenbar zu dir."]
    },
    {
        id: "nadel", name: "Die Nadel", sort: "Pylon, letzter Ort", from: 32, to: 36, ground: "turm", boss: "b_nadel",
        enemies: [["aschekind", 4], ["tonrufer", 3], ["gluttraeger", 3], ["schreiter", 3], ["deserteur", 2]],
        text: "Der Turm, von dem alle anderen abstammen. Man spürt ihn in den Zähnen, bevor man ihn sieht. Am Fuss haben Tausende etwas abgelegt: Schuhe, Uhren, Vornamen.",
        danger: { id: "ton", name: "Der Ton", text: "Er ist hier kein Geräusch mehr, eher ein Druck." },
        loot: { text: "Experimentelle Waffen, Tonkristalle, seltenste Teile", kinds: { w: 5, m: 5, g: 5 }, classes: ["exper", "energie", "gewehr", "nah"], slots: ["koerper", "zub", "hand"], mats: { tonkristall: 3, energiekern: 4, legierung: 4, elektronik: 2 } },
        places: {
            kampf: ["Treppe der Pilger", "Ankerplatz", "Resonanzboden", "Kabelkathedrale", "Wartungsring", "Funkenflur"],
            fund: ["Monteursquartier", "Opferstelle", "Ersatzspulen", "Schacht der ersten Schicht", "Tauschbank der Pilger", "Letzte Werkbank"],
            ereignis: ["Fuss der Nadel", "Ring der Schuhe", "Offene Wand", "Lauschkammer"],
            raetsel: ["Stimmpult", "Kühlring", "Freigabe Nord"],
            rast: ["Tote Zone", "Kabine des Kranführers", "Mönchszelle"],
            versteck: ["Hohler Anker", "Fach hinter der Stimmgabel"]
        },
        goals: [["Obere Plattform", "Von hier gesehen ist das Land klein und gut geordnet. Man versteht für einen Augenblick, wie sie auf die Idee kamen."],
            ["Stimmkammer", "Achtundachtzig Gabeln, jede für einen Turm. Eine zittert, obwohl du die Luft anhältst."],
            ["Bauhütte der ersten Stunde", "Die Leute, die den Turm bauten, assen hier zu Mittag. An der Wand steht, was sie davon hielten."]],
        den: ["Das Herz", "Kabel, dick wie Baumstämme, laufen auf einen Punkt zu, der nicht grösser ist als ein Kopf. Er schlägt."]
    },
    {
        id: "grauzone", name: "Die Grauzone", sort: "Endloses Niemandsland", from: 38, to: 90, ground: null, boss: null,
        enemies: [["aschhund", 2], ["borkenkeiler", 2], ["spuckkroete", 2], ["krallenlaeufer", 3], ["motten", 2], ["moosmutter", 2], ["glashirsch", 3], ["pluenderer", 1], ["rostschuetzin", 2], ["brandwerfer", 2], ["tuersteher", 2], ["fernblick", 3], ["kettenboss", 2],
            ["deserteur", 3], ["kehrdrohne", 1], ["wachgeschuetz", 3], ["schreiter", 3], ["flickspinne", 2], ["rollbombe", 2], ["aschekind", 3], ["tonrufer", 2], ["gluttraeger", 3]],
        text: "Auf keiner Karte ist hier etwas eingezeichnet, und auf keiner ist hier nichts. Orte stehen nebeneinander, die einander nie gesehen haben. Je tiefer du gehst, desto öfter kommt dir etwas bekannt vor.",
        danger: { id: "grau", name: "Wechselnde Regeln", text: "Jede Tiefe hat ihre eigenen Gesetze." },
        loot: { text: "Alles, in seiner besten Ausführung. Echosplitter", kinds: { w: 5, m: 5, g: 5 }, classes: null, slots: null, mats: { echosplitter: 2, tonkristall: 4, legierung: 4, energiekern: 4 } },
        places: {
            kampf: ["Strasse im Kreis", "Bahnhof ohne Gleise", "Acker aus Beton", "Treppe nach überall", "Hof mit zwei Sonnen", "Stadt in Kniehöhe"],
            fund: ["Dein eigenes Lager, leer", "Laden, der gerade öffnet", "Koffer am Wegrand", "Haus mit einer Wand", "Werkbank im Regen", "Archiv der Verlierer"],
            ereignis: ["Telefon im Feld", "Wegweiser ohne Pfeile", "Tisch für zwei", "Spiegelteich"],
            raetsel: ["Tür im Freien", "Maschine ohne Zweck", "Uhrwerk am Himmel"],
            rast: ["Windstille", "Zimmer mit Decke", "Alte Feuerstelle, warm"],
            versteck: ["Falte im Boden", "Schublade in einem Baum"]
        },
        goals: [["Ende der Schicht", "Hier hört die Tiefe auf, wie ein Satz aufhört. Darunter beginnt der nächste."],
            ["Der Rand", "Dahinter ist es grau, aber anders grau. Jemand hat Fundsachen abgelegt, ordentlich, mit Zetteln."],
            ["Wendepunkt", "Ein Stuhl, eine Lampe, ein voller Sack. Als hätte man dich erwartet, nur früher."]],
        den: ["Das Wiedersehen", "Du kennst diese Gestalt. Du hast sie besiegt, und sie scheint es dir nicht übel zu nehmen. Sie steht einfach wieder da."]
    }
]

// Special expeditions: time-limited offer in an open area. Numbers in balance/tour.mjs under SPECIAL.
export const SPECIALS = [
    { id: "sturm", name: "Im Aschesturm", text: "Ein Sturm deckt auf, was sechzig Jahre lang zugedeckt war. In zwei Tagen liegt es wieder darunter.", reward: "Viele Fundorte und am Ziel sicher ein seltenes Stück." },
    { id: "konvoi", name: "Der liegen gebliebene Konvoi", text: "Die Kettengilde vermisst sechs Wagen. Wer sie zuerst findet, wird nach dem Rest nicht gefragt.", reward: "Doppelte Marken, viel Munition und eine Waffe am Ziel." },
    { id: "signal", name: "Fremdes Signal", text: "Dein Funkgerät hat vier Töne aufgefangen und danach Koordinaten. Es klang höflich.", reward: "Mehr Rätsel und am Ziel sicher ein Bauplan oder ein feines Modul." },
    { id: "jagd", name: "Die grosse Jagd", text: "Etwas Altes ist aus seinem Bau gekommen. Drei Siedlungen haben zusammengelegt, damit es dorthin nicht zurückkehrt.", reward: "Ein Elitegegner am Ende, dafür sicher ein epischer Fund." }
]

// Rules of the grey area. Every depth draws one to three of them. fx: key, numbers in balance/tour.mjs under ZONE_FX.
export const ZONE_RULES = [
    { id: "nebelbank", name: "Nebelbank", text: "Du siehst auf der Wegkarte nur die nächsten Orte." },
    { id: "hungerland", name: "Hungerland", text: "Jede Etappe kostet eine Eintopfdose mehr." },
    { id: "bleiregen", name: "Bleiregen", text: "Jede Etappe bringt Strahlung." },
    { id: "frostnacht", name: "Frostnacht", text: "Jede Etappe kostet 4 % der Lebenspunkte." },
    { id: "ueberzahl", name: "Überzahl", text: "In jedem gewöhnlichen Kampf steht ein Gegner mehr." },
    { id: "elitewache", name: "Alte Garde", text: "Jeder gewöhnliche Kampf hat mindestens einen Elitegegner, dafür fällt mehr Beute." },
    { id: "schlaflos", name: "Schlaflos", text: "Rastplätze heilen nur halb so viel." },
    { id: "hinterhalt", name: "Offenes Messer", text: "Gegner überraschen dich deutlich häufiger." },
    { id: "rudelzeit", name: "Rudelzeit", text: "Nur Tiere und Mutanten sind unterwegs." },
    { id: "maschinenzeit", name: "Maschinenzeit", text: "Nur Maschinen sind unterwegs." },
    { id: "menschenzeit", name: "Menschenzeit", text: "Nur Menschen und Aschekinder sind unterwegs." },
    { id: "abendlicht", name: "Abendlicht", text: "Gegner stehen eine Stufe höher, Funde auch." },
    { id: "goldstaub", name: "Goldstaub", text: "Doppelte Marken, aber ein Fundort weniger." },
    { id: "scharfkant", name: "Scharfe Kanten", text: "Jede Etappe nutzt deine Ausrüstung ab." }
]
// floors that change in the grey area
export const ZONE_GROUNDS = ["strasse", "wald", "gleise", "salz", "halle", "flut", "fort", "glas", "schnee", "labor", "bunker", "turm"]

// find spots: what you search in. kinds shifts the loot, risk: what can go wrong when searching thoroughly
export const CACHES = [
    { id: "schrank", text: "Ein Metallschrank, die Tür verzogen. Darin hat es geraschelt, aber das warst vielleicht du.", kinds: { w: 1, m: 1, g: 3 }, risk: "sturz" },
    { id: "werkbank", text: "Eine Werkbank, auf der noch alles liegt. Wer hier arbeitete, wollte nur kurz weg.", kinds: { w: 2, m: 4, g: 1 }, risk: "schnitt" },
    { id: "gepaeck", text: "Drei Koffer, zwei Taschen, ein Kinderrucksack. Alle gepackt, keiner abgeholt.", kinds: { w: 1, m: 1, g: 4 }, risk: "laerm" },
    { id: "kiste", text: "Eine vernagelte Kiste mit Versandaufkleber. Der Ort darauf existiert nicht mehr.", kinds: { w: 3, m: 2, g: 2 }, risk: "laerm" },
    { id: "leiche", text: "Jemand sitzt hier und ist schon lange fertig. Die Hände liegen auf einer Tasche, nicht fest.", kinds: { w: 3, m: 1, g: 3 }, risk: "gift" },
    { id: "fahrzeug", text: "Ein Wagen mit beschlagenen Scheiben. Unter den Sitzen ist mehr Platz, als man denkt.", kinds: { w: 2, m: 3, g: 2 }, risk: "schnitt" },
    { id: "schutt", text: "Eine halbe Wand liegt über einem ganzen Zimmer. Zwischen den Steinen glänzt etwas.", kinds: { w: 2, m: 2, g: 2 }, risk: "sturz" },
    { id: "ausgabe", text: "Eine Ausgabestelle mit Schalter und Glocke. Die Formulare sind noch da, die Regeln auch.", kinds: { w: 3, m: 3, g: 2 }, risk: "strahl" }
]
// What can lie at which find spot: name and description have to match. Every name from places.fund is here
const CACHES_AT = {
    "Garage mit Schildersammlung": "fahrzeug werkbank schrank", "Quartierapotheke": "schrank ausgabe leiche", "Reihenhaus Nummer 14": "schrank gepaeck schutt", "Getränkemarkt": "kiste ausgabe schutt", "Dachboden mit Modelleisenbahn": "gepaeck kiste werkbank", "Postfiliale": "ausgabe kiste schrank",
    "Forsthütte": "schrank werkbank leiche", "Hochsitz": "leiche kiste", "Zeltlager der Pfadfinder": "gepaeck kiste", "Bienenhaus": "kiste schrank werkbank", "Rucksack in einer Astgabel": "leiche gepaeck", "Altes Sägewerk": "werkbank schutt kiste",
    "Postwaggon": "kiste gepaeck ausgabe", "Kühlwagen, abgetaut": "kiste leiche", "Bahnhofsbuffet": "ausgabe leiche gepaeck", "Schliessfächer": "schrank gepaeck", "Lagerhalle C": "kiste werkbank schutt", "Kleiderkammer der Bahn": "ausgabe schrank gepaeck",
    "Reisecar aus dem Süden": "fahrzeug gepaeck", "Pannenhilfe-Wagen": "fahrzeug werkbank", "Zollhaus": "ausgabe kiste schrank", "Wohnwagen mit Gardinen": "fahrzeug schrank leiche", "Funkwagen": "fahrzeug leiche", "Tankstelle ohne Preise": "fahrzeug ausgabe kiste",
    "Werkzeugausgabe": "ausgabe werkbank", "Umkleide der Frühschicht": "schrank leiche", "Meisterbüro": "schrank leiche schutt", "Ersatzteillager": "kiste werkbank ausgabe", "Kantine": "ausgabe schutt leiche", "Labor der Güteprüfung": "werkbank schrank",
    "Hotelzimmer 612": "gepaeck schrank leiche", "Bibliothek, oberer Stock": "schutt ausgabe leiche", "Zahnarztpraxis": "schrank leiche schutt", "Treibende Barke": "kiste gepaeck leiche", "Musikschule": "schrank schutt kiste", "Kaufhaus, Abteilung Winter": "ausgabe kiste schutt",
    "Munitionsbunker 2": "kiste ausgabe", "Offiziersmesse": "schrank leiche schutt", "Kleiderlager": "ausgabe schrank kiste", "Lazarettzelt": "leiche gepaeck kiste", "Poststelle": "ausgabe kiste", "Arrestzelle 6": "leiche schutt",
    "Bauernhof ohne Schatten": "werkbank schrank schutt", "Messwagen": "fahrzeug werkbank", "Umspannwerk": "werkbank schrank schutt", "Schulbus, halb Glas": "fahrzeug gepaeck", "Kolonnenzelt": "kiste gepaeck leiche", "Keller unter der Mühle": "kiste schutt schrank",
    "Berghütte": "schrank leiche gepaeck", "Seilbahngondel": "gepaeck leiche", "Wetterstation": "werkbank schrank", "Abgestürzter Hubschrauber": "leiche kiste", "Schmugglerdepot": "kiste gepaeck werkbank", "Hospiz": "gepaeck leiche schrank",
    "Büro der Direktion": "schrank leiche schutt", "Materialausgabe": "ausgabe kiste", "Kryolager": "kiste leiche schrank", "Personalrestaurant": "ausgabe schutt leiche", "Prototypenregal": "werkbank kiste", "Hausdruckerei": "werkbank kiste ausgabe",
    "Vorratskammer": "kiste schrank", "Zahnarztstuhl": "leiche schrank", "Spielzimmer": "kiste schrank gepaeck", "Kleiderausgabe": "ausgabe schrank", "Bibliothek": "schutt leiche ausgabe", "Quartier des Verwalters": "schrank leiche gepaeck",
    "Monteursquartier": "schrank werkbank gepaeck", "Opferstelle": "kiste leiche gepaeck", "Ersatzspulen": "kiste werkbank", "Schacht der ersten Schicht": "leiche schutt kiste", "Tauschbank der Pilger": "ausgabe gepaeck kiste", "Letzte Werkbank": "werkbank",
    "Dein eigenes Lager, leer": "schrank kiste", "Laden, der gerade öffnet": "ausgabe kiste", "Koffer am Wegrand": "gepaeck", "Haus mit einer Wand": "schutt schrank", "Werkbank im Regen": "werkbank", "Archiv der Verlierer": "ausgabe schrank leiche"
}
// What goes wrong when searching. Numbers in balance/tour.mjs under SEARCH.
export const MISHAPS = {
    sturz: "Der Boden gibt nach. Du landest ein Stockwerk tiefer, weicher als verdient, härter als gewünscht.",
    schnitt: "Eine Glaskante findet deinen Arm, bevor du sie findest.",
    laerm: "Etwas fällt um, dann fällt alles um. Im Echo hört man Schritte, und es sind nicht deine.",
    gift: "Der Staub schmeckt süss. Du merkst es einen Atemzug zu spät.",
    strahl: "Der Zähler an deinem Gürtel wird gesprächig. Du ziehst die Hand zurück, spät."
}
// What can be seen at the rest place, the same framework per area, chosen at random
export const REST_TEXTS = [
    "Vier Wände, drei davon dicht. Für eine Nacht reicht das.",
    "Jemand hat hier Holz gestapelt und einen Zettel dazugelegt: «Nimm die Hälfte.» Es ist noch genau die Hälfte.",
    "Kein Wind, keine Spuren, kein Geruch. Verdächtig angenehm.",
    "Ein Lager mit kalter Asche und einer Tasse, die umgedreht zum Trocknen steht.",
    "Du stellst drei Büchsen vor den Eingang. Wer kommt, kündigt sich an."
]
// travelling traders on the way: greeting sentences
export const PEDLAR_TEXTS = [
    "Ein Karren mit vier verschiedenen Rädern. Moos hebt die Maske an. «Preise sind fest. Nur ich bin beweglich.»",
    "Unter einer Plane sitzt Moos und sortiert Schrauben nach Laune. «Schau ruhig. Anschauen ist das Einzige, was nichts kostet.»",
    "Moos wartet schon. «Dich hört man zwei Hügel weit. Brauchst du leisere Schuhe oder bessere Gründe?»",
    "«Alles gefunden, nichts gestohlen», sagt Moos ungefragt und hebt die Plane."
]

const BY_ID = {}, SPECIAL_BY = {}, RULE_BY = {}, CACHE_BY = {}
for (const one of REGIONS) BY_ID[one.id] = one
for (const one of SPECIALS) SPECIAL_BY[one.id] = one
for (const one of ZONE_RULES) RULE_BY[one.id] = one
for (const one of CACHES) CACHE_BY[one.id] = one
const own = (table, id) => Object.prototype.hasOwnProperty.call(table, id) ? table[id] : null
export const region = id => own(BY_ID, id)
export const special = id => own(SPECIAL_BY, id)
export const zoneRule = id => own(RULE_BY, id)
export const cache = id => own(CACHE_BY, id)
// Find types that fit a location name. Where none are defined, whatever can lie anywhere
export const cachesAt = place => (own(CACHES_AT, place) || "kiste leiche").split(" ").map(cache)
