// Lines for on the road: encounters, attempts, rest stop, hideouts, puzzles, return home. Text only, executed in tour.mjs.
// Lists: one of them is drawn and stays stored at the location, so that nothing changes on loading.

// Picture per region and location type. Whatever is missing takes the region's picture
export const REGION_SCENE = {
    rosthain: "strasse", kraehenwald: "wald", gleis7: "bahnhof", salz: "salz", eisenmund: "werkhalle", halmen: "wasser", dornwall: "fort", glasfelder: "glas", graupass: "gipfel", morgenrot: "labor", tiefenruh: "schlafsaal", nadel: "pylon", grauzone: "sturm"
}
export const KIND_SCENE = { rast: "lager", haendler: "haendler", versteck: "keller" }
export const PUZZLE_SCENE = { schalter: "labor", schloss: "tresor", rohre: "keller" }
export const CACHE_SCENE = { schrank: "haus", werkbank: "werkhalle", gepaeck: "zug", kiste: "lager", leiche: "verletzt", fahrzeug: "strasse", schutt: "haus", ausgabe: "tresor" }

// ---- Enemies on the way, depending on the family of the largest group
export const MEETINGS = {
    tier: [
        "Frische Spuren, dann alte, dann keine mehr. Was sie gemacht hat, steht vor dir und kaut.",
        "Es riecht nach nassem Fell und nach etwas, das zu lange lag. Noch hat dich niemand gewittert.",
        "Zwischen den Resten einer Mahlzeit bewegt sich etwas. Es ist noch nicht satt.",
        "Ein Knurren, das nicht dir gilt. Bis jetzt."
    ],
    mensch: [
        "Stimmen, Rauch, ein Lachen, das zu früh aufhört. Sie haben sich quer über den Weg gesetzt.",
        "Jemand hat eine Schnur mit Blechdosen gespannt. Du siehst sie rechtzeitig, und dahinter die Leute, die sie gespannt haben.",
        "Sie teilen Beute, und wie immer, wenn geteilt wird, ist die Laune schlecht.",
        "Eine Wache lehnt an der Wand und zählt laut, um nicht einzuschlafen. Sie ist bei vierhundert."
    ],
    maschine: [
        "Ein rotes Licht wandert über den Boden, hält an, wandert weiter. Seine Runde dauert neun Sekunden.",
        "Etwas surrt, im Takt und ohne Grund. Hier wird seit einundsechzig Jahren Dienst nach Vorschrift gemacht.",
        "«Bereich gesperrt», sagt eine Stimme zu niemandem. Dann dreht sich etwas, das keine Augen hat.",
        "Frisches Öl auf altem Staub. Es wird noch gewartet, nur weisst du nicht, von wem."
    ],
    asche: [
        "Sie stehen im Kreis und summen. Einer davon summt in deine Richtung.",
        "Weisse Handabdrücke an jeder Wand, die untersten sehr klein. Vorn brennt ein Becken, und es wird gebetet.",
        "Barfuss im Staub, mit geschlossenen Augen, und trotzdem stolpert niemand. Sie warten auf etwas. Vielleicht auf dich.",
        "Der Gesang klingt schön, bis du merkst, dass deine Lippen mitgehen."
    ]
}
export const ELITE_TEXT = "Einer davon trägt Narben wie andere Leute Orden. Die übrigen machen ihm Platz."
export const AMBUSHED = {
    tier: "Der Schatten neben dir hat zu viele Beine. Sie sind längst da, sie haben nur gewartet, bis der Weg hinter dir zu ist.",
    mensch: "Pfiff von links, Pfiff von rechts, dann keiner mehr. So klingt es, wenn alle an ihrem Platz sind ausser dir.",
    maschine: "Unter dem Staub klickt etwas, einmal, wie ein Gebiss. Ringsum gehen Lichter an.",
    asche: "Das Summen war schon die ganze Zeit da. Du hattest es für deinen eigenen Kopf gehalten."
}
export const HELD_TEXT = "Sie sind noch da, und sie haben dich nicht vergessen."
export const SNEAKED = [
    "Du gehst, wie man an schlafenden Kindern vorbeigeht. Hinter dir reden sie weiter, über dich hinweg, über gar nichts.",
    "Zwanzig Schritte auf den Aussenkanten der Stiefel. Dann erst atmest du wieder.",
    "Ein Umweg über Dächer, Schutt und eine sehr höfliche Leiter. Niemand schaut hoch. Es schaut nie jemand hoch."
]
export const CAUGHT = [
    "Ein Stein, kaum grösser als eine Erbse. Man glaubt nicht, wie weit man den hört.",
    "Dein Rucksack klappert genau im falschen Augenblick. Alle Köpfe drehen sich, als hingen sie an derselben Schnur.",
    "Du trittst auf das einzige trockene Blatt der ganzen Gegend."
]
export const LURKED = [
    "Du wartest, bis einer austreten geht. Er kommt nicht zurück, und die anderen merken es zu spät.",
    "Eine halbe Stunde in derselben Haltung. Dann stehen sie genau so, wie du sie brauchst, und einer weniger.",
    "Du kennst jetzt ihre Runde besser als sie selbst. Der Letzte in der Reihe fehlt schon."
]
export const LURK_FAILED = [
    "Du liegst gut, nur nicht als Einziger. Hinter dir räuspert sich jemand.",
    "Sie waren auch schon einmal jung und haben hinter derselben Mauer gelegen.",
    "Während du sie beobachtest, wirst du beobachtet. Es ist fast gemütlich, bis es das nicht mehr ist."
]
export const WON = [
    "Danach ist es sehr still. Du hörst deinen eigenen Atem und bist froh, dass es deiner ist.",
    "Der Staub legt sich als Erster. Du zählst deine Finger, dann das Übrige.",
    "Es ist vorbei. In einer Tasche tickt noch eine Uhr, und niemand fragt mehr nach der Zeit.",
    "Du setzt dich kurz hin. Niemand sagt, dass du aufstehen sollst."
]
export const WON_BOSS = "Du hast lange auf diesen Augenblick gewartet und stehst jetzt da wie nach einer Beerdigung: müde, hungrig und ein wenig feierlich."
export const HELD_OUT = "Sie ziehen ab. Nicht weil sie müssten, sondern weil es sich nicht mehr lohnt. Du hast gehalten."
export const FLED = "Du bist wieder an der letzten Gabelung. Sie haben den Weg behalten, du dein Leben."

