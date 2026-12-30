import QtQuick
import PaperHub 1.4
import ".."
import "style.mjs" as Style

// A rung of the rank ladder, 1002 × 100. entry from rankRows(). The current rank has a wide frame and a label.
Rectangle {
    id: step
    property var entry
    readonly property bool here: entry ? entry.state === "hier" : false
    readonly property bool reached: entry ? entry.state !== "offen" : false

    implicitWidth: 1002
    implicitHeight: 100
    radius: 10
    color: here ? Style.C.oliveDark : reached ? Style.C.white : Style.C.sandLight
    border.color: here ? Style.C.yellow : reached ? Style.C.ink : Style.C.line
    border.width: here ? 7 : reached ? 4 : 3

    Rectangle {
        x: 16; anchors.verticalCenter: parent.verticalCenter
        width: 68; height: 76
        topLeftRadius: 8; topRightRadius: 8; bottomLeftRadius: 28; bottomRightRadius: 28
        color: step.reached ? Style.C.yellow : "transparent"
        border.color: step.here ? Style.C.sandLight : step.reached ? Style.C.ink : Style.C.line
        border.width: 4
        Title { anchors.centerIn: parent; anchors.verticalCenterOffset: -3; size: 38; color: step.reached ? Style.C.ink : Style.C.muted; text: I18n.tr(step.entry ? step.entry.rank : "") }
    }
    NameLabel {
        id: title
        x: 104; y: 8; width: 440
        size: 36
        color: step.here ? Style.C.white : step.reached ? Style.C.ink : Style.C.muted
        text: I18n.tr(step.entry ? step.entry.name : "")
    }
    Label {
        objectName: "gain"
        x: 104; y: 54; width: parent.width - x - 14; height: 38
        font.pixelSize: 28
        font.variableAxes: ({ wght: 500, wdth: 80 })
        color: step.here ? Style.C.sandLight : Style.C.muted
        text: I18n.tr(step.entry ? step.entry.gain : "")
    }
    Row {
        x: parent.width - width - 24; y: 10; height: 44
        spacing: 12
        Badge { visible: step.here; tone: "gelb"; sign: "flag"; text: "Dein Rang" }
        Label {
            height: parent.height
            font.pixelSize: 32
            font.variableAxes: ({ wght: 650, wdth: 78 })
            color: step.here ? Style.C.white : step.reached ? Style.C.ink : Style.C.muted
            text: I18n.tr(step.entry ? "ab " + Style.money(step.entry.xp) : "")
        }
        Sign { visible: step.reached && !step.here; anchors.verticalCenter: parent.verticalCenter; width: 30; height: 30; name: "check"; tint: Style.C.ink }
    }
}
