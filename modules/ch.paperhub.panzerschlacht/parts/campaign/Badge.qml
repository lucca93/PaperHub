import QtQuick
import PaperHub 1.4
import "style.mjs" as Style

// Small label for a status. Never colour alone: always with a word, with a sign where needed.
Rectangle {
    id: badge
    property string text
    property string sign                // Name from Sign, empty = none
    property string tone: "stahl"       // "stahl", "oliv", "rost", "gelb", "hell"
    property real lines: 1              // Line spacing, tighter for a two-line label
    readonly property bool pale: tone === "gelb" || tone === "hell"
    readonly property color front: pale ? Style.C.ink : Style.C.white
    implicitWidth: content.width + 24
    implicitHeight: 44
    radius: 6
    color: ({ stahl: Style.C.steelDark, oliv: Style.C.oliveDark, rost: Style.C.rust, gelb: Style.C.yellow, hell: Style.C.white })[tone]
    border.color: pale ? Style.C.ink : Style.C.sandLight
    border.width: 3
    Row {
        id: content
        anchors.centerIn: parent
        spacing: 8
        Sign { visible: badge.sign !== ""; anchors.verticalCenter: parent.verticalCenter; width: 26; height: 26; name: badge.sign; tint: badge.front }
        Label { visible: badge.text !== ""; font.pixelSize: 28; lineHeight: badge.lines; font.variableAxes: ({ wght: 700, wdth: 78 }); color: badge.front; text: I18n.tr(badge.text) }
    }
}
