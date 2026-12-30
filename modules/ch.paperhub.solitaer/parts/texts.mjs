import {SIZE, SUITS, COLUMNS} from "../rules/game.mjs"
export const title = "Solitaire"
export const rules = "Spielregeln"

export const ranks = ["A","2","3","4","5","6","7","8","9","10","B","D","K"]
export const englishRanks = ["A","2","3","4","5","6","7","8","9","10","J","Q","K"]
export const stock = "Vorrat", waste = "Ablage", families = "Familien"
export const newGame = "Neue Partie", again = "Nochmals spielen", undo = "Zurücknehmen", carryOn = "Fortsetzen"
export const library = "Zur Spielebibliothek", keepGame = "Weiterspielen"
export const giveUp = "Aufgeben", resign = "Partie aufgeben?"
export const resignInfo = "Damit endet deine Partie. Die abgelegten Karten zählen für dein Ergebnis."
export const won = "Alle Familien komplett", ended = "Partie beendet"
export const intro = "Klondike · Einzelzug"
export const choose = "Tippe auf eine Spalte, die Ablage oder den Vorrat."
export const target = "Quelle gewählt. Tippe auf die Zielspalte oder eine Familie."
export const drawn = "Karte gezogen.", recycled = "Vorrat wieder bereit.", moved = "Karten verschoben.", undone = "Zug zurückgenommen."
export const errors = {choose: choose, emptyStock: "Vorrat und Ablage sind leer.", empty: "Hier liegt keine offene Karte.",
    family: "Hier passt die nächste Karte derselben Familie, beginnend beim Ass.",
    alternate: "Das Ziel braucht die andere Farbe und einen Rang mehr.", king: "Eine leere Spalte beginnt mit einem König."}
export const failed = "Der Spielstand konnte nicht gesichert werden. Die Partie läuft weiter."
export const backup = "Der letzte Stand war beschädigt. Der vorherige wurde geladen."
export const newer = "Spielstand stammt von einer neueren Version", broken = "Spielstand nicht lesbar"
export const replace = "Mit «Neue Partie» ersetzt du diesen Stand."
export const replaceOpen = "Angefangene Partie ersetzen?", replaceOpenText = "Die angefangene Partie geht verloren."
export const summary = (n, moves) => n + " von " + SIZE + " abgelegt · " + moves + (moves === 1 ? " Zug" : " Züge")
export const guide = [
    ["Ziel", "Baue die " + SUITS + " Familien getrennt nach Zeichen auf. Beginne mit dem Ass und ende mit dem König."],
    ["Spalten", "Lege in den " + COLUMNS + " Spalten absteigend und mit wechselnder Farbe. Herz und Karo sind rot, Pik und Kreuz schwarz. In eine leere Spalte passt ein König."],
    ["Ziehen", "Tippe auf die Herkunftsspalte und dann auf das Ziel. Die passende offene Folge zieht mit. Auf einen Familienstapel wandert nur die letzte Karte."],
    ["Vorrat", "Decke mit einem Tipp eine Karte auf. Ist der Vorrat leer, drehe die Ablage durch erneutes Tippen wieder um. Du kannst den letzten Zug zurücknehmen."]
]
export const leaveFailed = 'Der letzte Stand liess sich nicht sichern', back = 'Zurück', leaveAnyway = 'Trotzdem verlassen'
export const loss = 'Beim Verlassen geht die letzte Änderung verloren.'
export const settings = "Einstellungen", cards = "Kartendesign", table = "Kartentisch"
export const decks = ["Alpengold", "Windrose", "Blütenkranz"]
export const tables = ["Bergsee", "Küste", "Garten"]
export const optionError = "Die Auswahl konnte nicht gesichert werden."
export const optionFuture = "Eine neuere Version hat die Einstellungen gespeichert. Deine Auswahl gilt für diese Sitzung."