// ---- Find sites and hideouts
export const SEARCHED = {
    quick: ["Ein Griff, ein Blick, weiter. Wer lange sucht, wird gefunden.", "Du nimmst, was obenauf liegt. Meistens liegt das Beste unten, aber dort liegt auch das Übrige.", "Zehn Sekunden, zwei Hände, keine Fragen."],
    deep: ["Du nimmst dir Zeit, Schublade um Schublade. Jemand hat hier einmal Ordnung gehalten, und heute dankst du ihm dafür.", "Unter dem doppelten Boden ist noch einer. Vertrauen war nie weit verbreitet.", "Als du fertig bist, sieht es ordentlicher aus als vorher. Alte Gewohnheit."],
    bad: "Immerhin: Was du schon in der Hand hattest, lässt du nicht mehr los."
}
export const HIDEOUTS = [
    "Hinter einer losen Platte ist es dunkler, als es sein dürfte. Jemand hat sich viel Mühe gegeben, damit das niemandem auffällt. Dir fällt es auf.",
    "Der Staub liegt überall gleich, nur an einer Stelle nicht. Darunter ist eine Klappe mit Riegel, von innen geschmiert.",
    "Drei Kreidestriche, ein Pfeil, ein ausradiertes Wort. Hier wollte jemand wiederkommen."
]
export const HIDEOUT_TEXT = {
    te: { good: "Zwei Stifte, eine Feder, ein Klicken wie ein leises Ja. Drinnen riecht es nach Öl und nach jemandem, der nie zurückkam.", bad: "Der Mechanismus klemmt, und jetzt klemmt er richtig. Mit Feingefühl kommst du hier nicht mehr weiter." },
    st: { good: "Es gibt nach, mit einem Geräusch, das man noch drei Strassen weiter für eine Lüge hält. Dahinter ist alles ganz geblieben.", bad: "Die Platte gewinnt. Sie nimmt etwas Haut als Andenken und bleibt, wo sie ist." }
}

