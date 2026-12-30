import QtQuick
import PaperHub 1.4
import "look.mjs" as Look

// plate of a module slot on the workbench, with a line to the mounting point on the weapon
Item {
    id: mark
    property var slot: null                 // entry from workbenchView().slots
    property point target                   // mounting point, measured from this plate
    property bool chosen: false
    property string preview                 // name of the module currently fitted as a trial
    readonly property bool above: target.y > height
    readonly property real fromY: above ? height : 0
    readonly property real run: Math.sqrt(Math.pow(target.x - width / 2, 2) + Math.pow(target.y - fromY, 2))
    signal clicked()
    width: 350
    height: 112
    Rectangle {
        x: mark.width / 2; y: mark.fromY - height / 2; width: mark.run; height: mark.chosen ? 6 : 3
        color: mark.chosen ? Look.C.rust : Look.C.ink
        transformOrigin: Item.Left
        antialiasing: true
        rotation: Math.atan2(mark.target.y - mark.fromY, mark.target.x - mark.width / 2) * 180 / Math.PI
    }
    Rectangle { x: mark.target.x - width / 2; y: mark.target.y - height / 2; width: mark.chosen ? 30 : 20; height: width; radius: width / 2; color: mark.chosen ? Look.C.rust : Look.C.card; border.color: Look.C.ink; border.width: 3 }
    Rectangle { anchors.fill: parent; radius: 6; color: mark.chosen ? "#F6DDB8" : Look.C.card; border.color: Look.C.ink; border.width: mark.chosen ? 7 : 3 }
    Sign { id: icon; x: 16; anchors.verticalCenter: parent.verticalCenter; size: 64; name: mark.slot ? "modul-" + mark.slot.slot : ""; opacity: mark.slot && mark.slot.mod ? 1 : 0.55 }
    Column {
        x: 92; width: parent.width - 104; anchors.verticalCenter: parent.verticalCenter
        Txt { width: parent.width; role: "small"; color: Look.C.soft; text: I18n.tr(mark.preview !== "" ? "Vorschau" : mark.slot ? mark.slot.name : ""); wrapMode: Text.NoWrap; elide: Text.ElideRight }
        Txt {
            width: parent.width; role: "strong"; size: 30; wrapMode: Text.NoWrap; elide: Text.ElideRight
            text: I18n.tr(mark.preview !== "" ? mark.preview : !mark.slot ? "" : mark.slot.mod ? mark.slot.mod.title : mark.slot.options > 0 ? "leer, " + mark.slot.options + (mark.slot.options === 1 ? " passt" : " passen") : "leer")
            color: mark.preview !== "" ? Look.C.rust : mark.slot && mark.slot.mod ? Look.RARITY[Look.rank(mark.slot.mod)].colour : Look.C.soft
        }
    }
    MouseArea { objectName: "tap"; anchors.fill: parent; onClicked: mark.clicked() }
}
