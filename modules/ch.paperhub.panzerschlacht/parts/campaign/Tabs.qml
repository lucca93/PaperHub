import QtQuick
import PaperHub 1.4
import ".."
import "style.mjs" as Style

// Row of tabs within a page. The chosen tab is light and merges into the panel below.
Item {
    id: tabs
    property var options: []            // [{ value, text, sign, picture, count, lock }], only value and text are needed
    property var value
    signal picked(var value)
    readonly property real cell: options.length > 0 ? (width + 12) / options.length : 0
    implicitWidth: 1200
    implicitHeight: Theme.touch

    Rectangle { y: parent.height - 6; width: parent.width; height: 6; color: Style.C.ink }
    Repeater {
        model: tabs.options
        Rectangle {
            id: tab
            required property var modelData
            required property int index
            readonly property bool chosen: tabs.value === modelData.value
            readonly property bool locked: modelData.lock === true
            readonly property string sign: locked ? "lock" : modelData.sign || ""
            readonly property string picture: locked ? "" : String(modelData.picture || "")
            readonly property color front: locked ? Style.C.muted : chosen || touch.pressed ? Style.C.ink : Style.C.sandLight
            objectName: tabs.objectName + "." + modelData.value
            x: index * tabs.cell
            y: chosen ? 0 : 10
            width: tabs.cell - 12; height: tabs.height - y
            topLeftRadius: 12; topRightRadius: 12
            color: locked ? Style.C.sand : chosen ? Style.C.sandLight : touch.pressed ? Style.C.white : Style.C.steelDark
            border.color: locked ? Style.C.line : Style.C.ink
            border.width: 4
            Rectangle { visible: tab.chosen; x: 4; y: 4; width: parent.width - 8; height: 10; topLeftRadius: 8; topRightRadius: 8; color: Style.C.yellow }
            Rectangle { visible: tab.chosen; x: 4; y: parent.height - 6; width: parent.width - 8; height: 6; color: tab.color }
            Row {
                anchors.horizontalCenter: parent.horizontalCenter
                y: (tab.height - height) / 2 + (tab.chosen ? 3 : 0)
                spacing: 10
                Image { visible: tab.picture !== ""; anchors.verticalCenter: parent.verticalCenter; width: 46; height: 46; source: tab.picture; sourceSize: Qt.size(46, 46) }
                Sign { visible: tab.sign !== ""; anchors.verticalCenter: parent.verticalCenter; width: 38; height: 38; name: tab.sign; tint: tab.front }
                NameLabel {
                    id: caption
                    readonly property int most: tab.width - 20 - (tab.picture !== "" ? 56 : 0) - (tab.sign !== "" ? 48 : 0) - (mark.visible ? mark.width + 10 : 0)
                    anchors.verticalCenter: parent.verticalCenter
                    width: Math.min(most, Math.ceil(wish.advanceWidth) + 2)
                    size: 32
                    strength: 700
                    color: tab.front
                    text: I18n.tr(tab.modelData.text)
                }
                CountMark { id: mark; anchors.verticalCenter: parent.verticalCenter; count: tab.modelData.count || 0 }
            }
            TextMetrics { id: wish; font.family: Theme.sans; font.pixelSize: 32; font.weight: 700; font.variableAxes: ({ wght: 700, wdth: 85 }); text: caption.text }
            MouseArea { id: touch; objectName: "tap"; anchors.fill: parent; enabled: !tab.chosen && !tab.locked; onClicked: tabs.picked(tab.modelData.value) }
        }
    }
}
