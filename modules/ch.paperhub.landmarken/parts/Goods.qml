import QtQuick
import PaperHub 1.4
import "look.mjs" as Look

// Resources as icons with a number. What is missing is red and underlined. What no longer fits into storage is in a dark box.
Row {
    id: goods
    property var amounts: [0, 0, 0, 0]
    property var missing: [0, 0, 0, 0]
    property bool signed: false
    property bool all: false            // also show zeros
    property int full: 999              // from this amount on the storage is full
    property int size: 40
    property int step: 0                // fixed width per resource
    spacing: 12
    Repeater {
        model: ["holz", "stein", "nahrung", "gold"]
        Row {
            id: one
            required property string modelData
            required property int index
            readonly property int amount: goods.amounts[index]
            readonly property bool lacking: goods.missing[index] > 0
            readonly property bool brimming: amount >= goods.full
            objectName: brimming ? "voll." + modelData : ""
            visible: goods.all || amount !== 0
            width: goods.step > 0 ? goods.step : implicitWidth
            spacing: 4
            Sign { name: one.modelData; size: goods.size }
            Label {
                height: goods.size
                leftPadding: one.brimming ? 5 : 0; rightPadding: leftPadding
                text: I18n.tr(goods.signed && one.amount > 0 ? "+" + one.amount : one.amount < 0 ? "−" + -one.amount : one.amount)
                font.pixelSize: Math.max(28, goods.size * 0.85)
                font.variableAxes: ({ wght: 700, wdth: 85 })
                font.underline: one.lacking
                color: one.brimming ? Look.PLATE : one.lacking ? Look.RED : Theme.ink
                Rectangle { z: -1; visible: one.brimming; anchors.fill: parent; radius: 6; color: Theme.ink }
            }
        }
    }
}