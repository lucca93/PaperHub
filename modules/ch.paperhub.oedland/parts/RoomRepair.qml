import QtQuick
import PaperHub 1.4
import "../rules/handwerk.mjs" as Craft
import "../rules/kern.mjs" as Kern
import "look.mjs" as Look

// Forge: repair worn and stored items, individually or all
Item {
    id: box
    property var game: null
    readonly property var view: game && game.life ? Craft.repairView(game.life) : null
    readonly property int per: 8
    component Shelf: Item {
        id: shelf
        property var group: null
        property int leaf: 0
        readonly property int leaves: group ? Math.max(1, Math.ceil(group.rows.length / box.per)) : 1
        readonly property int at: Math.min(leaf, leaves - 1)
        width: 752; height: 1370
        Rectangle { width: parent.width; height: 56; color: Look.C.steel; Txt { x: 20; width: 460; height: 56; verticalAlignment: Text.AlignVCenter; role: "label"; size: 30; color: Look.C.card; text: I18n.tr(shelf.group ? shelf.group.name : ""); wrapMode: Text.NoWrap } Txt { anchors { right: parent.right; rightMargin: 20 } height: 56; verticalAlignment: Text.AlignVCenter; role: "small"; color: Look.C.card; text: I18n.tr(box.view ? box.view.cutText.replace(" als sonst", ", alles zusammen") : ""); wrapMode: Text.NoWrap } }
        Txt { visible: shelf.group !== null && shelf.group.rows.length === 0; y: 90; width: parent.width; role: "quote"; color: Look.C.soft; text: I18n.tr("Alles heil. Der Hammer ruht.") }
        Column {
            y: 66; width: parent.width; spacing: 8
            Repeater {
                model: shelf.group ? shelf.group.rows.slice(shelf.at * box.per, (shelf.at + 1) * box.per) : []
                Rectangle {
                    id: line
                    required property var modelData
                    width: 752; height: 124; color: Look.C.card; border.width: 3; border.color: Look.C.ink
                    Thing { x: 10; y: 10; width: 104; height: 104; view: line.modelData }
                    Txt { id: called; x: 130; y: lineCount > 1 ? 4 : 14; width: 400; role: "strong"; size: 30; text: I18n.tr(line.modelData.title); maximumLineCount: 2; elide: Text.ElideRight; lineHeight: 0.84 }
                    Meter { x: 130; y: called.lineCount > 1 ? 80 : 70; width: 300; height: 32; value: line.modelData.percent; maximum: 100; tone: line.modelData.percent < 35 ? Look.C.bad : Look.C.steel }
                    Txt { x: 440; y: called.lineCount > 1 ? 74 : 64; width: 94; height: 44; verticalAlignment: Text.AlignVCenter; role: "strong"; size: 28; text: I18n.tr(line.modelData.percent + " %"); wrapMode: Text.NoWrap }
                    Key { objectName: "raum.reparieren." + line.modelData.id; x: 540; y: 12; width: 200; height: 100; size: 30; text: Kern.thousands(line.modelData.money); sub: "Marken"; enabled: line.modelData.can; onClicked: box.game.act({ type: "werk.reparieren", id: line.modelData.id }) }
                }
            }
        }
        Pager { visible: shelf.leaves > 1; y: 1126; page: shelf.at; pages: shelf.leaves; onTurned: to => shelf.leaf = to }
    }
    Shelf { id: worn; group: box.view ? box.view.worn : null }
    Shelf { id: stored; x: 772; group: box.view ? box.view.store : null }
    Key { objectName: "raum.alles.getragen"; y: 1250; width: 752; height: 120; kind: "main"; text: "Getragenes reparieren"; sub: box.view && box.view.worn.money ? Kern.thousands(box.view.worn.money) + " Marken" : ""; enabled: box.view !== null && box.view.worn.can; reason: box.view ? box.view.worn.reason : ""; onClicked: box.game.act({ type: "werk.reparieren", alles: true }) }
    Key { objectName: "raum.alles.lager"; x: 772; y: 1250; width: 752; height: 120; text: "Alles im Lager reparieren"; sub: box.view && box.view.store.money ? Kern.thousands(box.view.store.money) + " Marken" : ""; enabled: box.view !== null && box.view.store.can; reason: box.view ? box.view.store.reason : ""; onClicked: box.game.act({ type: "werk.reparieren", alles: "lager" }) }
}
