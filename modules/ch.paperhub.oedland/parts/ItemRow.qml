import QtQuick
import PaperHub 1.4
import "look.mjs" as Look

// Row of an item list. view: view. facts: text of the second line. better and gain: comparison with what is worn.
Rectangle {
    id: row
    property var view: null
    property string facts
    property string gain
    property int better: 0
    property string badge                   // short stamp, such as "worn" or a price
    property bool chosen: false
    signal clicked()
    implicitHeight: 128
    color: chosen ? "#F6DDB8" : Look.C.card
    border.color: Look.C.ink
    border.width: chosen ? 5 : 2
    Thing { id: tile; x: 8; y: 8; height: parent.height - 16; width: row.view && row.view.k === "w" ? 208 : height; view: row.view; onClicked: row.clicked() }
    Caption {
        x: tile.x + tile.width + 18
        width: row.width - x - side.width - 34
        anchors.verticalCenter: parent.verticalCenter
        title: row.view ? row.view.title : ""; facts: row.facts
        tone: row.view && Look.rank(row.view) > 0 ? Look.RARITY[Look.rank(row.view)].colour : Look.C.ink
    }
    Column {
        id: side
        anchors { right: parent.right; rightMargin: 20; verticalCenter: parent.verticalCenter }
        spacing: 4
        Verdict { visible: row.gain !== ""; anchors.right: parent.right; better: row.better; text: row.gain }
        Txt { visible: row.badge !== ""; anchors.right: parent.right; role: "strong"; size: 28; text: I18n.tr(row.badge); wrapMode: Text.NoWrap }
    }
    MouseArea { objectName: "tap"; anchors.fill: parent; onClicked: row.clicked() }
}
