import QtQuick
import PaperHub 1.0
import PaperHub.Host 1.0

// Chessboard with frame. Every square redraws only itself.
Rectangle {
    id: frame
    property var board: []              // 64 pieces, a1 first
    property bool flipped: false        // Black at the bottom
    property var last: [-1, -1]
    property int check: -1
    property int selected: -1
    property var targets: []
    property var hint: [-1, -1]
    property int side: 0                // own colour
    property bool active: true
    property int shownAim: -1           // target on which the stroke currently rests
    signal picked(int field)            // own piece selected
    signal dropped()                    // selection cancelled
    signal tapped(int field)            // target tapped or stroke ended there
    signal missed()                     // stroke ended on a square that is not allowed

    readonly property int wobble: 60    // how far a tap may slip, about 7 mm
    readonly property int slack: 30     // this close beside it still counts as a hit
    readonly property int stride: 38    // spacing of the dots in the trail

    readonly property int cell: 176
    readonly property int edge: (width - 8 * cell) / 2
    readonly property var letters: "abcdefgh"

    function fieldAt(column, row) { return flipped ? row * 8 + 7 - column : (7 - row) * 8 + column }

    width: 1500; height: 1500
    radius: 14
    color: Theme.ink
    Rectangle { anchors { fill: parent; margins: frame.edge - 5 } color: "#FFC21A" }

    Repeater {
        model: 8
        Item {
            id: mark
            required property int index
            readonly property int at: frame.flipped ? 7 - index : index
            component Sign: Label { role: "caption"; font.weight: 800; color: "#FFE9B0"; horizontalAlignment: Text.AlignHCenter }
            Sign { x: frame.edge + mark.index * frame.cell; y: frame.height - frame.edge + 3; width: frame.cell; height: frame.edge - 6; text: frame.letters[mark.at] }
            Sign { x: 3; y: frame.edge + mark.index * frame.cell; width: frame.edge - 8; height: frame.cell; text: 8 - mark.at }
        }
    }

    Grid {
        id: grid
        objectName: "grid"
        x: frame.edge; y: frame.edge
        columns: 8
        Repeater {
            model: 64
            Rectangle {
                id: field
                required property int index
                readonly property int number: frame.fieldAt(index % 8, index >> 3)
                readonly property int piece: frame.board[number] || 0
                readonly property bool dark: (index % 8 + (index >> 3)) % 2 === 1
                readonly property var target: frame.targets.find(one => one.to === number) || null
                readonly property bool moved: number === frame.last[0] || number === frame.last[1]
                readonly property bool advised: number === frame.hint[0] || number === frame.hint[1]
                objectName: "field." + number
                width: frame.cell; height: frame.cell
                color: number === frame.selected || number === frame.shownAim ? "#FFC21A" : number === frame.check ? "#F08A78"
                    : moved ? (dark ? "#DDB640" : "#FFE48F") : dark ? "#62ADA3" : "#FBF1D3"

                // Frames: last move fine, check and hint strong. That way everything stays readable without colour too.
                Rectangle {
                    anchors.fill: parent
                    visible: field.moved || field.advised || field.number === frame.check || field.number === frame.selected || field.number === frame.shownAim
                    color: "transparent"
                    border.color: field.number === frame.check ? "#C8201A" : field.advised ? "#1F62A8" : Theme.ink
                    border.width: field.number === frame.check || field.advised ? 12 : field.number === frame.selected || field.number === frame.shownAim ? 7 : 3
                }
                Rectangle {
                    anchors { fill: parent; margins: 6 }
                    visible: field.target !== null && field.target.capture
                    radius: width / 2
                    color: "transparent"
                    border.color: "#C8201A"; border.width: 13
                }
                Image {
                    anchors { fill: parent; margins: 5 }
                    visible: field.piece !== 0
                    source: field.piece ? "../art/" + "wb"[field.piece >> 3] + ".pnbrqk"[field.piece & 7] + ".svg" : ""
                    sourceSize: Qt.size(166, 166)
                }
                Rectangle {
                    anchors.centerIn: parent
                    visible: field.target !== null && !field.target.capture
                    width: 54; height: 54; radius: 27
                    color: Theme.ink
                    border.color: "#FFF9EA"; border.width: 7
                }
            }
        }
    }
    // Trail of the marker. Every dot redraws only its own small area.
    Repeater {
        model: ListModel { id: trail }
        Rectangle {
            required property real spotX
            required property real spotY
            objectName: "trail"
            x: frame.edge + spotX - 13; y: frame.edge + spotY - 13
            width: 26; height: 26; radius: 13
            color: Theme.ink
            border.color: "#FFF9EA"; border.width: 4
        }
    }
    // The target square is only marked once the stroke rests on it briefly. That saves screen updates on the way.
    Timer { id: rest; interval: 120; onTriggered: frame.shownAim = pointer.aim }

    // Finger and marker: tap the piece and tap the target, or drag from the piece to the target.
    MouseArea {
        id: pointer
        property int origin: -1
        property point begun
        property point laid
        property bool own: false            // started on an own piece
        property bool again: false          // it was already selected
        property bool drawing: false
        property int aim: -1

        function fieldUnder(x, y) {
            const column = Math.floor(x / frame.cell), row = Math.floor(y / frame.cell)
            return column >= 0 && column < 8 && row >= 0 && row < 8 ? frame.fieldAt(column, row) : -1
        }
        // Allowed target under the dot. Just beside it also counts, provided only one target is in question.
        function aimAt(x, y) {
            const under = fieldUnder(x, y), legal = field => frame.targets.some(one => one.to === field)
            if (under === origin) return -1
            if (legal(under)) return under
            const near = []
            for (const dx of [-frame.slack, 0, frame.slack]) for (const dy of [-frame.slack, 0, frame.slack]) {
                const field = fieldUnder(x + dx, y + dy)
                if (field >= 0 && legal(field) && !near.includes(field)) near.push(field)
            }
            return near.length === 1 ? near[0] : -1
        }
        function finish() {
            rest.stop()
            trail.clear()
            drawing = false
            aim = -1
            frame.shownAim = -1
        }

        anchors.fill: grid
        enabled: frame.active
        onPressed: mouse => {
            origin = fieldUnder(mouse.x, mouse.y)
            begun = laid = Qt.point(mouse.x, mouse.y)
            own = origin >= 0 && frame.board[origin] !== 0 && frame.board[origin] >> 3 === frame.side
            again = origin === frame.selected
            // Show where the piece may go as soon as it is touched
            if (own && !again) frame.picked(origin)
        }
        onPositionChanged: mouse => {
            if (!own) return
            if (!drawing && Math.hypot(mouse.x - begun.x, mouse.y - begun.y) < frame.wobble) return
            drawing = true
            if (Input.device === "Marker") {
                const length = Math.hypot(mouse.x - laid.x, mouse.y - laid.y), steps = Math.floor(length / frame.stride)
                const from = laid
                for (let i = 1; i <= steps && trail.count < 90; i++) {
                    laid = Qt.point(from.x + (mouse.x - from.x) * i * frame.stride / length, from.y + (mouse.y - from.y) * i * frame.stride / length)
                    if (fieldUnder(laid.x, laid.y) >= 0) trail.append({ spotX: laid.x, spotY: laid.y })
                }
            }
            const next = aimAt(mouse.x, mouse.y)
            if (next === aim) return
            aim = next
            rest.restart()
        }
        onReleased: mouse => {
            const drew = drawing, to = drew ? aimAt(mouse.x, mouse.y) : -1, back = fieldUnder(mouse.x, mouse.y) === origin
            const still = Math.hypot(mouse.x - begun.x, mouse.y - begun.y) < frame.wobble
            finish()
            if (drew) {
                if (to >= 0) frame.tapped(to)
                else if (!back) frame.missed()
            } else if (own) {
                if (again) frame.dropped()
            } else if (still && origin >= 0) frame.tapped(origin)
        }
        onCanceled: finish()
    }
}
