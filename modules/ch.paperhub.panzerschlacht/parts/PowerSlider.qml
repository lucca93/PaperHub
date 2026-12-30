import QtQuick
import PaperHub 1.0

// Slider for the shot power, 10 to 100. The whole area accepts the finger, moved reports every new number.
// On the handle you drag relatively: touching and trembling change nothing. Next to the handle it jumps to the finger.
Item {
    id: slider
    property int value: 50
    property int minimum: 10
    property int maximum: 100
    readonly property int inset: 34         // Room for half the handle
    readonly property real run: width - 2 * inset
    readonly property int grip: 45          // Surroundings of the handle, 60 wide
    readonly property int slack: 12         // this far the finger may slip on the handle
    property int start: 0
    signal moved(int value)

    width: 520; height: 104
    function place(number) { return inset + (number - minimum) / (maximum - minimum) * run }
    function read(x) { return Math.max(minimum, Math.min(maximum, Math.round(minimum + (x - inset) / run * (maximum - minimum)))) }

    // Tick marks at 10, 20 … 100
    Repeater {
        model: 10
        Rectangle {
            required property int index
            x: slider.place(10 + index * 10) - 2
            y: index % 5 === 4 || index === 0 ? 78 : 84
            width: 4; height: 104 - y
            color: Theme.mist
        }
    }
    Rectangle {
        x: slider.inset - 12; y: 28
        width: slider.run + 24; height: 40
        radius: 8
        color: Theme.ink
        border.color: Theme.white
        border.width: 4
        Rectangle { x: 8; y: 8; width: Math.max(8, slider.place(slider.value) - slider.inset + 4); height: 24; color: Theme.gold }
    }
    Rectangle {
        x: slider.place(slider.value) - width / 2; y: 6
        width: 60; height: 84
        radius: 12
        color: touch.pressed ? Theme.gold : Theme.white
        border.color: Theme.ink
        border.width: 5
        Repeater {
            model: 3
            Rectangle { required property int index; x: 17 + index * 11; y: 22; width: 4; height: 40; color: Theme.ink }
        }
    }
    MouseArea {
        id: touch
        objectName: "tap"
        anchors.fill: parent
        preventStealing: true
        property real from: 0
        property real offset: 0     // Distance of the handle center from the finger
        property bool loose: false  // The handle follows the finger
        function follow(x) {
            const next = slider.read(x + offset)
            if (next !== slider.value) slider.moved(next)
        }
        onPressed: mouse => {
            const middle = slider.place(slider.value)
            slider.start = slider.value
            from = mouse.x
            loose = Math.abs(mouse.x - middle) > slider.grip
            offset = loose ? 0 : middle - mouse.x
            if (loose) follow(mouse.x)
        }
        onPositionChanged: mouse => {
            if (!loose) {
                if (Math.abs(mouse.x - from) < slider.slack) return
                loose = true
            }
            follow(mouse.x)
        }
        onCanceled: if (slider.value !== slider.start) slider.moved(slider.start)
    }
}
