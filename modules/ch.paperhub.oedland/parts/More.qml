import QtQuick
import PaperHub 1.4
import "look.mjs" as Look

// footer of a list that pages on when tapped
Item {
    id: more
    property string text
    height: 44
    Rectangle { width: parent.width; height: 2; color: Look.C.line }
    Sign { x: 2; anchors.verticalCenter: parent.verticalCenter; size: 30; name: "weiter" }
    Txt { x: 42; width: parent.width - x; height: parent.height; role: "strong"; size: 28; text: I18n.tr(more.text); wrapMode: Text.NoWrap; elide: Text.ElideRight }
}
