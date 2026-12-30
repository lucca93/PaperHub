import QtQuick
import PaperHub 1.4
import PaperHub.Host 1.0
import "../rules/chronicle.mjs" as Chronicle
import "../rules/save.mjs" as Save
import "../rules/words.mjs" as Words
import "../parts/pages.mjs" as Pages
import "../parts/look.mjs" as Look
import "../parts"

// End of the game: first the result, then what is new, the finished map and the scoring.
// After a chapter the character and the goals are in the foreground, the scoring is on its own sheet.
// The bottom stays free: "End turn" and "Building" were just there (GameScreen.qml from y 2020), a second tap hits nothing here.
Paper {
    id: page
    property var cleaner: null
    property var match
    property var record
    property var shelf
    property string notice
    property bool mapOpen: false
    property bool accountOpen: false
    signal rematch()
    signal newRequested()
    signal dayRequested(string day)
    signal chapterRequested(string id)
    signal chronicleRequested()
    signal tableRequested()
    signal leaveRequested()

    readonly property var winners: record.winners.map(seat => record.players[seat])
    readonly property var coats: match.players.map(player => player.coat)
    readonly property var late: Pages.lateOf(match)
    readonly property bool told: record.chapter !== null
    // Chapters and Maps of the Day begin exactly the same again: "Play again". Free games change who begins: "Rematch".
    readonly property string again: told || record.day ? "Nochmals spielen" : "Revanche"

    component Winner: Script {
        objectName: "winner"
        size: 92
        strength: 750
        wrapMode: Text.WordWrap         // two wide names stand one below the other
        lineHeight: 0.8
        fontSizeMode: Text.Fit
        minimumPixelSize: 40
        text: I18n.tr(Pages.outcomeText(page.record))
    }
    component Summary: Label {
        objectName: "summary"
        font.pixelSize: 38
        fontSizeMode: Text.HorizontalFit
        minimumPixelSize: 28
        text: I18n.tr((Pages.edgeText(page.record) || Words.pointsText(page.winners[0].points) + " nach " + page.record.rounds + " Runden") + (page.record.advised ? ", mit Rat gespielt" : ""))
    }
    component SmallMap: Plate {
        objectName: "map.small"
        width: 650; height: 584
        down: hit.pressed
        MapSheet { x: 14; y: 14; width: 622; height: parent.height - 88; mode: "ganz"; rim: false; active: false; coats: page.coats; tiles: page.match.tiles }
        Row {
            anchors { horizontalCenter: parent.horizontalCenter; bottom: parent.bottom; bottomMargin: 16 }
            spacing: 14
            Sign { name: "lupe-plus"; size: 52 }
            Label { height: 52; font.variableAxes: ({ wght: 700, wdth: 95 }); text: I18n.tr("Karte ansehen") }
        }
        MouseArea { id: hit; objectName: "tap"; anchors.fill: parent; onClicked: { page.mapOpen = true; Input.hold(500) } }
    }
    // ranking, together as tall as the small map next to it
    component Places: Ranking {
        property int tall: 584
        width: 830
        row: Math.floor((tall - 12 * (page.record.players.length - 1)) / page.record.players.length)
        record: page.record
    }

    Notice { objectName: "notice"; z: 1; anchors.horizontalCenter: parent.horizontalCenter; y: 2; text: page.notice }
    MapButton { objectName: "leave"; x: 1110; y: 60; width: 450; height: 116; sign: "zurueck"; text: "Zur Spielebibliothek"; onClicked: page.leaveRequested() }
    Loader { x: 60; sourceComponent: page.told ? chapterEnd : freeEnd }
    Image { x: 510; y: 2060; width: 600; height: 48; source: "../art/schmuck/trenner.svg"; sourceSize: Qt.size(600, 48) }

    // --- Free game and Map of the Day ---

    Component {
        id: freeEnd
        Item {
            readonly property var best: Save.bestOf(page.shelf, page.record)
            readonly property var day: page.record.day ? page.shelf.days[page.record.day] || null : null
            Image { y: 40; width: 480; height: 330; source: "../art/schmuck/sieg.svg"; sourceSize: Qt.size(480, 330) }
            Winner { x: 520; y: 172; width: 980; height: 88 }
            Summary { x: 524; y: 258; width: 970; height: 46 }
            Label { x: 524; y: 52; width: 500; height: 116; wrapMode: Text.WordWrap; text: I18n.tr(Pages.titleOf(page.record)) }
            Label {     // If the best score comes from this game, it is in the news or is the first of its kind.
                objectName: "compare"
                x: 524; y: 302; width: 970; height: 76
                wrapMode: Text.WordWrap
                verticalAlignment: Text.AlignTop
                font.pixelSize: 28
                text: I18n.tr(day ? "Erster Versuch: " + Pages.tryText(day.first) + (day.plays > 1 ? "\nBester von " + day.plays + " Versuchen: " + Pages.tryText(day.best) : "")
                    : best && best.at !== page.record.at ? "Bestwert für diese Landschaft und Länge: " + Words.pointsText(best.points) + " von " + best.name : "")
            }
            // With news, ranking and map become lower, so that the rows of the scoring stay 64 high.
            Places { y: 380; tall: news.visible ? 480 : 584 }
            SmallMap { x: 850; y: 380; height: news.visible ? 480 : 584 }
            NewsPlate { id: news; y: 872; record: page.record }
            AccountTable { id: account; y: news.visible ? 1014 : 980; head: 112; row: 64; players: page.record.players; best: page.record.winners; late: page.late }
            Row {
                y: 1858         // room remains below for the lower row of the large map, so nothing lies under the finger after "Results"
                spacing: 24
                MapButton { objectName: "rematch"; width: 500; height: 142; kind: "haupt"; sign: day ? "" : "tauschen"; text: page.again; onClicked: page.rematch() }
                MapButton { objectName: "new"; visible: !day; width: 476; height: 142; sign: "bauen"; text: "Neue Partie"; onClicked: page.newRequested() }
                MapButton { objectName: "month"; visible: day !== null; width: 476; height: 142; sign: "kalender"; text: "Alle Tage"; onClicked: page.dayRequested(page.record.day) }
                MapButton { objectName: "table"; width: 476; height: 142; sign: "zurueck"; text: "Kartentisch"; onClicked: page.tableRequested() }
            }
        }
    }

    // --- Chapter ---

    Component {
        id: chapterEnd
        Item {
            readonly property var chapter: Chronicle.chapterById(page.record.chapter)
            readonly property var goals: Chronicle.goalsOf(page.match)
            readonly property var seals: Chronicle.sealsOf(page.shelf, page.record.chapter)
            readonly property var following: Chronicle.CHAPTERS[Chronicle.CHAPTERS.indexOf(chapter) + 1] || null
            readonly property bool ahead: seals.indexOf(true) >= 0         // the next chapter is open
            Winner { y: 60; width: 1030; height: 96 }
            Summary { y: 156; width: 1030; height: 46 }
            Face { y: 206; size: 300; player: ({ character: chapter.teller }) }
            Plate {
                x: 330; y: 212; width: 1170; height: 290
                Label { x: 44; y: 18; width: 1090; height: 46; color: Theme.muted; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; text: I18n.tr(Chronicle.chapterTitle(chapter.id)) }
                Script {
                    objectName: "closing"
                    x: 44; y: 66; width: 1090; height: 206
                    wrapMode: Text.WordWrap
                    size: 48
                    strength: 550
                    fontSizeMode: Text.Fit
                    minimumPixelSize: 34
                    text: I18n.tr("«" + Chronicle.closing(chapter.id, goals.map(goal => goal.done)) + "»")
                }
            }
            Column {
                y: 524
                spacing: 10
                Repeater {
                    model: goals
                    Plate {
                        id: goal
                        required property var modelData
                        required property int index
                        readonly property bool fresh: page.record.news.seals.indexOf(index) >= 0
                        objectName: "goal." + index
                        width: 1500; height: 120
                        color: fresh ? "#F7DF9C" : Look.PLATE
                        border.width: fresh ? 6 : 4
                        Sign { x: 26; anchors.verticalCenter: parent.verticalCenter; name: seals[goal.index] ? "siegel" : "siegel-leer"; size: 94 }
                        Label { x: 142; width: 1010; height: parent.height; wrapMode: Text.WordWrap; font.pixelSize: 38; fontSizeMode: Text.Fit; minimumPixelSize: 28; text: I18n.tr(Pages.tied(goal.modelData.text)) }
                        Label {
                            objectName: "state"
                            anchors { right: parent.right; rightMargin: 34 }
                            width: 300; height: parent.height
                            horizontalAlignment: Text.AlignRight
                            wrapMode: Text.WordWrap
                            font.pixelSize: 32
                            font.variableAxes: ({ wght: 700, wdth: 95 })
                            text: I18n.tr(goal.fresh ? "Neues Siegel" : goal.modelData.done ? "Wieder erreicht" : goal.modelData.need > 1 ? goal.modelData.have + " von " + goal.modelData.need : "Nicht erreicht")
                        }
                    }
                }
            }
            Places { y: 934 }
            SmallMap { x: 850; y: 934 }
            NewsPlate { id: news; y: 1532; record: page.record }
            // The next step. Without news above it, it is larger.
            Item {
                y: news.visible ? 1680 : 1540; width: 1500; height: 1840 - y
                MapButton {
                    objectName: ahead ? following ? "next.chapter" : "chronicle" : "rematch"
                    width: parent.width; height: Math.min(230, parent.height)
                    kind: "haupt"
                    sign: ahead ? "weiter" : "tauschen"
                    text: !ahead ? page.again : following ? "Nächstes Kapitel" : "Zur Chronik"
                    onClicked: if (!ahead) page.rematch(); else if (following) page.chapterRequested(following.id); else page.chronicleRequested()
                }
                Label { visible: ahead && following !== null && parent.height >= 300; y: 242; width: 1500; height: 60; horizontalAlignment: Text.AlignHCenter; font.pixelSize: 38; text: I18n.tr(following ? Chronicle.chapterTitle(following.id) : "") }
            }
            Row {
                y: 1858
                spacing: 24
                MapButton { objectName: ahead ? "rematch" : "chronicle"; width: 484; height: 142; sign: ahead ? "tauschen" : "chronik"; text: ahead ? page.again : "Chronik"; onClicked: ahead ? page.rematch() : page.chronicleRequested() }
                MapButton { objectName: "account"; width: 484; height: 142; sign: "punkte"; text: "Abrechnung"; onClicked: { page.accountOpen = true; Input.hold(500) } }
                MapButton { objectName: "table"; width: 484; height: 142; sign: "zurueck"; text: "Kartentisch"; onClicked: page.tableRequested() }
            }
        }
    }

    // --- Above: scoring of the chapter and the map in large format ---

    Loader {
        anchors.fill: parent
        active: page.accountOpen
        sourceComponent: SheetFrame {
            objectName: "account.page"
            title: "Abrechnung"
            onClosed: { page.accountOpen = false; Input.hold(500) }
            AccountTable { y: 20; row: 126; players: page.record.players; best: page.record.winners; late: page.late }
        }
    }
    Loader {
        anchors.fill: parent
        active: page.mapOpen
        sourceComponent: Paper {
            objectName: "map.page"
            BorderImage {
                x: 8; y: 8; width: 1604 / scale; height: 1972 / scale
                scale: 0.6
                transformOrigin: Item.TopLeft
                source: "../art/schmuck/kartenrand.png"
                border { left: 64; right: 64; top: 64; bottom: 64 }
                horizontalTileMode: BorderImage.Round
                verticalTileMode: BorderImage.Round
            }
            MapSheet { id: big; objectName: "map"; x: 46; y: 46; width: 1528; height: 1896; mode: "ganz"; cleaner: page.cleaner; coats: page.coats; tiles: page.match.tiles }
            Row {
                x: 60; y: 2000         // 60 stay free at the bottom, the buttons of the result page lie above
                spacing: 24
                MapButton { objectName: "zoom.in"; width: 200; height: 100; sign: "lupe-plus"; enabled: big.canEnlarge; onClicked: big.zoom(1) }
                MapButton { objectName: "zoom.out"; width: 200; height: 100; sign: "lupe-minus"; enabled: big.canReduce; onClicked: big.zoom(-1) }
                MapButton { objectName: "zoom.all"; width: 200; height: 100; sign: "ganze-karte"; onClicked: big.showWhole() }
                MapButton { objectName: "map.close"; width: 828; height: 100; kind: "haupt"; sign: "zurueck"; text: "Zum Ergebnis"; onClicked: { page.mapOpen = false; Input.hold(500) } }
            }
        }
    }
}
