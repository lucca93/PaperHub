import QtQuick
import PaperHub 1.4
import ".."
import "style.mjs" as Style
import "perkview.mjs" as View

// A skill as a switch in the wiring diagram, 226 × 96. The state shows in brightness, frame and sign:
// learned = dark with a check mark, possible = white with a thick frame and a plus, points missing = white with a thin frame,
// locked = grey with a lock, excluded = hatched with a cross.
Rectangle {
    id: node
    property string name
    property int cost: 1
    property string status: "gesperrt"  // see perkState()
    property bool chosen: false
    signal clicked()
    readonly property bool learnt: status === "erworben"
    readonly property bool open: status === "moeglich"
    readonly property bool shut: status === "gesperrt" || status === "ausgeschlossen"
    readonly property color front: touch.pressed ? Style.C.white : learnt ? Style.C.sandLight : shut ? Style.C.muted : Style.C.ink

    implicitWidth: 226
    implicitHeight: 96
    radius: learnt || open ? 14 : 6
    color: touch.pressed ? Style.C.steel : learnt ? Style.C.oliveDark : shut ? Style.C.stone : Style.C.white
    border.color: shut ? Style.C.line : Style.C.ink
    border.width: open ? 7 : learnt ? 5 : 3

    // Selection: yellow frame between two dark ones, visible even without colour
    Rectangle { visible: node.chosen; z: -1; x: -11; y: -11; width: parent.width + 22; height: parent.height + 22; radius: 20; color: Style.C.yellow; border.color: Style.C.ink; border.width: 5 }

    Canvas {
        id: hatch
        readonly property string look: [node.status, touch.pressed, width, height].join()
        visible: node.status === "ausgeschlossen" && !touch.pressed
        anchors.fill: parent
        anchors.margins: 3
        renderStrategy: Canvas.Immediate
        onLookChanged: requestPaint()
        onPaint: {
            const ctx = getContext("2d")
            ctx.reset()
            if (!visible) return
            ctx.strokeStyle = Style.C.line
            ctx.lineWidth = 3
            for (let x = -height; x < width; x += 22) { ctx.beginPath(); ctx.moveTo(x, height); ctx.lineTo(x + height, 0); ctx.stroke() }
            // Calm background behind the name
            ctx.fillStyle = Style.C.stone
            ctx.fillRect(6, 6, width - 12, 40)
        }
    }
    NameLabel {
        objectName: "name"
        x: 9; y: 6; width: parent.width - 18
        horizontalAlignment: Text.AlignHCenter
        size: 32
        strength: node.shut ? 600 : 750
        color: node.front
        text: I18n.tr(node.name)
    }
    Row {
        anchors.horizontalCenter: parent.horizontalCenter
        y: 50
        spacing: 12
        Rectangle {
            width: 40; height: 36; radius: 6
            color: node.open ? Style.C.yellow : node.shut && !touch.pressed ? Style.C.stone : "transparent"
            border.color: Style.C.ink
            border.width: node.open ? 3 : 0
            Sign { anchors.centerIn: parent; width: 30; height: 30; name: View.STATES[node.status].sign; tint: node.open ? Style.C.ink : node.learnt ? Style.C.yellow : node.front }
        }
        Rectangle {
            width: points.width + 8; height: 36
            color: node.status === "ausgeschlossen" && !touch.pressed ? Style.C.stone : "transparent"
            Pips { id: points; anchors.centerIn: parent; shape: "punkt"; size: 28; onDark: node.learnt || touch.pressed; count: node.learnt ? node.cost : 0; total: node.cost }
        }
    }
    MouseArea { id: touch; objectName: "tap"; anchors.fill: parent; onClicked: node.clicked() }
}
