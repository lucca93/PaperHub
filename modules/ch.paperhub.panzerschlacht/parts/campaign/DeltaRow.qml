import QtQuick
import PaperHub 1.4
import "style.mjs" as Style

// A value before and after: direction as a sign, both figures, bar and difference.
// The height follows the content. Style.deltaRows() supplies entries.
Item {
    id: row
    property string label
    property string from                // Figure before
    property string to                  // Figure after
    property string text                // Difference, such as "+12 LP", or a sentence
    property int better: 0              // 1 better, -1 worse, 0 neither
    property bool changed: true
    property real shareFrom: -1         // Shares for the bar, below 0 = no bar
    property real shareTo: -1
    property bool onDark: false
    readonly property bool barred: shareFrom >= 0 && shareTo >= 0
    readonly property color front: onDark ? Style.C.sandLight : Style.C.ink
    readonly property int start: 58
    // If both figures do not fit next to the name, the sentence is enough. If it is missing, they are stacked.
    readonly property bool roomy: start + name.implicitWidth + 24 + pair.width <= width
    readonly property bool stacked: !roomy && (barred || text === "")
    implicitWidth: 640
    implicitHeight: 44 + (stacked ? stack.implicitHeight : 0) + (barred ? 42 : words.visible ? words.implicitHeight + 4 : 0)

    Rectangle {
        width: 44; height: 44; radius: 6
        color: !row.changed || row.better === 0 ? "transparent" : row.better > 0 ? Style.C.green : Style.C.red
        border.color: !row.changed ? Style.C.line : row.better === 0 ? row.front : Style.C.ink
        border.width: 3
        Sign {
            anchors.centerIn: parent
            width: 28; height: 28
            name: !row.changed ? "same" : row.better > 0 ? "up" : row.better < 0 ? "down" : "swap"
            tint: !row.changed ? Style.C.line : row.better === 0 ? row.front : Style.C.white
        }
    }
    Label {
        id: name
        x: row.start; width: parent.width - x; height: 44
        font.pixelSize: 32
        font.variableAxes: ({ wght: 600, wdth: 82 })
        color: row.front
        text: I18n.tr(row.label)
    }
    component Value: Label {
        property bool old: false
        font.pixelSize: 32
        font.variableAxes: ({ wght: old ? 500 : 800, wdth: 78 })
        color: !old ? row.front : row.onDark ? Style.C.steelLight : Style.C.muted
    }
    Row {
        id: pair
        visible: row.roomy
        x: parent.width - width
        spacing: 12
        Value { visible: row.changed; height: 44; old: true; text: row.from }
        Sign { visible: row.changed; y: 10; width: 26; height: 26; name: "arrow"; tint: row.front }
        Value { height: 44; text: row.to }
    }
    Column {
        id: stack
        visible: row.stacked
        x: row.start; y: 44
        width: parent.width - x
        Value { visible: row.changed; width: parent.width; wrapMode: Text.WordWrap; lineHeight: 0.94; old: true; text: "bisher " + row.from }
        Value { width: parent.width; wrapMode: Text.WordWrap; lineHeight: 0.94; text: row.changed ? "neu " + row.to : row.to }
    }
    Bar {
        visible: row.barred
        x: row.start; y: parent.height - height - 6
        width: parent.width - x - 150
        share: row.shareTo
        from: row.changed ? row.shareFrom : -1
    }
    Label {
        visible: row.barred && row.text !== ""
        x: parent.width - width; y: parent.height - height
        width: 138; height: 40
        horizontalAlignment: Text.AlignRight
        font.pixelSize: 32
        font.variableAxes: ({ wght: 750, wdth: 76 })
        fontSizeMode: Text.HorizontalFit
        minimumPixelSize: 28
        color: row.front
        text: I18n.tr(row.text)
    }
    Label {
        id: words
        visible: !row.barred && row.text !== ""
        x: row.start; y: parent.height - height
        width: parent.width - x
        wrapMode: Text.WordWrap
        font.pixelSize: 28
        lineHeight: 0.94
        font.variableAxes: ({ wght: 500, wdth: 84 })
        color: row.front
        text: I18n.tr(row.text)
    }
}
