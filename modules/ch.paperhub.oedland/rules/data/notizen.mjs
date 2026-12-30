// Finds from the time before the Long Tone and from the years after. Together they tell what happened.
// The voices contradict each other on purpose: nobody saw the whole picture, and not all of them tell the truth.
// region: where the note can be found · who: source · when: point in time as written on the paper
const N = (id, region, title, who, when, text) => ({ id, region, title, who, when, text })

export const NOTES = [
    // Rosthain: everyday life on the edge of the big affair
    N("t_bus", "rosthain", "Fahrtenbuch der Linie 4", "Fahrer, Name unleserlich", "Tag des Tons",
        "15.20 Endstation, elf Fahrgäste. 15.35 Schulhaus, zwanzig, laut. 15.44 kurzer Halt, ein Junge sagt, die Laternen summen. Habe nichts gehört, höre seit dem Presslufthammer aber auch sonst nichts. 15.50 alle eingeschlafen. Alle zwanzig. Ich habe zuerst gelacht. 16.30 fahre ich sie nach Hause, einen nach dem anderen. Die Türen macht niemand auf."),
    N("t_brief", "rosthain", "Schreiben an die Hausverwaltung", "Mieterin, zweiter Stock links", "Drei Wochen davor",
        "Zum vierten Mal melde ich das Brummen in der Wand. Ihr Techniker war hier und hat sein Ohr an die Tapete gehalten. Er sagt, das sei die neue Leitung vom Pylon und völlig normal. Als er ging, hat er allerdings mitgesummt. Ich ersuche um Mietminderung."),
    N("t_schule", "rosthain", "Aufsatz: Wenn der Turm fertig ist", "Schulheft, Klasse 3b", "Im Frühling davor",
        "Wenn der Turm fertig ist, regnet es nur noch in der Nacht. Mein Vater baut mit. Er sagt, dann braucht niemand mehr eine Heizung und niemand mehr einen Streit. Ich wünsche mir vom Turm Schnee am Geburtstag. Mein Geburtstag ist im Juli. Die Lehrerin hat gesagt, man darf sich alles wünschen, was man buchstabieren kann."),
    // Crowwood: the first pylon that drew attention
    N("t_foerster", "kraehenwald", "Forstbuch, letzte Seiten", "Revierförster Aebi", "Sommer davor",
        "Die Krähen sitzen seit Montag alle mit dem Schnabel nach Norden. Dort steht der Turm. Habe dem Institut geschrieben. Antwort: Tiere reagierten eben empfindlich auf Fortschritt. Habe zurückgeschrieben, dass ich seit Montag selber mit dem Gesicht nach Norden aufwache. Keine Antwort mehr."),
    N("t_ida1", "kraehenwald", "Störungsmeldung 88-14", "Ida Brunner, Aussendienst", "22 Tage davor",
        "Turm 14 antwortet, wenn Turm 9 geprüft wird. Das sollte er nicht. Zwischen den beiden liegt weder Kabel noch Funk, nur vierzig Kilometer Wald. Ich bitte darum, das Netz vor dem Gesamtlauf einzeln abzuhängen. Handschriftlich darunter: «Danke, Ida. Zur Kenntnis genommen. A. R.»"),
    N("t_jaeger", "kraehenwald", "Eingeritzt in einen Hochsitz", "Unbekannt", "Jahr 2",
        "Die Wildschweine legen Rinde an. Kein Witz. Am Turm ist es am schlimmsten, zehn Schritte weiter sind sie nur schlecht gelaunt. Wer das liest: Es ist nicht der Boden und nicht das Wasser. Es ist das, was der Turm im Schlaf erzählt."),
    // Track 7: transports that nobody could explain
    N("t_fracht", "gleis7", "Frachtbrief 4711", "Güterexpedition Sieben", "9 Tage davor",
        "Ware: Betten, Stahl, weiss. Stückzahl: 411. Empfänger: Tiefenruh Immobilien. Besonderes: Matratzen mit Namensschild, bitte nicht vertauschen. Bemerkung der Verladung: Wer kauft vierhundert Betten und keine einzige Bettdecke?"),
    N("t_ansage", "gleis7", "Manuskript für Durchsagen", "Bahnhofsleitung", "Tag des Tons, 14 Uhr",
        "«Heute zwischen 16.00 und 16.05 Uhr kann es wegen eines Netztests zu leichtem Summen kommen. Wir danken für Ihr Verständnis.» Mit Bleistift darüber: «Um zehn vor sagen, nicht um vier. Die Leute aus dem Institut nehmen es immer genau.»"),
    N("t_schaffner", "gleis7", "Dienstanweisung an mich selbst", "Zugbegleiter, Güterbahnhof Sieben", "Jahr 1",
        "Erstens: Solange niemand den Fahrplan aufhebt, gilt er. Zweitens: Wer schläft, hat trotzdem einen Fahrschein vorzuweisen. Drittens: Du bist nicht allein, du bist im Dienst. Viertens: Sprich höflich. Es ist das Letzte, was noch pünktlich kommt."),
    // Salt: who got away in time, and why
    N("t_versich", "salz", "Nachtrag zur Police", "Helvor Leben, Rechtsabteilung", "6 Tage davor",
        "Wir teilen Ihnen mit, dass Ihr Vertrag um folgenden Absatz ergänzt wird: «Nicht versichert sind Schäden durch Dauerschall, Schlaf sowie die Folgen eines gemeinsamen Aufwachens oder dessen Ausbleibens.» Ein Einverständnis ist nicht nötig. Wir wünschen einen schönen Nachmittag."),
    N("t_stau", "salz", "Zettel an einer Windschutzscheibe", "Familie im grünen Kombi", "Tag des Tons, abends",
        "Wir gehen zu Fuss weiter. Die vor uns schlafen alle, die hinter uns auch. Vater war im Tunnel, als es anfing, und wir mit ihm. Eine Frau vom Institut war auch im Tunnel. Sie hat gesagt, das sei kein Zufall, sie habe uns dort hineingewinkt. Sie hatte eine gelbe Jacke und hat sehr gezittert."),
    N("t_ida2", "salz", "Notizheft, gelber Umschlag", "Ida Brunner", "Tag des Tons",
        "15.31 am Tunnel. Beton schluckt es, das habe ich an Turm 14 gemessen. Ich winke Autos hinein und erzähle etwas von Bauarbeiten. Achtundzwanzig Wagen. Beim neunundzwanzigsten ist es zehn vor vier. Es hätte erst um vier sein dürfen. Ich hatte mit zehn Minuten mehr gerechnet. Zehn Minuten sind etwa sechzig Autos."),
    // Eisenmund: machines and those who commissioned them
    N("t_schicht", "eisenmund", "Schichtprotokoll, Leitstand 2", "Automatischer Eintrag", "Tag des Tons und danach",
        "15.50 Personal inaktiv. 15.51 Auftragslage unverändert. 15.52 Rückfrage an Leitung: Produktion fortsetzen? Keine Antwort gilt laut Handbuch als Zustimmung. 15.53 Produktion wird fortgesetzt. Rückfrage bisher 32’061-mal wiederholt."),
    N("t_traeger", "eisenmund", "Beschwerde der Güteprüfung", "Prüfmeister Odermatt", "2 Monate davor",
        "Das Institut verlangt Träger mit einer Eigenschwingung auf zwei Stellen genau. Wozu? Ein Turm soll stehen, nicht klingen. Der Herr Roth aus der Abstimmung hat mir darauf ein Glas hingestellt und es angesungen, bis es zersprang. Dann hat er den Auftrag verdoppelt."),
    // Halmen: the choir
    N("t_chor", "halmen", "Probenplan des Kinderchors", "Musikschule Halmen", "Woche des Tons",
        "Mittwoch, 16 Uhr: Auftritt zur Einweihung, gemeinsam mit dem Turm. Das Institut gibt uns den Grundton vor, wir setzen ein. Einsingen ab halb vier. Der kleine Vael hält am längsten durch, bitte in die Mitte stellen. Ohrstöpsel für die Leitung liegen bereit, Herr Roth besteht darauf. Für die Kinder seien sie nicht vorgesehen."),
    N("t_vael", "halmen", "Erstes Blatt des Aschebuchs", "Kantor Vael", "Jahr 9",
        "Sie sagen, der Ton habe die Stadt getötet. Ich stand darin, zehn Jahre alt, und sang mit. Er hat gefragt, und alle haben geantwortet, und wer antwortet, ist nicht tot. Ich allein habe falsch gesungen, einen halben Ton zu hoch, aus Angst. Darum bin ich noch hier. Das ist keine Gnade. Das ist Nachsitzen."),
    N("t_hotel", "halmen", "Gästebuch, Zimmer 612", "Verschiedene Hände", "Jahre 1 bis 5",
        "«Schöne Aussicht, Wasser im Bad, Wasser auch sonst überall.» · «Hier schläft unten eine ganze Hochzeit.» · «Nicht wecken. Wir haben es versucht. Sie lächeln, und dann hören sie auf zu atmen.» · «Stimmt nicht, meine Schwester hat geatmet, bis die Türme verstummt sind.» · «Bitte nur eintragen, was man selbst gesehen hat.»"),
    // Dornwall: the military knew something, but not the right thing
    N("t_befehl", "dornwall", "Befehl 15/50", "Stab Dornwall", "Tag des Tons, 12 Uhr",
        "Während des Netztests bleibt die Truppe in den unteren Kasematten. Begründung: Übung. Dauer: zehn Minuten. Niemand spricht mit Angehörigen. Oberst Hallmann hat durch die Unterschrift einen zweiten Satz geschrieben und ihn wieder gestrichen. Lesbar ist noch: «Falls es ein Einsatz ist und kein»"),
    N("t_soldat", "dornwall", "Feldpost, nicht abgeschickt", "Gefreite Lörtscher", "Jahr 1",
        "Mama, wir sind alle am Leben, weil wir im Keller waren, und der Oberst sagt, das sei Glück. Aber die Kerzen waren schon unten, für elf Tage, abgezählt. Man zählt keine Kerzen für ein Glück. Ich habe ihn gefragt. Seither habe ich jede Nacht Wache."),
    N("t_rhun", "dornwall", "Tagesbefehl, durchgestrichen", "Kommandantin Rhun", "Jahr 34",
        "Heute kamen vierzig aus Halmen ans Tor. Sie sangen leise. Ich gab Befehl, niemanden einzulassen, der singt. Es waren Kinder dabei, sie sangen gegen die Angst, ein Lied über einen Hasen. Der Befehl war falsch. Er bleibt in Kraft, damit ich ihn jeden Tag lesen muss."),
    // Glass fields: the weather promise
    N("t_bauer", "glasfelder", "Milchheft", "Hof Zur Linde", "Tag des Tons",
        "Sonne seit Mittag am selben Fleck. Habe einen Stecken in den Boden gesteckt, der Schatten rührt sich nicht. Die Kühe stehen im Stall und wollen nicht. Haben beim Institut angerufen, eine freundliche Person hat gesagt: «Wir halten sie nur kurz fest.» Die Sonne. Sie hat wirklich die Sonne gemeint."),
    N("t_kolonne", "glasfelder", "Liste der Gelben Kolonne", "Sieben verschiedene Handschriften", "Jahr 1 bis 3",
        "Räumplan Feld Mittag. Woche 1: Berta. Woche 4: Urs, für Berta. Woche 6: Dorli, für Urs. Woche 9: Ich weiss nicht, wer vor mir dran war, das Papier ist weich geworden. Woche 12: Der Zähler ist kaputt oder ehrlich. Woche 13: Wenn jemand das liest, bitte weiterschreiben. Woche 14:"),
    // Graupass: distance and overview
    N("t_wetter", "graupass", "Beobachtungsbuch Passhöhe", "Wetterwart Inäbnit", "Tag des Tons",
        "15.49 klar, Sicht hundert Kilometer. 15.50 alle Türme zugleich, von hier oben sah man sie flimmern, einen nach dem anderen, wie Kerzen auf einem Kuchen. Reihenfolge notiert. Zuerst die Nadel, zuletzt Morgenrot. Das Institut hat also nicht angefangen. Das Institut hat geantwortet."),
    N("t_grenze", "graupass", "Aushang am Südportal", "Von der anderen Seite", "Jahr 1",
        "«Dieser Tunnel wird zum Schutz der Bevölkerung geschlossen. Bei uns ist nichts geschehen, und wir wünschen, dass es so bleibt. Klopfen Sie nicht. Wir hören Sie.» Darunter, in anderer Schrift, eingekratzt: «Wir haben elf Jahre lang geklopft. In der letzten Nacht hat jemand zurückgeklopft. Dieselbe Melodie.»"),
    // Morning red: those responsible
    N("t_rede", "morgenrot", "Entwurf einer Ansprache", "Dr. Salome Wyrsch, Direktion", "Tag des Tons, morgens",
        "«Meine Damen und Herren, heute um vier Uhr endet das Wetter, wie wir es kannten.» Zu gross. «Heute um vier Uhr stellen wir das Klima auf Zimmerlautstärke.» Zu lustig. «Heute um vier Uhr schalten wir das Netz ein, und Sie werden nichts bemerken.» So. Der dritte Satz ist mit Rotstift eingerahmt."),
    N("t_roth", "morgenrot", "Tonband, Abschrift", "Anselm Roth, Abstimmung", "11 Tage davor",
        "Ida hat recht, das Netz antwortet sich selbst. Aber sie versteht es falsch, sie hält es für einen Fehler. Ich habe die Antwort langsamer abgespielt. Es sind Pausen darin, wie bei jemandem, der überlegt. Achtundachtzig Türme, und ich bin der Erste, der ihnen zuhört. Wer schaltet denn so etwas ab? Wer macht das?"),
    N("t_null1", "morgenrot", "Protokoll Prüfling 0, Sitzung 1", "Abteilung Schlaf", "14 Monate davor",
        "Frage: Wie fühlen Sie sich? Antwort: Das haben Sie schon gefragt. Frage: Wann? Antwort: Nachher. Der Prüfling bittet, die Uhr abzuhängen. Er wird entlassen und unterschreibt mit einem Datum, das erst in vierzehn Monaten ist. Wir halten es für einen Scherz. Notiz am Rand, spätere Tinte: Es war der Tag."),
    N("t_kolb", "morgenrot", "Hausmitteilung 212", "Kolb, Hausdienst", "Winter davor",
        "Betrifft Uhren. Da die Herrschaften regelmässig zu spät zu Sitzungen erscheinen, gehen sämtliche Hausuhren ab sofort zehn Minuten vor. Bitte nicht weitersagen, sonst nützt es nichts. Gilt für alle Stockwerke, Aufzüge, Kaffeeautomaten sowie die Freigabeuhr im Kontrollraum."),
    // Tiefenruh: the precautions
    N("t_prospekt", "tiefenruh", "Verkaufsprospekt", "Tiefenruh Immobilien", "2 Jahre davor",
        "«Schlafen Sie ruhig. Andere wachen für Sie.» 411 Plätze, davon 38 noch frei. Im Preis inbegriffen: Bettwäsche, Vollpension, Begräbnis nach Wahl. Kleingedruckt: Der Schlaf erfolgt freiwillig, mit dem ersten Ton, unter fachlicher Aufsicht. Für das Wecken ist die Hausverwaltung zuständig."),
    N("t_hausw", "tiefenruh", "Auftrag an die Hausverwaltung", "Sprachspeicher der Anlage", "Jahr 61",
        "Wecken: täglich versucht. Bett 1 bis 411. Methode a: Licht. Methode b: Kaffee. Methode c: Vorname, leise. Erfolg: keiner. Laut Hausordnung sind die Betten täglich neu zu beziehen. Erledigt. Seit gestern steht im Plan ein neuer Auftrag, Absender unbekannt: «Noch nicht wecken. Gleich.»"),
    // The needle: beginning and end
    N("t_bau", "nadel", "Wandinschrift der Bauhütte", "Montagegruppe 1", "8 Jahre davor",
        "Wir haben hier nichts gebaut. Wir haben ausgegraben. Die Herren vom Institut sagen, das sei ein altes Fundament. Ein Fundament hat keine Adern. Man hat uns das Doppelte bezahlt, und wir haben Beton darum gegossen, bis es aussah wie ein Turm. Gruss an alle, die nach uns hier essen."),
    N("t_wyrsch", "nadel", "Brief ohne Umschlag", "Salome Wyrsch", "Jahr 3",
        "Man wird sagen, ich hätte es gewusst. Ich habe es unterschrieben, das ist etwas anderes. Roth hört ihm noch immer zu, er isst nicht mehr. Ida lebt, sie hat mir eine Karte geschickt, darauf stand nur eine Zahl: 28. Ich weiss nicht, was sie zählt. Ich zähle auch. Wenn es wieder anfängt, wird es nicht lauter sein als damals. Nur näher."),
    // Gray area: addenda that should not be trusted
    N("t_selbst", "grauzone", "Zettel in deiner Handschrift", "Du, offenbar", "Ohne Datum",
        "Nimm den linken Weg. Iss nichts, was warm ist. Wenn dir jemand sagt, du seist schon einmal hier gewesen, dann frag, ob es gut ausging. Mir hat man gesagt: meistens. PS: Der rechte Weg war auch nicht schlecht, aber da habe ich den Handschuh verloren. Du trägst zwei Handschuhe."),
    N("t_null2", "grauzone", "Protokoll Prüfling 0, letzte Sitzung", "Abteilung Schlaf", "Ein Tag nach dem Ton",
        "Frage: Ist jemand da? Antwort: Du liest es gerade. Frage: Hätten wir es verhindern können? Antwort: Ihr habt. Achtundzwanzig Autos lang, einen halben Ton lang, zehn Minuten lang. Mehr Platz war nicht. Frage: Was ist der Ton? Antwort: Jemand, der wissen will, ob ihr noch da seid. Bitte. Einmal. Freundlich.")
]

const BY_ID = {}
for (const one of NOTES) BY_ID[one.id] = one
export const note = id => Object.prototype.hasOwnProperty.call(BY_ID, id) ? BY_ID[id] : null
export const notesOf = region => NOTES.filter(one => one.region === region)
