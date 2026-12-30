import QtQuick
import PaperHub 1.4
import PaperHub.Host 1.0
import "../rules/scenarios.mjs" as Scenarios
import "../rules/balance.mjs" as Balance
import "../rules/characters.mjs" as Characters
import "../rules/gifts.mjs" as Gifts
import "../parts/pages.mjs" as Pages
import "../parts/setup.mjs" as Setup
import "../parts/look.mjs" as Look
import "../parts"

// free game: who plays, where, for how long and what is added
SheetFrame {
    id: page
    property var setup: Setup.defaults()
    property var keyboard
    property int seat: -1               // seat in the single sheet, -1 = none open
    signal begun(var setup)
    readonly property var scenario: Scenarios.scenarioById(setup.scenario)      // null for random

    title: "Neue Partie"
    onSeatChanged: turned()             // the seat selection covers the whole page

    function change(name, value) {
        const next = Object.assign({}, setup)
        next[name] = value
        setup = next
    }
    function setSeat(at, value) {
        const seats = setup.seats.slice()
        seats[at] = value
        change("seats", seats)
    }
    function openSeat(at) {
        if (setup.seats[at] === null) setSeat(at, Setup.newSeat(setup.seats, at, "computer"))
        seat = at
        Input.hold(500)
    }

    Script { height: 54; size: 46; text: I18n.tr("Am Tisch") }
    Grid {
        y: 58
        columns: 2
        spacing: 14
        Repeater {
            model: 4
            Plate {
                id: chair
                required property int index
                readonly property var one: page.setup.seats[index]
                objectName: "seat." + index
                width: 743; height: 200
                down: sit.pressed
                color: one ? Look.PLATE : "transparent"
                Face { visible: chair.one !== null; x: 18; y: 20; size: 160; player: chair.one }
                Coat { visible: chair.one !== null; x: 626; y: 50; size: 98; coat: chair.one ? chair.one.coat : "" }
                NameTag { visible: chair.one !== null; x: 192; y: page.setup.gifts ? 22 : 44; width: 426; height: 62; size: 46; text: I18n.tr(chair.one ? Setup.seatName(chair.one, chair.index) : "") }
                Label {
                    visible: chair.one !== null
                    x: 192; y: page.setup.gifts ? 86 : 110; width: 426; height: 42
                    font.pixelSize: 32
                    text: I18n.tr(!chair.one ? "" : chair.one.kind === "mensch" ? "Mensch" : "Computer, " + Characters.levelById(chair.one.level).name)
                }
                Row {
                    visible: chair.one !== null && page.setup.gifts
                    x: 192; y: 132; height: 44
                    spacing: 10
                    Sign { anchors.verticalCenter: parent.verticalCenter; name: chair.one ? "gabe-" + chair.one.character : ""; size: 42 }
                    Label { height: 44; font.pixelSize: 32; text: I18n.tr(chair.one ? Gifts.giftById(chair.one.character).name : "") }
                }
                Label { visible: chair.one === null; anchors.centerIn: parent; role: "heading"; text: I18n.tr("Platz besetzen") }
                MouseArea { id: sit; objectName: "tap"; anchors.fill: parent; onClicked: page.openSeat(chair.index) }
            }
        }
    }

    Script { y: 492; height: 54; size: 46; text: I18n.tr("Landschaft") }
    Grid {
        y: 550
        columns: 4
        spacing: 12
        Repeater {
            model: Scenarios.SCENARIOS.map(one => ({ id: one.id, name: one.name })).concat({ id: Setup.RANDOM, name: "Zufall" })
            Plate {
                id: land
                required property var modelData
                objectName: "scenario." + modelData.id
                width: 366; height: 240
                picked: page.setup.scenario === modelData.id
                down: there.pressed
                Image { x: 49; y: 14; width: 268; height: 168; source: "../art/schmuck/szenario-" + land.modelData.id + ".png"; sourceSize: Qt.size(268, 168) }
                Label { x: 12; y: 186; width: 342; height: 44; horizontalAlignment: Text.AlignHCenter; font.pixelSize: 32; font.variableAxes: ({ wght: 700, wdth: 75 }); fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; text: I18n.tr(land.modelData.name) }
                MouseArea { id: there; objectName: "tap"; anchors.fill: parent; onClicked: page.change("scenario", land.modelData.id) }
            }
        }
    }
    Label {
        objectName: "about"
        x: 6; y: 1050; width: 1488; height: 88
        wrapMode: Text.WordWrap
        font.pixelSize: 32
        text: I18n.tr(page.scenario ? Pages.tied(page.scenario.text + (page.scenario.rule.text ? " " + page.scenario.rule.text : "")) : "Welche der " + Scenarios.SCENARIOS.length + " Landschaften entsteht, siehst du erst, wenn die Partie beginnt.")
    }

    Script { y: 1150; height: 54; size: 46; text: I18n.tr("Länge") }
    Row {
        y: 1208
        spacing: 15
        Repeater {
            model: Balance.LENGTHS
            Plate {
                id: span
                required property var modelData
                objectName: "length." + modelData.id
                width: 490; height: 136
                picked: page.setup.length === modelData.id
                down: span_tap.pressed
                Label { y: 12; width: parent.width; height: 58; horizontalAlignment: Text.AlignHCenter; role: "heading"; text: I18n.tr(span.modelData.name) }
                Label { y: 70; width: parent.width; height: 44; horizontalAlignment: Text.AlignHCenter; font.pixelSize: 32; text: I18n.tr(Balance.BALANCE.rounds[span.modelData.id] + " Runden, etwa " + Setup.minutesOf(Setup.playersOf(page.setup), Balance.BALANCE.rounds[span.modelData.id]) + " Minuten") }
                MouseArea { id: span_tap; objectName: "tap"; anchors.fill: parent; onClicked: page.change("length", span.modelData.id) }
            }
        }
    }

    // Switch: a tap toggles. The name of the area states what it does.
    Script { y: 1364; height: 54; size: 46; text: I18n.tr("Was dazukommt") }
    Row {
        y: 1422
        spacing: 15
        Repeater {
            model: Setup.SWITCHES
            Plate {
                id: extra
                required property var modelData
                readonly property bool on: page.setup[modelData.id]
                objectName: modelData.id + (on ? ".off" : ".on")
                width: 490; height: 174
                picked: on
                down: flip.pressed
                Sign { x: 24; y: 22; name: extra.modelData.sign; size: 76 }
                Label { x: 116; y: 18; width: 262; height: 54; role: "heading"; font.pixelSize: 38; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; text: I18n.tr(extra.modelData.name) }
                Label { x: 116; y: 72; width: 260; height: 40; font.pixelSize: 32; font.variableAxes: ({ wght: 700, wdth: 95 }); text: I18n.tr(extra.on ? "Dabei" : "Nicht dabei") }
                Rectangle {
                    x: 392; y: 24; width: 74; height: 74
                    radius: 6
                    color: extra.on ? Theme.ink : "transparent"
                    border.color: Look.FRAME; border.width: 4
                    Sign { visible: extra.on; anchors.centerIn: parent; name: "haken"; light: true; size: 56 }
                }
                Label { x: 24; y: 116; width: 450; height: 40; font.pixelSize: 32; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; text: I18n.tr(extra.modelData.text) }
                MouseArea { id: flip; objectName: "tap"; anchors.fill: parent; onClicked: { page.change(extra.modelData.id, !extra.on); Input.hold(500) } }
            }
        }
    }
    // The area below stays free, see "Done" in SeatSheet.qml and the buttons of the game.
    MapButton { objectName: "begin"; y: 1614; width: 1500; height: 150; kind: "haupt"; sign: "weiter"; text: "Partie beginnen"; onClicked: page.begun(page.setup) }

    Image { x: 450; y: 1816; width: 600; height: 48; source: "../art/schmuck/trenner.svg"; sourceSize: Qt.size(600, 48) }

    Loader {
        parent: page
        anchors.fill: parent
        active: page.seat >= 0
        sourceComponent: SeatSheet {
            objectName: "seat"
            seats: page.setup.seats
            at: Math.max(0, page.seat)
            gifts: page.setup.gifts
            keyboard: page.keyboard
            notice: page.notice
            onChanged: value => page.setSeat(page.seat, value)
            onClosed: { page.seat = -1; Input.hold(500) }
        }
    }
}
