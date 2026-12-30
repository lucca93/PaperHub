import QtQuick
import PaperHub 1.5
import PaperHub.Host 1.0
import "../rules/chronicle.mjs" as Chronicle
import "../rules/save.mjs" as Save
import "../rules/scenarios.mjs" as Scenarios
import "../parts/pages.mjs" as Pages
import "../parts/setup.mjs" as Setup
import "../parts"

// Chapter sheet: who tells the story, what is to be achieved, where and against whom it is played
SheetFrame {
    id: page
    property var shelf
    property string chapter
    property var keyboard
    property bool seated: false         // the choice of the own character lies above it
    signal chapterStarted(string id)
    signal opened(int id)
    signal personChosen(var person)

    readonly property var entry: Chronicle.chapterById(chapter)
    readonly property var person: Setup.personOf(shelf.prefs)
    readonly property var plan: Chronicle.chapterGame(chapter, person)
    readonly property var seals: Chronicle.sealsOf(shelf, chapter)
    readonly property var scenario: Scenarios.scenarioById(plan.setup.scenario)
    readonly property var running: Save.gameOf(shelf, plan.setup)       // open game of this chapter

    title: "Kapitel " + entry.number
    onSeatedChanged: turned()

    Script { objectName: "chapter.name"; width: 1500; height: 88; horizontalAlignment: Text.AlignHCenter; size: 74; strength: 700; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 48; text: I18n.tr(page.entry.name) }

    Face { y: 96; size: 322; player: ({ character: page.entry.teller }) }
    Script { y: 418; width: 322; height: 48; horizontalAlignment: Text.AlignHCenter; size: 38; text: I18n.tr(Setup.figureName(page.entry.teller)) }
    Plate {
        x: 360; y: 102; width: 1140; height: 356
        Script {
            objectName: "story"
            anchors { fill: parent; leftMargin: 44; rightMargin: 40; topMargin: 20; bottomMargin: 20 }
            wrapMode: Text.WordWrap
            size: 48
            strength: 550
            lineHeight: 0.98
            fontSizeMode: Text.Fit
            minimumPixelSize: 38
            text: I18n.format("«%1»", [I18n.tr(page.entry.story)])
        }
    }

    Script { y: 482; height: 58; size: 46; text: I18n.tr("Deine drei Ziele") }
    // In book 1 advice comes without asking back, which is why it is stated here.
    Label { objectName: "advice"; visible: !Chronicle.notesAdvice(page.plan.setup); anchors.right: parent.right; y: 482; height: 58; font.pixelSize: 32; text: I18n.tr("Der Rat achtet auf Punkte, nicht auf die Ziele des Kapitels.") }
    Column {
        y: 546
        spacing: 10
        Repeater {
            model: page.entry.goals
            Plate {
                id: goal
                required property var modelData
                required property int index
                objectName: "goal." + index
                width: 1500; height: 116
                Sign { x: 28; anchors.verticalCenter: parent.verticalCenter; name: page.seals[goal.index] ? "siegel" : "siegel-leer"; size: 88 }
                Label { x: 142; width: page.seals[goal.index] ? 1130 : 1320; height: parent.height; wrapMode: Text.WordWrap; font.pixelSize: 38; text: I18n.tr(Pages.tied(goal.modelData.text)) }
                Label { visible: page.seals[goal.index]; anchors { right: parent.right; rightMargin: 34 } height: parent.height; font.variableAxes: ({ wght: 700, wdth: 95 }); text: I18n.tr("Erreicht") }
            }
        }
    }

    Script { y: 938; height: 58; size: 46; text: I18n.tr("Die Partie") }
    Plate {
        y: 1002; width: 1500; height: 398
        Image { x: 28; y: 28; width: 416; height: 260; source: "../art/schmuck/szenario-" + page.scenario.id + ".png"; sourceSize: Qt.size(416, 260) }
        Script { x: 480; y: 22; width: 990; height: 62; size: 46; text: I18n.tr(page.scenario.name) }
        Label { x: 480; y: 86; width: 990; height: 46; text: I18n.tr(Pages.roundsOf(page.plan.setup) + " Runden, etwa " + Setup.minutesOf(page.plan.players, Pages.roundsOf(page.plan.setup)) + " Minuten") }
        Label { x: 480; y: 134; width: 990; height: 46; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; text: I18n.tr(Pages.extrasText(page.plan.setup)) }
        Row {
            x: 480; y: 190
            spacing: 24
            Repeater {
                model: page.plan.players.slice(1)
                Row {
                    id: rival
                    required property var modelData
                    spacing: 10
                    Face { size: 100; player: rival.modelData }
                    Column {
                        width: 206
                        anchors.verticalCenter: parent.verticalCenter
                        Script { height: 48; size: 38; text: I18n.tr(rival.modelData.name) }
                        Label { height: 40; font.pixelSize: 32; text: I18n.tr(Pages.levelName(rival.modelData)) }
                    }
                }
            }
        }
        // what is new and the special rule of the landscape
        Row {
            x: 28; y: 304; height: 80
            spacing: 18
            Sign { anchors.verticalCenter: parent.verticalCenter; name: "hinweis"; size: 64 }
            Label {
                objectName: "adds"
                width: 1360; height: 80
                wrapMode: Text.WordWrap
                font.variableAxes: ({ wght: 650, wdth: 95 })
                font.pixelSize: 32
                text: Pages.chapterNote(page.entry, note => I18n.tr(Pages.tied(note)))
            }
        }
    }

    PersonPlate { y: 1416; person: page.plan.players[0]; gifts: page.plan.setup.gifts; onClicked: { page.seated = true; Input.hold(500) } }

    // The area below stays free, see "Done" in SeatSheet.qml and the buttons of the game.
    MapButton {
        objectName: "chapter.begin"
        y: 1598; width: page.running ? 1071 : 1500; height: 166
        kind: "haupt"; sign: "weiter"
        text: page.running ? "Fortsetzen in Runde " + page.running.state.round : page.shelf.chronicle[page.chapter] ? "Nochmals spielen" : "Partie beginnen"
        onClicked: if (page.running) page.opened(page.running.id); else page.chapterStarted(page.chapter)
    }
    MapButton { objectName: "chapter.again"; visible: page.running !== null; x: 1095; y: 1598; width: 405; height: 166; kind: "gefahr"; text: "Von vorn"; onClicked: page.chapterStarted(page.chapter) }

    Image { x: 450; y: 1816; width: 600; height: 48; source: "../art/schmuck/trenner.svg"; sourceSize: Qt.size(600, 48) }

    Loader {
        parent: page
        anchors.fill: parent
        active: page.seated
        sourceComponent: SeatSheet {
            objectName: "seat"
            own: true
            seats: page.plan.players.concat([null, null, null]).slice(0, 4)
            gifts: page.plan.setup.gifts
            keyboard: page.keyboard
            notice: page.notice
            onChanged: value => page.personChosen({ name: value.name, coat: value.coat, character: value.character })
            onClosed: { page.seated = false; Input.hold(500) }
        }
    }
}
