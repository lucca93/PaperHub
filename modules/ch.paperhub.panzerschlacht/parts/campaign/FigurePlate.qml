import QtQuick
import PaperHub 1.4
import "style.mjs" as Style

// Details on the chosen figure of the situation picture. Without a choice: the situation in words.
Plate {
    id: plate
    property var brief                  // briefing()
    property var figure: null           // Entry from figuresOf() or null
    readonly property var foe: figure !== null && figure.foe >= 0 ? brief.foes[figure.foe] : null
    readonly property bool build: figure !== null && foe === null

    rivets: false
    head: foe !== null || (build && figure.side === 1) ? "rost" : build ? "oliv" : "stahl"
    title: figure !== null ? figure.name : "Lage"
    note: foe !== null && foe.boss ? "Boss" : ""

    Column {
        objectName: "figure.facts"
        width: parent.width
        spacing: 14

        // --- Situation ---
        Repeater {
            model: plate.figure === null ? plate.brief.lines : []
            Label {
                required property string modelData
                width: parent.width
                wrapMode: Text.WordWrap
                font.pixelSize: 36
                font.variableAxes: ({ wght: 500, wdth: 86 })
                text: I18n.tr(modelData)
            }
        }
        GoalRow {
            visible: plate.figure === null
            width: parent.width
            sign: "info"
            size: 32; strength: 700
            text: "Tippe oben auf einen Namen, um mehr zu erfahren."
        }

        // --- Opponents ---
        Flow {
            visible: plate.foe !== null
            width: parent.width
            spacing: 10
            Badge { tone: "hell"; text: plate.foe ? plate.foe.levelName : "" }
            Badge { tone: "hell"; text: plate.foe ? plate.foe.styleName : "" }
            Badge { visible: plate.foe !== null && plate.foe.share < 1; tone: "gelb"; text: plate.foe ? "Beschädigt, " + Math.round(100 * plate.foe.share) + " %" : "" }
        }
        Label {
            visible: plate.foe !== null
            width: parent.width
            wrapMode: Text.WordWrap
            font.pixelSize: 32
            font.variableAxes: ({ wght: 750, wdth: 82 })
            text: I18n.tr(plate.foe ? plate.foe.title + (plate.foe.boss ? "" : ", fährt " + plate.foe.vehicle) : "")
        }
        Label {
            visible: text !== ""
            width: parent.width
            wrapMode: Text.WordWrap
            font.pixelSize: 32
            lineHeight: 0.96
            font.variableAxes: ({ wght: 500, wdth: 84 })
            text: I18n.tr(plate.foe ? plate.foe.note : plate.build ? plate.figure.note : "")
        }
        Rectangle {
            visible: plate.foe !== null && plate.foe.weakness !== ""
            width: parent.width; height: weak.implicitHeight + 32
            radius: 8
            color: Style.C.yellow
            border.color: Style.C.ink
            border.width: 4
            Label {
                id: weak
                x: 20; y: 16; width: parent.width - 40
                wrapMode: Text.WordWrap
                font.pixelSize: 32
                lineHeight: 0.94
                font.variableAxes: ({ wght: 700, wdth: 80 })
                text: I18n.tr(plate.foe ? "Schwachstelle: " + plate.foe.weakness : "")
            }
        }
        Repeater {
            model: plate.foe ? plate.foe.rules : []
            GoalRow { required property string modelData; width: parent.width; sign: "shield"; text: modelData }
        }
        Repeater {      // For bosses the rules count, otherwise the habits
            model: plate.foe && !plate.foe.boss ? [plate.foe.styleNote].concat(plate.foe.traits) : []
            GoalRow { required property string modelData; width: parent.width; sign: "aim"; text: modelData }
        }
        GoalRow {
            visible: plate.foe !== null && plate.foe.shells.length > 0
            width: parent.width
            sign: "shell"
            text: plate.foe ? "Lädt " + plate.foe.shells.map(name => name.replace(/-?geschoss$/i, "")).join(", ") + "." : ""
        }
        GoalRow {
            visible: plate.build && (plate.figure.target || plate.figure.side === 0)
            width: parent.width
            sign: plate.build && plate.figure.side === 0 ? "shield" : "aim"
            size: 32; strength: 700
            text: plate.build && plate.figure.side === 0 ? "Fällt dieses Bauwerk, ist das Gefecht verloren." : "Dieses Bauwerk musst du zerstören."
        }
    }
}
