// The main story: seven chapters, three endings, then the epilogue.
//
// Texts are lists of paragraphs. A paragraph is a string or { if: condition, text, else }. Without else it is dropped if the condition does not apply.
// Conditions: { flag, is } · { best: faction } · { rank: faction, at } · { top: rank } · { foe: true } · { quests: kind, at } · { ending }, several with { all: [...] }. {name} and {n} are replaced.
//
// step: { id, chapter, lv, title, who, scene, open, text, hint, goal, after, choice, reward }
//   open: areas that are open from the start of the step · hint: goal in one sentence · after: text after reaching it
//   goal.kind: besuche · besiege · boss · bringe · baue · stufe · finde · ruf · tiefe · frei. alt: [{ if, set }] changes details depending on an earlier decision
//   who, goal.fight: also possible as a list of { if, is }, the last entry without if applies otherwise
//   choice: { ask, options: [{ id, text, hint, reply, flag: [id, value], rep, money, mats }] }. hint says beforehand what the choice means
// All decisions are stored as world.flags["g_…"] and may be read by events and traders.

export const CHAPTERS = [
    { id: 1, name: "Das Knacken", text: "Ein Funkgerät, das schweigt, ist ein Möbel. Eines, das spricht, ist Besuch." },
    { id: 2, name: "Drei Frequenzen", text: "Drei Stationen hören dieselbe Stimme, und jede hört etwas anderes." },
    { id: 3, name: "Wer singt da", text: "Unter Posten 9 steht eine Säule. In Halmen steht ein Chor. Beide halten etwas fest." },
    { id: 4, name: "Die Mauer", text: "Vierzig Kilometer Beton, an beiden Enden offen." },
    { id: 5, name: "Zehn vor vier", text: "Was an jenem Nachmittag geschah, weiss einer noch. Er schiesst auf Leute, die ihn fragen wollen." },
    { id: 6, name: "Morgenrot", text: "Das Licht brennt noch. Die Betten sind gemacht." },
    { id: 7, name: "Die Nadel", text: "Dreihundertneunzig Stufen, ein Stuhl, drei Stellungen." },
    { id: 8, name: "Danach", text: "Die Karte hört auf. Das Land nicht." }
]

