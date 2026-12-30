import QtQuick
import PaperHub 1.4
import "../rules/match.mjs" as Rules
import "../parts/diagrams.mjs" as Diagrams
import "../parts"

// Game rules in four sheets. The text follows rules/, the pictures come from the move generator.
Rectangle {
    id: page
    property int leaf: 0
    property bool pausable: false       // during the game "Pause" stays at the top right
    property string notice              // save error or loaded backup, otherwise empty
    signal turned(int step)
    signal closed()
    signal pauseRequested()

    readonly property var sheets: [figures, special, endings, handling]

    color: Theme.paper

    ActionButton { objectName: "rules.back"; x: 60; y: 48; width: 300; kind: "secondary"; text: "Zurück"; onClicked: page.closed() }
    Label { x: 408; y: 48; height: 116; role: "title"; text: I18n.tr("Spielregeln") }
    ActionButton { objectName: "rules.pause"; visible: page.pausable; x: 1260; y: 48; width: 300; kind: "secondary"; text: "Pause"; onClicked: page.pauseRequested() }
    Rectangle { x: 60; y: 188; width: 1500; height: 8; color: Theme.ink }

    Notice { objectName: "notice"; x: 60; y: 204; width: 1500; height: 88; text: page.notice }
    Loader { x: 60; y: page.notice !== "" ? 308 : 228; width: 1500; sourceComponent: page.sheets[page.leaf] }

    ActionButton { objectName: "rules.prev"; x: 60; y: 1984; width: 420; kind: "secondary"; text: "Vorige Seite"; enabled: page.leaf > 0; onClicked: page.turned(-1) }
    Label { objectName: "rules.count"; x: 480; y: 1984; width: 660; height: 116; horizontalAlignment: Text.AlignHCenter; role: "heading"; text: I18n.tr((page.leaf + 1) + " / " + page.sheets.length) }
    ActionButton { objectName: "rules.next"; x: 1140; y: 1984; width: 420; kind: "secondary"; text: "Nächste Seite"; enabled: page.leaf < page.sheets.length - 1; onClicked: page.turned(1) }

    component Words: Label {
        property string sourceText
        text: I18n.tr(sourceText)
        width: parent ? parent.width : 0
        wrapMode: Text.WordWrap
        lineHeight: 1.15
    }
    component Heading: Label {
        property string sourceText
        text: I18n.tr(sourceText)
        width: parent ? parent.width : 0
        role: "heading"
        wrapMode: Text.WordWrap
    }
    component Entry: Column {
        property string title
        property string text
        width: parent ? parent.width : 0
        spacing: 6
        Heading { sourceText: parent.title }
        Words { sourceText: parent.text }
    }

    Component {
        id: figures
        Column {
            width: 1500
            spacing: 24
            Heading { sourceText: "Die Figuren" }
            Words { sourceText: "Weiss beginnt. Ein Punkt zeigt, wohin die Figur ziehen darf, ein roter Ring, wo sie schlagen darf. Eigene Figuren versperren den Weg." }
            Grid {
                columns: 2
                columnSpacing: 48
                rowSpacing: 24
                Repeater {
                    model: [
                        { piece: 1, name: "Bauer", text: "Ein Feld vorwärts, aus der Grundstellung auch zwei. Schlägt nur schräg nach vorn." },
                        { piece: 2, name: "Springer", text: "Zwei Felder gerade, eines zur Seite. Er springt über andere Figuren." },
                        { piece: 3, name: "Läufer", text: "Schräg, beliebig weit." },
                        { piece: 4, name: "Turm", text: "Gerade, beliebig weit." },
                        { piece: 5, name: "Dame", text: "Gerade oder schräg, beliebig weit." },
                        { piece: 6, name: "König", text: "Ein Feld in jede Richtung." }]
                    Column {
                        id: entry
                        required property var modelData
                        width: 726
                        height: 476
                        spacing: 8
                        Diagram { objectName: "diagram." + entry.modelData.piece; anchors.horizontalCenter: parent.horizontalCenter; cells: Diagrams.figure(entry.modelData.piece) }
                        Heading { horizontalAlignment: Text.AlignHCenter; sourceText: entry.modelData.name }
                        Words { horizontalAlignment: Text.AlignHCenter; lineHeight: 1; sourceText: entry.modelData.text }
                    }
                }
            }
        }
    }

    Component {
        id: special
        Column {
            readonly property var castle: Diagrams.castling()
            width: 1500
            spacing: 48
            Column {
                width: parent.width
                spacing: 16
                Heading { sourceText: "Rochade" }
                Words { sourceText: "Ziehe den König zwei Felder auf einen Turm zu: Der Turm springt auf die andere Seite des Königs. Das geht nur, wenn beide noch nie gezogen haben, die Felder dazwischen frei sind und der König weder im Schach steht noch über ein angegriffenes Feld zieht." }
                Row {
                    anchors.horizontalCenter: parent.horizontalCenter
                    spacing: 32
                    Diagram { cells: castle.before; columns: 4; cell: 90 }
                    Label { anchors.verticalCenter: parent.verticalCenter; role: "heading"; text: I18n.tr("wird zu") }
                    Diagram { cells: castle.after; columns: 4; cell: 90 }
                }
            }
            Row {
                width: parent.width
                spacing: 48
                Diagram { cells: Diagrams.enPassant(); cell: 72 }
                Column {
                    width: parent.width - 5 * 72 - 8 - 48
                    spacing: 16
                    Heading { sourceText: "Schlagen im Vorbeigehen" }
                    Words { sourceText: "Zieht ein gegnerischer Bauer zwei Felder und landet neben deinem Bauern, darfst du ihn gleich im nächsten Zug schlagen, als wäre er nur ein Feld gezogen. Im Bild ist Schwarz eben so gezogen." }
                }
            }
            Column {
                width: parent.width
                spacing: 16
                Heading { sourceText: "Umwandlung" }
                Words { sourceText: "Erreicht ein Bauer die letzte Reihe, wird er sofort zu einer Dame, einem Turm, einem Läufer oder einem Springer. Du wählst." }
                Row {
                    anchors.horizontalCenter: parent.horizontalCenter
                    spacing: 24
                    Image { source: "../art/wp.svg"; sourceSize: Qt.size(130, 130); width: 130; height: 130 }
                    Label { anchors.verticalCenter: parent.verticalCenter; role: "heading"; text: I18n.tr("wird zu") }
                    Repeater {
                        model: ["wq", "wr", "wb", "wn"]
                        Image { required property string modelData; source: "../art/" + modelData + ".svg"; sourceSize: Qt.size(130, 130); width: 130; height: 130 }
                    }
                }
            }
        }
    }

    Component {
        id: endings
        Column {
            width: 1500
            spacing: 36
            Entry { title: "Schach"; text: "Wird dein König angegriffen, musst du das sofort abwehren: wegziehen, eine Figur dazwischenstellen oder die angreifende Figur schlagen. Ein Zug, nach dem dein König angegriffen wäre, ist nicht erlaubt." }
            Rectangle { width: parent.width; height: 2; color: Theme.ink }
            Words { sourceText: "Die Partie endet, sobald eines davon eintritt:" }
            Entry { title: Rules.REASONS.matt; text: "Der König steht im Schach und kein Zug rettet ihn. Wer matt ist, verliert." }
            Entry { title: Rules.REASONS.patt; text: "Wer am Zug ist, steht nicht im Schach, hat aber keinen erlaubten Zug. Unentschieden." }
            Entry { title: Rules.REASONS.wiederholung; text: "Steht dieselbe Stellung mit denselben Möglichkeiten zum " + Rules.REPEATS + ". Mal auf dem Brett, ist die Partie unentschieden." }
            Entry { title: Rules.REASONS.fuenfzig; text: "Ziehen beide je " + Rules.QUIET_PLIES / 2 + " Mal, ohne einen Bauern zu bewegen oder zu schlagen, ist die Partie unentschieden." }
            Entry { title: Rules.REASONS.material; text: "Ausser den beiden Königen steht höchstens noch ein Springer oder Läufer auf dem Brett, oder nur noch Läufer, alle auf derselben Feldfarbe: Unentschieden." }
            Entry { title: Rules.REASONS.aufgabe; text: "Mit «Aufgeben» endet die Partie, und der Gegner gewinnt." }
        }
    }

    Component {
        id: handling
        Column {
            width: 1500
            spacing: 40
            Entry { title: "Ziehen"; text: "Tippe deine Figur an und dann das Zielfeld. Oder ziehe mit Finger oder Stift von der Figur zum Zielfeld und lass dort los." }
            Entry { title: "Auswahl aufheben"; text: "Tippe die gewählte Figur nochmals an." }
            Entry { title: "Zurücknehmen"; text: "Nimmt deinen letzten Zug und die Antwort darauf zurück, solange die Partie läuft." }
            Entry { title: "Tipp"; text: "Umrahmt Start und Ziel eines guten Zugs dick und nennt beide Felder. Zurückgenommene Züge und Tipps zählen als Hilfen und stehen am Ende in der Abrechnung." }
            Entry { title: "Pause"; text: "Die Partie wird laufend gesichert. Mit «Fortsetzen» spielst du später weiter." }
            Entry { title: "Revanche"; text: "Gleicher Gegner, die Farben wechseln." }
        }
    }
}
