import QtQuick
import PaperHub 1.4
import "style.mjs" as Style

// Row with a sign on the left and wrapping text: goal, weather, restriction, bonus goal, reason.
// The sign is picture (file from art/campaign), sign (name from Sign) or extra (box of a bonus goal).
Item {
    id: row
    property string text
    property string picture
    property string sign
    property color tint: Style.C.ink
    property bool extra: false          // Bonus goal: box according to mark
    property bool done: false
    property string mark: done ? "erfuellt" : "offen"       // as in TickBox
    property int size: 32
    property int strength: 550
    property int icon: 44
    property color front: Style.C.ink
    implicitWidth: 554
    implicitHeight: Math.max(icon, words.implicitHeight)
    Image {
        visible: row.picture !== ""
        width: row.icon; height: row.icon
        source: row.picture === "" ? "" : Qt.resolvedUrl("../../art/campaign/" + row.picture)
        sourceSize: Qt.size(row.icon, row.icon)
    }
    Sign { visible: row.sign !== ""; x: 4; y: 4; width: row.icon - 8; height: row.icon - 8; name: row.sign; tint: row.tint }
    TickBox { visible: row.extra; y: 1; mark: row.mark }
    Label {
        id: words
        x: row.icon + 14; width: parent.width - x; height: Math.max(implicitHeight, row.icon)
        wrapMode: Text.WordWrap
        font.pixelSize: row.size
        lineHeight: 0.92
        font.variableAxes: ({ wght: row.strength, wdth: 82 })
        color: row.front
        text: I18n.tr(row.text.replace(/EMP-/g, "EMP\u2011").replace(/ %/g, "\u00A0%").replace(/ × /g, "\u00A0×\u00A0"))      // otherwise the line breaks in the middle of the name or before the percent
    }
}
