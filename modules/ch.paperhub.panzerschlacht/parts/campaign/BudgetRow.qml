import QtQuick
import PaperHub 1.4
import "style.mjs" as Style

// One of the three budgets from budgetsOf() as a row below StatRow. The line in the bar is the limit: unlike with
// the values, "full" is not good here. What lies above it is hatched, and below it the consequence is stated in words.
Item {
    id: row
    property string label
    property string value               // "18.2 t von 20 t"
    property string note
    property real share: 0              // Consumption divided by limit, may be above 1
    property bool ok: true
    property bool onDark: false
    property int labelWidth: 230
    property int valueWidth: 200
    readonly property real mark: 0.8    // Position of the limit in the bar, above it there is room for overload
    readonly property color front: onDark ? Style.C.sandLight : Style.C.ink
    implicitWidth: 660
    implicitHeight: ok ? 44 : 80
    Label {
        width: row.labelWidth - 12; height: 44
        font.pixelSize: 32
        font.variableAxes: ({ wght: 550, wdth: 82 })
        fontSizeMode: Text.HorizontalFit
        minimumPixelSize: 28
        color: row.front
        text: I18n.tr(row.label)
    }
    Bar { x: row.labelWidth; y: 8; width: parent.width - x - row.valueWidth; share: row.share * row.mark; mark: row.mark }
    Label {
        x: parent.width - width; width: row.valueWidth - 14; height: 44
        horizontalAlignment: Text.AlignRight
        font.pixelSize: 32
        font.variableAxes: ({ wght: 750, wdth: 78 })
        fontSizeMode: Text.HorizontalFit
        minimumPixelSize: 28
        color: row.front
        text: I18n.tr(row.value)
    }
    Sign { visible: !row.ok; x: words.x - 42; y: 44; width: 30; height: 30; name: "warn"; tint: row.front }
    Label {
        id: words
        visible: !row.ok
        x: Math.max(42, Math.min(row.labelWidth + 42, parent.width - Math.ceil(implicitWidth))); y: 41; width: parent.width - x; height: 36     // Long consequences move below the name
        font.pixelSize: 28
        font.variableAxes: ({ wght: 700, wdth: 78 })
        color: row.front
        text: I18n.tr(row.note)
    }
}
