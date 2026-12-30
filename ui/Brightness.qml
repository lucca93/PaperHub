import QtQuick
import PaperHub 1.4
import PaperHub.Host 1.0

// Front light: tap a level directly or step with "−" and "+". The value applies to
// the hub and all games. Fast repetition stays possible, hence no input lock.
Item {
    id: light
    readonly property int cell: 72      // Width of one level
    height: Theme.touch
    visible: Power.dimmable

    Column {
        anchors.verticalCenter: parent.verticalCenter
        Label { role: "heading"; text: I18n.tr("Helligkeit") }
        Label { objectName: "light.failed"; visible: Power.lightFailed; role: "caption"; color: Theme.red; text: I18n.tr("Nicht geändert") }
    }
    Row {
        anchors.right: parent.right
        spacing: Theme.gap
        ActionButton { objectName: "light.less"; kind: "secondary"; width: 160; textSize: 60; text: "\u2212"; enabled: Power.brightness > 0; onClicked: Power.brightness-- }
        Item {
            width: light.cell * Power.brightnessSteps; height: Theme.touch
            Repeater {
                model: Power.brightnessSteps
                Rectangle {
                    required property int index
                    x: index * light.cell + 8; anchors.verticalCenter: parent.verticalCenter
                    width: light.cell - 16; height: 56
                    color: index < Power.brightness ? Theme.ink : Theme.white
                    border.color: Theme.ink; border.width: 3
                }
            }
            MouseArea {
                objectName: "light.bars"
                anchors.fill: parent
                onClicked: mouse => Power.brightness = Math.max(1, Math.min(Power.brightnessSteps, Math.floor(mouse.x / light.cell) + 1))
            }
        }
        Label { objectName: "light.value"; width: 120; height: Theme.touch; horizontalAlignment: Text.AlignHCenter; text: I18n.tr(Power.brightness > 0 ? Math.round(100 * Power.brightness / Power.brightnessSteps) + " %" : "Aus") }
        ActionButton { objectName: "light.more"; kind: "secondary"; width: 160; textSize: 60; text: "+"; enabled: Power.brightness < Power.brightnessSteps; onClicked: Power.brightness++ }
    }
}
