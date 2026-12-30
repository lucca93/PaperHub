import {directions,sizes,lengths,maxRounds} from "../rules/game.mjs"
export const title="Turning Stones", subtitle="Strategisches Duell"
export const pages={home:title,setup:"Neue Partie",options:"Einstellungen",variants:"Spielbrett",
    series:"Turnier",rules:"Spielregeln",stats:"Statistik",history:"Spielverlauf",review:"Rückblick",
    ready:"Übergabe",result:"Ergebnis",profiles:"Profil auswählen",play:""}
export const back="Zurück", exit="Zur Spielebibliothek", pause="Pause", go="Partie beginnen", resume="Fortsetzen",
    again="Revanche", another="Nächste Partie", accept="Übernehmen", cancel="Abbrechen", undo="Zurücknehmen",
    change="Ändern", ready="Ich bin bereit", previous="Vorige Seite", next="Nächste Seite", agree="Zustimmen",
    previousMove="Voriger Zug", nextMove="Nächster Zug",
    keep="Behalten", startOver="Neue Partie", player="Person ", rename="Name für Person ", random="Zufällig",
    colors="Farben tauschen", first="Wer beginnt?", here="Unten", there="Oben", playAgain="Partie ansehen",
    rounds="Anzahl Partien", clock="Zeit pro Partie", tournament="Turnierstand", active="Am Zug",
    stones="Steine", free="frei", turn="Zug", round="Partie", points="Punkte", won="gewinnt",
    tied="Unentschieden", score="Schlussstand", overall="Gesamtergebnis",
    settingsHint="Anzeigehilfen wirken sofort. Zurücknehmen, Zugbestätigung und Übergabe gelten ab «Neue Partie».",
    waiting="Tippe auf ein freies Feld.", pass="setzt aus", placed="gewendet", finished="Beide Seiten haben keinen gültigen Zug mehr.",
    filled="Alle spielbaren Felder sind belegt.", expired="Die gemeinsame Spielzeit ist abgelaufen.",
    timeHint="Die Restzeit gilt für beide zusammen. Sie wird bei Eingaben neu angezeigt. Bei Zeitablauf zählt der aktuelle Stand.",
    scoring="Sieg 1 Punkt, Remis ½ Punkt. Nach jeder Partie beginnt die andere Person.",
    customHint="Ihr spielt alle gewählten Partien. Die meisten Punkte entscheiden das Turnier.",
    bestHint="Wer mehr als die Hälfte aller möglichen Punkte hat, gewinnt vorzeitig. Sonst zählt am Ende der Punktestand.",
    singleHint="Eine Partie. Wer am Schluss mehr eigene Steine hat, gewinnt.",
    size="Brettgrösse", formation="Startformation", blocks="Hindernisse", designs="Design", pair="Direkter Vergleich",
    wallInfo="Die Kreuze sperren Felder, unterbrechen Linien und zählen für keine Seite.",
    normalInfo="Alle Felder sind spielbar. Auch diagonale Linien zählen.",
    empty="Hier erscheinen deine abgeschlossenen Partien.", invalidReplay="Diese Partie lässt sich nicht wiedergeben.",
    profileInfo="Der Name bestimmt das lokale Profil. Unter «Ändern» kannst du die Person wechseln.",
    profileChoice="Wählst du den Namen der anderen Person, tauscht ihr die Plätze.", newName="Namen eingeben",
    statsTitle="Bilanz pro Person", views="Spielhilfen und Ansicht", lastMoves="Letzte Partien", from="von", minutes="Min.",
    consent="Stimmst du zu?", undoText="Der letzte Zug und alle dadurch gewendeten Steine werden zurückgenommen. Die verbrauchte Zeit bleibt abgezogen.",
    same="Wähle zwei unterschiedliche Namen.", seriesEnd="Turnier beendet", wins="Siege", draws="Remis",
    behind="Eine Partie ist noch offen.", replace="Gespeicherte Partie ersetzen?", replaceText="Die bisherige Partie und ihr Turnierstand gehen verloren.",
    broken="Spielstand nicht lesbar", newer="Spielstand stammt von einer neueren Version",
    protect="Der Stand bleibt erhalten, bis du «Neue Partie» wählst.",
    badBook="Profile nicht lesbar", newBook="Profile stammen von einer neueren Version",
    noWrite="Deine Profile und die Statistik bleiben unverändert. Dieses Gerät kann sie mit dieser Version nicht öffnen.",
    saveError="Der Spielstand konnte nicht gesichert werden. Die Partie läuft weiter.",
    recovered="Der letzte Stand war beschädigt. Der vorherige wurde geladen.",
    bookError="Profile und Einstellungen konnten nicht gesichert werden.",
    failed="Der letzte Stand liess sich nicht sichern", force="Trotzdem verlassen", loss="Beim Verlassen geht der letzte Stand verloren.",
    noUndo="Kein Zug zum Zurücknehmen.", tapAgain="Vorschau", startBoard="Startposition", endBoard="Endstand"
