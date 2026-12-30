import QtQuick
import PaperHub 1.4
import "look.mjs" as Look

// Tile of an item: image on the tone of its rarity, symbol, level, mark dots.
// view: view from itemView or listView, null = empty slot (then hint and symbol of the slot)
Rectangle {
    id: tile
    property var view: null
    property string hint                    // name of the empty slot
    property string sign                    // symbol of the empty slot
    property bool chosen: false
    property bool plain: false              // without level and mark dots
    readonly property bool wide: width > height * 1.4
    signal clicked()
    width: 150
    height: 150
    color: view ? Look.RARITY[Look.rank(view)].tint : "transparent"
    border.color: chosen ? Look.C.ochre : view ? Look.RARITY[Look.rank(view)].colour : Look.C.line
    border.width: chosen ? 10 : view ? 5 : 3

    ThingArt {
        visible: tile.view !== null
        // The rarity symbol is at the top left, so the image moves slightly to the bottom right
        x: tile.wide ? 8 : tile.width * 0.14
        y: tile.wide ? 8 : tile.height * 0.16
        width: tile.width - x - 8
        height: tile.height - y - 8
        view: tile.view
    }
    // Unique items take the image of their base item. The double frame tells them apart from it
    Rectangle { visible: tile.view !== null && Look.rank(tile.view) === 5; anchors.fill: parent; anchors.margins: tile.border.width + 4; color: "transparent"; border.width: 2; border.color: tile.border.color }
    Rectangle { visible: tile.view !== null; x: tile.border.width; y: x; width: 50 - 2 * x; height: width; radius: width / 2; color: tile.color }
    Column {
        visible: tile.view === null
        anchors.centerIn: parent
        width: parent.width - 12
        Sign { visible: tile.sign !== ""; anchors.horizontalCenter: parent.horizontalCenter; name: tile.sign; size: Math.min(64, tile.height - 60); opacity: 0.5 }
        Txt { visible: tile.hint !== ""; width: parent.width; horizontalAlignment: Text.AlignHCenter; role: "small"; color: Look.C.soft; text: I18n.tr(tile.hint); maximumLineCount: 2; elide: Text.ElideRight }
    }
    RarityMark { visible: tile.view !== null; x: 8; y: 8; size: 34; level: tile.view ? Look.rank(tile.view) : -1 }
    Rectangle {
        visible: !tile.plain && tile.view !== null && tile.view.lv > 0
        anchors { right: parent.right; bottom: parent.bottom; margins: 5 }
        width: level.implicitWidth + 14; height: 36
        color: Look.C.card
        Txt { id: level; anchors.centerIn: parent; role: "num"; size: 28; text: I18n.tr(tile.view && tile.view.lv ? tile.view.lv : ""); wrapMode: Text.NoWrap }
    }
    Sign { visible: !tile.plain && tile.view !== null && tile.view.fav === true; anchors { right: parent.right; top: parent.top; margins: 6 } name: tile.view !== null && tile.view.fav === true ? "liebling" : ""; size: 38 }
    Sign { visible: !tile.plain && tile.view !== null && (tile.view.dur !== null && typeof tile.view.dur === "object" ? tile.view.dur.broken : tile.view.durMax > 0 && tile.view.dur <= 0); anchors { left: parent.left; bottom: parent.bottom; margins: 6 } name: "kaputt"; size: 44 }
    MouseArea { objectName: "tap"; anchors.fill: parent; onClicked: tile.clicked() }
}
