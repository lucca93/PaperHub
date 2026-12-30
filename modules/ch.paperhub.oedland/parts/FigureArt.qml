import QtQuick
import "look.mjs" as Look
import "figurbild.mjs" as Plan

// Standing person with the worn clothing as layers. equip: { slot: item or null }
Item {
    id: figure
    property var equip: ({})
    readonly property real unit: Math.min(width / 640, height / 1120)
    readonly property real left0: (width - 640 * unit) / 2
    implicitWidth: 640
    implicitHeight: 1120
    Repeater {
        model: Plan.figureLayers(figure.equip)
        Image {
            required property var modelData
            x: figure.left0 + modelData.x * figure.unit
            y: modelData.y * figure.unit
            width: modelData.w * figure.unit
            height: modelData.h * figure.unit
            source: Look.art(modelData.src)
            smooth: true
        }
    }
}
