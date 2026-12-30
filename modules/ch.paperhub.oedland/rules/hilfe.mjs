// "How WASTELAND works": short chapters. Every number comes from the balance, so that the help never says anything different from the game.
//   chapters() → [{ id, name, art, rows: [{ sign, name, text }] }]      art: region picture
import { comma, plural } from "./kern.mjs"
import { ATTR, DIFFICULTY } from "./balance/grund.mjs"
import { COST, HIT, HURT } from "./balance/kampf.mjs"
import { BELT_SLOTS, LOAD, RAD_STEPS, SAVED_SETS } from "./balance/held.mjs"
import { BROKEN } from "./balance/gegenstand.mjs"
import { FUSE_N, REST_COST } from "./balance/basis.mjs"
import { CAMP, FOOD, PUZZLE, SPECIAL } from "./balance/tour.mjs"

const share = part => comma(Math.round(part * 1000) / 10) + "\u00a0%"
const pct = n => comma(n) + "\u00a0%"
const COUNT = ["null", "ein", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn"]
const word = n => COUNT[n] || String(n)
const EACH = ["", "jede", "jede zweite", "jede dritte", "jede vierte", "jede fünfte"]
const level = id => DIFFICULTY.filter(one => one.id === id)[0]

export const chapters = () => [
    {
        id: "anfang", name: "Der Kreislauf", art: "rosthain", rows: [
            { sign: "basis", name: "Posten 9", text: "Hier ruhst du aus, flickst, baust um und handelst. Alles, was im Lager liegt, ist sicher." },
            { sign: "karte", name: "Aufbrechen", text: "Wähle auf der Karte ein Gebiet. Steht deine Stufe unter der des Gebiets, wird es hart." },
            { sign: "rucksack", name: "Beute", text: "Fundstücke gehören dir erst zu Hause. Ausserhalb eines Kampfs kannst du jederzeit umkehren und behältst alles, nur die Lieferung der Basis fällt kleiner aus." },
            { sign: "leben", name: "Niederlage", text: "Auf «Leicht» geht etwa " + share(level("leicht").lose) + " der Beute verloren, sonst alles, was du unterwegs gefunden hast. Was du am Körper trägst, bleibt. Auf «Unerbittlich» endet das Leben." },
            { sign: "erfahrung", name: "Stufen", text: "Jede Stufe bringt einen Talentpunkt, " + EACH[ATTR.everyLevels] + " dazu einen Attributpunkt. Beides vergibst du im Charakterbogen." },
            { sign: "speichern", name: "Speichern", text: "Das Dienstbuch schreibt sich nach jedem Schritt selbst. Eigene Stände legst du unter «Spielstände» ab." }
        ]
    },
    {
        id: "kampf", name: "Kampf", art: "gleis7", rows: [
            { sign: "ap", name: "Aktionspunkte", text: "Alles kostet AP: ein Feld gehen " + COST.step + ", durch Schlamm oder Busch " + COST.rough + ", ducken " + COST.duck + ", Waffe wechseln " + COST.swap + ". Was ein Angriff kostet, steht auf der Taste." },
            { sign: "tat-bewegen", name: "Gehen", text: "Tippe auf ein Feld mit Punkt oder Schild. Ist der Punkt gefüllt, reicht es danach noch für einen Angriff." },
            { sign: "tat-angriff", name: "Angreifen", text: "Tippe auf einen Gegner. Du siehst Trefferchance, Schaden und AP, bevor du bestätigst. Ein Strich statt der Chance heisst: nicht zu treffen. Der Tipp nennt den Grund." },
            { sign: "absicht-schuss", name: "Absichten", text: "Das runde Zeichen über einem Gegner zeigt, was er als Nächstes tut. Richte deinen Zug danach." },
            { sign: "tat-nachladen", name: "Magazin", text: "Leere Waffen musst du nachladen. Die Munition kommt aus deinem Vorrat. «Schaden je Aktionspunkt» rechnet Trefferchance und Nachladen schon ein." },
            { sign: "schild", name: "Geleit", text: "Schützt du etwas, will jeder zweite Gegner dorthin statt zu dir. Stell dich neben ihn, und er lässt davon ab. Ist alles geplündert, musst du es neu versuchen." },
            { sign: "tat-flucht", name: "Fliehen", text: "Vom unteren Rand aus kannst du für " + COST.flee + " AP fliehen, nur nicht vor Endgegnern. Die Übrigen warten weiter an diesem Ort." }
        ]
    },
    {
        id: "treffen", name: "Deckung", art: "dornwall", rows: [
            { sign: "schild", name: "Halbe und volle Deckung", text: "Ein kleiner Schild nimmt Angreifern " + pct(HIT.half) + " Trefferchance, ein grosser " + pct(HIT.full) + ". Deckung zählt nur gegen Angriffe von der anderen Seite." },
            { sign: "tat-deckung", name: "Ducken", text: "Geduckt wirkt Deckung " + comma(HIT.duck) + "-mal so stark. Ohne Deckung hilft es immer noch " + pct(HIT.duckOpen) + "." },
            { sign: "ziel", name: "Entfernung", text: "Jede Waffe hat eine beste Entfernung. Jedes Feld darüber kostet " + pct(HIT.perField) + " Trefferchance." },
            { sign: "zustand-verborgen", name: "Verborgen", text: "Wer aus dem Verborgenen angreift, trifft um " + pct(HIT.hidden) + " besser, öfter kritisch und mit " + pct(Math.round((HURT.hidden - 1) * 100)) + " mehr Schaden." },
            { sign: "zustand-brand", name: "Zustände", text: "Feuer, Gift und Blutung schaden jede Runde weiter und klingen ab. Frost, Schock und Fesseln nehmen Bewegung." },
            { sign: "info", name: "Schwächen", text: "Tiere fürchten Feuer, Maschinen Energie. Das Merkblatt neben der Meldung nennt alles, was über einen Gegner bekannt ist." }
        ]
    },
    {
        id: "ausruestung", name: "Ausrüstung", art: "halmen", rows: [
            { sign: "ausruestung", name: "Elf Plätze", text: "Drei Waffen, sechs Kleidungsstücke, zweimal Zubehör. ▲ und ▼ zeigen, ob ein Stück dich stärker oder schwächer macht." },
            { sign: "stufe", name: "Seltenheit", text: "Von «Gewöhnlich» bis «Einzigartig». Je seltener, desto mehr Zusätze. Einzigartige Stücke folgen einer Regel, die kein Zusatz geben kann." },
            { sign: "gewicht", name: "Last", text: "Ab " + share(LOAD.heavy) + " deiner Traglast wirst du schwerfällig. Mit zu viel Gepäck geht es unterwegs nicht weiter." },
            { sign: "haltbar", name: "Haltbarkeit", text: "Ist sie aufgebraucht, macht eine Waffe nur noch " + share(BROKEN.weapon) + " Schaden, Kleidung schützt noch zu " + share(BROKEN.armor) + ". In der Schmiede wird beides wieder heil." },
            { sign: "tat-mittel", name: "Gürtel", text: "Im Kampf greifst du nur auf die " + word(BELT_SLOTS) + " Fächer am Gürtel zu. Fülle sie vor dem Aufbruch." },
            { sign: "tausch", name: "Ausrüstungssätze", text: "Du kannst " + word(SAVED_SETS) + " Sätze speichern und mit einem Tippen anlegen. Stücke derselben Machart geben zusammen einen Bonus." }
        ]
    },
    {
        id: "werkstatt", name: "Werkstatt", art: "eisenmund", rows: [
            { sign: "werkstatt", name: "Module", text: "Bis zu acht Plätze je Waffe: Lauf, Schaft, Griff, Magazin, Optik, Gehäuse, Energie und Spezial. Jedes Modul ist an der Waffe zu sehen." },
            { sign: "sortieren", name: "Vorher und nachher", text: "Wähle ein Modul, und du siehst jeden Wert davor und danach. Erst «Einbauen» ändert etwas." },
            { sign: "minus", name: "Nachteile", text: "Fast jedes Modul kostet etwas, meist Gewicht, Präzision oder Haltbarkeit. Die Güte I bis V stärkt nur die Vorteile." },
            { sign: "plus", name: "Verbinden", text: "Aus " + word(FUSE_N) + " gleichen Modulen derselben Güte wird eines der nächsten." },
            { sign: "buch", name: "Vorlagen", text: "Je Waffe merkt sich die Werkbank " + word(SAVED_SETS) + " Bestückungen." }
        ]
    },
    {
        id: "unterwegs", name: "Unterwegs", art: "kraehenwald", rows: [
            { sign: "ort-unbekannt", name: "Der Weg", text: "Von Ort zu Ort wählst du den nächsten Schritt. Mehr Spürsinn zeigt weiter voraus und findet Verstecke." },
            { sign: "tat-mittel", name: "Eintopf", text: "Jede Etappe kostet " + plural(FOOD.perStep, "Dose", "Dosen") + ". Ohne Eintopf verlierst du je Etappe " + share(FOOD.hungry) + " deiner Lebenspunkte." },
            { sign: "ort-rast", name: "Rast", text: "An einem Rastplatz wählst du eines: schlafen (" + share(CAMP.sleep) + " Leben), kochen (" + share(CAMP.cook.heal) + " Leben für " + plural(CAMP.cook.food, "Dose", "Dosen") + "), flicken oder auskundschaften." },
            { sign: "strahlung", name: "Strahlung", text: "Ab " + RAD_STEPS.map(one => one.at).slice(0, -1).join(", ") + " und " + RAD_STEPS[RAD_STEPS.length - 1].at + " wird sie spürbar und senkt deine Lebenspunkte. Jodtropfen, Rast und die Wasseraufbereitung helfen." },
            { sign: "ort-ereignis", name: "Entscheidungen", text: "Unter jeder Antwort stehen Chance und mögliche Folgen. Manche wirken lange nach, auch auf das ganze Gebiet." },
            { sign: "ort-ziel", name: "Sonderexpeditionen", text: "Alle " + word(SPECIAL.every) + " Tage gibt es ein Angebot mit eigenen Regeln und sicherer Belohnung. Es gilt nur kurz." }
        ]
    },
    {
        id: "raetsel", name: "Rätsel", art: "morgenrot", rows: [
            { sign: "lampe", name: "Lampenfeld", text: "Alle Lampen müssen brennen. Eine Lampe schaltet auch ihre direkten Nachbarn um. Die Reihenfolge ist egal, zweimal dieselbe hebt sich auf." },
            { sign: "schloss", name: "Zeichenschloss", text: "Du hast " + PUZZLE.tries + " Versuche für " + word(PUZZLE.length) + " Zeichen. Nach jedem erfährst du, wie viele am richtigen Platz sitzen und wie viele nur am falschen." },
            { sign: "drehen", name: "Leitungen", text: "Drehe die Rohre, bis das Wasser von links nach rechts fliesst. Rostige Stücke sitzen fest." },
            { sign: "haken", name: "Sauber gelöst", text: "Mit höchstens " + plural(PUZZLE.spare, "Zug", "Zügen") + " mehr als nötig gibt es " + share(PUZZLE.clean) + " zusätzliche Erfahrung." },
            { sign: "attr-st", name: "Aufbrechen", text: "Mit Stärke geht es auch. Misslingt es, verletzt du dich, und das Schloss ist verloren. Nur am Ziel eines Auftrags beginnt es von vorn." }
        ]
    },
    {
        id: "basis", name: "Basis und Handel", art: "graupass", rows: [
            { sign: "basis", name: "Ausbauen", text: "Neun Räume mit je fünf Ausbauten. Jeder zeigt vorher, was er ändert. Die höheren brauchen Strom aus dem Generator." },
            { sign: "leben", name: "Ausruhen", text: "Kostet " + plural(REST_COST, "Eintopfdose", "Eintopfdosen") + ". Eine bessere Krankenstation heilt mehr, auch gleich bei der Heimkehr." },
            { sign: "marken", name: "Händler", text: "Jede Kasse ist begrenzt und füllt sich erst mit den Tagen. Verkauftes kannst du zurückholen, bis die Ware wechselt." },
            { sign: "fahne", name: "Ansehen", text: "Vier Gruppen beobachten dich. Wer dich schätzt, verkauft dir Besseres und gibt dir eigene Aufträge." },
            { sign: "papierkorb", name: "Zerlegen", text: "Was du nicht brauchst, wird zu Rohstoffen. Lieblinge sind davor geschützt." },
            { sign: "journal", name: "Aufträge", text: "Sieben Arten, immer wieder neue. Ohne Etappen vergeht kein Tag, und ohne Tage kommt nichts Neues." }
        ]
    }
]
