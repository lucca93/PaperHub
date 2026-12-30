import QtQuick
import PaperHub 1.5
import "../rules/chronicle.mjs" as Chronicle
import "../rules/daily.mjs" as Daily
import "../rules/save.mjs" as Save
import "../rules/scenarios.mjs" as Scenarios
import "../rules/words.mjs" as Words
import "../parts/pages.mjs" as Pages
import "../parts/setup.mjs" as Setup
import "../parts/texts.mjs" as Texts
import "../parts/look.mjs" as Look
import "../parts"

// Table: current game, chronicle, Map of the Day, new game, open and finished games.
// Whoever has never played sees the first chapter and the landscapes instead.
Paper {
    id: page
    property var shelf
    property string day                 // Today's date, see daily.mjs. On tapping, the root determines it again.
    property string notice
    signal opened(int id)
    signal dropped(int id)
    signal newRequested()
    signal scenarioRequested(string id)
    signal chapterRequested(string id)
    signal chronicleRequested()
    signal dayRequested()
    signal recordRequested(var entry)
    signal sheetRequested(string name)
    signal leaveRequested()

    readonly property bool bare: Pages.isBare(shelf)
    readonly property var latest: Save.currentGame(shelf)
    readonly property var others: shelf.games.filter(entry => entry !== latest).sort((a, b) => b.savedAt - a.savedAt)
    readonly property var finished: shelf.finished.slice(0, others.length ? 5 - others.length : 6)
    readonly property int rest: 794 - (others.length ? 66 + 134 * others.length : 0)       // height for what is below the open games
    readonly property int row: Math.max(104, Math.min(190, (rest - 66) / Math.max(1, finished.length) - 12))
    readonly property bool roomy: finished.length < 2 && others.length === 0              // room for the landscapes
    readonly property var goal: Chronicle.nextGoal(shelf)
    readonly property var chapter: Chronicle.chapterById(goal ? goal.chapter : "krone")
    readonly property bool dated: Daily.isDay(day)
    readonly property var today: dated ? Daily.dayGame(day, Setup.personOf(shelf.prefs)) : null
    readonly property var played: shelf.days[day] || null

    function whenText(entry) {
        return I18n.format("Runde %1 von %2", [entry.state.round, entry.state.rounds]) + ", " + Texts.dateText(entry.savedAt, I18n.isEnglish)
    }

    Image { x: 60; y: 18; width: 1000; height: 260; source: "../art/schmuck/titel.svg"; sourceSize: Qt.size(1000, 260) }
    MapButton { objectName: "leave"; x: 1110; y: 60; width: 450; height: 116; sign: "zurueck"; text: "Zur Spielebibliothek"; onClicked: page.leaveRequested() }
    Notice { objectName: "notice"; z: 1; anchors.horizontalCenter: parent.horizontalCenter; y: 266; text: page.notice }

    Loader { x: 60; y: 326; width: 1500; sourceComponent: page.bare ? welcome : usual }

    // All landscapes and random. A tap leads to the new game with this choice.
    component Landscapes: Grid {
        id: lands
        property int image: 222
        columns: 4
        columnSpacing: 12
        rowSpacing: 12
        Repeater {
            model: Scenarios.SCENARIOS.map(one => ({ id: one.id, name: one.name })).concat({ id: Setup.RANDOM, name: "Zufall" })
            Item {
                id: land
                required property var modelData
                objectName: "scenario." + modelData.id
                width: 366; height: lands.image + 78
                Plate { anchors.fill: parent; visible: hit.pressed; down: true }
                Image { anchors.horizontalCenter: parent.horizontalCenter; width: lands.image * 1.6; height: lands.image; source: "../art/schmuck/szenario-" + land.modelData.id + ".png"; sourceSize: Qt.size(width, height) }
                Script { y: lands.image + 2; width: 366; height: 50; horizontalAlignment: Text.AlignHCenter; size: 38; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; text: I18n.tr(land.modelData.name) }
                MouseArea { id: hit; objectName: "tap"; anchors.fill: parent; onClicked: page.scenarioRequested(land.modelData.id) }
            }
        }
    }

    // --- Otherwise: what is open and what tempts next ---

    Component {
        id: usual
        Item {
            // Current game; without an open game the next chapter, after the last seal the Map of the Day
            Plate {
                width: 1500; height: 400
                Image {
                    x: 30; y: 50; width: 480; height: 300
                    source: "../art/schmuck/szenario-" + (page.latest ? page.latest.state.setup.scenario : page.goal || !page.today ? page.chapter.setup.scenario : page.today.setup.scenario) + ".png"
                    sourceSize: Qt.size(480, 300)
                }
                Script {
                    x: 546; y: 14; width: 920; height: 66
                    size: 60
                    strength: 700
                    fontSizeMode: Text.HorizontalFit
                    minimumPixelSize: 40
                    text: I18n.tr(page.latest ? Pages.titleOf(page.latest.state.setup) : page.goal ? Chronicle.chapterTitle(page.chapter.id) : "Alle Siegel sind dein")
                }
                Label { visible: page.latest !== null; x: 546; y: 80; width: 920; height: 44; text: page.latest ? page.whenText(page.latest) : "" }
                Label {
                    visible: page.latest === null
                    x: 546; y: 88; width: 920; height: 150
                    wrapMode: Text.WordWrap
                    verticalAlignment: Text.AlignTop
                    fontSizeMode: Text.Fit
                    minimumPixelSize: 28
                    text: I18n.tr(page.goal ? page.chapter.story : "Du hast jedes Kapitel gemeistert. Auf dem Tisch liegt jeden Tag eine neue Karte.")
                }
                Grid {
                    x: 546; y: 128
                    columns: 2
                    columnSpacing: 20
                    Repeater {
                        model: page.latest ? page.latest.state.players : []
                        Row {
                            required property var modelData
                            width: 440; height: 52
                            spacing: 12
                            Coat { coat: parent.modelData.coat; size: 50 }
                            NameTag { width: 270; height: 52; size: 38; text: I18n.tr(parent.modelData.name) }
                            Script { height: 52; size: 46; strength: 800; text: I18n.tr(parent.modelData.points) }
                        }
                    }
                }
                MapButton {
                    objectName: "continue"
                    x: 546; y: 244; width: page.latest ? 600 : 920; height: 136
                    kind: "haupt"; sign: "weiter"
                    text: page.latest ? "Fortsetzen" : page.goal ? "Nächstes Kapitel" : "Karte des Tages"
                    onClicked: if (page.latest) page.opened(page.latest.id); else if (page.goal) page.chapterRequested(page.chapter.id); else page.dayRequested()
                }
                MapButton { objectName: "drop.latest"; visible: page.latest !== null; x: 1170; y: 244; width: 300; height: 136; kind: "gefahr"; text: "Löschen"; onClicked: page.dropped(page.latest.id) }
            }

            Plate {
                objectName: "chronicle"
                y: 416; width: 742; height: 274
                down: toChronicle.pressed
                Face { x: 26; y: 42; size: 190; player: ({ character: page.chapter.teller }) }
                Script { x: 240; y: 18; width: 300; height: 58; size: 46; text: I18n.tr("Chronik") }
                Row {
                    x: 540; y: 18; height: 58
                    spacing: 8
                    Sign { anchors.verticalCenter: parent.verticalCenter; name: "siegel"; size: 48 }
                    Script { height: 58; size: 32; text: I18n.tr(Pages.sealCount(page.shelf) + "/" + Pages.SEALS) }
                }
                Label { x: 240; y: 78; width: 478; height: 44; font.variableAxes: ({ wght: 650, wdth: 95 }); fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; text: I18n.tr(Chronicle.chapterTitle(page.chapter.id)) }
                Label {
                    objectName: "chronicle.goal"
                    x: 240; y: 124; width: 478; height: 132
                    wrapMode: Text.WordWrap
                    verticalAlignment: Text.AlignTop
                    font.pixelSize: 32
                    fontSizeMode: Text.Fit
                    minimumPixelSize: 28
                    text: I18n.tr(page.goal ? Pages.tied(page.goal.text) : "Alle Siegel sind erreicht. Jedes Kapitel lässt sich nochmals spielen.")
                }
                MouseArea { id: toChronicle; objectName: "tap"; anchors.fill: parent; onClicked: page.chronicleRequested() }
            }
            Plate {
                objectName: "day"
                x: 758; y: 416; width: 742; height: 274
                down: toDay.pressed
                Image { visible: page.dated; x: 22; y: 56; width: 260; height: 163; source: page.today ? "../art/schmuck/szenario-" + page.today.setup.scenario + ".png" : ""; sourceSize: Qt.size(260, 163) }
                Sign { visible: !page.dated; x: 72; y: 57; name: "kalender"; size: 160 }
                Script { x: 304; y: 18; width: 414; height: 58; size: 46; text: I18n.tr("Karte des Tages") }
                Label { visible: page.dated; x: 304; y: 78; width: 414; height: 44; font.variableAxes: ({ wght: 650, wdth: 95 }); fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; text: Daily.dayTitle(page.day, I18n.isEnglish, false) }
                Label {
                    objectName: "day.result"
                    x: 304; y: page.dated ? 124 : 80; width: 414; height: 136
                    wrapMode: Text.WordWrap
                    verticalAlignment: Text.AlignTop
                    font.pixelSize: 32
                    fontSizeMode: Text.Fit
                    minimumPixelSize: 28
                    text: I18n.tr(!page.dated ? "Das Datum des Tablets stimmt nicht. Stelle es ein, dann liegt hier die Karte des Tages."
                        : !page.played ? Save.gameOf(page.shelf, page.today.setup) ? "Noch nicht beendet" : "Noch nicht gespielt" : page.played.plays < 2 ? Pages.tryText(page.played.first) : "Erster Versuch: " + Words.pointsText(page.played.first.points) + "\nBester Versuch: " + Words.pointsText(page.played.best.points))
                }
                MouseArea { id: toDay; objectName: "tap"; anchors.fill: parent; onClicked: page.dayRequested() }
            }
            MapButton { objectName: "new"; y: 706; width: 1500; height: 116; sign: "bauen"; text: "Neue Partie"; onClicked: page.newRequested() }

            Column {
                y: 836; width: 1500
                spacing: 12
                Script { visible: page.others.length > 0; height: 54; size: 46; text: I18n.tr("Weitere offene Partien") }
                Repeater {
                    model: page.others
                    Item {
                        id: row
                        required property var modelData
                        objectName: "game." + modelData.id
                        width: 1500; height: 122
                        Plate {
                            width: 1176; height: 122
                            down: again.pressed
                            Row {
                                x: 22
                                anchors.verticalCenter: parent.verticalCenter
                                spacing: -6         // four coats of arms leave the row below room for the widest name
                                Repeater { model: row.modelData.state.players; Coat { required property var modelData; coat: modelData.coat; size: 64 } }
                            }
                            Script { x: 280; y: 12; width: 884; height: 54; size: 46; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; text: I18n.tr(Pages.titleOf(row.modelData.state.setup)) }
                            Label {
                                x: 280; y: 64; width: 884; height: 44
                                font.pixelSize: 32
                                fontSizeMode: Text.HorizontalFit
                                minimumPixelSize: 28
                                text: {
                                    const player = row.modelData.state.players[row.modelData.state.current]
                                    const name = player.kind === "computer" ? I18n.tr(player.name) : I18n.playerName(player.name)
                                    return I18n.format("%1, %2 am Zug", [page.whenText(row.modelData), name])
                                }
                            }
                            MouseArea { id: again; objectName: "tap"; anchors.fill: parent; onClicked: page.opened(row.modelData.id) }
                        }
                        MapButton { objectName: "drop"; x: 1200; width: 300; height: 122; kind: "gefahr"; text: "Löschen"; onClicked: page.dropped(row.modelData.id) }
                    }
                }
                Script { visible: page.finished.length > 0; height: 54; size: 46; text: I18n.tr("Zuletzt beendet") }
                Repeater {
                    model: page.finished
                    Plate {
                        id: past
                        required property var modelData
                        required property int index
                        readonly property var winner: modelData.players[modelData.winners[0]]
                        readonly property bool tall: height > 146           // then everyone's points have room too
                        objectName: "finished." + index
                        width: 1500; height: page.roomy ? 150 : page.row
                        down: look.pressed
                        Grid {      // the coat of arms, on a tie the coats of arms of all who lead
                            x: 24
                            anchors.verticalCenter: parent.verticalCenter
                            columns: 2
                            Repeater {
                                model: past.modelData.winners
                                Coat { required property int modelData; coat: past.modelData.players[modelData].coat; size: (past.tall ? 104 : 80) / (past.modelData.winners.length > 1 ? 2 : 1) }
                            }
                        }
                        // A fixed place per player: next to a wide name, everyone's points stay in view.
                        Row {
                            visible: past.tall
                            x: 150; y: parent.height / 2 + 2
                            Repeater {
                                model: past.tall ? past.modelData.players : []
                                Item {
                                    id: person
                                    required property var modelData
                                    required property int index
                                    width: 330; height: 60
                                    Coat { y: 6; size: 48; coat: person.modelData.coat }
                                    NameTag { id: tag; x: 54; width: 200; height: 60; size: 32; text: I18n.tr(person.modelData.name) }
                                    Script { objectName: "points." + person.index; x: 62 + Math.min(tag.width, tag.contentWidth); height: 60; size: 38; strength: 800; text: I18n.tr(person.modelData.points) }
                                }
                            }
                        }
                        Script {
                            objectName: "outcome"
                            x: past.tall ? 150 : 126; y: past.tall ? parent.height / 2 - 62 : 6; width: past.tall ? 1296 - Math.min(scene.width, scene.contentWidth) : 560; height: past.tall ? 62 : parent.height - 12; size: past.tall ? 46 : 38
                            wrapMode: Text.WordWrap         // several wide names stand one below the other
                            lineHeight: 0.8
                            fontSizeMode: Text.Fit
                            minimumPixelSize: 28
                            text: I18n.tr(Pages.outcomeText(past.modelData))
                        }
                        Points { visible: !past.tall; x: 700; anchors.verticalCenter: parent.verticalCenter; text: past.winner.points; size: 46 }
                        Label { id: scene; x: 850; y: past.tall ? parent.height / 2 - 60 : 0; width: 620; height: past.tall ? 60 : parent.height; horizontalAlignment: Text.AlignRight; font.pixelSize: 32; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; text: I18n.tr(Pages.titleOf(past.modelData)) }
                        MouseArea { id: look; objectName: "tap"; anchors.fill: parent; onClicked: page.recordRequested(past.modelData) }
                    }
                }
                Script { visible: page.roomy; height: 54; size: 46; text: I18n.tr("Neue Partie in einer Landschaft") }
                Landscapes { visible: page.roomy; image: page.finished.length ? 166 : 218 }
            }
        }
    }

    // --- Never played yet ---

    Component {
        id: welcome
        Item {
            readonly property var first: Chronicle.CHAPTERS[0]
            Plate {
                width: 1500; height: 800
                Image { x: 210; y: 26; width: 1080; height: 360; source: "../art/schmuck/buch-1.png"; sourceSize: Qt.size(1080, 360) }
                Face { x: 60; y: 400; size: 210; player: ({ character: first.teller }) }
                Script { x: 310; y: 400; width: 1140; height: 72; size: 60; strength: 700; text: I18n.tr(Chronicle.chapterTitle(first.id)) }
                Label { x: 310; y: 474; width: 1130; height: 140; wrapMode: Text.WordWrap; verticalAlignment: Text.AlignTop; font.pixelSize: 38; lineHeight: 1.08; text: I18n.tr(first.story) }
                MapButton { objectName: "continue"; x: 60; y: 636; width: 1380; height: 136; kind: "haupt"; sign: "weiter"; text: "Neu hier? Beginne mit Kapitel 1"; onClicked: page.chapterRequested(first.id) }
            }
            MapButton { objectName: "new"; y: 820; width: 484; height: 120; sign: "bauen"; text: "Neue Partie"; onClicked: page.newRequested() }
            MapButton { objectName: "chronicle"; x: 508; y: 820; width: 484; height: 120; sign: "chronik"; text: "Chronik"; onClicked: page.chronicleRequested() }
            MapButton { objectName: "day"; x: 1016; y: 820; width: 484; height: 120; sign: "kalender"; text: "Karte des Tages"; onClicked: page.dayRequested() }
            Script { y: 960; height: 60; size: 46; text: I18n.tr("Oder wähle gleich eine Landschaft") }
            Landscapes { y: 1026; image: 218 }
        }
    }

    Row {
        x: 60; y: 1980         // 60 stay free at the bottom
        spacing: 24
        component Key: MapButton { width: 357; height: 120 }
        Key { objectName: "stats"; sign: "statistik"; text: "Statistik"; onClicked: page.sheetRequested("statistik") }
        Key { objectName: "all"; sign: "stapel"; text: "Beendete"; enabled: page.shelf.finished.length > 0; onClicked: page.sheetRequested("abschluesse") }
        Key { objectName: "rules"; sign: "regeln"; text: "Spielregeln"; onClicked: page.sheetRequested("regeln") }
        Key { objectName: "options"; sign: "haken"; text: "Einstellungen"; onClicked: page.sheetRequested("optionen") }
    }
}