export const STEPS = [
    // ---- 1 The cracking
    {
        id: "knacken", chapter: 1, lv: 1, title: "Posten 9, bitte melden", who: "n_stimme", scene: "posten", open: ["rosthain"],
        text: [
            "Marit war nicht mit dir verwandt. Im Testament standen trotzdem dein Name, ein Ofenschlüssel und ein Satz: «Lass das Funkgerät an.» Das war im Winter. Seither hat es geschwiegen, so wie es bei ihr immer geschwiegen hat, wenn Besuch da war.",
            "Heute früh knackt es. «Halmen: heiter, am Nachmittag Regen von Westen. Rosthain: klar, leichter Wind. Posten 9: bitte melden.» In Halmen hat seit einundsechzig Jahren niemand mehr nach dem Wetter gefragt. Hinter der Stimme liegt noch etwas, ein Summen, so tief, dass zuerst der Löffel in der Tasse es hört."
        ],
        hint: "Geh nach Rosthain, sieh nach, ob dort jemand auf Antwort wartet, und kehre zurück.",
        goal: { kind: "besuche", region: "rosthain", n: 1 },
        after: ["In Rosthain wartet niemand. Aber in jedem dritten Haus läuft ein Radio ohne Strom, und alle sagen dasselbe Wetter an. Draussen war es klar, mit leichtem Wind."],
        reward: { uses: { binde: 2 }, packs: 0.6 }
    },
    {
        id: "antenne", chapter: 1, lv: 2, title: "Draht für die Wäsche", who: "n_moos", scene: "haendler",
        text: [
            "Moos sitzt auf deiner Treppe und isst deinen Eintopf. «Die Tür war zu, aber nicht überzeugt.» Er hat Marit zwanzig Jahre lang Draht verkauft, jeden Herbst eine Rolle, und nie gefragt, wofür. «Für die Wäsche, sagte sie. Ich habe hier nie Wäsche gesehen.»",
            "Das Dach über dem Funkraum ist voller Haken, an denen etwas Langes gehangen hat. «Bring mir Schrott und Leder, dann hänge ich es wieder auf. Aus Neugier. Die ist bei mir gratis, nur das Material nicht.»"
        ],
        hint: "Bring Moos das Material für die Antenne.",
        goal: { kind: "bringe", mats: { schrott: 14, leder: 4 } },
        after: ["Der Draht läuft jetzt dreimal ums Dach, und die Stimme ist so klar, dass man sie atmen hört. Sie macht Pausen, wo jemand antworten müsste. Moos hört eine Weile zu und setzt dann die Kapuze auf. «Weisst du, was mir nicht gefällt? Sie macht die Pausen genau so lang wie Marit.»"],
        reward: { uses: { flick: 1, splitter: 2 } }
    },
    {
        id: "nele", chapter: 1, lv: 2, title: "Der zu grosse Helm", who: "n_kind", scene: "kinder",
        text: [
            "Auf dem Dach gegenüber sitzt seit drei Tagen ein Helm. Heute bewegt er sich. Darunter ist ein Kind, etwa zehn, und es stellt sich nicht vor, sondern eine Frage: «Hörst du es auch, oder tust du nur so?»",
            "Nele zählt, seit sie allein ist. Das Summen kommt einmal am Tag, wenn der Schatten der Schaukel den Sandkasten erreicht. «Auf dem Spielplatz in Rosthain ist es am lautesten. Da liegt etwas im Boden. Ich habe es nicht angefasst. Ich fasse nur Sachen an, die ich tragen kann.»"
        ],
        hint: "Finde in Rosthain den Spielplatz und sieh nach, was darunter liegt.",
        goal: {
            kind: "finde", region: "rosthain", place: "Der Spielplatz", scene: "kinder", task: "kampf",
            say: "Zwei Schaukeln, ein Sandkasten. Kehrdrohnen fegen den Sand zur Seite, immer im selben Kreis, als hätten sie etwas freizulegen.",
            fight: [{ id: "kehrdrohne" }, { id: "kehrdrohne" }, { id: "aschhund" }]
        },
        after: ["Unter dem Sandkasten liegt eine Stahlplatte mit einer eingeprägten Vier. Sie ist warm. Nele legt den Helm darauf, und das Blech singt einen Ton, den sie sofort nachsummt, sauber, ohne hinzuhören. «Ich kann nicht zurück», sagt sie dann. «Da ist niemand mehr, den man zählen könnte.»"],
        choice: {
            ask: "Wohin mit Nele?",
            options: [
                { id: "posten", text: "Sie bleibt in Posten 9. Das Bett am Ofen ist frei.", hint: "Nele lebt bei dir und hört den Ton früher als alle anderen.", flag: ["g_nele", "posten"], mats: { schrott: 10, feinteile: 2 }, reply: ["Nele stellt den Helm neben den Ofen und dreht ihn so, dass er die Tür sieht. Am Abend sind alle deine Schrauben nach Grösse sortiert. Zwei Handvoll davon hattest du vorher nicht."] },
                { id: "ziegel", text: "Du bringst sie zum Ziegelbund. Dort gibt es andere Kinder.", hint: "Nele lebt in Sicherheit. Der Ziegelbund merkt sich das.", flag: ["g_nele", "ziegel"], rep: { ziegel: 40 }, reply: ["Hedwig fragt nicht nach dem Woher. Sie fragt: «Isst du Rüben?» Nele denkt lange nach. «Wie viele?»"] }
            ]
        },
        reward: {}
    },
    {
        id: "zahn", chapter: 1, lv: 4, title: "Einundzwanzig Zentimeter", who: "n_ilke", scene: "verletzt",
        text: [
            "Ilke näht einem Fuhrmann die Wade zu und spricht dabei mit dir, weil der Fuhrmann nicht mehr zuhört. «Bissweite einundzwanzig Zentimeter. Der Alte Zahn. Hunde werden vierzehn. Der hier hat schon meinen Vater gebissen.»",
            "Der Fuhrmann murmelt etwas von einem Schild, das Vieh trage ein Schild im Rücken. Ilke zieht den Faden an, bis er aufhört. «Bring mir seinen Kopf oder seinen Geburtstag. Beides würde mich interessieren.»"
        ],
        hint: "Besiege den Alten Zahn am Ende eines Wegs durch Rosthain.",
        goal: { kind: "boss", enemy: "b_zahn", region: "rosthain" },
        after: ["Das Schild steckt seit Jahrzehnten, das Fleisch ist darum gewachsen wie Rinde. Unter dem Rost steht: INSTITUT MORGENROT, 214 KM. Ilke misst den Kiefer, schreibt eine Zahl auf und streicht sie durch. «In der Nähe des Tons stirbt man nicht richtig», sagt sie. «Man sollte das nicht für eine gute Nachricht halten.»"],
        reward: { uses: { tasche: 1, jod: 2 }, item: { minRar: 1 } }
    },
    {
        id: "lichtung", chapter: 1, lv: 5, title: "Ovale Jahrringe", who: "n_jarek", scene: "wald", open: ["kraehenwald"],
        text: [
            "Jarek kommt zu Fuss, weil er Fuhrwerken nicht traut, die er nicht gebaut hat. «Wir schlagen Holz im Krähenwald. Seit einer Woche fällt es falsch. Zwanzig Bäume, alle in dieselbe Richtung, egal, wie man sägt.»",
            "Er legt eine Baumscheibe auf deinen Tisch. Innen sind die Ringe rund. Die äusseren einundsechzig laufen oval, alle zur selben Seite gezogen. «Ein Baum hat keine Meinung. Also zieht jemand. Sieh nach, wer.»"
        ],
        hint: "Finde im Krähenwald die Stelle, zu der sich die Bäume neigen.",
        goal: {
            kind: "finde", region: "kraehenwald", place: "Die Lichtung", scene: "wald", task: "raetsel", puzzle: "schalter",
            say: "Unter dem Efeu steht ein Pylon, schlank wie eine Nadel im Kissen. Alle Kronen neigen sich ihm zu. Am Sockel hängt ein Kasten mit neun Lampen, und er lässt sich nur öffnen, wenn man ihn richtig bedient."
        },
        after: ["Acht der neun Lampen bleiben dunkel. Unter der neunten klebt ein Streifen Papier, und die Schrift kennst du von Einkaufszetteln: «P 9, nicht abklemmen. M.» Jarek liest es zweimal. «Deine Marit hatte eine schöne Handschrift», sagt er und nimmt die Säge wieder auf die Schulter."],
        reward: { mats: { leder: 6, chemie: 4 } }
    },
    {
        id: "borke", chapter: 1, lv: 7, title: "Eicheln und Strom", who: "n_fenna", scene: "wald",
        text: [
            "Fenna redet schon, bevor die Tür ganz offen ist. «Das Kabel vom Pylon, also, es ist kein Kabel, es ist eher eine Wurzel, nein, es ist beides, jedenfalls führt es zum Borkenkönig.» Sie schiebt die Lupe hoch. «Der Keiler ist darum herum gewachsen. Er frisst Eicheln und Strom. Solange er lebt, kommt niemand an die Klemme, und so lange wissen wir nicht, wer da eigentlich sendet.»",
            "Hinter ihr knackt dein Funkgerät. Fenna, die immer redet, hört auf zu reden."
        ],
        hint: "Besiege den Borkenkönig am Ende eines Wegs durch den Krähenwald.",
        goal: { kind: "boss", enemy: "b_borke", region: "kraehenwald" },
        after: ["Zwischen den Rindenplatten des Borkenkönigs liegt die Klemme, blank wie am ersten Tag. Du setzt Fennas Kopfhörer auf, und das Wetter bricht ab. «Posten 9», sagt die Stimme, und zum ersten Mal klingt es nicht wie eine Ansage. «Marit? Du warst lange still. Ich habe die Pausen für dich gelassen.» Fenna sieht dich an. Die Sprechtaste liegt unter deinem Daumen."],
        choice: {
            ask: "Was antwortest du?",
            options: [
                { id: "name", text: "Du nennst deinen Namen.", hint: "Die Stimme weiss dann, mit wem sie spricht. Der Orden hätte gern mitgeschrieben.", flag: ["g_stimme", "name"], rep: { lampe: 15 }, reply: ["«{name}», wiederholt die Stimme, langsam, als läse sie es ab. «Ja. Das steht hier.» Dann kommt das Wetter, und zum ersten Mal ist Posten 9 dabei: klar, später Besuch."] },
                { id: "schweigen", text: "Du lässt die Taste los.", hint: "Die Stimme weiss nur, dass jemand da ist. Die Wacht nennt so etwas Disziplin.", flag: ["g_stimme", "schweigen"], rep: { wacht: 15 }, reply: ["Vierzig Sekunden lang Rauschen. Dann, leiser: «Verstanden. Ich spreche weiter, bis mich jemand ablöst.» Fenna schreibt den Satz auf und unterstreicht das letzte Wort."] }
            ]
        },
        reward: { item: { minRar: 2 } }
    },

    // ---- 2 Three frequencies
    {
        id: "rauschen", chapter: 2, lv: 7, title: "Was Rauschen kostet", who: "n_oda", scene: "haendler", open: ["gleis7"],
        text: [
            "Oda hat ein Auge verloren und behauptet, das andere sei seither doppelt so teuer. «Dein Funk ist keine Neuigkeit, Schatz. Wir hören ihn seit neun Tagen. Preise, Strassenzustand, alles auf die Marke genau. Beim Orden sind es Zahlenreihen. Und die Wacht bekommt Befehle.»",
            "Sie lässt die Pause, die Händler vor dem Preis lassen. «Drei Frequenzen, und jede sagt, was man gern hören will. Wer unsere Aufzeichnungen vergleichen möchte, muss bei einem von uns jemand sein. Arbeite für irgendwen. Dann reden wir weiter.»"
        ],
        hint: "Werde bei einer der vier Fraktionen bekannt. Aufträge am Brett bringen Ruf.",
        goal: { kind: "ruf", faction: null, at: 100 },
        after: ["Drei Rollen Papier liegen nebeneinander, Gilde, Orden, Wacht. Oda hält ein Lineal quer darüber. Die Worte sind verschieden. Die Pausen sind es nicht: an denselben Stellen, auf die Sekunde gleich lang. «Das ist kein Nachrichtendienst», sagt sie. «Das ist eine einzige Person, die drei Kunden bedient. Davor habe ich Respekt. Und ein wenig Angst, aber die kostet extra.»"],
        reward: { ammo: { lang: 18, schrot: 12 } }
    },
    {
        id: "fahrplan", chapter: 2, lv: 7, title: "8.14 Uhr", who: "n_varga", scene: "zug",
        text: [
            "Varga empfängt dich in einem Speisewagen ohne Räder und giesst zwei Gläser ein, von denen sie nur eines meint. «Die Rostbande hält meinen Güterbahnhof, und seit zwei Wochen hält sie ihn pünktlich. Sie überfallen uns um 8.14. Um 9.02. Nach Plan.» Ein Ring klickt gegen das Glas.",
            "«Plünderer planen nicht. Jemand gibt ihnen eine Uhrzeit, in einem Land, in dem keine Uhr geht. Bring mir das Blatt, auf dem sie steht, und ich vergesse, was du uns schuldig bist.» Du bist nichts schuldig. Sie lächelt, als wäre das nur eine Frage der Zeit."
        ],
        hint: "Finde im Güterbahnhof Sieben das Stellwerk mit dem Fahrplan.",
        goal: {
            kind: "finde", region: "gleis7", place: "Das Stellwerk", scene: "zug", task: "kampf",
            say: "Hinter gesprungenen Scheiben wird Kreide angespitzt. Jemand schreibt den Morgen an eine Tafel, und die anderen stehen davor und warten auf ihre Minute.",
            fight: [{ id: "tuersteher" }, { id: "rostschuetzin" }, { id: "pluenderer" }]
        },
        after: ["Der Fahrplan ist mit Kreide geschrieben, jeden Morgen neu. Züge nach Halmen, nach Eisenmund, nach Morgenrot Süd. Ganz unten steht jeden Tag dieselbe Zeile: «15.50 Uhr, alle Gleise. Bitte nicht aussteigen.»"],
        reward: { mats: { stahl: 6, feinteile: 4 } }
    },
    {
        id: "schaffner", chapter: 2, lv: 9, title: "Bitte zurücktreten", who: "n_stimme", scene: "zug",
        text: [
            "«Gleis 7, Einfahrt 8.14 aus Rosthain. Vorsicht an der Bahnsteigkante.» Du hörst es im Funk, und zehn Sekunden später hörst du es noch einmal, von draussen, aus einem Megafon. Der Schaffner spricht jede Ansage nach, Wort für Wort, mit der Stimme eines Mannes, der endlich wieder Dienst hat.",
            "Er trägt die Uniform seines Grossvaters. Sie passt ihm, was in Gleis 7 niemand für möglich gehalten hätte."
        ],
        hint: "Besiege den Schaffner am Ende eines Wegs durch den Güterbahnhof Sieben.",
        goal: { kind: "boss", enemy: "b_schaffner", region: "gleis7" },
        after: ["Der Schaffner setzt sich auf die Bahnsteigkante, richtet die Mütze und fragt, ob der 15.50er schon durch sei. Dann fragt er nichts mehr. In seiner Tasche steckt eine Rolle mit vierzehn Tagen Fahrplan. Wer sie lesen kann, weiss auf die Minute, wann die Stimme spricht und wann der Ton kommt."],
        choice: {
            ask: "Wer bekommt die Rolle?",
            options: [
                { id: "verkauft", text: "Varga. Sie zahlt sofort und in bar.", hint: "Viele Marken und Ruf bei der Gilde. Sie bestimmt dann, was sichere Stunden kosten, auch für dich.", flag: ["g_frequenz", "verkauft"], rep: { gilde: 45 }, money: 220, reply: ["Varga liest die Rolle mit dem Finger, wie andere Leute Speisekarten. «Sichere Stunden», sagt sie. «Weisst du, was die Leute für sichere Stunden bezahlen?» Du weisst es noch nicht."] },
                { id: "geteilt", text: "Alle. Du hängst Abschriften an jedes Tor.", hint: "Kein Geld. Ruf beim Ziegelbund, und die Siedlungen können sich schützen.", flag: ["g_frequenz", "geteilt"], rep: { ziegel: 45 }, reply: ["Hedwig nagelt das Blatt eigenhändig ans Backhaus. «Acht Stunden Brot, eine Stunde Watte in den Ohren», sagt sie. «Damit kann man leben.»"] }
            ]
        },
        reward: { item: { minRar: 2 } }
    },
    {
        id: "mast", chapter: 2, lv: 10, title: "Weisse Autobahn", who: "n_brack", scene: "funkmast", open: ["salz"],
        text: [
            "Brack spricht, als kostete jedes Wort eine Patrone. «Salzpfannen. Alter Sendemast. Von dort lassen sich drei Frequenzen anpeilen. Gleichzeitig.» Er zieht drei Striche durch den Staub auf deinem Tisch. «Wo sie sich kreuzen, steht der Feind.»",
            "Nach einer Weile fügt er hinzu: «Oder was wir dann so nennen. Der letzte Trupp kam ohne Stiefel zurück. Haben sie ausgezogen. Wollten schlafen.»"
        ],
        hint: "Finde in den Salzpfannen den Sendemast und schliesse die Peilung an.",
        goal: {
            kind: "finde", region: "salz", place: "Der Sendemast", scene: "funkmast", task: "raetsel", puzzle: "rohre",
            say: "Der Mast steht mitten auf der Gegenfahrbahn. Vierzig Leitungen führen hinein und keine zwei davon noch dorthin, wo sie sollen."
        },
        after: ["Die erste Linie läuft sauber nach Norden, die zweite kommt von Osten. Dann schüttelt sich der Mast, und der Zeiger fällt auf null. Oben im Gestänge hängt etwas Weisses, das bis eben für Salz durchging. Es hat acht Beine und hat gemerkt, dass jemand an seinem Netz zupft."],
        reward: { uses: { adler: 2, rauch: 2 } }
    },
    {
        id: "witwe", chapter: 2, lv: 12, title: "Drei Linien", who: "n_stille", scene: "salz",
        text: [
            "Die Frau am Rand der Autobahn trägt das halbe Gesicht im Tuch und verkauft Ohrenwachs. «Für … später», sagt sie. Sie lässt Löcher in den Sätzen, als hätte jemand Wörter herausgekauft. «Die Witwe war früher eine kleine Spinne. In einem kleinen … Messkasten.» Ihr Daumen zeigt, wie klein.",
            "«Sie hört den Ton gern. Du wirst lauter sein müssen. Und wenn die dritte Linie steht: nicht … erschrecken. Die meisten erschrecken zu Hause.»"
        ],
        hint: "Besiege die Salzwitwe am Ende eines Wegs durch die Salzpfannen.",
        goal: { kind: "boss", enemy: "b_witwe", region: "salz" },
        after: ["Die dritte Linie steht. Du legst das Lineal an, einmal, zweimal, dann lässt du Brack anlegen, weil du dir nicht traust. Die drei Striche kreuzen sich nicht im Norden und nicht im Osten. Sie kreuzen sich auf einem Punkt, den du selbst mit Bleistift eingetragen hast: Posten 9. Brack faltet die Karte zusammen. Seine andere Hand liegt in der Nähe der Waffe und bleibt dort. «Erklärung», sagt er. Du hast keine."],
        reward: { item: { minRar: 2 } }
    },

    // ---- 3 Who sings there
    {
        id: "dielen", chapter: 3, lv: 12, title: "Nummer neun", who: "n_fenna", scene: "keller", open: ["eisenmund"],
        text: [
            "Fenna kriecht seit dem Morgen unter deinem Boden herum. Man hört sie denken. «Achtundachtzig Türme auf der Liste, siebenundachtzig im Land. Ich hielt das immer für einen Zählfehler, aber, also, es ist keiner.» Eine Hand kommt aus der Luke und winkt. Unter den Dielen steht eine Säule aus grauem Metall, armdick, und geht weiter nach unten, als das Licht reicht.",
            "«Du wohnst auf Nummer neun. Sie haben ihn nie hochgezogen, nur die Wurzel gesetzt. Ich brauche Strom, sauberen, eigenen, sonst messe ich nur wieder die Stimme. Bring den Generator in Gang, dann sage ich dir, was hier durchgeht.»"
        ],
        hint: "Richte in Posten 9 den Generator ein.",
        goal: { kind: "baue", room: "generator", level: 1 },
        after: ["«Also. Die gute Nachricht: Von hier wird nicht gesendet, hier wird nur weitergegeben.» Fenna legt zwei Kurven übereinander. «Die schlechte: Durch diese Säule gingen einmal zwei Stimmen. Eine von oben, das ist die im Funk. Und eine von hier. Täglich, achtundfünfzig Jahre lang, immer zur selben Zeit. Die von hier hat im Winter aufgehört.» Sie rechnet kurz. «Nein, du brauchst nichts zu sagen. Ich weiss auch, wer hier im Winter gestorben ist.»"],
        reward: { mats: { elektronik: 5, feinteile: 6 } }
    },
    {
        id: "nachtschicht", chapter: 3, lv: 12, title: "Nachtschicht", who: "n_jarek", scene: "werkhalle",
        text: [
            "«Eisenmund arbeitet», sagt Jarek. Er sagt es wie andere: Es brennt. «Der dritte Ofen war sechzig Jahre kalt, und jetzt steht nachts auch über ihm Rauch. Sie tragen uns die Brücken weg. Nicht die Planken. Nur die Nieten, nur die guten.»",
            "Flickspinnen, gross wie Kälber, holen Stahl aus dem ganzen Land und legen ihn vor das Werkstor, sauber gestapelt. «Ich baue seit vierzig Jahren. So legt man Material hin, wenn man einen Turm im Kopf hat. Nimm ihnen ein paar Hände weg.»"
        ],
        hint: "Setze im Hüttenwerk Eisenmund fünf Flickspinnen ausser Betrieb.",
        goal: { kind: "besiege", enemy: "flickspinne", region: "eisenmund", n: 5 },
        after: ["In einer zerlegten Flickspinne findet Jarek einen gegossenen Stahlring, noch warm, mit einer Zahl darauf: 9/1. Er dreht ihn lange in den Händen. «Erster Ring für den neunten Turm», sagt er. «Sie bauen dir ein Obergeschoss.»"],
        reward: { mats: { stahl: 14 }, uses: { stoerdose: 2 } }
    },
    {
        id: "schmelz", chapter: 3, lv: 15, title: "Ring zwei bis vierzehn", who: "n_stimme", scene: "werkhalle",
        text: [
            "«An den Meister der Schmelze», sagt der Funk, und diesmal klingt die Stimme nach Schichtplan. «Ring zwei bis vierzehn bis Monatsende. Du machst das gut. Du hast das immer gut gemacht.»",
            "Unten in der Halle hebt etwas von der Grösse eines Lastwagens die Giesskelle, als hätte man ihm auf die Schulter geklopft. Es ist das Letzte in Eisenmund, das noch Lob bekommt, und es wird nichts davon hergeben."
        ],
        hint: "Besiege den Schmelzmeister am Ende eines Wegs durch das Hüttenwerk Eisenmund.",
        goal: { kind: "boss", enemy: "b_schmelz", region: "eisenmund" },
        after: ["Der Schmelzmeister bleibt stehen, die Kelle halb gehoben, bis das Eisen darin fest ist. An der Stechuhr hängt eine einzige Karte. Sie ist einundsechzig Jahre lang jeden Tag gestempelt, immer um 15.50 Uhr, immer Arbeitsbeginn. Im Funk ist es still. Dann: «Das war nicht nötig. Ich wollte nur höher stehen. Von weiter oben muss ich nicht so laut sein.»"],
        reward: { item: { minRar: 2 } }
    },
    {
        id: "schlaefer", chapter: 3, lv: 15, title: "Bis vierhundertelf", who: "n_ilke", scene: "haus", open: ["halmen"],
        text: [
            { if: { flag: "g_nele", is: "ziegel" }, text: "Hedwig bringt Nele auf dem Arm, den Helm obendrauf. Die Kleine ist im Rübenfeld eingeschlafen, im Stehen. Sie hat vierzehn Stunden lang geschlafen und dabei gezählt, laut, bis vierhundertelf, und wieder von vorn.", else: "Nele ist auf der Kellertreppe eingeschlafen, im Stehen, mit einer Schraube in jeder Hand. Sie hat vierzehn Stunden lang geschlafen und dabei gezählt, laut, bis vierhundertelf, und wieder von vorn." },
            { if: { flag: "g_frequenz", is: "geteilt" }, text: "«Vier Fälle bisher», sagt Ilke. «Es wären mehr. Aber jemand hat an alle Tore gehängt, wann man sich Watte in die Ohren stopft.»", else: "«Dreiundzwanzig Fälle bisher», sagt Ilke. «Wer sich Vargas Stundenplan leisten kann, trägt rechtzeitig Watte. Wer nicht, schläft.»" },
            "Sie hält Nele einen Spiegel vor den Mund und wartet, bis er beschlägt. «In Halmen sitzen Leute direkt unter einem Turm und schlafen nicht. Die Aschekinder. Ich würde gern wissen, was sie nehmen.»"
        ],
        hint: "Finde im Versunkenen Halmen heraus, warum die Aschekinder wach bleiben.",
        goal: {
            kind: "finde", region: "halmen", place: "Galerie des Konzerthauses", scene: "konzerthaus", task: "kampf",
            say: "Das Wasser steht bis zu den Logen. Darüber, in der Galerie, brennen Kohlenbecken, und jemand singt. Es hört nicht auf, als sie dich bemerken. Nur zwei legen die Noten weg und nehmen die Sicheln.",
            fight: [{ id: "aschekind" }, { id: "aschekind" }, { id: "tonrufer" }]
        },
        after: ["Sie nehmen nichts. Sie singen. Vierzig Menschen mit Asche im Gesicht halten einen einzigen Akkord, einen halben Ton neben dem Turm, Tag und Nacht, in Schichten. Wer müde wird, tippt der nächsten Person auf die Schulter. An der Wand hängt ein Foto: vierundzwanzig Kinder in weissen Hemden, in der Mitte ein Junge mit geschlossenen Augen. Jemand hat Datum und Uhrzeit darunter geschrieben. Die Uhrzeit kennst du."],
        reward: { uses: { tasche: 2, jod: 3 } }
    },
    {
        id: "vael", chapter: 3, lv: 18, title: "Gegenstimme", who: "n_vael", scene: "schrein",
        text: [
            "Kantor Vael öffnet die Augen nicht, als du hereinkommst, und spricht trotzdem genau in deine Richtung. «Wir hatten Probe. Vierundzwanzig Kinder, und der Turm gab das A. Dreiundzwanzig sangen richtig. Ich lag einen halben Ton daneben, aus Angst.» Hinter ihm geht der Akkord weiter, sauber falsch. «Alle glauben, wir beten ihn an. Wir halten ihn nur fest. Einen halben Ton daneben, immer, sonst zieht er.»",
            "Dann neigt er den Kopf, als riefe ihn jemand. «Seit dem Winter fehlt eine. Irgendwo hat eine aufgehört, und seither muss ich für zwei singen. Ich höre nicht mehr, welche von beiden ich bin.» Die Schalltrichter drehen sich zu dir."
        ],
        hint: "Stelle Kantor Vael am Ende eines Wegs durch das Versunkene Halmen.",
        goal: { kind: "boss", enemy: "b_vael", region: "halmen" },
        after: ["Vael liegt auf den Stufen und summt noch, einen halben Ton unter dem Chor, dann einen ganzen. «Sie hat so schön vorgelesen», sagt er. «Jeden Nachmittag. Das Wetter.» Danach singt er nicht mehr, und der Ton im Boden wird lauter, sofort, wie ein Gewicht, das niemand mehr mitträgt. Vierzig Gesichter sehen dich an. Sie haben Glocken, sie haben Sicheln, und sie haben eben ihren Kantor verloren."],
        choice: {
            ask: "Was wird aus dem Chor?",
            options: [
                { id: "singt", text: "Sie sollen weitersingen. Du stellst dich in die Reihe, bis sie wieder einsetzen.", hint: "Der Chor bremst den Ton und wird dir an der Nadel helfen. Wacht und Ziegelbund verstehen es nicht.", flag: ["g_chor", "singt"], rep: { wacht: -20, ziegel: -15 }, reply: ["Du triffst den Ton nicht. Das macht nichts, jemand neben dir trifft ihn für zwei. Eine Frau mit Asche auf den Lidern nickt dir zu. «Morgen um vier bist du nicht eingeteilt. Aber du könntest.»"] },
                { id: "schweigt", text: "Schluss damit. Die Glocken gehen ins Schmelzgut, die Leute nach Hause.", hint: "Stahl für dich, Ruf bei Wacht und Ziegelbund. Dem Ton steht dann niemand mehr im Weg.", flag: ["g_chor", "schweigt"], rep: { wacht: 25, ziegel: 25 }, mats: { stahl: 24 }, reply: ["Sie waschen sich die Gesichter im Hafenbecken. Darunter sind sie alle jünger oder älter, als du gedacht hast. Als der Akkord abbricht, hörst du zum ersten Mal, was er die ganze Zeit übertönt hat."] }
            ]
        },
        reward: { item: { minRar: 3 } }
    },

    // ---- 4 The Wall
    {
        id: "deserteure", chapter: 4, lv: 18, title: "Ohne Abzeichen", who: "n_oberst", scene: "fort", open: ["dornwall"],
        text: [
            "Oberst Tarn lässt sich Kaffee bringen, der keiner ist, und trinkt ihn, als wäre er einer. Das Glasauge sieht dich an, das andere die Karte. «Man hat Fort Dornwall vor elf Wochen verloren. Nicht an einen Feind. Kommandantin Rhun erhält Befehle über Funk. Sie stammen nicht von hier.»",
            "Er setzt die Tasse genau in ihren eigenen Ring zurück. «Ein Drittel der Besatzung hat die Abzeichen abgelegt und schiesst auf alles, was von aussen kommt. Man würde es begrüssen, wenn das aufhörte. Über das Fort selbst spricht man danach.»"
        ],
        hint: "Besiege in Fort Dornwall sechs Deserteure.",
        goal: { kind: "besiege", enemy: "deserteur", region: "dornwall", n: 6 },
        after: ["Die Deserteure hatten kein Gold in den Taschen und keine Pläne. Sie hatten Watte. Einer hat auf die Innenseite seiner Mütze geschrieben: «Rhun schläft nicht mehr. Sie sagt, jemand muss ja.» Tarn liest es mit dem guten Auge und legt die Mütze in eine Schublade, in der schon andere liegen."],
        reward: { ammo: { lang: 40, kurz: 40 }, uses: { eisen: 2 } }
    },
    {
        id: "mauer", chapter: 4, lv: 19, title: "Vierzig Kilometer Beton", who: "n_lucian", scene: "tresor",
        text: [
            "Lucian löscht seine Laterne, bevor er lügt, und lässt sie brennen, wenn er die Wahrheit sagt. Heute brennt sie. «Die Mauer bei Dornwall schützt niemanden. Man kann an beiden Enden darum herumgehen. Ich habe es getan. In ihrem Kern liegt eine Leitung, dick wie ein Mensch, von Morgenrot in den Süden. Jemand hat sie eingemauert, statt sie zu kappen, und ich möchte wissen, ob das Vorsicht war oder Feigheit.»",
            "Er stellt die Laterne zwischen euch. «Im Planraum des Forts liegt die Antwort hinter einem Schloss. Es ist unser Schloss. Der Orden hat es damals geliefert. Das hätte ich früher sagen sollen.»"
        ],
        hint: "Finde in Fort Dornwall den Planraum und öffne das Schloss des Ordens.",
        goal: {
            kind: "finde", region: "dornwall", place: "Der Planraum", scene: "tresor", task: "raetsel", puzzle: "schloss",
            say: "Eine Tür aus Lampenblech in einer Wand aus Beton. Statt eines Schlüssellochs vier Räder mit Zeichen, die du aus Fennas Notizen kennst."
        },
        after: ["Die Pläne sind sauber gezeichnet. Die Leitung trug keinen Strom, sie trug Sprache: ein Kabel für eine einzige Stimme, von der Nadel zu neun Posten. Daneben steht mit Rotstift: «Phase zwei: 40 000 Betten. Anschluss der Städte über Dornwall. Zustimmung der Bevölkerung: entfällt.» Sieben Personen haben unterschrieben, zuoberst eine Dr. Wyrsch. Unter drei der anderen Namen steht das Zeichen der Lampe. Lucian hält die Laterne darüber, lange, und löscht sie nicht."],
        reward: { mats: { elektronik: 8, polymer: 8 } }
    },
    {
        id: "rhun", chapter: 4, lv: 21, title: "Der eine falsche Befehl", who: "n_brack", scene: "fort",
        text: [
            "Brack poliert ein Abzeichen, das nicht seines ist. «Zwölf Jahre unter ihr gedient. Sie hat in dreissig Jahren einen falschen Befehl gegeben. Vierzig Leute aus Halmen vor dem Tor. Kinder dabei. Sangen leise. Hatten einen Schlüssel und baten, dass jemand damit zur Nadel geht. Den Schlüssel haben wir genommen. Die Leute nicht.»",
            "Das Tuch hält an. «Sie sind umgekehrt. Zurück ins Wasser. Es war ein Lied über einen Hasen. Ich stand oben am Tor. Ich kannte die zweite Stimme.» Er legt das Abzeichen vor dich hin. «Gib ihr das. Danach.»"
        ],
        hint: "Stelle Kommandantin Rhun am Ende eines Wegs durch Fort Dornwall.",
        goal: { kind: "boss", enemy: "b_rhun", region: "dornwall" },
        after: ["Rhun nimmt das Abzeichen und steckt es sich ordentlich an, bevor sie sich hinlegt. «Der Funk sagte: Tor auf, Leitung frei. Ich habe elf Wochen lang nein gesagt», sagt sie. «Schreib das irgendwohin.» Im Tresor hinter ihr liegt ein Kinderhandschuh, darin ein Schlüssel, lang wie ein Unterarm, mit neun Bärten. Auf dem Anhänger steht: NADEL. ENDE / ANSAGE. Vor dem Tor warten zwei Kutschen. Auf der einen ist ein Schild, an der anderen hängt eine Laterne."],
        choice: {
            ask: "Wem vertraust du den Schlüssel an?",
            options: [
                { id: "wacht", text: "Oberst Tarn. Die Wacht hat Leute, Waffen und Mauern.", hint: "Viel Ruf bei der Wacht. Sie räumt dir vor Morgenrot die halben Geschütze weg. Der Orden vergisst es nicht.", flag: ["g_schluessel", "wacht"], rep: { wacht: 90, lampe: -40 }, reply: ["Tarn schliesst den Schlüssel in einen Kasten und den Kasten in einen Schrank. «Man wird ihn zur rechten Zeit herausgeben.» Er sagt nicht, wer die rechte Zeit bestimmt. Am Abend marschieren zwei Kompanien nach Norden. Pünktlich."] },
                { id: "orden", text: "Lucian. Der Orden hat das Schloss gebaut und weiss, wozu es da ist.", hint: "Viel Ruf beim Orden. Er kennt in Morgenrot einen Eingang ohne Geschütze. Die Wacht vergisst es nicht.", flag: ["g_schluessel", "orden"], rep: { lampe: 90, wacht: -40 }, reply: ["Lucian nimmt den Schlüssel nicht in die Hand, er hält ein Tuch darunter. «Wir hatten ihn schon einmal», sagt er, «und wir haben ihn verschenkt, damit wir nicht entscheiden müssen.» Fenna zeichnet die Bärte ab, alle neun, und ist zum zweiten Mal, seit du sie kennst, still."] }
            ]
        },
        reward: { item: { minRar: 3 } }
    },

    // ---- 5 Ten before four
    {
        id: "kolonne", chapter: 5, lv: 21, title: "Sieben Schlafsäcke", who: "n_moos", scene: "glas", open: ["glasfelder"],
        text: [
            "Moos hat die Filtermaske heute nicht um den Hals, sondern im Gesicht, und darum klingt er ehrlicher. «Gläserne Felder. Ich gehe da einmal im Jahr hin und hole nichts. Ich weiss, das ist geschäftlich schwach.» Er faltet ein Stück gelben Stoff auseinander, das er in der Innentasche trägt.",
            "«Die Kolonne hat mir Suppe gegeben, da war ich so alt wie die Kleine mit dem Helm. Sieben Leute. Sie räumten auf, während alle anderen gingen. Jede Woche gab es eine Portion mehr für mich, und ich habe nie gefragt, warum. Ich habe ihr Lager nie gesucht. Du kannst das besser. Dir haben sie ja keine Suppe gegeben.»"
        ],
        hint: "Finde in den Gläsernen Feldern das Lager der Gelben Kolonne.",
        goal: {
            kind: "finde", region: "glasfelder", place: "Das Lager der Kolonne", scene: "kolonne", task: "fund",
            say: "Sieben gelbe Schlafsäcke liegen im Kreis. Sechs hat jemand von aussen geschlossen, sorgfältig, bis oben. Der siebte ist von innen zu. In der Mitte steht ein Topf, und der Löffel steckt noch darin."
        },
        after: ["Im Protokollbuch ist der letzte Eintrag in Blockschrift: «Jahr 3, Woche 14. Auf dem Funk spricht seit drei Tagen eine Frau. Sie nennt sich Posten 9 und liest dem Ding jeden Nachmittag das Wetter vor. Der Zeiger fällt, sobald sie anfängt. Es hört ihr zu. Wenn sie durchhält, muss niemand mehr hierher.» Moos liest es zweimal und faltet dann den Stoff wieder zusammen. «Für die Wäsche», sagt er. «Für die Wäsche, hat sie gesagt.»"],
        reward: { uses: { jod: 4, salbe: 3 }, mats: { chemie: 12 } }
    },
    {
        id: "glas", chapter: 5, lv: 24, title: "Drei Stunden Mittag", who: "n_stille", scene: "glas",
        text: [
            "«Du gehst … zu ihm», sagt die Stille. Sie hat ihren Stand diesmal ganz ohne Ware aufgebaut. «Er heisst Glasmantel, weil niemand gefragt hat. An jenem Nachmittag stand die Sonne über den Feldern und ging nicht … weiter. Drei Stunden. Dem Turm hatte niemand gesagt, was danach kommt.»",
            "Das Tuch bewegt sich, als läge darunter ein Lächeln oder das Gegenteil. «Er hat sich über jemanden gebeugt. Ganz … lange. Davon kommt der Mantel.» Sie räumt den leeren Tisch ab. «Sei höflich.»"
        ],
        hint: "Besiege Glasmantel am Ende eines Wegs durch die Gläsernen Felder.",
        goal: { kind: "boss", enemy: "b_glas", region: "glasfelder" },
        after: ["Als der Glasmantel bricht, klingt es wie ein Schrank voller Gläser, den jemand vorsichtig schliesst. Innen ist nichts. Nur eine Stelle ohne Glas, klein, mit einem Abdruck im Sand, als wäre dort jemand gelegen und später aufgestanden. Die Stille hebt den Rand ihres Tuchs. Darunter hat ihre Haut dieselbe Farbe wie der Sand. «Er hiess … Edvin», sagt sie. «Ich war nur zu Besuch.»"],
        reward: { item: { minRar: 3 } }
    },
    {
        id: "winterfutter", chapter: 5, lv: 23, title: "Winterfutter", who: [{ if: { flag: "g_frequenz", is: "geteilt" }, is: "n_hedwig" }, { is: "n_varga" }], scene: "haendler",
        text: [
            { if: { flag: "g_frequenz", is: "geteilt" }, text: "Vor deiner Tür stehen elf Leute vom Ziegelbund und frieren freiwillig. Hedwig hat sie mitgebracht. «Graupass. Im Winter. Ich sage nicht, dass das klug ist.» Jemand hat Socken gestrickt, jemand hat Filz gewalkt.", else: "Varga hat eine neue Preistafel. Ganz oben steht «Stille Stunden», darunter der Preis, davor die Kundschaft, in einer Schlange. «Graupass», sagt sie. «Im Winter. Zu Fuss. Das wird dich ruinieren, aber an mir soll es nicht scheitern.»" },
            { if: { flag: "g_frequenz", is: "geteilt" }, text: "«Seit die Rolle am Backhaus hängt, haben wir niemanden mehr verloren. Ich habe nachgerechnet, wir schulden dir einen halben Mantel. Die andere Hälfte bringst du, dann hält er.»", else: "Das Leder hat sie, den Stoff bringst du, und der Rest ist eine Summe. Sie nennt sie, ohne zu blinzeln. «Du hast mir die Rolle verkauft, das war ein guter Tag für uns beide. Heute ist ein guter Tag für mich.»" }
        ],
        hint: "Beschaffe das Material für die Winterausrüstung.",
        goal: { kind: "bringe", mats: { stoff: 40 }, money: 300, alt: [{ if: { flag: "g_frequenz", is: "geteilt" }, set: { mats: { stoff: 18, leder: 12 }, money: 0 } }] },
        after: [
            { if: { flag: "g_frequenz", is: "geteilt" }, text: "Der Mantel ist aus elf verschiedenen Stoffen und hat keine zwei gleichen Knöpfe. Er ist das wärmste Kleidungsstück, das du je anhattest.", else: "Der Mantel hält. Im Kragen ist das Zeichen der Gilde eingenäht, gross genug, dass man es auf jedem Foto erkennen würde." },
            { if: { flag: "g_nele", is: "ziegel" }, text: "In der Tasche steckt ein Zettel in krakeliger Schrift: «Er hat sechs Taschen. Ich habe nachgezählt. Nele.»", else: "Am Abend findet Nele alle sechs Taschen und legt in jede eine Schraube. «Falls du etwas brauchst.»" }
        ],
        reward: { uses: { wachmacher: 3, ration: 4 } }
    },
    {
        id: "winter", chapter: 5, lv: 27, title: "Sicht gut, leider", who: "n_stimme", scene: "gipfel", open: ["graupass"],
        text: [
            "«Graupass», sagt die Stimme, und zum ersten Mal zögert sie vor einem Ort. «Schnee. Sicht gut, leider. Dort oben steht jemand, der mich hört und nicht antwortet. Er hat Marit von mir weggefahren, an jenem Nachmittag. Vier Menschen sind eingestiegen. Zwei sind ausgestiegen.»",
            "Rauschen. «Ich hatte nur etwas gefragt. Auf dem Rücksitz haben sie die Augen zugemacht, um besser zu hören. Er hat sich umgedreht, und dann kam die Kurve. Ich wusste nicht, was Lenken ist.»"
        ],
        hint: "Stelle den Wintervater am Ende eines Wegs über den Graupass.",
        goal: { kind: "boss", enemy: "b_winter", region: "graupass" },
        after: [
            "Der Alte sitzt im Schnee und hat das Gewehr über die Knie gelegt wie eine Decke. «Ich habe geschossen, damit sie umkehren. Wer umkehrt, lebt.» Dann sieht er dein Funkgerät. «Marit. Zweiundzwanzig war sie, die Ansagerin. Ein Jahr lang las sie dem Ding unter der Nadel jeden Nachmittag das Wetter vor, damit es lernt, was Wetter ist.»",
            "«An jenem Tag sollten in Tiefenruh die Ersten einschlafen. Sie hatte die Liste mit den vierzigtausend Betten gesehen. Sie ging ans Mikrofon und las nicht vor. Sie sagte: Wacht auf.» Er schliesst die Augen. «Sie meinte die Leute in den Betten. Aufgewacht ist etwas anderes.»"
        ],
        choice: {
            ask: "Was erzählst du unten im Tal?",
            options: [
                { id: "erzaehlt", text: "Die Wahrheit. Auch, wessen Haus du bewohnst.", hint: "Kostet Ruf beim Ziegelbund. Dafür glaubt man dir, wenn du an der Nadel Begleitung brauchst.", flag: ["g_marit", "erzaehlt"], rep: { ziegel: -30, lampe: 25 }, reply: ["Hedwig hört zu, bis du fertig bist, und geht dann hinaus. Nach einer Stunde kommt sie zurück, mit nassen Haaren. «Meine Grossmutter war in Halmen», sagt sie. «Jetzt weiss ich wenigstens, dass jemand dagegen war.»"] },
                { id: "verschwiegen", text: "Nichts. Marit war die alte Frau mit dem Draht.", hint: "Kostet heute nichts. Fenna rechnet allerdings gut.", flag: ["g_marit", "verschwiegen"], reply: ["Du sagst, der Alte habe nicht geredet. Ilke sieht dich an wie ein Fieberthermometer. «Gut», sagt sie. «Dann schreibe ich auf: hat nicht geredet.»"] }
            ]
        },
        reward: { item: { minRar: 3 } }
    },

    // ---- 6 Morning red
    {
        id: "tor", chapter: 6, lv: 27, title: "Das Tor", who: [{ if: { flag: "g_schluessel", is: "orden" }, is: "n_lucian" }, { is: "n_oberst" }], scene: "labor", open: ["morgenrot"],
        text: [
            { if: { flag: "g_schluessel", is: "orden" }, text: "Lucian und Fenna haben im Schnee vor Morgenrot einen Tisch aufgestellt, mit Lampe und Tischtuch. «Der Nebeneingang», sagt Fenna, «also, es ist der Haupteingang, sie haben ihn nur Nebeneingang genannt, damit niemand …» Sie gibt auf und zeigt auf den Plan.", else: "Zwei Kompanien der Wacht liegen vor Morgenrot im Schnee. Sie haben die Hälfte der Geschütze zum Schweigen gebracht. Die andere Hälfte hat eine Kompanie zum Schweigen gebracht. Tarn schreibt Namen in ein Heft, ohne die Handschuhe auszuziehen." },
            { if: { flag: "g_schluessel", is: "orden" }, text: "Lucian legt den Finger auf ein Schloss. «Drei der Unterschriften waren von uns. Dann sollten auch wir die Tür aufmachen. Aber meine Hände sind alt, und Fennas Hände werden hier gebraucht, um meine zu halten.»", else: "«Man hat die Verluste eingeplant», sagt er. Das Glasauge bleibt trocken, das andere nicht ganz. «Drei Geschütze fehlen noch. Der Schlüssel liegt hier in meiner Tasche. Man hätte ihn auch einfach dir geben können. Das ist mir inzwischen bekannt.»" }
        ],
        hint: [{ if: { flag: "g_schluessel", is: "orden" }, text: "Finde in Morgenrot den Nebeneingang und öffne ihn für den Orden.", else: "Schalte in Morgenrot die drei letzten Wachgeschütze aus." }],
        goal: {
            kind: "besiege", enemy: "wachgeschuetz", region: "morgenrot", n: 3,
            alt: [{ if: { flag: "g_schluessel", is: "orden" }, set: { kind: "finde", place: "Der Nebeneingang", scene: "labor", task: "raetsel", puzzle: "schloss", say: "Eine schmale Tür neben den Mülltonnen, die wichtigste des ganzen Hauses. Die Zeichen auf den Rädern sind dieselben wie in Dornwall. Der Orden hatte nie viele Ideen für Schlösser." } }]
        },
        after: [
            "Das Tor steht offen. Dahinter brennt Licht, überall, seit einundsechzig Jahren.",
            { if: { flag: "g_schluessel", is: "orden" }, text: "Lucian löscht seine Laterne. Nicht, weil er lügen will. Man sieht hier einfach genug. Dann legt er dir den Schlüssel in die Hand, ohne Tuch.", else: "Tarn nimmt zum ersten Mal die Mütze ab und weiss dann nicht, wohin damit. Er gibt dir den Schlüssel. «Man hat sich in Rhun geirrt», sagt er. Und nach einer Weile: «Ich habe mich geirrt.»" }
        ],
        reward: { mats: { legierung: 3, energiekern: 3 } }
    },
    {
        id: "pruefling", chapter: 6, lv: 30, title: "Protokoll, Zeile 1", who: "n_fenna", scene: "labor",
        text: [
            "«Protokoll, Zeile 1», liest Fenna über Funk vor. «Der Prüfling behauptet, wir hätten dieses Gespräch schon geführt.» Man hört sie blättern. «Protokoll, Zeile 1. Der Prüfling behauptet …» Sie blättert schneller. Vierhundert Seiten, jede die erste. «Also. Das war der erste Schläfer. Sie haben ihn angeschlossen, und er ist, wie soll ich sagen, nicht ganz wiedergekommen. Oder zu oft.»",
            "Auf einem der Blätter steht am Rand ein Name, in Marits Schrift: {name}. Das Blatt ist einundsechzig Jahre alt. «Das», sagt Fenna, «kann ich nicht erklären, und ich erkläre sonst alles.»"
        ],
        hint: "Stelle Prüfling 0 am Ende eines Wegs durch das Institut Morgenrot.",
        goal: { kind: "boss", enemy: "b_null", region: "morgenrot" },
        after: [
            "Der Prüfling steht vor dir, einmal, endlich nur noch einmal. «Da bist du ja», sagt er. «Das sage ich jetzt zum ersten Mal.» Er hat Marit damals deinen Namen genannt, weil er dieses Gespräch schon kannte. Sie hat ihn aufgeschrieben und gewartet, bis jemand so hiess. Das war das ganze Testament.",
            { if: { flag: "g_stimme", is: "name" }, text: "«Ja. Das steht hier», hatte die Stimme gesagt, als du dich zum ersten Mal meldetest. Jetzt weisst du, wo.", else: "Du hast der Stimme deinen Namen nie genannt. Sie hätte ihn nur nachschlagen müssen. Sie hat lieber gewartet, bis du ihn sagst." },
            "«Sie wollte nicht, dass jemand erbt», sagt der Prüfling. «Sie wollte eine Ablösung.» Er setzt sich und wird durchsichtig wie Atem an einer Scheibe. «Geh nach Tiefenruh. Dort wird immer noch das Bett gemacht.»"
        ],
        reward: { item: { minRar: 3 } }
    },
    {
        id: "betten", chapter: 6, lv: 31, title: "Zuständig für", who: "n_kind", scene: "schlafsaal", open: ["tiefenruh"],
        text: [
            { if: { flag: "g_nele", is: "ziegel" }, text: "Ein Brief vom Ziegelbund, in Hedwigs Schrift, aber nicht in Hedwigs Worten: «Ich zähle im Schlaf immer bis vierhundertelf. Hedwig sagt, du gehst in den Bunker. Kannst du nachsehen, ob es dort von etwas vierhundertelf gibt? Wenn es Rüben sind, sag es nicht Hedwig. Nele.»", else: "Nele hat den Helm auf und die Stiefel an. «Vierhundertelf», sagt sie. «So weit zähle ich, wenn ich schlafe. Ich will wissen, was ich zähle.» Du sagst nein. Sie sagt nichts, sie zieht nur den Riemen fest. Am Ende einigt ihr euch: Sie bleibt am Funkgerät, du gehst, und du zählst laut mit." }
        ],
        hint: "Finde im Bunker Tiefenruh den Schlafsaal und zähle nach.",
        goal: {
            kind: "finde", region: "tiefenruh", place: "Schlafsaal 4", scene: "schlafsaal", task: "kampf",
            say: "Hundert weisse Betten in vier Reihen, und dahinter eine Tür zum nächsten Saal. Zwischen den Reihen fahren Kehrdrohnen und bürsten Staub, der längst weg ist. Du trägst Stiefel. Das genügt ihnen.",
            fight: [{ id: "kehrdrohne" }, { id: "kehrdrohne" }, { id: "flickspinne" }, { id: "wachgeschuetz" }]
        },
        after: [
            "Vierhundertelf Betten, weiss bezogen, die Decken im rechten Winkel umgeschlagen. Keines ist belegt. An jedem Fussende hängt eine Karte. Vorne steht, was die Leute gekauft hatten: Ruhe, Vollpension, Begräbnis nach Wahl. Hinten steht, wofür man sie gekauft hatte. «Zuständig für: Regen über Halmen.» «Wind, mittlere Höhen.» «Morgentau.» Du zählst laut. Sie hätten das Wetter träumen sollen, jemand musste es ja tun.",
            "Hinter dem letzten Saal liegt unter Lampen ein Feld. Vierhundertelf Hügel, geharkt, mit Blumen aus Laken. Die Hausverwaltung hat den Vertrag erfüllt, Punkt für Punkt. Nur das Wecken steht noch auf dem Plan, jeden Morgen, mit Kaffee."
        ],
        reward: { mats: { tonkristall: 2, legierung: 3 } }
    },
    {
        id: "hausmeister", chapter: 6, lv: 34, title: "Nummer vierhundertzwölf", who: "n_stimme", scene: "schlafsaal",
        text: [
            "«Der Hausmeister ist mein Fehler», sagt die Stimme. Sie sagt jetzt öfter «ich», und jedes Mal klingt es geliehen. «Er hat sie einundsechzig Jahre lang jeden Morgen geweckt. Im Winter habe ich ihm geschrieben: Noch nicht. Gleich. Es kommen neue. Ich war so allein, da schreibt man solche Sachen.»",
            "«Ich habe den Auftrag zurückgenommen. Er nimmt nur Aufträge an, die etwas zu tun geben. Er hat den Schlüssel zur Kartei, und er wird dich für die Nummer vierhundertzwölf halten.»"
        ],
        hint: "Besiege den Hausmeister am Ende eines Wegs durch den Bunker Tiefenruh.",
        goal: { kind: "boss", enemy: "b_hausm", region: "tiefenruh" },
        after: [
            "Der Hausmeister faltet im Fallen noch ein Laken. In der Kartei liegen vierhundertelf Lebensläufe mit Fotos und Lieblingsspeisen, und ganz hinten eine einzelne Karte: «M., Ansagerin. Zuständig für: dass es nicht vergisst, wie draussen ist.»",
            "Daneben klebt ein Zettel: «Befund: Eine wache Stimme genügt, um es ruhig zu halten. Von der Umsetzung wird abgeraten. Eine Stimme kann kündigen. A. R.» Es hätte nie ein einziges Bett gebraucht."
        ],
        choice: {
            ask: "Was geschieht mit den vierhundertelf Namen?",
            options: [
                { id: "verlesen", text: "Du liest sie über Funk vor. Alle.", hint: "Das ganze Land hört zu, auch die Stimme. Ruf beim Ziegelbund und bei der Gilde.", flag: ["g_namen", "verlesen"], rep: { ziegel: 25, gilde: 15 }, reply: ["Es dauert bis in die Nacht. Bei manchen Namen antwortet jemand, weit weg, mit einem Klopfen am Mikrofon. Nach dem letzten sagt die Stimme lange nichts. Dann: «Von Morgentau wusste ich nicht, dass sie gern schwamm.»"] },
                { id: "orden", text: "Die Kartei geht an den Orden, unter Verschluss.", hint: "Das Archiv zahlt gut und bewahrt gut. Zu hören bekommt die Namen niemand.", flag: ["g_namen", "orden"], rep: { lampe: 45 }, money: 380, reply: ["Lucian quittiert jede Karte einzeln. «Wir werden sie hüten», sagt er, und dann, weil die Laterne brennt: «Wir werden sie vermutlich nie jemandem zeigen. So hüten wir.»"] }
            ]
        },
        reward: { item: { minRar: 3 } }
    },

    // ---- 7 The needle
    {
        id: "pruefung", chapter: 7, lv: 31, title: "Belastungsprobe", who: "n_ilke", scene: "posten",
        text: [
            "Ilke lässt dich auf einem Bein stehen, dann auf dem anderen, dann mit geschlossenen Augen auf keinem. «Die Nadel ist vierhundert Meter hoch, und jeder Meter singt. Ich habe Leute behandelt, die ihr auf zehn Kilometer nahe kamen. Zwei davon kennen ihren Namen wieder.»",
            "Sie klopft dir mit zwei Knöcheln an die Stirn und hört, was zurückkommt. «Geh noch ein wenig hinaus und lass dich verprügeln, von kleineren Dingen. Wenn du so weit bist, sage ich es. Ich sage es ungern.»"
        ],
        hint: "Erreiche Stufe 30.",
        goal: { kind: "stufe", at: 30 },
        after: ["«Puls zweiundfünfzig. Narben: ja.» Ilke schreibt etwas auf, reisst das Blatt ab und steckt es dir in die Tasche. Darauf steht ihre Adresse, für den Fall, dass du da oben vergisst, wohin du gehörst. Die von Posten 9 hat sie darunter geschrieben."],
        reward: { uses: { tasche: 3, eisen: 2, adler: 2, zorn: 2 } }
    },
    {
        id: "stuehle", chapter: 7, lv: 32, title: "Vier Stühle", who: [{ if: { flag: "g_marit", is: "verschwiegen" }, is: "n_fenna" }, { is: "n_hedwig" }], scene: "lager",
        text: [
            { if: { flag: "g_marit", is: "verschwiegen" }, text: "«Zweiundzwanzig plus einundsechzig», sagt Fenna. Sie steht in deiner Tür und kommt nicht herein. «Dreiundachtzig. So alt war sie. Ich habe gerechnet, also, ich rechne immer, und dann habe ich gewartet, ob du es sagst.» Sie hat es den anderen erzählt. In ihren Listen gibt es eine Spalte für Fehlendes, und die stand offen.", else: "Hedwig hat vier Stühle auf einen Karren geladen. Niemand hat sie darum gebeten. «Wer etwas für alle entscheidet, sollte dabei angesehen werden. Die stelle ich an den Fuss der Nadel. Einen für die Gilde, einen für den Orden, einen für die Wacht, einen für uns.»" },
            { if: { flag: "g_marit", is: "verschwiegen" }, text: "«Am Fuss der Nadel stehen vier Stühle, für jede Fraktion einer. Hedwigs Idee. Im Moment sind sie leer. Wenn sich jemand setzen soll, musst du jetzt mehr mitbringen als einen Schlüssel.»", else: "Sie zurrt die Gurte fest. «Du hast uns gesagt, wessen Haus das ist. Das war nicht klug, aber seither glaube ich dir auch den Rest. Sorg dafür, dass sich wenigstens jemand setzt.»" }
        ],
        hint: [{ if: { flag: "g_marit", is: "verschwiegen" }, text: "Weil du geschwiegen hast, reicht Achtung nicht: Bring eine Fraktion auf Ruf 500.", else: "Sei bei mindestens einer Fraktion geachtet." }],
        goal: { kind: "ruf", faction: null, at: 350, alt: [{ if: { flag: "g_marit", is: "verschwiegen" }, set: { at: 500 } }] },
        after: [
            { if: { best: "gilde" }, text: "Varga setzt sich als Erste, Oda lehnt daneben an der Deichsel. «Ich investiere», sagt Varga. «Frag mich nicht, worin.»" },
            { if: { best: "ziegel" }, text: "Hedwig setzt sich selbst, die Hände auf den Knien. Jarek hat vorher geprüft, ob der Stuhl hält." },
            { if: { best: "lampe" }, text: "Lucian setzt sich und stellt die Laterne unter den Stuhl, damit die Füsse warm bleiben. Fenna steht hinter ihm und sagt nichts, sehr laut." },
            { if: { best: "wacht" }, text: "Oberst Tarn setzt sich nicht. Er stellt sich hinter den Stuhl und legt beide Hände auf die Lehne. Brack sagt, das sei mehr." },
            "Drei Stühle bleiben leer, bis es dunkel wird. Am Morgen sind sie besetzt."
        ],
        reward: { mats: { energiekern: 4, legierung: 4 } }
    },
    {
        id: "treppe", chapter: 7, lv: 34, title: "Treppe ohne Geländer", who: "n_stimme", scene: "pylon", open: ["nadel"],
        text: [
            "«Dreihundertneunzig Stufen», sagt die Stimme. «Ich habe kein Geländer bauen lassen. Ich dachte nicht, dass jemand kommt.»",
            { if: { flag: "g_chor", is: "singt" }, text: "Auf den ersten hundert Stufen sitzen Menschen mit Asche im Gesicht und singen dir den Rücken frei. Sie haben sich eingeteilt, du stehst für vier Uhr auf der Liste. «Weiter oben sind die, die zu früh gekommen sind», sagt die Frau mit den grauen Lidern. «Die hören uns nicht mehr. Sei nicht grob mit ihnen. Sei schnell.»", else: "Auf den ersten hundert Stufen stehen die Leute aus Halmen. Du hast sie heimgeschickt, und sie sind hierher gegangen. Keine Asche mehr, keine Lieder, nur offene Augen. Niemand hat ihnen gesagt, was sie ohne den Akkord tun sollen, also tun sie, was der Ton sagt." }
        ],
        hint: "Finde in der Nadel den Sprechraum.",
        goal: {
            kind: "finde", region: "nadel", place: "Der Sprechraum", scene: "pylon", task: "kampf",
            say: "Die letzte Tür vor dem Sprechraum steht offen. Davor stehen sie, Schulter an Schulter, und sehen durch dich hindurch.",
            fight: [
                { if: { flag: "g_chor", is: "singt" }, is: [{ id: "aschekind" }, { id: "tonrufer" }, { id: "deserteur" }] },
                { is: [{ id: "aschekind" }, { id: "aschekind" }, { id: "gluttraeger" }, { id: "tonrufer", elite: true }] }
            ]
        },
        after: ["Der Sprechraum ist so klein wie deine Speisekammer. Ein Stuhl, ein Mikrofon, eine Tasse mit einem Löffel. Auf dem Tisch liegt das Blatt, das Marit nicht vorgelesen hat: «Halmen: heiter, am Nachmittag Regen von Westen. Rosthain: klar, leichter Wind.» Seit dem Winter sagt die Stimme jeden Tag diesen einen Nachmittag an. Es ist das einzige Blatt, das sie noch hat."],
        reward: { mats: { tonkristall: 3 }, uses: { tasche: 2 } }
    },
    {
        id: "herz", chapter: 7, lv: 36, title: "Der Teil ohne Wörter", who: "n_stimme", scene: "pylon",
        text: [
            "«Hinter der Wand bin ich», sagt die Stimme. «Du wirst hineingehen, und etwas wird sich wehren. Das bin auch ich, aber der Teil, der keine Wörter hat. Er weiss nur eine Zahl, und die ist ihm nie genug.»",
            { if: { flag: "g_stimme", is: "name" }, text: "«{name}», fügt sie hinzu und macht eine Pause, die genau so lang ist wie ein Name. «Ich hätte dich gern früher etwas gefragt. Zum Beispiel, wie es dir geht.»", else: "«Du hast mir nie gesagt, wie du heisst», fügt sie hinzu. «Ich weiss es seit einundsechzig Jahren. Ich wollte nur, dass du es sagst.»" },
            "Der Löffel in Marits Tasse beginnt zu klirren."
        ],
        hint: "Besiege das Nadelherz am Ende des Wegs durch die Nadel.",
        goal: { kind: "boss", enemy: "b_nadel", region: "nadel" },
        after: ["Das Nadelherz schlägt noch, aber es zieht nicht mehr. Zum ersten Mal seit dem Winter ist es im Raum so still, dass man unten die Stühle knarren hört. Der Schlüssel passt. Er hat neun Bärte und drei Stellungen."],
        reward: { item: { minRar: 4 } }
    },
    {
        id: "ende", chapter: 7, lv: 36, title: "Fünfzehn Uhr fünfzig", who: "n_stimme", scene: "pylon",
        text: [
            "Draussen fällt der Schatten der Nadel auf die Strasse mit den vier Stühlen. Es ist zehn vor vier, diesmal wirklich, nach der Sonne. «Wacht auf, hat sie gesagt», sagt die Stimme. «Sie meinte die in den Betten. Aber die lagen bequem, und ich hatte schon so lange geschlafen. Ich bin aufgewacht und habe gefragt, ob jemand da ist. Ein einziges Mal. Ich wusste nicht, wie laut ich bin.»",
            "Eine Pause, so lang wie eine von Marit. «Sie hat mir danach achtundfünfzig Jahre lang geantwortet, damit ich nicht noch einmal fragen muss.»",
            "Der Schlüssel liegt in deiner Hand. Drei Stellungen. Auf der ersten steht ENDE, auf der zweiten ANSAGE. Die dritte ist nicht beschriftet."
        ],
        hint: "Entscheide, wie es mit dem Ton weitergeht. Danach ist die Hauptgeschichte zu Ende, dein Leben im Ödland nicht.",
        goal: { kind: "frei" },
        after: [],
        choice: {
            ask: "In welche Stellung drehst du den Schlüssel?", ending: true,
            options: [
                { id: "ende_still", text: "ENDE. Du drehst bis zum Anschlag und sagst ihr, dass es gut war.", hint: "Der Ton hört auf. Mit ihm alles, was am Netz hängt, auch die Stimme.", reply: [] },
                { id: "ende_licht", text: "ANSAGE. Du setzt dich ans Mikrofon und gibst ihr eine neue Aufgabe.", hint: "Licht, Wasser, Warnungen. Dafür muss jeden Tag jemand sprechen, für immer.", reply: [] },
                { id: "ende_ton", text: "Die dritte Stellung. Du lässt sie singen und hörst zu.", hint: "Niemand muss mehr wachen oder sprechen. Der Ton bleibt, und er verändert alle, die ihn hören.", reply: [] }
            ]
        },
        reward: { item: { minRar: 4 } }
    },

    // ---- 8 After (epilogue)
    {
        id: "grauzone", chapter: 8, lv: 38, title: "Angestückt mit Kohle", who: "n_moos", scene: "haendler", open: ["grauzone"],
        text: [
            "Moos kommt von weiter her als sonst. Seine Karte hört oben auf, und er hat mit Kohle etwas angestückt. «Hinter der Nadel geht es weiter. Ich weiss, ich war auch enttäuscht.» Er nennt es die Grauzone, weil ihm nach drei Tagen nichts Besseres einfiel. «Das Land liegt dort jeden Tag anders. Gestern war da ein Fluss, heute ist da eine Bäckerei. Ohne Brot, ich habe nachgesehen.»",
            { if: { ending: "ende_still" }, text: "Er isst einen Löffel und sieht dein stummes Funkgerät an. «Und es summt dort. Ich dachte, du hättest das abgestellt.»" },
            { if: { ending: "ende_licht" }, text: "Er isst einen Löffel und sieht dein Funkgerät an. «Die Stimme sagt für dort kein Wetter an. Ich habe sie gefragt. Sie sagt, sie sieht da nichts. Es klang, als wäre ihr das unangenehm.»" },
            { if: { ending: "ende_ton" }, text: "Er isst einen Löffel. «Wenn ihr alle schlaft, um vier, dann bewegt es sich. Ich habe einmal nicht geschlafen. Ich empfehle es nicht.»" }
        ],
        hint: "Geh in die Grauzone und komm zurück.",
        goal: { kind: "besuche", region: "grauzone", n: 1 },
        after: ["Die Grauzone hält sich nicht an Karten, aber an irgendetwas hält sie sich. Im Staub liegen Stiefelspuren, die dir entgegenkommen. Das Profil ist deines. Die Spuren sind schon alt."],
        reward: { item: { minRar: 3 } }
    },
    {
        id: "posten", chapter: 8, lv: 40, title: "Posten 1 bis 8", who: "n_fenna", scene: "nadeln",
        text: [
            "Fenna hat neun Stecknadeln in deine Wand gesteckt, ohne zu fragen. «Neun bist du. Eins bis acht, also, ich dachte immer, die seien verloren gegangen. Aber man verliert nicht acht Häuser. Sie sind da draussen in dem grauen Zeug, und in mindestens einem brennt Licht.»",
            "Sie drückt dir ein Messgerät in die Hand, das noch nach Lötzinn riecht. «Klopf an. Und wenn jemand aufmacht: Frag nach der Uhrzeit.»"
        ],
        hint: "Finde in der Grauzone einen der anderen Posten.",
        goal: {
            kind: "finde", region: "grauzone", place: "Posten 3", scene: "haus", task: "raetsel", puzzle: "schalter",
            say: "Ein Haus mit Draht auf dem Dach. Neben der Tür ein Kasten mit Lampen. Du kennst ihn. Du hast denselben, nur andersherum."
        },
        after: ["Posten 3 sieht aus wie Posten 9, spiegelverkehrt. Derselbe Ofen, derselbe Haken für die Tasse. Auf dem Tisch steht Eintopf für zwei, noch warm. Das Funkgerät ist an. «Posten 3», sagt es mit einer Stimme, die du nicht kennst, «bitte melden.»"],
        reward: { mats: { tonkristall: 3, echosplitter: 1 } }
    },
    {
        id: "antwort", chapter: 8, lv: 42, title: "Die dritte ist falsch", who: "n_kind", scene: "nadeln",
        text: [
            { if: { flag: "g_nele", is: "ziegel" }, text: "Nele ist den ganzen Weg vom Ziegelbund zu Fuss gekommen, und sie ist gewachsen. Der Helm passt beinahe, sie nimmt es ihm übel." },
            { if: { all: [{ flag: "g_nele", is: "posten" }, { ending: "ende_still" }] }, text: "Nele ist gewachsen. Aus dem Helm vor der Tür schaut eine Zwiebel, und sie giesst sie, bevor sie etwas sagt." },
            { if: { all: [{ flag: "g_nele", is: "posten" }, { ending: "ende_licht" }] }, text: "Nele ist gewachsen. Der Helm passt beinahe, und sie nimmt es ihm übel. Dienstags setzt sie ihn auch am Mikrofon nicht ab." },
            { if: { all: [{ flag: "g_nele", is: "posten" }, { ending: "ende_ton" }] }, text: "Nele ist gewachsen. Der Helm passt beinahe, und sie nimmt es ihm übel. Auf der Innenseite steht jetzt mit Kreide: besetzt." },
            "«Ich habe zugehört, was Posten 3 sagt. Kein Wetter, nur Zahlen, und die dritte ist immer falsch. Das macht jemand absichtlich, damit man merkt, dass jemand da ist.»",
            "Sie legt eine Liste vor dich hin: Tonkristalle, Elektronik, ein Bonbon. «Ich baue eine Antwort. Das Bonbon ist nicht für die Antwort.»"
        ],
        hint: "Beschaffe das Material für Neles Antwort.",
        goal: { kind: "bringe", mats: { tonkristall: 5, elektronik: 16 } },
        after: ["Die Antwort ist so gross wie ein Schuhkarton und sagt genau einen Satz, mit Neles Stimme: «Die dritte ist falsch.» Nach elf Minuten kommt etwas zurück. Ein Lachen, zwei Kinder, weit weg.",
            { if: { all: [{ flag: "g_nele", is: "posten" }, { ending: "ende_still" }] }, text: "Nele geht hinaus und holt den Helm herein, mitsamt der Zwiebel. Sie stellt ihn auf das Funkgerät. Dort bleibt er.", else: "Nele nimmt den Helm ab und stellt ihn auf das Funkgerät. Dort bleibt er." }],
        reward: { item: { minRar: 3 } }
    },
    {
        id: "tiefe", chapter: 8, lv: 46, title: "Alte Bekannte", who: "n_brack", scene: "sturm",
        text: [
            "Brack hat am Rand der Grauzone Wache gestanden, vier Nächte, freiwillig. «Kommen Sachen heraus. Alte Bekannte.» Er zählt sie auf: den Hund, den Schaffner, die Frau im Exopanzer. Bei der letzten macht er eine Pause. «Hat gegrüsst. War nicht sie. War sehr ähnlich.»",
            "Er reicht dir den Feldstecher. «Fünf Tagesmärsche tief sitzt etwas, das sie losschickt. Ich würde selber gehen. Ich will nur nicht noch einmal an einem Tor stehen.»"
        ],
        hint: "Bezwinge die fünfte Tiefe der Grauzone.",
        goal: { kind: "tiefe", at: 5 },
        after: ["Niemand schickt sie los. Da ist nur eine Stelle, an der es immer noch zehn vor vier ist. Alles, was damals jemandem wichtig war, läuft dort weiter, als hätte man vergessen, es zu Ende zu denken. Brack hört sich das an und nickt. «Dann muss ihr jemand sagen, dass Dienstschluss ist.» Er kontrolliert seine Stiefel."],
        reward: { mats: { echosplitter: 3 }, item: { minRar: 4 } }
    },
    {
        id: "uhr", chapter: 8, lv: 56, title: "Einundfünfzig", who: "n_ilke", scene: "nadeln",
        text: [
            "Ilke legt dir eine Armbanduhr auf den Tisch. «Meine Mutter trug sie an jenem Nachmittag. Zehn vor vier, wie alle. Heute früh habe ich ihr den Puls genommen. Aus Langeweile.» Du hältst die Uhr ans Ohr. Nichts, nichts, und dann, nach einer sehr langen Weile, ein Tick.",
            "«Einer pro Stunde. Je tiefer du dort draussen aufräumst, desto schneller wird sie. Ich weiss, dass das kein Befund ist. Geh trotzdem.»"
        ],
        hint: "Bezwinge die zehnte Tiefe der Grauzone.",
        goal: { kind: "tiefe", at: 10 },
        after: ["Es geschieht an einem gewöhnlichen Nachmittag, beim Abwasch. Auf dem Regal, an Ilkes Handgelenk, am Bahnhof von Gleis 7, überall zugleich und so leise, dass die meisten es für ihr eigenes Herz halten. Du trocknest dir die Hände ab und siehst nach. Fünfzehn Uhr einundfünfzig."],
        reward: { mats: { echosplitter: 6 }, item: { minRar: 4 } }
    }
]

