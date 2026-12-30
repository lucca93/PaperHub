import QtQuick
import PaperHub 1.5

// Chart of a player with a title row. Position and size depend only on side.
Item {
    id: water
    property int side: 0            // 0 left, 1 right
    property string name
    property string tag             // golden plate, empty = none
    property string remaining       // ship count in the same spot when there is no plate
    property alias chart: chart

    x: side === 0 ? 36 : 1096; y: 14
    width: 1028; height: 1110

    Label {
        objectName: "title." + water.side
        width: 830; height: 78
        role: "chart"
        font.pixelSize: 60
        fontSizeMode: Text.HorizontalFit
        minimumPixelSize: 46
        font.weight: chart.active ? 700 : 500
        font.variableAxes: ({ wght: chart.active ? 700 : 500 })
        color: chart.active ? Theme.ink : Theme.muted
        elide: Text.ElideRight
        text: I18n.format("Gewässer von %1", [I18n.playerName(water.name)])
    }
    Rectangle {
        visible: water.tag !== ""
        anchors.right: parent.right
        y: 16
        width: 176; height: 50
        color: Theme.gold
        Label {
            anchors.centerIn: parent
            role: "caption"
            font.pixelSize: 32
            text: I18n.tr(water.tag)
        }
    }
    Label {
        objectName: "remaining." + water.side
        visible: water.tag === ""
        anchors.right: parent.right
        y: 16; height: 50
        font.pixelSize: 32
        color: Theme.muted
        text: I18n.tr(water.remaining)
    }
    SeaChart {
        id: chart
        objectName: "chart." + water.side
        anchors.horizontalCenter: parent.horizontalCenter
        y: 82
        cell: Math.floor((water.width - 2 * margin) / size)
        chartSeed: water.side
    }
}
