import QtQuick
import PaperHub 1.4
import ".."
import "style.mjs" as Style

// Filter bar of a goods list: on top the subgroup (exactly one applies), below it switches and the sorting.
Item {
    id: bar
    property var groups: []             // [{ value, text, picture }], empty = no upper row
    property string group: ""
    property var switches: []           // [{ id, text, on }], text may have a second line
    property string sortText            // "Preis"
    signal grouped(string value)
    signal switched(string id)
    signal sortTapped()
    readonly property int gap: 12
    implicitWidth: 1380
    implicitHeight: 204

    Repeater {
        model: bar.groups.length        // Count instead of list, so that nothing is created anew when the number stays the same
        Rectangle {
            id: chip
            required property int index
            readonly property var modelData: bar.groups[index] || ({ value: "", text: "", picture: "" })
            readonly property bool chosen: bar.group === modelData.value
            readonly property bool drawn: modelData.picture !== ""
            readonly property color front: chosen ? Style.C.white : Style.C.ink
            objectName: bar.objectName + ".group." + (modelData.value || "alle")
            x: index * (width + bar.gap)
            width: (bar.width - (bar.groups.length - 1) * bar.gap) / bar.groups.length; height: 96
            radius: 10
            color: chosen ? Style.C.oliveDark : pick.pressed ? Style.C.white : Style.C.sand
            border.color: Style.C.ink
            border.width: pick.pressed ? 8 : 3
            Rectangle { visible: chip.chosen; x: 12; y: parent.height - 12; width: parent.width - 24; height: 6; color: Style.C.yellow }
            Image { visible: chip.drawn; anchors.horizontalCenter: parent.horizontalCenter; y: 6; width: 44; height: 44; sourceSize: Qt.size(44, 44); source: chip.drawn ? Qt.resolvedUrl("../../art/campaign/" + chip.modelData.picture + ".svg") : "" }
            Label {
                x: 6; y: chip.drawn ? 48 : 0; width: parent.width - 12; height: chip.drawn ? 38 : parent.height - 4
                horizontalAlignment: Text.AlignHCenter
                font.pixelSize: chip.drawn ? 28 : 32
                font.variableAxes: ({ wght: 700, wdth: 76 })
                color: chip.front
                text: I18n.tr(chip.modelData.text)
            }
            MouseArea { id: pick; objectName: "tap"; anchors.fill: parent; enabled: !chip.chosen; onClicked: bar.grouped(chip.modelData.value) }
        }
    }
    Repeater {
        model: bar.switches.length
        Rectangle {
            id: toggle
            required property int index
            readonly property var modelData: bar.switches[index] || ({ id: "", text: "", on: false })
            objectName: bar.objectName + ".switch." + modelData.id
            x: index * (width + bar.gap); y: 108
            width: (bar.width - bar.switches.length * bar.gap) / (bar.switches.length + 1); height: 96
            radius: 10
            color: flip.pressed || modelData.on ? Style.C.white : Style.C.sand
            border.color: Style.C.ink
            border.width: flip.pressed ? 8 : modelData.on ? 6 : 3
            Rectangle {
                x: 18; anchors.verticalCenter: parent.verticalCenter
                width: 44; height: 44; radius: 6
                color: toggle.modelData.on ? Style.C.oliveDark : Style.C.white
                border.color: Style.C.ink
                border.width: 3
                Sign { visible: toggle.modelData.on; anchors.centerIn: parent; width: 32; height: 32; name: "check"; tint: Style.C.white }
            }
            Label {
                x: 76; width: parent.width - x - 12; height: parent.height
                font.pixelSize: 32
                lineHeight: 0.86
                font.variableAxes: ({ wght: 650, wdth: 78 })
                text: I18n.tr(toggle.modelData.text)
            }
            MouseArea { id: flip; objectName: "tap"; anchors.fill: parent; onClicked: bar.switched(toggle.modelData.id) }
        }
    }
    Rectangle {
        id: sorting
        objectName: bar.objectName + ".sort"
        x: parent.width - width; y: 108
        width: (bar.width - bar.switches.length * bar.gap) / (bar.switches.length + 1); height: 96
        radius: 10
        color: turn.pressed ? Style.C.white : Style.C.sand
        border.color: Style.C.ink
        border.width: turn.pressed ? 8 : 3
        Sign { x: 18; anchors.verticalCenter: parent.verticalCenter; width: 44; height: 44; name: "swap" }
        Label { x: 76; y: 10; height: 36; font.pixelSize: 28; font.variableAxes: ({ wght: 500, wdth: 78 }); text: I18n.tr("Sortiert nach") }
        Label { x: 76; y: 44; height: 40; font.pixelSize: 32; font.variableAxes: ({ wght: 800, wdth: 80 }); text: I18n.tr(bar.sortText) }
        MouseArea { id: turn; objectName: "tap"; anchors.fill: parent; onClicked: bar.sortTapped() }
    }
}