// ---- Rest stop
export const CAMP_TEXT = {
    schlafen: "Du schläfst, zum ersten Mal seit Tagen ohne Schuhe. Nichts kommt, nichts klopft. Beim Aufwachen weisst du einen Augenblick lang nicht, welches Jahr es ist, und das ist angenehm.",
    kochen: "Der Eintopf schmeckt nach Blech und Lorbeer. Du isst ihn heiss, was selten ist, und bis zum letzten Löffel, was üblich ist.",
    flicken: "Nadel, Öl, Draht. Du redest dabei leise mit deinen Sachen, und sie nehmen es dir nicht übel.",
    umsehen: "Von hier oben sieht man, wer kommt und wer geht. Du zeichnest es auf, bevor das Licht weg ist, und suchst dir die Lücke dazwischen aus."
}

// ---- Puzzles
export const PUZZLE_TEXT = {
    schalter: ["Eine Schalttafel mit Lampen, jede unter einem milchigen Glas. Dahinter wartet ein Riegel darauf, dass überall Licht ist.", "Neben der Tür hängt ein Feld aus Knöpfen. Jemand hat darunter geschrieben: «Nicht einzeln denken.»"],
    schloss: ["Ein Zeichenschloss, wie sie der Lampenorden baut: vier Räder, keine Zahlen, viel Geduld.", "Vier Räder mit Zeichen, blank gerieben von Leuten, die es ebenfalls versucht haben."],
    rohre: ["Hinter der Klappe liegen Leitungen in alle Richtungen. Links drückt noch Wasser, rechts wartet der Verschluss darauf.", "Der Riegel wird mit Druck bewegt, nur ist unterwegs jemand mit einem Schlüssel vorbeigekommen und hat alles verdreht."]
}
export const PUZZLE_END = {
    good: "Etwas in der Wand atmet aus. Dann springt der Riegel zurück, ganz ohne Eile.",
    clean: "Etwas in der Wand atmet aus, und du könntest schwören, dass es anerkennend klang.",
    bad: "Ein Klacken, endgültig wie ein Punkt. Das Schloss hat beschlossen, dass du es nicht bist.",
    again: "Ein Schlag durch beide Hände, dann stellt sich alles von selbst neu ein. Es gibt dir noch eine Gelegenheit. Nett ist es nicht.",
    force: "Du erklärst dem Schloss mit einer Eisenstange, wie du heisst. Danach ist es keins mehr. Der Inhalt hat es überstanden.",
    forceBad: "Die Stange rutscht ab, das Schloss verzieht sich, und deine Hand ist dazwischen. Jetzt geht hier gar nichts mehr.",
    alarm: "Irgendwo beginnt eine Sirene, sehr müde, aber gewissenhaft. Schritte aus Metall kommen näher."
}

// ---- Destination
export const GOAL_DONE = "Du nimmst dir, was du tragen kannst, und schaust einmal zurück. Das ist die Regel: einmal."
export const MISSION_DONE = { kampf: "Es ist getan. Du suchst dir etwas, womit du es beweisen kannst, und findest es am Boden.", fund: "Du hast, wofür du gekommen bist. Es ist leichter, als du dachtest, oder du bist kräftiger geworden.", raetsel: "Die Tür ist offen, die Aufgabe erledigt. Der Rest ist Weg." }
// Rescue: what you still do after the fight. rep: standing with the faction that sent you, otherwise fx as in events
export const RESCUE = [
    { id: "begleiten", text: "Bis nach Hause begleiten", rep: 3, done: "Ihr geht langsam, und niemand redet, bis das erste Licht zu sehen ist. Danach reden alle zugleich. Zu Hause wird man davon erzählen." },
    { id: "ausfragen", text: "Fragen, was hier geschehen ist", fx: { xp: 1.2 }, done: "Du hörst zu, bis alles gesagt ist, und manches davon zweimal. Wer hier überlebt hat, weiss Dinge, die auf keiner Karte stehen." },
    { id: "zeigen", text: "Dir ihr Versteck zeigen lassen", fx: { money: 0.8, mats: 0.8 }, done: "Hinter einem losen Brett liegt, was sie in Sicherheit gebracht hatten. «Nimm», sagen sie. «Tragen können wir es nicht, und schuldig bleiben wollen wir es nicht.»" }
]
export const ZONE_PRIZE = "Zwischen zwei Steinen liegt ein Splitter, in dem sich ein anderer Himmel spiegelt. Du steckst ihn ein, ohne hinzusehen."
export const HUNT_TEXT = "Hier endet die Spur. Die Knochen sind sauber, die Bäume bis auf Kopfhöhe blank gerieben. Es hat dich kommen lassen."

