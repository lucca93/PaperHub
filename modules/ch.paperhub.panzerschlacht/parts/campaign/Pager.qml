import QtQuick
import PaperHub 1.4
import ".."
import "style.mjs" as Style

// Paging bar instead of scrolling. The buttons stay in their place, even when they are disabled.
Item {
    id: pager
    property int page: 0                // from 0
    property int pages: 1
    property string note                // short second line, such as "42 Teile"
    property bool onDark: false
    signal turned(int page)
    visible: pages > 1
    implicitWidth: 640
    implicitHeight: 104
    component Turn: Key { faint: Style.C.steelLight; width: 200; height: pager.height; onDark: pager.onDark; stacked: true; glyphSize: 36; textSize: 28 }
    Turn { objectName: pager.objectName + ".back"; enabled: pager.page > 0; glyph: "left"; text: "Vorige Seite"; onClicked: pager.turned(pager.page - 1) }
    Column {
        x: 208; width: parent.width - 416
        anchors.verticalCenter: parent.verticalCenter
        Label {
            width: parent.width
            horizontalAlignment: Text.AlignHCenter
            font.pixelSize: 38
            font.variableAxes: ({ wght: 700, wdth: 82 })
            color: pager.onDark ? Style.C.sandLight : Style.C.ink
            text: I18n.tr((pager.page + 1) + " / " + pager.pages)
        }
        Label {
            visible: pager.note !== ""
            width: parent.width
            horizontalAlignment: Text.AlignHCenter
            font.pixelSize: 28
            font.variableAxes: ({ wght: 500, wdth: 82 })
            color: pager.onDark ? Style.C.steelLight : Style.C.muted
            text: I18n.tr(pager.note)
        }
    }
    Turn { objectName: pager.objectName + ".next"; x: parent.width - width; enabled: pager.page < pager.pages - 1; glyph: "right"; text: "Nächste Seite"; onClicked: pager.turned(pager.page + 1) }
}
