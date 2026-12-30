import QtQuick
import PaperHub 1.4
import ".."
import "style.mjs" as Style

// Header bar of every campaign page, 2160 × 148: Back and title on the left, then up to four areas, rank and money,
// Pause on the right. "Back" and "Pause" are 300 × 116 and lie in the same place on every page of the game
// (x 60 and x 1800, y 16 instead of 40, because the campaign pages start at y 170).
Rectangle {
    id: bar
    property string title
    property string note                // second line below the title
    property bool canBack: true
    property var areas: []              // [{ id, text, sign, count }], count > 0 shows a number, such as free points
    property string current             // Id of the open area
    property int money: -1              // below 0 = do not show
    property var rank: null             // rankProgress(xp), null = do not show
    signal back()
    signal pauseRequested()
    signal go(string page)

    width: 2160; height: 148
    color: Style.C.steelDark
    Rectangle { y: parent.height - 14; width: parent.width; height: 14; color: Style.C.olive }
    Rectangle { y: parent.height - 4; width: parent.width; height: 4; color: Style.C.ink }

    Key { objectName: "top.back"; visible: bar.canBack; x: Theme.margin; y: 16; width: 300; glyph: "left"; glyphSize: 40; text: "Zurück"; onClicked: bar.back() }
    Key { id: pause; objectName: "top.pause"; x: parent.width - width - Theme.margin; y: 16; width: 300; glyph: "pause"; glyphSize: 40; text: "Pause"; onClicked: bar.pauseRequested() }
    Title {
        id: titleText
        x: Theme.margin + (bar.canBack ? 324 : 0); y: bar.note === "" ? 9 : 6
        width: nav.x - x - 24; height: bar.note === "" ? Theme.touch : 74
        size: 60
        least: 32
        color: Style.C.white
        text: I18n.tr(bar.title)
    }
    Label {
        visible: bar.note !== ""
        x: titleText.x; y: 78; width: titleText.width; height: 44
        font.pixelSize: 32
        font.variableAxes: ({ wght: 550, wdth: 80 })
        fontSizeMode: Text.HorizontalFit
        minimumPixelSize: 28
        color: Style.C.sand
        text: I18n.tr(bar.note)
    }
    Row {
        id: nav
        x: funds.x - width - (bar.areas.length > 0 ? 24 : 0); y: 16
        spacing: 12
        Repeater {
            model: bar.areas
            Rectangle {
                id: area
                required property var modelData
                readonly property bool chosen: modelData.id === bar.current
                readonly property color front: chosen || touch.pressed ? Style.C.ink : Style.C.sandLight
                objectName: "top.area." + modelData.id
                width: 172; height: Theme.touch
                radius: 10
                color: chosen ? Style.C.sand : touch.pressed ? Style.C.white : Style.C.oliveDark
                border.color: chosen ? Style.C.yellow : Style.C.sandLight
                border.width: chosen ? 8 : 3
                Sign { anchors.horizontalCenter: parent.horizontalCenter; y: 14; width: 44; height: 44; name: area.modelData.sign || ""; tint: area.front }
                Label {
                    x: 8; y: 60; width: parent.width - 16; height: 46
                    horizontalAlignment: Text.AlignHCenter
                    font.pixelSize: 32
                    font.variableAxes: ({ wght: 700, wdth: area.modelData.text.length > 10 ? 70 : 78 })
                    fontSizeMode: Text.HorizontalFit
                    minimumPixelSize: 28
                    color: area.front
                    text: I18n.tr(area.modelData.text)
                }
                CountMark { x: parent.width - width - 12; y: 12; count: area.modelData.count || 0 }
                MouseArea { id: touch; objectName: "tap"; anchors.fill: parent; enabled: !area.chosen; onClicked: bar.go(area.modelData.id) }
            }
        }
    }
    // Rank above money: next to the wide corner buttons there is no room for both side by side.
    Column {
        id: funds
        x: pause.x - width - 24; y: 16 + Math.round((Theme.touch - height) / 2)
        spacing: 4
        RankPlate { onDark: true; rank: bar.rank }
        Money { objectName: "top.money"; visible: bar.money >= 0; onDark: true; size: 38; amount: bar.money }
    }
}
