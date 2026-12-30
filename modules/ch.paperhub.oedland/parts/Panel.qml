import QtQuick
import PaperHub 1.4
import "look.mjs" as Look

// Slip with a title strip. Content lies in an area with a margin (pad).
Item {
    id: panel
    property string title
    property string note                    // on the right in the title strip
    property color tone: Look.C.steel
    property color fill: Look.C.card
    property int pad: 24
    readonly property int bar: title === "" ? 0 : 56
    default property alias content: inner.data
    readonly property alias inner: inner
    implicitHeight: bar + 2 * pad + inner.childrenRect.height
    Rectangle { anchors.fill: parent; color: panel.fill; border.color: Look.C.ink; border.width: 3; radius: 4 }
    Rectangle {
        visible: panel.bar > 0
        width: parent.width
        height: panel.bar
        radius: 4
        color: panel.tone
        border.color: Look.C.ink
        border.width: 3
        Txt { x: 20; height: parent.height; width: parent.width - 40 - noteText.width; role: "label"; size: 30; color: Look.C.card; text: I18n.tr(panel.title); wrapMode: Text.NoWrap; elide: Text.ElideRight }
        Txt { id: noteText; anchors.right: parent.right; anchors.rightMargin: 20; height: parent.height; role: "small"; color: Look.C.card; text: I18n.tr(panel.note); wrapMode: Text.NoWrap }
    }
    Item { id: inner; x: panel.pad; y: panel.bar + panel.pad; width: panel.width - 2 * panel.pad; height: panel.height - panel.bar - 2 * panel.pad }
}
