import QtQuick
import PaperHub 1.4

// Belt on the way: a tap uses the pouch. What it does is shown on the button beforehand
Row {
    id: belt
    property var game: null
    property var slots: []
    width: 1524
    spacing: 12
    Repeater {
        model: belt.slots
        Key {
            required property var modelData
            objectName: "tour.mittel." + modelData.at
            width: Math.floor((belt.width - (belt.slots.length - 1) * belt.spacing) / belt.slots.length); height: 116; size: 30
            text: modelData.id ? I18n.tr(modelData.name) + " × " + modelData.n : "Leeres Fach"; sub: modelData.effect; reason: modelData.id ? modelData.reason : ""; enabled: modelData.can
            onClicked: belt.game.act(modelData.action)
        }
    }
}