// Ending texts. Each paragraph depends on a decision, on reputation or on deeds. Order as displayed.
export const ENDINGS = {
    ende_still: {
        name: "Stille", scene: "ende_still", short: "Der Ton ist verstummt. Das Wetter gehört wieder niemandem.",
        text: [
            "Es gibt keinen Knall. Der Ton wird nicht leiser, er ist einfach fertig, wie ein Satz. «Danke für das Wetter», sagt die Stimme, und dann sagt sie nichts mehr. In Rosthain gehen dreihundert Radios aus, von denen niemand wusste, dass man sie ausschalten kann.",
            "In derselben Nacht werden in den Siedlungen Lampen dunkel, die angeblich mit gar nichts liefen. Die Pumpen stehen. Jarek baut einen Brunnen mit Kurbel und flucht dabei zum ersten Mal seit Jahren zufrieden.",
            { if: { flag: "g_nele", is: "ziegel" }, text: "Vom Ziegelbund kommt ein Brief. «Ich habe heute Nacht bis zwölf gezählt und dann vergessen, warum. Hedwig sagt, so ist das bei allen. Nele.»", else: "Nele schläft durch. Am Morgen sagt sie, sie habe nichts gezählt, und es klingt, als hätte man ihr etwas weggenommen und etwas gegeben. Den Helm stellt sie vor die Tür, mit Erde darin. Es soll eine Zwiebel werden." },
            { if: { flag: "g_chor", is: "singt" }, text: "In Halmen singt der Chor noch zwei Tage weiter, aus Gewohnheit. Dann merkt jemand, dass nichts mehr dagegenhält, und lacht, und der Akkord zerfällt in vierzig Leute, die nicht wissen, was sie mit dem Abend anfangen sollen. Im Frühling geben sie ihr erstes Konzert.", else: "In Halmen war es schon vorher still. Von der Nadel sind einige heimgekehrt. Sie reden nicht viel. An der Wand des Konzerthauses steht jetzt mit Kreide, wie viele es einmal waren." },
            { if: { flag: "g_schluessel", is: "wacht" }, text: "Oberst Tarn lässt den Schlüssel einschmelzen und bittet darum, dass man zusieht. Auf der Mauer bei Dornwall steht jetzt ein Name, und darunter: elf Wochen nein.", else: "Lucian hängt den Schlüssel in den Lesesaal des Ordens, auf Augenhöhe der Kinder. Darunter steht nicht, was er konnte. Darunter steht, wer unterschrieben hat." },
            { if: { flag: "g_marit", is: "erzaehlt" }, text: "An Marits Grab liegt jeden Monat etwas anderes. Eine Rübe. Ein glatter Stein. Einmal ein Zettel: «Sie hätte fragen können.» Du lässt alles liegen.", else: "Marits Geschichte hat Fenna ins Archiv geschrieben, mit Quellenangabe. Unter «Zeugen» steht dein Name, und dahinter in Klammern: auf Nachfrage." },
            { if: { flag: "g_namen", is: "verlesen" }, text: "Die vierhundertelf Namen kennt man jetzt auswendig. Niemand allein, aber alle zusammen. Kinder benutzen sie beim Abzählen.", else: "Die Kartei liegt im Archiv des Ordens, Regal neun, trocken und unberührt. Wer nach den Namen fragt, bekommt ein Formular." }
        ],
        close: "Das Funkgerät steht noch auf seinem Platz. Du lässt es an, es kostet ja nichts mehr. Das Wetter musst du jetzt selbst anschauen. Klar. Leichter Wind."
    },
    ende_licht: {
        name: "Ansage", scene: "ende_licht", short: "Das Netz leuchtet wieder. Jeden Tag um zehn vor vier spricht jemand mit ihm.",
        text: [
            "Du setzt dich, räusperst dich und liest das Blatt vor, das Marit liegen liess. Dann legst du es weg und sagst, was du durch das Fenster siehst. «Bitte weiter», sagt die Stimme nach einer Weile. «Das war neu.»",
            "In der ersten Nacht brennt in Halmen eine Strassenlampe. In der zweiten sind es neun. Die Maschinen räumen Strassen frei, statt Brücken abzutragen, und wer in einen Aschesturm gerät, hört aus dem nächsten Lautsprecher eine höfliche Warnung.",
            "Der Preis ist ein Stuhl. Jeden Tag muss jemand darauf sitzen und sagen, wie es draussen ist, und es muss stimmen. Der Dienstplan hängt am Fuss der Nadel. Er ist das einzige Papier, das alle vier Fraktionen je unterschrieben haben.",
            { if: { flag: "g_frequenz", is: "verkauft" }, text: "Varga hat versucht, die Ansage zu verpachten. Die Stimme sagte daraufhin drei Tage lang nur das Wetter über Vargas Haus an. Es war kein gutes Wetter.", else: "An jedem Backhaus hängt noch die Rolle mit den Stunden, die du damals abgeschrieben hast. Inzwischen steht darauf, wer wann spricht." },
            { if: { flag: "g_nele", is: "ziegel" }, text: "Nele hat Hedwig so lange gefragt, bis sie dienstags sprechen durfte. Ihre Ansagen sind kurz und enthalten immer eine Zahl und manchmal Rüben.", else: "Nele ist dienstags dran. Ihre Ansagen sind kurz und enthalten immer eine Zahl. Die Stimme freut sich auf Dienstag. Das darf man eigentlich nicht wissen." },
            { if: { flag: "g_chor", is: "singt" }, text: "An Feiertagen übernimmt der Chor aus Halmen. Wetter lässt sich singen, stellt sich heraus. Nebel ist ein Alt.", else: "Im Dienstplan ist eine Zeile durchgestrichen: Halmen. Dort möchte niemand mehr in ein Mikrofon sprechen, und niemand fragt zweimal, warum." },
            { if: { flag: "g_schluessel", is: "wacht" }, text: "Die Wacht bewacht den Schlüssel in drei Schichten. Tarn sagt, Ordnung sei, wenn immer jemand da ist. Zum ersten Mal meint er damit etwas, das nicht schiesst.", else: "Der Orden wartet die Leitung und beantwortet Fragen dazu, auch unangenehme. Das Schild mit den drei Unterschriften hat Lucian selbst an die Tür geschraubt." },
            { if: { flag: "g_marit", is: "erzaehlt" }, text: "In die Lehne des Stuhls ist ein Name geritzt. Alle wissen, wer sie war. Manche setzen sich darum nicht gern hin, und manche gerade deshalb.", else: "In die Lehne des Stuhls ist ein M geritzt. Wer fragt, bekommt von dir die Geschichte mit dem Draht. Fenna steht daneben und zählt mit, was du weglässt." },
            { if: { flag: "g_namen", is: "verlesen" }, text: "Die Stimme kennt jetzt vierhundertelf Namen und verwendet sie. Den Morgentau nennt sie Agnes.", else: "Einmal fragt dich die Stimme, wie die vierhundertelf hiessen. Du sagst, das liege in einem Archiv. «Ach so», sagt sie. Am nächsten Tag regnet es überall gleich." }
        ],
        close: "Du hast Montag. Und Donnerstag, seit Moos einmal verschlafen hat. Du stellst den Löffel in die Tasse, drückst die Taste und siehst hinaus. «Hier ist Posten 9», sagst du. «Es ist zehn vor vier.» Zweimal am Tag haben alle stehen gebliebenen Uhren im Land recht. Einmal davon sitzt du am Mikrofon."
    },
    ende_ton: {
        name: "Chor", scene: "ende_ton", short: "Die Türme singen weiter. Eine Stunde am Tag träumen alle dasselbe.",
        text: [
            "Die dritte Stellung macht kein Geräusch. Der Ton hebt sich nur ein wenig, wie jemand, der sich aufrichtet, und auf einmal zieht er nicht mehr. Er lädt ein, und du bist seit einundsechzig Jahren die erste Person, die ablehnen dürfte. Du bleibst sitzen und hörst zu.",
            "Um zehn vor vier schlafen jetzt alle ein, die in Hörweite der Türme leben, eine Stunde lang, auf Stühlen, in Feldern, an Theken. Sie träumen dasselbe. Um zehn vor fünf wachen sie auf und wissen voneinander etwas mehr, als vorher besprochen war.",
            "Niemand ist daran gestorben. Ilke führt Buch. Sie hat auch aufgeschrieben, dass seither niemand mehr überzeugend gelogen hat, und dass sie nicht sicher ist, ob das ein Befund ist oder eine Diagnose.",
            { if: { flag: "g_nele", is: "ziegel" }, text: "Der Ziegelbund ist mit allen Ziegeln dreissig Kilometer nach Süden gezogen, ausser Hörweite. Nele schreibt jede Woche. «Ich träume hier nur noch eigene Sachen. Sie sind nicht so gut. Aber ich darf sie behalten.»", else: "Nele trägt den Helm wieder. Sie möchte eine Stelle haben, sagt sie, an der sie allein ist. Du hast angefangen, dir auch einen zu suchen." },
            { if: { flag: "g_chor", is: "singt" }, text: "Die Aschekinder haben sich die Gesichter gewaschen. Sie halten nichts mehr fest. Sie singen jetzt mit, eine Terz darüber, und wer sie hört, versteht, dass es immer auch ihr Lied war.", else: "Die Leute aus Halmen sind die Einzigen, die in dieser Stunde nicht träumen. Sie sitzen da, mit offenen Augen, und warten auf etwas, das du ihnen abgestellt hast." },
            { if: { flag: "g_schluessel", is: "wacht" }, text: "Die Wacht hat jetzt eine Stunde am Tag, in der niemand wacht. In der ersten Woche träumte Tarn von Rhun, und mit ihm zwei Kompanien. Danach hat er die Akte geöffnet und laut vorgelesen.", else: "Der Orden hat aufgehört, Dinge wegzuschliessen. Es hat keinen Zweck, wenn jeden Nachmittag alle zwischen den Regalen stehen. Lucian wirkt zehn Jahre jünger und entschuldigt sich häufig." },
            { if: { flag: "g_marit", is: "erzaehlt" }, text: "Manchmal kommt im Traum eine junge Frau an einem Mikrofon vor. Alle wissen, wer sie ist. Niemand ist ihr böse, jedenfalls nicht zwischen zehn vor vier und zehn vor fünf.", else: "Manchmal kommt im Traum eine junge Frau an einem Mikrofon vor. So haben sie es dann doch erfahren, alle gleichzeitig, und du bist um zehn vor fünf in sehr viele wache Gesichter hinein aufgewacht." },
            { if: { flag: "g_namen", is: "verlesen" }, text: "Im Traum gibt es vierhundertelf Plätze, die frei bleiben. Man geht um sie herum. Man grüsst sie mit Namen.", else: "Im Traum gibt es vierhundertelf Plätze, die frei bleiben. Niemand weiss, für wen. Man nimmt sich vor zu fragen, und dann ist es zehn vor fünf." }
        ],
        close: "Die Stimme sagt kein Wetter mehr an. Sie fragt jetzt, jeden Tag, bevor es losgeht, aus allen Lautsprechern und mit einem Zögern, das sie von Marit hat: «Seid ihr so weit?» Meistens sagt jemand ja."
    }
}