export const errors={wall:"Dieses Feld ist gesperrt.",occupied:"Hier liegt bereits ein Stein.",open:"Du schliesst keinen Stein ein.",outside:"Wähle ein Feld.",over:"Die Partie ist beendet."}
export const toggles=["Ein","Aus"], layouts=["Diagonal","Reihen","Spalten"], themes=["Klassisch","Japanisch","Marmor","Nordisch","Mittelalterlich"]
export const sides=[["Schwarz","Weiss"],["Tiefschwarz","Elfenbein"],["Dunkel","Beige"],["Kupferrot","Eisblau"],["Burg","Kreuz"]]
export const formations=["Gleiche Farben liegen sich in der Mitte diagonal gegenüber.","Jede Seite besetzt eine waagrechte Zweierreihe in der Mitte.","Jede Seite besetzt eine senkrechte Zweierreihe in der Mitte."]
export const aids=[
    ["hints","Gültige Felder markieren","Ein Punkt zeigt dir, wo du setzen kannst."],
    ["counts","Anzahl angeben","Eine Zahl zeigt auf jedem gültigen Feld, wie viele Steine sich wenden."],
    ["last","Letzten Zug einrahmen","Ein Rahmen markiert den zuletzt gesetzten Stein."],
    ["changed","Gewendete Steine markieren","Ein kleiner Punkt kennzeichnet jeden gewendeten Stein."],
    ["undo","Zurücknehmen erlauben","Während der Partie müssen beide Personen zustimmen."],
    ["confirm","Zug bestätigen","Prüfe die Vorschau und tippe auf «Übernehmen»."],
    ["rotate","Obere Anzeige drehen","Die Person gegenüber liest ihre Anzeige um 180 Grad gedreht."],
    ["handoff","Tablet übergeben","Beim Wechsel wartet das Brett auf «Ich bin bereit»."]
]
export const metrics=["Partien","Siege","Niederlagen","Remis","Siegquote","Höchste Steinzahl","Grösster Siegabstand","Längste Siegesserie","Steine im Schnitt"]
export const formats=["Einzelpartie"].concat(lengths.slice(1).map(n=>"Best of "+n))
export const custom="Feste Anzahl", off="Ohne Zeitlimit", tips=[
    ["Einschliessen","Setze einen Stein so, dass zwischen ihm und einem eigenen Stein eine lückenlose Reihe fremder Steine liegt. Die Linie darf waagrecht, senkrecht oder diagonal verlaufen."],
    ["Wenden","Alle eingeschlossenen Steine wechseln gleichzeitig die Seite. Jede der "+directions.length+" Richtungen zählt. Neu gewendete Steine lösen keine weitere Kette aus."],
    ["Aussetzen und gewinnen","Wer nicht setzen kann, setzt automatisch aus. Kann niemand mehr ziehen, gewinnt die Seite mit mehr Steinen. Bei Gleichstand endet die Partie unentschieden."],
    ["Varianten und Zeit","Die Brettkante misst "+sizes.join(", ").replace(", 12"," oder 12")+" Felder. Kreuze unterbrechen Linien. Die Startformation ändert nur die Mitte. Mit Zeitlimit zählt bei Ablauf der Steinstand."],
    ["Turnier","Bei Best of entscheidet die absolute Punktmehrheit vorzeitig. Bei freier Länge spielt ihr bis zu "+maxRounds+" vereinbarte Partien. Für einen Sieg gibt es einen Punkt, für ein Remis je einen halben."]
]
export function length(o) { return o.custom ? custom+" · "+o.rounds : o.rounds===1 ? formats[0] : "Best of "+o.rounds }
export function dimensions(n) { return n+" × "+n }
export function cell(n,i) { return String.fromCharCode(65+i%n)+(1+Math.floor(i/n)) }
export function time(ms) { const s=Math.ceil(ms/1000);return Math.floor(s/60)+":"+String(s%60).padStart(2,"0") }
export function number(n, language) { return language==="en" ? String(n) : String(n).replace(".",",") }
export function scored(n, language) { return number(n,language)+" "+(n===1?"Punkt":points) }
export function held(n) { return n+" "+(n===1?"Stein":stones) }
export function roundLabel(s) { return round+" "+(s.results.length+1)+" / "+s.o.rounds }
export function summary(s) {
    return roundLabel(s)+", "+(s.over ? score+" "+s.count.join(" : ") : turn+" "+(s.moves.length+1)+", "+s.o.names[s.turn]+" am Zug")
}
export function select(i) { return player+(i+1) }
export function limit(n) { return n ? n+" "+minutes : off }
