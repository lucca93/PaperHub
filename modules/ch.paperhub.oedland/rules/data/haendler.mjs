// The seven traders: what they carry, what they like and how they talk. Prices, cash and visiting days: balance/basis.mjs TRADER_RATE.
//
//   faction   this faction's reputation determines your standing. null: your turnover so far (CUSTOM)
//   likes     { kinds, classes, mats: true|[…], uses, ammo, minRar, worn } – if any one of these applies, the trader pays more
//   wont      { kinds, maxRar } – they never buy this
//   favour    flag from events that shifts the price: { flag, up: [values], down: [values] }
//   stock     fixed slots in the offer, extra: order of the additional slots, best: exclusive goods from "Trusted" on
//     { k: "item", wish: filter for rollItem, up: levels above the usual }  { k: "use"|"mat"|"ammo", ids, n: [from, to] }  { k: "plan", kind }  { k: "bundle", rar: [rarity, …] }
//   greet     greeting per standing 0 to 5 · story: lines that depend on chapters, flags or defeated bosses
//     when: { chapter: [from, to], flag: { name: [values] }, boss: region, ending: id|true }, everything listed must apply
//   sold, bought, poor, no: after a purchase, after a sale, when the cash is empty, on a refusal

export const TRADERS = [
    {
        id: "oda", name: "Oda", role: "Händlerin der Kettengilde", faction: "gilde", face: "n_oda",
        about: "Führt von allem etwas und vom Seltenen das Bessere. Sie hat nur ein Auge und übersieht damit weniger als andere mit zweien.",
        likes: { minRar: 2 }, likesText: "Zahlt mehr für alles ab Selten.", wont: null, favour: null,
        stock: [
            { k: "item", wish: { maxRar: 2, luck: 30 } }, { k: "item", wish: { kinds: ["w", "g"], maxRar: 3, luck: 60 } }, { k: "item", wish: { kinds: ["w", "g"], minRar: 2, maxRar: 3 } }, { k: "item", wish: { kinds: ["m"], maxRar: 2, luck: 30 } },
            { k: "use", ids: ["binde"], n: [2, 4] }, { k: "use", ids: ["ration"], n: [6, 9] }, { k: "ammo", ids: ["kurz", "lang", "schrot", "bolzen"], n: [1, 3] }
        ],
        extra: [{ k: "item", wish: { minRar: 1, maxRar: 3, luck: 60 } }, { k: "plan" }, { k: "item", wish: { kinds: ["m"], minRar: 1, maxRar: 3 } }, { k: "use", ids: ["splitter", "rauch", "flick"], n: [1, 3] }],
        best: [{ k: "item", wish: { kinds: ["w", "g"], minRar: 3, maxRar: 3 }, up: 1 }, { k: "item", wish: { kinds: ["m"], minRar: 3, maxRar: 3 } }],
        greet: [
            ["«Für dich ist geschlossen.» Sie sitzt vor vollen Kisten.", "Oda klappt den Tisch zu. Es ist kein schwerer Tisch, aber sie lässt sich Zeit."],
            ["«Anfassen kostet nichts. Hinlegen kostet auch nichts. Alles dazwischen kostet.»", "Oda sieht zuerst auf deine Hände, dann auf deine Schuhe. «Die Schuhe sind ehrlicher», sagt sie.", "«Neue Leute zahlen den Preis, der dransteht. Er steht nirgends dran.»"],
            ["«Du schon wieder. Ich meine das freundlicher, als es klingt, Schatz.»", "Sie schiebt einen Hocker mit dem Fuss herüber. Er wackelt. Das ist ein Test.", "«Setz dich nicht auf die linke Kiste. Die rechte ist auch nicht besser, aber bezahlt.»"],
            ["«Für dich habe ich hinten aufgeräumt. Hinten liegt, was vorn gestohlen würde.»", "Oda dreht das Kassenbuch so, dass du mitlesen kannst. Eine Zeile deckt sie ab.", "«Ich sage dir, was es wert ist, und dann sage ich dir, was es kostet. Andere bekommen nur das Zweite.»"],
            ["Die Kiste ohne Aufschrift steht schon offen, bevor du sitzt.", "«Heute zeige ich dir etwas, das ich nicht habe», sagt Oda und schlägt ein Tuch zurück.", "«Ich habe dich im Buch von Bleistift auf Tinte gestellt. Mach mir keinen Fleck.»"],
            ["«Nimm, was du brauchst. Wir streiten nachher, aber gemütlich.»", "Oda schiebt dir den Kaffee hin, den echten. Sie erwähnt den Preis nicht. Er muss ungeheuer sein.", "«Von dir würde ich einen Scheck nehmen, Schatz. Falls du noch weisst, was das war.»"]
        ],
        story: [
            { when: { chapter: [1, 1] }, text: "«Dein Funk läuft wieder, höre ich. Marit hat ihn immer unter ein Tuch gestellt, wenn ich kam. Mich hat das gekränkt.»" },
            { when: { chapter: [2, 2] }, text: "«Drei Frequenzen, ein Atem. Ich habe in meinem Leben mit vielen Stimmen gehandelt. Diese will nichts verkaufen. Das macht mir Angst.»" },
            { when: { flag: { g_frequenz: ["verkauft"] } }, text: "«Varga hat aus deiner Rolle einen Fahrplan gemacht. Er stimmt. Billig ist er nicht, und fragen darfst du mich dazu nichts.»" },
            { when: { flag: { g_frequenz: ["geteilt"] } }, text: "«Du hast die Stunden verschenkt. An jedes Tor. Varga war eine Woche lang nicht ansprechbar, das war es fast wert.»" },
            { when: { chapter: [3, 4], boss: "gleis7" }, text: "«Seit der Schaffner nicht mehr abfährt, kommen meine Wagen pünktlich. Ich weiss kaum, worüber ich mich beschweren soll.»" },
            { when: { flag: { schuld: [1] } }, text: "«Du hast bei der Gilde etwas unterschrieben. Ich habe die Schrift erkannt. Zahl es zurück, bevor es Kinder bekommt.»" },
            { when: { chapter: [5, 6] }, text: "«Alle wollen plötzlich haltbare Schuhe. So merke ich, dass etwas kommt. Nicht am Funk. An den Schuhen.»" },
            { when: { chapter: [7, 7] }, text: "«Vierhundert Meter hoch, und oben ein Stuhl. Lass dich nicht beschwatzen, Schatz. Frag zuerst, was es kostet, und dann, wen.»" },
            { when: { ending: "ende_still" }, text: "«Still ist es. Ich ertappe mich dabei, dass ich lauter handle, damit jemand widerspricht.»" },
            { when: { ending: "ende_licht" }, text: "«Gestern hat mir eine Laterne Regen angesagt. Ich habe mich bedankt. Eine Laterne, Schatz.»" },
            { when: { ending: "ende_ton" }, text: "«Um zehn vor vier weiss jeder, was meine Ware mich gekostet hat. Ich musste ehrlich werden. Es ruiniert mich nur langsam.»" }
        ],
        sold: ["«Gute Wahl. Ich hätte auch bei der anderen gute Wahl gesagt.»", "Die Marken verschwinden im Kopftuch. Wie, hat noch niemand gesehen.", "«Trag es mit Würde oder wenigstens richtig herum.»"],
        bought: ["Oda hält es gegen das Licht und sagt eine Zahl. Sie sagt sie, als gehöre sie dir.", "«Das nehme ich. Und die Geschichte dazu auch, falls sie kurz ist.»", "Sie knotet einen Zettel daran. Darauf steht schon ein Name, nicht deiner."],
        poor: ["«Heute bin ich arm, Schatz. Morgen auch. Komm in zwei Tagen.»", "Oda kippt die Kasse um. Ein Knopf fällt heraus. Sie steckt ihn wieder ein."],
        no: ["«Nein. Aber schön, dass du gefragt hast.»", "Das gesunde Auge schliesst sich. Damit ist das Geschäft vorbei."]
    },
    {
        id: "jarek", name: "Jarek", role: "Baumeister des Ziegelbunds", faction: "ziegel", face: "n_jarek",
        about: "Kleidung, die hält, und Material zum Bauen. Er verkauft nichts, was er nicht selbst eine Weile angesehen hat.",
        likes: { kinds: ["g"], mats: ["schrott", "stahl", "leder"] }, likesText: "Zahlt mehr für Kleidung, Schrott, Stahl und Leder.", wont: null, favour: { flag: "mauer", up: [1, 2], down: [-1] },
        stock: [
            { k: "item", wish: { kinds: ["g"], maxRar: 2 } }, { k: "item", wish: { kinds: ["g"], slots: ["koerper", "helm", "hose"], maxRar: 3, luck: 40 } }, { k: "item", wish: { kinds: ["g"], slots: ["hand", "schuh", "ruck"], maxRar: 2, luck: 30 } }, { k: "item", wish: { kinds: ["g"], minRar: 1, maxRar: 3 } },
            { k: "mat", ids: ["schrott"], n: [20, 40] }, { k: "mat", ids: ["leder", "stoff"], n: [10, 22] }, { k: "mat", ids: ["stahl"], n: [6, 16] }
        ],
        extra: [{ k: "item", wish: { kinds: ["g"], minRar: 1, maxRar: 3, luck: 40 } }, { k: "plan", kind: "g" }, { k: "mat", ids: ["polymer", "feinteile"], n: [5, 12] }, { k: "use", ids: ["flick"], n: [1, 3] }],
        best: [{ k: "item", wish: { kinds: ["g"], slots: ["koerper", "helm", "hose", "hand", "schuh"], minRar: 3, maxRar: 3 }, up: 1 }, { k: "item", wish: { kinds: ["g"], slots: ["ruck", "zub"], minRar: 3, maxRar: 3 } }],
        greet: [
            ["Jarek mauert weiter. Zwischen dir und ihm. Es geht erstaunlich schnell.", "«Ich verkaufe nur an Leute, die ich hinter der Mauer haben will.»"],
            ["«Schau dich um. Was wackelt, ist nicht von mir.»", "Er klopft auf einen Panzer, horcht und nickt. Dann klopft er auf den Tisch und schüttelt den Kopf.", "«Brauchst du etwas zum Anziehen oder etwas zum Bauen? Verwechsle es nicht. Ist schon vorgekommen.»"],
            ["«Ah. Die Naht am Ärmel, die war nicht von mir. Zeig her.»", "Jarek rückt zur Seite, damit du auch im Schatten stehst.", "«Suppe steht dort. Nimm die Kelle, nicht den Topf.»"],
            ["«Ich habe dir etwas zurückgelegt. Zwei wollten es. Die sahen nicht aus, als würden sie es flicken.»", "Er drückt dir einen Ziegel in die Hand. «Fühl. Das ist Oktober. Guter Brand.»", "«Du gehst wieder hinaus. Gut. Dann nimm das Dicke.»"],
            ["Jarek zieht eine Kiste unter der Bank hervor, auf der er sonst sitzt.", "«Für Leute aus dem Haus», sagt er, und es dauert, bis du merkst, dass er dich meint.", "«Das hier habe ich zweimal genäht. Einmal richtig und einmal, weil es für dich ist.»"],
            ["«Dein Haken ist neben der Tür. Häng dich nicht selbst daran auf, er ist nur gedübelt.»", "Er schiebt dir die Ware hin und sieht weg, als wäre ihm der Preis peinlich.", "«Wir haben abgestimmt. Du darfst mitstimmen. Es ging um den Preis hier, und der ist jetzt so.»"]
        ],
        story: [
            { when: { chapter: [1, 2], boss: "kraehenwald" }, text: "«Die Bäume fallen wieder, wohin man will. Letzte Woche fast auf mich. Ich habe mich noch nie so gefreut.»" },
            { when: { chapter: [2, 2] }, text: "«Hedwig hört den Funk ab, mit Kopfhörern. Danach zählt sie die Leute am Tisch. Jeden Abend zweimal.»" },
            { when: { chapter: [3, 3] }, text: "«Unter deinem Boden steht eine Säule, sagt Fenna. Von wem die Fundamente sind, sagt sie nicht. Sie sind gut. Das beunruhigt mich.»" },
            { when: { boss: "eisenmund" }, text: "«Eisenmund ist wieder kalt. Die Nieten sind weg, aber die Brücken stehen. Ich zähle sie trotzdem, morgens.»" },
            { when: { flag: { mauer: [1, 2] } }, text: "«Deine Reihe in der Mauer steht noch. Die Kinder zeigen sie Besuchern. Als Warnung und als Trost.»" },
            { when: { flag: { mauer: [-1] } }, text: "«Jemand hat der Gilde erzählt, dass wir eine Mauer haben. Seither haben wir auch einen Kreditvertrag. Du warst doch dort.»" },
            { when: { flag: { g_nele: ["ziegel"] } }, text: "«Nele hat die Ziegel nachgezählt. Es fehlen elf. Seither kann ich nicht schlafen, sie dagegen sehr gut.»" },
            { when: { flag: { g_marit: ["erzaehlt"] } }, text: "«Du hast ihnen von Marit erzählt. Drei Leute reden nicht mehr mit dir. Ich habe ihnen gesagt, die Wahrheit sei ein guter Untergrund.»" },
            { when: { chapter: [6, 7] }, text: "«Wir graben einen zweiten Keller. Niemand hat gesagt, wofür. Alle graben.»" },
            { when: { ending: "ende_still" }, text: "«Die Pumpen stehen. Ich baue Brunnen mit Kurbel. Endlich wieder etwas, das quietscht, wenn es Hilfe braucht.»" },
            { when: { ending: "ende_licht" }, text: "«Eine Maschine hat mir gestern Sand gebracht. Den richtigen Sand. Ich habe ihr trotzdem auf die Finger geschaut.»" },
            { when: { ending: "ende_ton", flag: { g_nele: ["ziegel"] } }, text: "«Dreissig Kilometer haben wir die Ziegel getragen. Hier unten träumt jeder für sich. Mir fehlt manchmal, was die anderen vom Mörtel hielten.»" },
            { when: { ending: "ende_ton", flag: { g_nele: ["posten"] } }, text: "«Alle haben jetzt meinen Traum vom Gewölbe gesehen. Zwei haben Verbesserungen vorgeschlagen. Einer hatte recht.»" }
        ],
        sold: ["«Halte es trocken. Dich auch.»", "Jarek zählt die Marken laut und gibt eine zurück. «Die war zu viel.»", "«Wenn es reisst, komm wieder. Wenn du reisst, geh zu Ilke.»"],
        bought: ["Er dreht es um, sucht die Naht und nickt der Naht zu.", "«Das kann man noch brauchen. Das sage ich von fast allem. Hier stimmt es.»", "«Kommt zu den anderen. Aus drei schlechten wird ein gutes.»"],
        poor: ["«Die Kasse ist leer. Ich kann dir Suppe geben oder eine Leiter.»", "Jarek zeigt seine Hände. Mörtel, keine Marken."],
        no: ["«Das kaufe ich nicht. Das würde ich nicht einmal einmauern.»", "Er schüttelt den Kopf wie über eine schiefe Wand."]
    },
    {
        id: "ilke", name: "Ilke", role: "Ärztin", faction: null, face: "n_ilke",
        about: "Arznei, sauber abgefüllt, mit Anweisung. Sie handelt ungern und behandelt gern, und beides kostet.",
        likes: { uses: ["binde", "tasche", "salbe", "jod", "wachmacher", "eisen", "adler", "zorn"], mats: ["chemie", "stoff"] }, likesText: "Zahlt mehr für Arznei, Chemie und Stoff.", wont: { kinds: ["w"] }, wontText: "Waffen kauft sie nicht.", favour: { flag: "brief", up: [1], down: [-1] },
        stock: [
            { k: "use", ids: ["binde"], n: [3, 6] }, { k: "use", ids: ["salbe"], n: [2, 4] }, { k: "use", ids: ["jod"], n: [2, 4] }, { k: "use", ids: ["tasche"], n: [1, 3] }, { k: "use", ids: ["wachmacher", "eisen"], n: [1, 2] },
            { k: "mat", ids: ["chemie"], n: [6, 14] }, { k: "item", wish: { kinds: ["g"], slots: ["zub"], maxRar: 2, luck: 20 } }
        ],
        extra: [{ k: "use", ids: ["adler", "zorn", "eisen"], n: [1, 3] }, { k: "mat", ids: ["stoff"], n: [10, 20] }, { k: "use", ids: ["tasche"], n: [1, 2] }, { k: "item", wish: { kinds: ["g"], slots: ["helm", "hand"], minRar: 1, maxRar: 2 } }],
        best: [{ k: "use", ids: ["adler", "zorn"], n: [3, 5] }, { k: "item", wish: { kinds: ["g"], slots: ["zub"], minRar: 3, maxRar: 3 }, up: 1 }],
        greet: [
            ["«Setz dich, blute, geh.»"],
            ["«Bist du verletzt oder neugierig? Verletzte zuerst.»", "Ilke sieht dir in die Augen, in beide, einzeln. «Gut», sagt sie. Es war keine Begrüssung.", "«Hände waschen. Dann anfassen. In dieser Reihenfolge.»"],
            ["«Du hinkst links. Letztes Mal war es rechts. Das nenne ich Abwechslung.»", "Sie räumt ein Skelett vom zweiten Stuhl. «Er wartet schon länger als du.»", "«Du lebst noch. Ich trage es ein.»"],
            ["«Ich habe dir etwas abgefüllt. Es schmeckt, wie es wirkt. Es wirkt.»", "Ilke schreibt weiter, zeigt aber mit dem Stift auf die Flaschen, die für dich sind.", "«Weniger Narben als erwartet. Du enttäuschst mich angenehm.»"],
            ["Der Schrank mit dem Schlüssel steht offen. Den Schlüssel hat sie dir in die Tasche gesteckt, wann, weisst du nicht.", "«Das hier gebe ich sonst nur Leuten, die ich danach beobachten kann. Du kommst ja wieder. Komm wieder.»"],
            ["«Zieh den Mantel aus. Nein, nicht zur Untersuchung. Es gibt Tee.»", "Ilke hat deine Akte in die Schublade mit den Briefen gelegt. Sie merkt, dass du es siehst, und schiebt sie zu."]
        ],
        story: [
            { when: { chapter: [1, 1], boss: "rosthain" }, text: "«Der Alte Zahn hatte den Zahnstand eines Dreijährigen. Mit sechzig. Ich habe es dreimal gemessen und dann etwas getrunken.»" },
            { when: { flag: { brief: [1] } }, text: "«Die drei Kinder husten wieder ganz gewöhnlich. Du hast den Brief geschickt. Ich habe ihn aufgehoben, falls du einmal behauptest, du seist nutzlos.»" },
            { when: { flag: { brief: [-1] } }, text: "«Ich habe auf einen Brief gewartet. Er kam nicht bis zum Ersten. Ich frage nicht, ich zähle nur auf.»" },
            { when: { flag: { pilze: [1] } }, text: "«Die grauen Pilze waren eine gute Idee. Zwei Tage lang konnte ich die Uhr schmecken. Ich schicke dir etwas davon.»" },
            { when: { chapter: [3, 3], flag: { g_frequenz: ["geteilt"] } }, text: "«Vier Fälle in einem Monat. Ohne deine Zettel an den Toren hätte ich keine freien Betten. Setz dich trotzdem nicht darauf.»" },
            { when: { chapter: [3, 3] }, text: "«Sie schlafen ein, mitten im Satz, und lächeln. Ich habe Schlimmeres gesehen. Aber nichts, das so zufrieden war.»" },
            { when: { flag: { g_chor: ["schweigt"] }, chapter: [4, 6] }, text: "«Die Leute aus Halmen kommen zu mir, weil sie nicht schlafen können. Sie sagen, es fehle eine Stimme. Ich habe dafür nichts im Schrank.»" },
            { when: { chapter: [5, 5] }, text: "«Der Alte am Pass hat Erfrierungen an beiden Händen und Schmauchspuren darüber. Das eine behandle ich. Das andere auch, aber teurer.»" },
            { when: { chapter: [6, 7] }, text: "«Iss etwas. Schlaf etwas. Schreib jemandem. Das ist kein Rat, das ist die Dosierung.»" },
            { when: { ending: "ende_still" }, text: "«Seit es still ist, höre ich Herzen besser. Deines stolpert. Nur ein wenig, eher aus Gewohnheit.»" },
            { when: { ending: "ende_licht" }, text: "«Es gibt wieder Strom für den Kühlschrank. Darin liegen Impfstoff und ein Kuchen. Der Kuchen hat Vorrang.»" },
            { when: { ending: "ende_ton" }, text: "«Alle Befunde normal, alle Leute verändert. Ich führe Buch. Es wird ein dickes.»" }
        ],
        sold: ["«Zwei am Tag. Nicht drei, weil es wehtut. Zwei.»", "Sie schreibt die Dosis auf deine Hand, weil Zettel verloren gehen.", "«Falls dir schwindlig wird, setz dich. Falls der Boden sich setzt, lauf.»"],
        bought: ["Ilke riecht daran, notiert ein Datum und stellt es weit nach hinten.", "«Unbenutzt. Dass ich das noch erlebe.»", "«Das reicht für vier Leute. Oder für einen von deiner Sorte.»"],
        poor: ["«Mein Geld steckt in fremden Leuten. Es kommt zurück, sobald sie wieder arbeiten.»", "Sie zeigt auf die Kasse. In der Kasse liegt Verbandstoff."],
        no: ["«Damit macht man Löcher. Ich mache sie zu.»", "«Nicht hier. Nicht neben den Betten.»"]
    },
    {
        id: "brack", name: "Brack", role: "Waffenmeister der Wacht", faction: "wacht", face: "n_brack",
        about: "Waffen, Munition, Läufe. Jedes Stück hat eine Nummer, und Brack kennt sie auswendig.",
        likes: { kinds: ["w"], ammo: true }, likesText: "Zahlt mehr für Waffen und Munition.", wont: null, favour: { flag: "schuetzin", up: [1], down: [-1] },
        stock: [
            { k: "item", wish: { kinds: ["w"], maxRar: 2 } }, { k: "item", wish: { kinds: ["w"], classes: ["pistole", "gewehr", "auto", "flinte"], maxRar: 3, luck: 40 } }, { k: "item", wish: { kinds: ["w"], classes: ["nah", "flinte", "pistole"], maxRar: 2, luck: 40 } }, { k: "item", wish: { kinds: ["w"], minRar: 2, maxRar: 3 } },
            { k: "ammo", ids: ["kurz"], n: [2, 4] }, { k: "ammo", ids: ["lang"], n: [2, 4] }, { k: "ammo", ids: ["schrot", "bolzen"], n: [2, 4] }, { k: "item", wish: { kinds: ["m"], slots: ["lauf", "magazin", "schaft"], maxRar: 2 } }
        ],
        extra: [{ k: "item", wish: { kinds: ["w"], minRar: 1, maxRar: 3, luck: 40 } }, { k: "plan", kind: "w" }, { k: "use", ids: ["splitter", "brandsatz"], n: [2, 4] }, { k: "item", wish: { kinds: ["m"], slots: ["lauf", "magazin", "schaft", "optik"], minRar: 1, maxRar: 3 } }],
        best: [{ k: "item", wish: { kinds: ["w"], minRar: 3, maxRar: 3 }, up: 1 }, { k: "item", wish: { kinds: ["g"], slots: ["helm", "koerper", "hose", "hand", "schuh"], minRar: 3, maxRar: 3 } }],
        greet: [
            ["«Zehn Schritte zurück. Neun. Acht.»", "Brack legt eine Hand auf die Kiste und die andere nicht auf die Kiste."],
            ["«Name. Kaliber. Danke.»", "Er mustert dich, wie man einen Lauf mustert: gegen das Licht und auf Krümmung.", "«Waffen zeigen nach unten. Immer. Auch die Meinung.»"],
            ["«Weitermachen.» Bei Brack heisst das guten Tag.", "Er schiebt dir einen Lappen hin. Nicht für dich. Für dein Gewehr.", "«Schmutzig», sagt er zu deiner Waffe. Zu dir sagt er nichts, das ist ein Fortschritt."],
            ["«Nummer 2207. Trifft nach links. Du auch. Passt.»", "Brack nickt und schliesst eine Kiste auf, die sonst zu ist.", "«Gut in Deckung gegangen neulich. Hört man.»"],
            ["«Nicht aus dem Bestand. Aus meinem.» Er legt das Tuch zur Seite.", "Er lädt eine Waffe, sichert sie und reicht sie dir mit dem Griff voran. Ein Heiratsantrag wäre kürzer gewesen."],
            ["Brack steht auf, wenn du kommst. Mehr nicht. Die Rekruten sehen es trotzdem.", "«Suppe ist fertig. Ware auch.»"]
        ],
        story: [
            { when: { chapter: [2, 2] }, text: "«Der Funk gibt Befehle in Rhuns Tonfall. Rhun gibt keine mehr. Prüfe das.»" },
            { when: { chapter: [3, 3] }, text: "«Linien kreuzen sich bei dir. Ich hätte einen Posten vor deine Tür gestellt. Dann fiel mir auf: Du bist der Posten.»" },
            { when: { chapter: [4, 4] }, text: "«Dornwall. Zwölf Jahre. Ich kenne jede Scharte. Zwei zeigen nach innen.»" },
            { when: { boss: "dornwall" }, text: "«Sie hat gestanden, bis zuletzt?» Er nickt, bevor du antwortest. «Gut. Reicht.»" },
            { when: { flag: { g_schluessel: ["wacht"] } }, text: "«Tarn trägt den Schlüssel um den Hals. Schläft damit. Er schläft nicht.»" },
            { when: { flag: { g_schluessel: ["orden"] } }, text: "«Schlüssel beim Orden. Entscheidung zur Kenntnis genommen.» Er zählt Patronen, zweimal dieselben." },
            { when: { flag: { g_stimme: ["schweigen"] } }, text: "«Taste losgelassen, höre ich. Richtig. Erst zuhören, dann melden.»" },
            { when: { flag: { schuetzin: [1] } }, text: "«Die Schützin auf der Brücke. Hat dich gehen lassen. Sie lässt sonst niemanden gehen. Meine Schule.»" },
            { when: { flag: { minenplan: [1] } }, text: "«Du hast den Minenplan. Von wem, frage ich nicht. Lebt er noch, frage ich.»" },
            { when: { chapter: [7, 7] }, text: "«Dreihundertneunzig Stufen. Alle zwanzig stehen bleiben, atmen, horchen. Nicht wegen der Beine.»" },
            { when: { ending: "ende_still" }, text: "«Nachts horche ich noch. Ist nichts. Man gewöhnt sich daran, dass nichts ist.»" },
            { when: { ending: "ende_licht" }, text: "«Donnerstags bewache ich einen Stuhl. Beste Wache meines Lebens. Es regnet hinein.»" },
            { when: { ending: "ende_ton" }, text: "«Rhun war im Traum. Hat die Truppe abgenommen. Alle standen gerade, im Liegen.»" }
        ],
        sold: ["«Reinigen. Ölen. Nicht verleihen.»", "Brack streicht eine Nummer und schreibt deinen Namen daneben. Druckschrift.", "«Zurückbringen ist nicht nötig. Zurückkommen schon.»"],
        bought: ["Er zerlegt es, schaut hinein und setzt es wieder zusammen. Elf Sekunden.", "«Brauchbar.» Er sagt es wie einen Dienstgrad.", "«Bekommt eine Nummer. Dann ist es wieder jemand.»"],
        poor: ["«Sold kommt am Ersten. Seit neunzehn Jahren.»", "«Kasse leer. Munition voll. Umgekehrt wäre schlechter.»"],
        no: ["«Abgelehnt.»", "«Nein. Wegtreten.»"]
    },
    {
        id: "fenna", name: "Fenna", role: "Technikerin des Lampenordens", faction: "lampe", face: "n_fenna",
        about: "Module, Zellen und Dinge, deren Zweck sie dir gern erklärt, auch zweimal, auch ungefragt.",
        likes: { kinds: ["m"], classes: ["energie", "exper"], mats: ["elektronik", "feinteile", "energiekern", "tonkristall"] }, likesText: "Zahlt mehr für Module, Energiewaffen und Technik.", wont: null, favour: null,
        stock: [
            { k: "item", wish: { kinds: ["m"], maxRar: 1 } }, { k: "item", wish: { kinds: ["m"], maxRar: 2, luck: 40 } }, { k: "item", wish: { kinds: ["m"], minRar: 1, maxRar: 3 } }, { k: "item", wish: { kinds: ["m"], slots: ["optik", "energie", "spezial"], maxRar: 2, luck: 40 } }, { k: "item", wish: { kinds: ["m"], minRar: 2, maxRar: 3 } },
            { k: "ammo", ids: ["zelle"], n: [2, 4] }, { k: "mat", ids: ["feinteile", "elektronik"], n: [5, 12] }
        ],
        extra: [{ k: "item", wish: { kinds: ["m"], minRar: 1, maxRar: 3, luck: 40 } }, { k: "plan", kind: "m" }, { k: "item", wish: { kinds: ["w"], classes: ["energie", "exper"], maxRar: 3, luck: 40 }, or: { kinds: ["m"], minRar: 1, maxRar: 3 } }, { k: "use", ids: ["stoerdose", "wachmacher"], n: [1, 3] }],
        best: [{ k: "item", wish: { kinds: ["m"], minRar: 3, maxRar: 3 } }, { k: "item", wish: { kinds: ["w"], classes: ["energie", "exper"], minRar: 3, maxRar: 3 }, or: { kinds: ["m"], minRar: 3, maxRar: 3 }, up: 1 }],
        greet: [
            ["Fenna sieht dich, holt Luft und sagt dann nichts. Bei ihr ist das die Höchststrafe.", "«Der Orden sagt, ich darf nicht, also, ich darf nicht einmal sagen, dass ich nicht darf.»"],
            ["«Bitte nichts drücken. Auch nicht das, was aussieht, als wolle es gedrückt werden, das besonders nicht.»", "«Das hier misst Feuchtigkeit, oder Schuld, wir sind uns noch nicht einig. Suchst du etwas Bestimmtes?»", "Unter der Stirnlupe wirkt ihr eines Auge riesig. Es ist auf deine Schrauben gerichtet."],
            ["«Ah, gut, halt das kurz. Nein, am anderen Ende. Jetzt nicht mehr loslassen.»", "«Ich habe über dein Visier nachgedacht. Die ganze Nacht, also, ich war sowieso wach.»", "Sie hat dir einen Platz auf der Werkbank frei geräumt. Er ist etwa so gross wie eine Marke."],
            ["«Setz dich, ich erkläre dir das zu Ende. Letztes Mal bist du bei der Hälfte gegangen, da wurde es gerade gut.»", "Fenna hält zwei gleiche Module hoch. «Hör mal. Das linke lügt.»", "«Für dich habe ich die Guten nach oben gelegt. Also, nach unten. Unter die Schlechten. Zur Tarnung.»"],
            ["«Das hier steht in keinem Verzeichnis. Ich habe es selbst nicht hineingeschrieben.»", "Sie zieht den Vorhang zu, bevor sie die Schublade öffnet. In der Schublade ist es hell."],
            ["«Ich habe etwas nach dir benannt. Es ist ein Widerstand. Ein sehr verlässlicher.»", "Fenna redet noch, als du schon eine Weile da bist. Sie hat dich mitgerechnet, bevor du kamst."]
        ],
        story: [
            { when: { chapter: [1, 1] }, text: "«Deine Marit hatte achtzig Meter Draht auf dem Dach und behauptete, das sei für Wäsche. Achtzig Meter, das ist, also, das ist sehr viel Wäsche.»" },
            { when: { chapter: [2, 2] }, text: "«Drei Sender, ein Atemgeräusch. Ich habe die Pausen übereinandergelegt. Sie passen so gut, dass mir kalt wurde.»" },
            { when: { flag: { g_stimme: ["name"] } }, text: "«Sie sagt jetzt manchmal deinen Namen vor sich hin, nachts, wenn sie glaubt, dass keiner zuhört. Ich höre zu. Es klingt, als übe sie.»" },
            { when: { chapter: [3, 3], flag: { g_chor: ["singt"] } }, text: "«Der Chor hält den Ton fest, wirklich, man sieht es auf dem Papier. Vierzig heisere Leute gegen achtundachtzig Türme.»" },
            { when: { flag: { g_chor: ["schweigt"] }, chapter: [3, 6] }, text: "«Seit Halmen schweigt, steigt die Kurve. Ich sage nicht, dass es daran liegt. Ich sage nur, dass sie am selben Abend anfing.»" },
            { when: { chapter: [4, 4], flag: { g_schluessel: ["orden"] } }, text: "«Der Schlüssel ist bei uns. Lucian poliert ihn. Er poliert ihn so, wie andere Leute beten.»" },
            { when: { chapter: [5, 5] }, text: "«Zehn vor vier. Ich habe nachgerechnet, wer damals Dienst hatte. Ich rechne es jetzt noch einmal, und dann verrechne ich mich hoffentlich.»" },
            { when: { boss: "morgenrot" }, text: "«Ich habe die vierhundert Seiten gelesen. Oder ich lese sie gerade. Falls ich dich begrüsst habe: Tat ich das heute schon?»" },
            { when: { flag: { g_namen: ["verlesen"] } }, text: "«Du hast alle vierhundertelf gelesen, ohne einen Versprecher. Ich habe mitgeschrieben. Beim Schwimmen musste ich kurz die Lupe putzen.»" },
            { when: { flag: { g_namen: ["orden"] } }, text: "«Die Kartei liegt in Regal neun. Ich habe um Einsicht gebeten. In meine eigene Abteilung. Ich habe ein Formular bekommen.»" },
            { when: { chapter: [7, 7] }, text: "«Oben sind drei Stellungen. Zwei verstehe ich. Bei der dritten, also, da höre ich auf zu reden, und das weisst du ja, das heisst etwas.»" },
            { when: { ending: "ende_still" }, text: "«Alle meine Messgeräte zeigen null. Ich habe sie überprüft. Sie sind in Ordnung. Ich nicht ganz.»" },
            { when: { ending: "ende_licht" }, text: "«Sie hat mich korrigiert, über den Lautsprecher, mitten im Vortrag. Zu Recht. Ich habe seit Jahren keinen so guten Tag gehabt.»" },
            { when: { ending: "ende_ton" }, text: "«Gestern habe ich deine Kindheit geträumt. Entschuldige. Der Ofen war hübsch.»" }
        ],
        sold: ["«Und nicht nass machen. Oder doch, einmal, aber dann schreib auf, was passiert.»", "Fenna winkt dem Modul nach, nicht dir.", "«Die Anleitung ist im Kopf, also, in meinem. Frag einfach.»"],
        bought: ["Sie hat es schon geöffnet, bevor du die Marken gezählt hast.", "«Oh. Oh, das ist hübsch. Wer hat das so falsch zusammengebaut, dass es funktioniert?»", "«Das kommt ins Regal für Dinge, die noch etwas sagen wollen.»"],
        poor: ["«Ich habe noch vierzig Glasröhren und einen Knopf. Marken sind, also, die waren.»", "Fenna sucht in elf Taschen. In der zwölften ist ein Butterbrot."],
        no: ["«Nein, das, nein. Das hat nicht einmal Drähte.»", "«Dafür fehlt mir das Fach. Und der Wille.»"]
    },
    {
        id: "moos", name: "Moos", role: "Schrotthändler", faction: null, face: "n_moos",
        about: "Kommt, wann er will. Führt Baupläne, Schrott und verschnürte Bündel, von denen er selbst nicht weiss, was darin ist.",
        likes: { classes: ["improv"], mats: true, worn: true }, likesText: "Zahlt mehr für Rohstoffe, Selbstgebautes und halb Kaputtes.", wont: null, favour: { flag: "moos", up: [1], down: [-1] },
        stock: [
            { k: "bundle", rar: [1, 1, 1, 2] }, { k: "plan" }, { k: "plan" }, { k: "mat", ids: ["schrott", "leder", "stoff"], n: [15, 40] }, { k: "mat", ids: ["stahl", "chemie", "polymer", "feinteile"], n: [6, 16] },
            { k: "item", wish: { kinds: ["w"], classes: ["improv", "nah"], maxRar: 3, luck: 60 } }, { k: "use", ids: ["koeder", "rauch", "flick"], n: [1, 3] }
        ],
        extra: [{ k: "bundle", rar: [1, 1, 2] }, { k: "mat", ids: ["elektronik", "energiekern"], n: [2, 6] }, { k: "plan" }, { k: "bundle", rar: [1, 1, 2] }],
        best: [{ k: "bundle", rar: [2, 2, 2, 3] }, { k: "mat", ids: ["legierung", "tonkristall"], n: [1, 3] }],
        greet: [
            ["Moos hat den Karren schon gewendet, bevor er dich grüsst."],
            ["«Alles auf dem Karren ist zu verkaufen. Der Karren auch. Ich nicht, ich habe gefragt.»", "«Wühl ruhig. Wenn etwas zurückbeisst, gehört es dir.»", "Moos isst aus einer Dose ohne Etikett. «Spannung gehört dazu», sagt er."],
            ["«Ach, du. Ich habe dir etwas mitgebracht. Nein, das kostet. Aber mitgebracht habe ich es.»", "Er rutscht auf dem Eimer zur Seite. Der Eimer ist rund, es hilft nicht viel, aber die Geste zählt.", "«Letzte Nacht hat jemand meinen Karren bestohlen. Heute früh war mehr drauf als vorher. Das Land wird komisch.»"],
            ["«Für dich ist das Bündel links. Ich weiss nicht, was drin ist. Aber es hat sich über dich gefreut.»", "Moos singt, bis er dich sieht. Dann singt er leiser weiter, dir zuliebe.", "«Ich wollte schon weiterziehen. Dann hatte ich Hunger und dachte an deinen Eintopf. So entstehen Freundschaften.»"],
            ["«Setz dich auf den guten Eimer.»", "Er hebt die Plane an der Stelle, an der sie festgenäht ist. Die Fäden sind frisch durchgeschnitten."],
            ["«Ich habe dich als Erbe eingetragen. Freu dich nicht, es ist ein Karren mit vier verschiedenen Rädern.»", "Dein Napf steht schon auf seinem Kocher. Es ist wirklich deiner. Er hatte ihn also."]
        ],
        story: [
            { when: { flag: { moos: [1] } }, text: "«Die Achse hält, seit du geschoben hast. Oder die Rampe. Ich erzähle es jedes Mal anders, und du kommst jedes Mal gut weg.»" },
            { when: { flag: { moos: [-1] } }, text: "«Letztes Mal fehlte nachher etwas auf dem Karren. Ich sage nichts. Ich schlafe nur neuerdings mit offenen Augen, das siehst du ja.»" },
            { when: { chapter: [1, 1] }, text: "«Marit hat bei mir nie gefeilscht. Zwanzig Jahre lang. Ich hätte merken müssen, dass sie es eilig hatte.»" },
            { when: { chapter: [2, 3] }, text: "«Alle suchen, woher der Funk kommt. Niemand fragt, wer zuhört. Ich schon, ich fahre ja den ganzen Tag mit offenen Ohren herum.»" },
            { when: { flag: { g_nele: ["posten"] } }, text: "«Nele hat meine Schrauben sortiert. Jetzt finde ich nichts mehr. Sie sagt, vorher habe ich nur Glück gehabt.»" },
            { when: { chapter: [5, 5], boss: "glasfelder" }, text: "«In den Gläsernen Feldern summt nichts mehr. Ich war dort, dieses Jahr zweimal. Nicht geschäftlich.»" },
            { when: { flag: { g_marit: ["verschwiegen"] } }, text: "«Du sagst, der Alte habe nicht geredet. Gut. Ich habe Marit zwanzig Jahre lang Draht für die Wäsche verkauft. Ich bin so etwas gewohnt.»" },
            { when: { flag: { g_marit: ["erzaehlt"] } }, text: "«Jetzt wissen es alle. Einer hat vor mir ausgespuckt, wegen des Drahts. Ich habe ihm ein Taschentuch verkauft.»" },
            { when: { chapter: [6, 7] }, text: "«Ich nehme die Strecke nach Norden nicht mehr. Die Krähen auch nicht. Wir haben uns nicht abgesprochen.»" },
            { when: { flag: { hirsch: [2] } }, text: "«Mir ist ein Hirsch begegnet, ganz aus Licht, ohne Draht im Geweih. Er hat genickt. Ich glaube, er hat mich verwechselt.»" },
            { when: { ending: "ende_still" }, text: "«Ein Radio ohne Wetter verkauft sich schlecht. Ich verkaufe sie als Kisten. Mit Drehknopf.»" },
            { when: { ending: "ende_licht" }, text: "«Ich hatte die Ansage am Donnerstag und habe verschlafen. Es hat dann überall ein bisschen geregnet. Die Stimme sagt, es sei ihr egal. Es war ihr nicht egal.»" },
            { when: { ending: "ende_ton" }, text: "«Im Traum wissen jetzt alle, was in den Bündeln ist. Ausser mir. Ich schlafe extra woanders.»" }
        ],
        sold: ["«Umtausch nur gegen etwas Besseres.»", "Moos spuckt in die Hand, überlegt es sich und winkt nur.", "«Falls es tickt: Das ist normal. Falls es aufhört, lauf.»"],
        bought: ["«Herrlich kaputt.» Er meint es als Lob.", "Es landet auf dem Karren, und der Karren seufzt.", "«Dafür weiss ich jemanden. Er weiss es noch nicht.»"],
        poor: ["«Mein Vermögen ist angelegt.» Er zeigt auf den Schrott.", "«Marken sind alle. Ich könnte dir einen Eimer geben, aber dann stehe ich.»"],
        no: ["«Nein. Und das von mir, das muss dir zu denken geben.»", "Moos zieht die Kapuze hoch. Laden zu."]
    },
    {
        id: "stille", name: "Die Stille", role: "Schwarzmarkt", faction: null, face: "n_stille",
        about: "Verkauft, was es nicht gibt, zu Preisen, über die man nicht spricht. Kommt nachts, wenn eine leere Karte im Fenster liegt.",
        likes: { mats: ["tonkristall", "echosplitter", "energiekern"], minRar: 4 }, likesText: "Zahlt mehr für Legendäres, Kristalle und Kerne.", wont: { kinds: ["w", "g"], maxRar: 1 }, wontText: "Unter «Selten» fasst sie keine Ausrüstung an.", favour: { flag: "stille", up: [], down: [-1] },
        stock: [
            { k: "item", wish: { kinds: ["w"], minRar: 3, maxRar: 3 } }, { k: "item", wish: { kinds: ["g"], minRar: 3, maxRar: 3 } }, { k: "item", wish: { kinds: ["m"], minRar: 3, maxRar: 3 } }, { k: "item", wish: { kinds: ["w", "g"], minRar: 3, maxRar: 4, luck: 40 }, up: 1 },
            { k: "mat", ids: ["energiekern", "legierung"], n: [2, 5] }, { k: "mat", ids: ["tonkristall"], n: [1, 2] }
        ],
        extra: [{ k: "item", wish: { kinds: ["w", "g"], minRar: 3, maxRar: 4, luck: 80 }, up: 1 }, { k: "plan" }, { k: "item", wish: { kinds: ["m"], minRar: 3, maxRar: 4 } }, { k: "mat", ids: ["echosplitter", "tonkristall"], n: [1, 2] }],
        best: [{ k: "item", wish: { kinds: ["w"], minRar: 4, maxRar: 4 }, up: 1 }, { k: "item", wish: { kinds: ["g"], minRar: 4, maxRar: 4 }, up: 1 }],
        greet: [
            ["Der Stuhl gegenüber ist leer. Er ist noch warm."],
            ["«Du bist pünktlich. Ich habe keine Zeit genannt.»", "Die Kerze brennt schon. Daneben liegt ein Tuch, darunter Umrisse.", "«Fass nichts an, was du nicht bezahlen kannst. Auch nicht mit den Augen.»"],
            ["«Niemand weiss, dass du hier bist. Ich habe nachgefragt.»", "Sie schiebt die Kerze eine Handbreit zu dir. Jetzt sieht man die Ware und nicht mehr ihr Gesicht."],
            ["«Setz dich. Ich habe den Preis schon halb vergessen. Hilf mir nicht dabei.»", "Zum ersten Mal steht ein zweites Glas auf dem Tisch. Es ist nur Wasser. Es ist sehr gutes Wasser."],
            ["«Es gibt Dinge, die ich nicht verkaufe», sagt sie und legt eines davon auf den Tisch.", "Das Tuch bleibt heute aus. Ihre Haut glitzert ein wenig, wie nasser Sand."],
            ["Die Kerze brennt nicht. «Ich kenne deinen Schritt», sagt Die Stille. «Wir können Wachs sparen.»"]
        ],
        story: [
            { when: { flag: { stille: [-1] } }, text: "«Die Wacht war gründlich in meinem Keller. Sie haben sogar gefegt. Nein, das war ich.»" },
            { when: { chapter: [2, 2] }, text: "«Du redest neuerdings mit einem Funkgerät. Achte darauf, was du ihm versprichst. Es vergisst nichts.»" },
            { when: { chapter: [3, 4] }, text: "«Drei Fraktionen, ein Schlüssel. Ich habe ihn einmal besessen, eine Nacht lang. Ich habe ihn weiterverkauft. Es war mein billigstes Geschäft.»" },
            { when: { boss: "glasfelder", chapter: [5, 6] }, text: "«Edvin», sagt sie. Dann lange nichts. «Ich wollte nur hören, ob es im Zimmer anders klingt.»" },
            { when: { chapter: [7, 7] }, text: "«Oben wird man dich fragen, was du willst. Üb es vorher. Die meisten merken erst dort, dass sie es nicht wissen.»" },
            { when: { ending: "ende_still" }, text: "«Sie haben ihr meinen Namen gegeben», sagt Die Stille und meint die Welt. Sie wirkt nicht verärgert." },
            { when: { ending: "ende_licht" }, text: "«Zu viele Lampen. Ich musste den Keller wechseln. Die Stimme hat mir einen empfohlen.»" },
            { when: { ending: "ende_ton" }, text: "«Es gibt keine Geheimnisse mehr, nur noch Vormittage. Ich habe die Preise gesenkt. Nein. Aber ich habe daran gedacht.»" }
        ],
        sold: ["Das Tuch fällt zurück. Unter dem Tuch ist jetzt nichts mehr.", "«Du hast es gefunden», sagt sie. «Falls jemand fragt. Es fragt niemand.»"],
        bought: ["Die Ware ist weg, die Marken liegen da. Dazwischen ist nichts passiert, das man beschreiben könnte.", "«Woher, will ich nicht wissen. Es steht ohnehin darauf.»"],
        poor: ["«Auch ich habe Grenzen. Heute sind sie erreicht.»"],
        no: ["Die Kerze flackert, obwohl niemand ausgeatmet hat.", "«Das ist Ware für das Tageslicht.»"]
    }
]

// What waits at the gate when someone is passing through. For list and suggestions
export const NOTES = {
    always: { oda: "Der Klapptisch steht.", jarek: "Sitzt auf seiner Mauer und wartet.", ilke: "Der Vorhang ist offen.", brack: "Die Winde ist geprüft, die Kisten sind offen.", fenna: "Am Fenster brennt die Lampe.", moos: "Der Karren steht quer.", stille: "Im Keller brennt Licht." },
    passing: { oda: "Der Klapptisch steht.", jarek: "Jarek bringt Kleidung und Material vorbei.", ilke: "Ilke macht Sprechstunde auf deiner Treppe.", brack: "Brack hat die Waffenkisten abgeladen.", fenna: "Fenna testet Module an deinem Geländer.", moos: "Der Karren mit den vier verschiedenen Rädern steht im Hof.", stille: "Die leere Karte im Fenster ist weg." }
}

const TRADER_BY = {}
for (const one of TRADERS) TRADER_BY[one.id] = one
export const trader = id => Object.prototype.hasOwnProperty.call(TRADER_BY, id) ? TRADER_BY[id] : null