// ---- On the way
export const STEP_TEXT = {
    hungry: "Keine Eintopfdose mehr. Du gehst mit leerem Magen, und jeder Hügel wird höher.",
    mine: "Ein Klicken unter dem Absatz. Du springst, bevor du denkst, und das ist gut so. Der Rest erwischt dich trotzdem.",
    dodged: "Eine frische Stelle im Boden, etwas zu glatt. Du machst einen Bogen darum und zählst danach die eigenen Beine."
}

// ---- Return home
export const HOME_TEXT = {
    sieg: ["Am Tor von Posten 9 brennt Licht. Jemand hat es angelassen, und niemand gibt es zu.", "Du stellst den Rucksack ab und merkst erst jetzt, wie schwer er war.", "Zuhause ist, wo der Kaffee schlecht ist und die Tür von innen abschliesst."],
    zurueck: ["Umkehren ist auch ein Weg, und meistens der längere. Du bist zurück.", "Man fragt dich nicht, warum so früh. Man stellt dir einen Teller hin.", "Du hast gesehen, was dort ist. Beim nächsten Mal weisst du es."],
    niederlage: ["Jemand hat dich gefunden, am Strassenrand, mit dem Gesicht im Staub. Du erwachst auf der Pritsche von Posten 9. Was im Rucksack war, trägt jetzt jemand anderes.", "Du erinnerst dich an den Himmel und an Stiefel. Dann an die Decke von Posten 9. Dazwischen fehlt etwas, vor allem dein Gepäck."],
    leicht: "Jemand hat dich gefunden, am Strassenrand, mit dem Gesicht im Staub. Du erwachst auf der Pritsche von Posten 9. Ein Teil deiner Sachen lag noch neben dir.",
    tod: "Es kommt niemand vorbei. Der Wind blättert in deinem Rucksack, findet nichts und geht weiter."
}
export const HOME_WEAK = "Am Tor geben die Knie nach. Man flickt dich zusammen, so gut es ohne Fragen geht."

// ---- Danger relative to your own level: [up to this difference, word, sentence]
export const RISK_WORDS = [
    [-5, "harmlos", "Hier lernst du kaum noch etwas. Dafür lernt hier jemand dich kennen."],
    [-2, "ruhig", "Damit wirst du fertig, solange du nicht träumst."],
    [1, "angemessen", "Ein Kampf auf Augenhöhe. Geh ausgeruht und mit vollem Gürtel."],
    [3, "gefährlich", "Sie sind stärker als du. Deckung ist hier keine Höflichkeit."],
    [6, "sehr gefährlich", "Wer so losgeht, hat entweder einen Plan oder keinen mehr."],
    [999, "tödlich", "Das ist kein Mut. Komm wieder, wenn du mehr bist."]
]

// What earlier decisions permanently change on all or certain routes. Display only, the math is in wegkarte.mjs and tourkern.mjs
export const LASTING = [
    { flag: "hund", at: [1, 2], text: "Der Hund läuft mit. Er wittert Verstecke, bevor du sie siehst." },
    { flag: "mast", at: [1], text: "Der Mast sendet für Posten 9: Du siehst weiter und wirst seltener überrascht." },
    { flag: "mast", at: [2], text: "Der Lampenorden funkt den Wetterbericht: Sonderexpeditionen bleiben einen Tag länger offen." },
    { flag: "mast", at: [3], text: "Die Wacht hört mit: Im ersten Kampf jeder Expedition fehlt ein Gegner." },
    { flag: "summen", at: [1], fam: "asche", text: "Du kennst ihre Melodie. Aschekinder lauern dir nicht auf." },
    { flag: "summen", at: [-1], fam: "asche", text: "Du hast ihr Muster verwischt. Aschekinder lauern dir häufiger auf." },
    { flag: "schicht", at: [1], region: "eisenmund", text: "Du bist hier angestellt. Kehrdrohnen fegen um dich herum." }
]
// Requirement of an answer that depends on an earlier decision
export const NEED_FLAG = { summen: "Dafür müsstest du ihre Melodie kennen." }