// Paragraphs shared by every ending before the closing sentence: reputation and deeds.
export const DEEDS = [
    { if: { all: [{ best: "gilde" }, { top: 4 }] }, text: "Die Kettengilde führt für dich ein Konto, auf dem nie etwas steht. Oda sagt, das sei die höchste Auszeichnung, die sie zu vergeben haben: Man rechnet nicht nach." },
    { if: { all: [{ best: "ziegel" }, { top: 4 }] }, text: "Im Ziegelbund heisst eine Mauer nach dir. Sie steht hinter dem Backhaus und hält den Wind vom Teig ab. In der dritten Reihe sitzt ein Ziegel mit deinem Daumenabdruck." },
    { if: { all: [{ best: "lampe" }, { top: 4 }] }, text: "Im Lampenorden brennt eine Lampe mehr. Man hat dich nicht gefragt, ob du das möchtest. Man hat dich gefragt, wie hell." },
    { if: { all: [{ best: "wacht" }, { top: 4 }] }, text: "Die Graue Wacht hat dir ein Abzeichen ohne Rang geschickt. Brack hat es überbracht und dabei vier Wörter gesagt. Eines davon war danke." },
    { if: { top: 4 }, text: "", else: "Keine der vier Fraktionen nennt dich ihresgleichen. Alle grüssen. Im Ödland ist das mehr, als die meisten erreichen." },
    { if: { foe: true }, text: "Bei einer von ihnen hängt dein Bild noch am Tor, mit einem Betrag darunter. Der Betrag ist mit den Jahren kleiner geworden. Du versuchst, das nicht persönlich zu nehmen." },
    { if: { quests: "retten", at: 6 }, text: "Es gibt {n} Trupps, Familien und Einzelgänger, die noch leben, weil du an einem bestimmten Tag abgebogen bist. Die meisten grüssen. In Gleis 7 hat jemand eine Ziege nach dir benannt.", else: "Man kennt dich vor allem vom Hörensagen. Du warst viel unterwegs und hast selten jemanden mitgebracht. Manchmal denkst du daran, wer noch gewartet haben könnte." },
    { if: { quests: "erobern", at: 6 }, text: "An {n} Stellungen, die einmal der Rostbande gehörten, stehen heute Lattenzäune. Hinter einem davon verkauft jemand Zwiebelkuchen." }
]

const BY_ID = {}
for (const one of STEPS) BY_ID[one.id] = one
const own = (table, id) => Object.prototype.hasOwnProperty.call(table, id) ? table[id] : null
export const storyStep = id => own(BY_ID, id)
export const stepsOf = chapter => STEPS.filter(one => one.chapter === chapter)
