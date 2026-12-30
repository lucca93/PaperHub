import QtQuick
import PaperHub 1.4
import PaperHub.Host 1.0
import ".."
import "style.mjs" as Style

// Selection panel over the console, 2160 × 410. The field stays clear. Basis of ArsenalSheet and AbilitySheet.
// "Close" lies at the top left, where the console only has the crest. On the left the details of the choice, next to it the cards.
// If a panel has more cards than places, you page at the top right.
Rectangle {
    id: tray
    property string title
    property var entries: []        // [{ id, title, note, count, reason, picture }]
    property var slots: []          // [column, row], column -1 = narrow column before the others. Without them the details have more room
    property int wide: 406
    property string chosen
    property var shown: null        // { picture, title, text } for the choice
    property string hint            // Text without a choice
    property bool confirms: false   // "Use" as a second step
    property int page: 0
    readonly property int pages: Math.max(1, Math.ceil(entries.length / slots.length))
    readonly property bool narrow: slots.some(slot => slot[0] < 0)
    readonly property var visibleEntries: entries.slice(page * slots.length, (page + 1) * slots.length)
    signal picked(string id)
    signal confirmed()
    signal closed()
    signal leafed()                 // paged: a new picture

    width: 2160; height: 410
    color: Theme.ink
    Component.onCompleted: Input.hold(500)  // the second tap of a double tap should select nothing
    MouseArea { anchors.fill: parent }      // nothing underneath reachable

    Label { objectName: "tray.title"; x: 354; y: 8; width: 376; height: 100; role: "title"; font.pixelSize: 60; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 38; color: Theme.white; text: I18n.tr(tray.title) }
    Key {
        faint: Style.C.steelLight
        objectName: "tray.use"
        visible: tray.confirms
        x: 744; y: 6; width: 550; height: 106
        tone: "gold"
        enabled: tray.chosen !== ""
        glyph: "skill"
        textSize: 46
        text: "Einsetzen"
        onClicked: tray.confirmed()
    }
    Key { objectName: "tray.close"; x: 30; y: 6; width: 300; height: 106; text: "Schliessen"; onClicked: tray.closed() }
    Key { faint: Style.C.steelLight; objectName: "tray.back"; visible: tray.pages > 1; x: 1716; y: 6; width: 142; height: 106; enabled: tray.page > 0; textSize: 30; text: "Vorige\nSeite"; onClicked: { tray.page -= 1; tray.leafed() } }
    Label {
        objectName: "tray.page"
        visible: tray.pages > 1
        x: 1862; y: 6; width: 122; height: 106
        horizontalAlignment: Text.AlignHCenter
        font.pixelSize: 38
        font.variableAxes: ({ wght: 700, wdth: 85 })
        color: Theme.white
        text: I18n.tr((tray.page + 1) + " / " + tray.pages)
    }
    Key { faint: Style.C.steelLight; objectName: "tray.next"; visible: tray.pages > 1; x: 1988; y: 6; width: 142; height: 106; enabled: tray.page < tray.pages - 1; textSize: 30; text: "Nächste\nSeite"; onClicked: { tray.page += 1; tray.leafed() } }
    Rectangle { x: 30; y: 117; width: 2100; height: 2; color: Theme.muted }

    Item {
        objectName: "tray.about"
        x: 30; y: 126; width: (tray.narrow ? 474 : 856) - x; height: 262
        Image {
            visible: tray.shown !== null
            width: 92; height: 92
            source: tray.shown === null ? "" : tray.shown.picture
            sourceSize: Qt.size(92, 92)
        }
        Label {
            visible: tray.shown !== null
            x: 106; width: parent.width - x; height: 92
            wrapMode: Text.WordWrap
            font.pixelSize: tray.narrow ? 34 : 48
            lineHeight: 0.9
            font.variableAxes: ({ wght: 750, wdth: 75 })
            color: Theme.gold
            text: I18n.tr(tray.shown === null ? "" : tray.shown.title)
        }
        Label {
            objectName: "tray.hint"
            y: tray.shown === null ? 0 : 100; width: parent.width; height: 262 - y
            verticalAlignment: Text.AlignTop
            wrapMode: Text.WordWrap
            fontSizeMode: Text.Fit
            minimumPixelSize: 28
            font.pixelSize: tray.narrow ? 32 : 38
            lineHeight: 0.95
            font.variableAxes: ({ wght: 500, wdth: 80 })
            color: Theme.white
            text: I18n.tr(tray.shown === null ? tray.hint : tray.shown.text)
        }
    }
    Repeater {
        model: tray.visibleEntries
        TrayTile {
            required property var modelData
            required property int index
            readonly property var slot: tray.slots[index]
            objectName: "tile." + modelData.id
            x: slot[0] < 0 ? 498 : 880 + slot[0] * (tray.wide + 16); y: 126 + slot[1] * 136
            width: slot[0] < 0 ? 366 : tray.wide
            title: modelData.title
            note: modelData.note
            count: modelData.count
            reason: modelData.reason
            picture: modelData.picture
            chosen: tray.chosen === modelData.id
            onClicked: tray.picked(modelData.id)
        }
    }
}
