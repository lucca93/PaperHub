import QtQuick
import PaperHub 1.5
import PaperHub.Host 1.0
import "../rules/chronicle.mjs" as Chronicle
import "../rules/scenarios.mjs" as Scenarios
import "../rules/words.mjs" as Words
import "../parts/pages.mjs" as Pages
import "../parts/setup.mjs" as Setup
import "../parts/look.mjs" as Look
import "../parts"

// Chronicle: one book per page with its six chapters
SheetFrame {
    id: page
    property var shelf
    property string chapter             // the view begins here, empty = at the next goal
    signal chapterRequested(string id)

    readonly property var goal: Chronicle.nextGoal(shelf)
    property int at: 0                  // book, starting at 0
    readonly property var book: Chronicle.BOOKS[at]

    title: "Chronik"
    Component.onCompleted: at = Chronicle.chapterById(chapter || (goal ? goal.chapter : "krone")).book - 1

    function turn(to) {
        at = to
        turned()
        Input.hold(500)
    }
    // landscape, scope and opponents in one line
    function about(entry) {
        const rivals = entry.players.slice(1).map(player => I18n.tr(Setup.figureName(player.character)))
        const names = rivals.length < 2 ? rivals.join("") : rivals.slice(0, -1).join(", ") + I18n.tr(" und ") + rivals[rivals.length - 1]
        const scenario = Scenarios.scenarioById(entry.setup.scenario)
        return I18n.format("%1, %2 Runden, gegen %3", [
            I18n.tr(scenario.name), Pages.roundsOf(Object.assign({}, entry.setup, { chapter: entry.id })), names
        ])
    }

    Image { x: 210; width: 1080; height: 360; source: "../art/schmuck/buch-" + page.book.id + ".png"; sourceSize: Qt.size(1080, 360) }
    Script { objectName: "book"; y: 360; width: 1500; height: 74; horizontalAlignment: Text.AlignHCenter; size: 60; strength: 700; text: I18n.tr("Buch " + page.book.id + ": " + page.book.name) }
    Label { y: 434; width: 1500; height: 46; horizontalAlignment: Text.AlignHCenter; text: I18n.tr(page.book.text) }

    Column {
        y: 496
        spacing: 12
        Repeater {
            model: Chronicle.CHAPTERS.filter(entry => entry.book === page.book.id)
            Plate {
                id: row
                required property var modelData
                readonly property bool open: Chronicle.isOpen(page.shelf, modelData.id)
                readonly property bool next: page.goal !== null && page.goal.chapter === modelData.id
                readonly property var seals: Chronicle.sealsOf(page.shelf, modelData.id)
                readonly property var known: page.shelf.chronicle[modelData.id] || null
                objectName: "chapter." + modelData.id
                width: 1500; height: 194
                shut: !open
                down: hit.pressed
                color: shut ? "transparent" : next ? "#F7DF9C" : Look.PLATE
                border.width: shut ? 2 : next ? 6 : 4
                Face { x: 24; y: 16; size: 162; opacity: row.open ? 1 : 0.4; player: ({ character: row.modelData.teller }) }
                Script { x: 212; y: 18; width: 930; height: 62; size: 46; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 38; text: I18n.tr(row.modelData.number + ". " + row.modelData.name) }
                Label { x: 212; y: 80; width: 930; height: 46; font.pixelSize: 32; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; text: page.about(row.modelData) }
                Label {
                    objectName: "state"
                    x: 212; y: 128; width: 930; height: 46
                    font.pixelSize: 32
                    font.variableAxes: ({ wght: row.next ? 700 : 450, wdth: 95 })
                    text: I18n.tr(!row.open ? "Öffnet sich mit dem ersten Siegel aus Kapitel " + (row.modelData.number - 1) + "."
                        : row.next && row.known ? "Hier fehlt noch ein Siegel." : row.next ? "Hier geht es weiter." : row.known ? "Dein bestes Ergebnis: " + Words.pointsText(row.known.points) : "Bereit")
                }
                Seals { visible: row.open; anchors { right: parent.right; rightMargin: 34; verticalCenter: parent.verticalCenter } marks: row.seals; size: 92 }
                Sign { visible: !row.open; anchors { right: parent.right; rightMargin: 130; verticalCenter: parent.verticalCenter } name: "schloss"; size: 92 }
                MouseArea { id: hit; objectName: "tap"; anchors.fill: parent; enabled: row.open; onClicked: page.chapterRequested(row.modelData.id) }
            }
        }
    }

    MapButton { objectName: "book.back"; y: 1748; width: 420; height: 124; sign: "zurueck"; text: page.at > 0 ? "Buch " + page.at : "Voriges Buch"; enabled: page.at > 0; onClicked: page.turn(page.at - 1) }
    Row {
        anchors.horizontalCenter: parent.horizontalCenter
        y: 1748; height: 124
        spacing: 12
        Sign { anchors.verticalCenter: parent.verticalCenter; name: "siegel"; size: 72 }
        Script { objectName: "seals"; height: 124; size: 46; text: I18n.tr(Pages.sealCount(page.shelf) + " von " + Pages.SEALS + " Siegeln") }
    }
    MapButton { objectName: "book.next"; x: 1080; y: 1748; width: 420; height: 124; sign: "weiter"; text: page.at < 2 ? "Buch " + (page.at + 2) : "Nächstes Buch"; enabled: page.at < Chronicle.BOOKS.length - 1; onClicked: page.turn(page.at + 1) }
}
