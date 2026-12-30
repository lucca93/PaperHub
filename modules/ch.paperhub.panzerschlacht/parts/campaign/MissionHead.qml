import QtQuick
import PaperHub 1.4
import ".."
import "gefecht.mjs" as Words
import "style.mjs" as Style

// Header of the battle, 2160 × 170: own tank, order with progress, round, wind, weather, enemies.
// "Pause" lies at the top right (300 × 116) as on every page of the match and stays usable while shooting and computing are going on.
Rectangle {
    id: head
    property var view
    readonly property var tank: Words.ownOf(view)
    readonly property var goal: view.goal
    readonly property var states: Words.statesOf(view, tank)
    readonly property string wave: Words.waveText(view)
    property bool open: true        // Panels can be opened right now
    property bool still: false      // A shot is running: the header looks as before and accepts nothing except "Pause"
    signal orderWanted()
    signal foesWanted()
    signal pauseRequested()

    width: 2160; height: 170
    color: Style.C.sandLight

    component Rule: Rectangle { y: 0; width: 5; height: 164; color: Style.C.ink }
    component Small: Label { font.pixelSize: 28; font.variableAxes: ({ wght: 600, wdth: 80 }) }

    // --- Own tank ---

    Glyph { x: 24; y: 18; width: 44; height: 44; name: "heart"; tint: head.tank.hp <= head.tank.maxHp * 0.3 ? Style.C.red : Style.C.ink }
    Bar { objectName: "own.hp"; x: 80; y: 22; width: 228; height: 36; share: head.tank.hp / head.tank.maxHp; tone: head.tank.hp <= head.tank.maxHp * 0.3 ? Style.C.red : Style.C.olive }
    Label { objectName: "own.points"; x: 322; y: 14; width: 138; height: 52; font.pixelSize: 40; font.variableAxes: ({ wght: 800, wdth: 78 }); fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; text: I18n.tr(Math.ceil(head.tank.hp) + "/" + head.tank.maxHp) }
    Glyph { x: 26; y: 72; width: 40; height: 40; name: "fuel" }
    Bar { objectName: "own.fuel"; x: 80; y: 78; width: 228; height: 28; share: head.tank.fuel / Math.max(1, head.tank.maxFuel); tone: Style.C.yellow }
    Label { x: 322; y: 70; width: 138; height: 44; font.pixelSize: 32; font.variableAxes: ({ wght: 700, wdth: 78 }); text: I18n.tr(head.tank.fuel + " m") }
    Badge {     // the most urgent one, all status effects are in the tank's panel
        objectName: "own.state"
        visible: head.states.length > 0
        x: 20; y: 118; height: 42
        text: head.states.length > 0 ? head.states[0].text : ""
        sign: head.states.length > 0 ? head.states[0].sign : ""
        tone: head.states.length > 0 ? head.states[0].tone : "stahl"
    }
    Small { visible: head.states.length === 0; x: 26; y: 118; width: 434; height: 42; color: Style.C.muted; text: "Panzerung hält " + Math.round(100 * head.tank.armor) + " % ab" }
    Rule { x: 470 }

    // --- Order ---

    Image {
        x: 482; y: 12
        width: 84; height: 84
        source: Qt.resolvedUrl("../../art/campaign/goal-" + head.goal.kind + ".svg")
        sourceSize: Qt.size(84, 84)
    }
    Label {
        objectName: "goal.text"
        x: 576; y: 6; width: 390; height: 98
        wrapMode: Text.WordWrap
        font.pixelSize: 36
        lineHeight: 0.9
        fontSizeMode: Text.Fit
        minimumPixelSize: 28
        font.variableAxes: ({ wght: 750, wdth: 78 })
        text: I18n.tr(head.goal.text)
    }
    Row {
        x: 482; y: 112
        height: 46
        spacing: 10
        Label {
            objectName: "goal.progress"
            height: parent.height
            font.pixelSize: 38
            font.variableAxes: ({ wght: 800, wdth: 80 })
            text: I18n.tr(head.goal.now + "/" + head.goal.need)
        }
        Row {       // Bonus goals
            anchors.verticalCenter: parent.verticalCenter
            spacing: 4
            Repeater {
                model: head.view.extras.length
                TickBox {
                    required property int index
                    objectName: "extra." + index
                    mark: head.view.extras[index].state
                }
            }
        }
        Badge { objectName: "wave"; visible: head.wave !== ""; anchors.verticalCenter: parent.verticalCenter; width: Math.min(implicitWidth, 484 - x); height: 60; lines: 0.75; tone: "rost"; text: head.wave.replace(/^(Verstärkung:?) /, "$1\n") }
    }
    Key { objectName: "order.open"; enabled: head.open; x: 978; y: 20; width: 140; height: 128; onDark: false; textSize: 32; text: "Auftrag"; onClicked: head.orderWanted() }
    Rule { x: 1124 }

    // --- Round, wind, weather ---

    Small { x: 1132; y: 8; width: 110; height: 38; horizontalAlignment: Text.AlignHCenter; color: Style.C.muted; text: "RUNDE" }
    Label {
        objectName: "round"
        x: 1132; y: 46; width: 110; height: 66
        horizontalAlignment: Text.AlignHCenter
        font.pixelSize: 54
        font.variableAxes: ({ wght: 800, wdth: 78 })
        fontSizeMode: Text.HorizontalFit
        minimumPixelSize: 34
        text: I18n.tr(head.view.round + "/" + head.view.limit)
    }
    Small {
        objectName: "round.left"
        x: 1132; y: 114; width: 110; height: 40
        horizontalAlignment: Text.AlignHCenter
        color: head.view.roundsLeft <= 3 ? Style.C.red : Style.C.muted
        font.variableAxes: ({ wght: head.view.roundsLeft <= 3 ? 800 : 600, wdth: 78 })
        text: head.view.roundsLeft === 0 ? "die letzte" : "noch " + head.view.roundsLeft
    }
    Rectangle { x: 1245; y: 24; width: 2; height: 118; color: Style.C.line }
    WindGauge { x: 1248; wind: head.view.wind }
    Rectangle { x: 1506; y: 24; width: 2; height: 118; color: Style.C.line }
    Image {
        x: 1531; y: 12
        width: 88; height: 88
        source: Qt.resolvedUrl("../../art/campaign/weather-" + head.view.weather.id + ".svg")
        sourceSize: Qt.size(88, 88)
    }
    Small { objectName: "weather"; x: 1508; y: 106; width: 134; height: 48; horizontalAlignment: Text.AlignHCenter; font.pixelSize: text.length > 8 ? 28 : 30; font.variableAxes: ({ wght: 600, wdth: text.length > 8 ? 66 : 80 }); fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; text: head.view.weather.name }
    Key { objectName: "foes.open"; enabled: head.open; x: 1648; y: 20; width: 140; height: 128; onDark: false; textSize: 32; text: "Gegner"; onClicked: head.foesWanted() }
    Key { objectName: "pause"; x: 1800; y: 16; width: 300; onDark: false; glyph: "pause"; glyphSize: 40; text: "Pause"; onClicked: head.pauseRequested() }
    Rectangle { y: 164; width: 2160; height: 6; color: Style.C.ink }
    Repeater {
        model: head.still ? [978, 1648] : []
        MouseArea { required property int modelData; x: modelData; y: 20; width: 140; height: 128 }
    }
}
