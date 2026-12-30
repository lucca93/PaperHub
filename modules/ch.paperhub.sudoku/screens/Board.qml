
import QtQuick
import PaperHub 1.4
import PaperHub.Host 1.0
import "../parts/palette.mjs" as Look
import "../parts/texts.mjs" as Texts
import "../rules/game.mjs" as Rules
import "../rules/handwriting.mjs" as Ink

Item {
    id: board
    objectName: "board"
    required property var cells
    required property var clues
    required property int selected
    required property bool canUndo
    required property string status
    readonly property var progress: Rules.progress(cells, clues)
    readonly property var conflicts: Rules.conflicts(cells)
    readonly property bool editable: selected >= 0 && !clues[selected]

    signal selectCell(int index)
    signal enterDigit(int index, int digit)
    signal undo()
    signal help()
    signal unclear(int index)

    function word(key) { return Texts.text(I18n.language, key) }

    function cancelInk() {
        recognizeTimer.stop()
        input.cell = -1
        input.down = false
        input.strokes = []
        input.length = 0
        ink.requestPaint()
    }

    Label {
        role: "heading"
        color: Look.ink
        text: board.progress.filled + " / " + board.progress.total
    }

    Label {
        objectName: "board.status"
        y: 53
        width: parent.width
        color: Look.ink
        role: "caption"
        text: board.status
    }

    Item {
        id: grid
        objectName: "grid"
        readonly property int cellSize: 142
        width: Rules.SIZE * cellSize
        height: width
        y: 104
        anchors.horizontalCenter: parent.horizontalCenter

        Repeater {
            model: Rules.CELL_COUNT
            Rectangle {
                id: tile
                required property int index
                readonly property bool given: Boolean(board.clues[index])
                readonly property bool focused: index === board.selected || index === input.cell
                objectName: "tile." + index
                x: Rules.col(index) * grid.cellSize
                y: Rules.row(index) * grid.cellSize
                width: grid.cellSize
                height: grid.cellSize
                color: focused ? Look.selection : given ? Look.tile : Look.face

                Label {
                    id: digitLabel
                    anchors.centerIn: parent
                    font.pixelSize: 84
                    font.variableAxes: tile.given ? ({wght: 760, wdth: 90}) : ({wght: 450, wdth: 90})
                    color: tile.given ? Look.ink : Look.accent
                    text: board.cells[tile.index] ? String(board.cells[tile.index]) : ""
                    visible: tile.index !== input.cell || input.length < 14
                }

                Image {
                    visible: board.conflicts[tile.index]
                    anchors.top: parent.top
                    anchors.right: parent.right
                    anchors.margins: 12
                    width: 26
                    height: 26
                    source: "../art/conflict.svg"
                    sourceSize: Qt.size(26, 26)
                }

                Rectangle {
                    visible: tile.focused
                    anchors.fill: parent
                    anchors.margins: 6
                    radius: Theme.radius
                    color: "transparent"
                    border.width: 7
                    border.color: Look.ink
                }
            }
        }

        Repeater {
            model: Rules.SIZE - 1
            Item {
                required property int index
                readonly property int weight: (index + 1) % Rules.BOX === 0 ? 8 : 2
                readonly property int offset: (index + 1) * grid.cellSize - weight / 2

                Rectangle { x: parent.offset; width: parent.weight; height: grid.height; color: Look.ink }
                Rectangle { y: parent.offset; width: grid.width; height: parent.weight; color: Look.ink }
            }
        }

        Rectangle { anchors.fill: parent; color: "transparent"; border.width: 8; border.color: Look.ink }

        Canvas {
            id: ink
            visible: input.cell >= 0 && input.length >= 14
            x: input.cell < 0 ? 0 : Rules.col(input.cell) * grid.cellSize
            y: input.cell < 0 ? 0 : Rules.row(input.cell) * grid.cellSize
            width: grid.cellSize
            height: grid.cellSize
            onPaint: {
                const ctx = getContext("2d")
                ctx.clearRect(0, 0, width, height)
                ctx.lineWidth = 7
                ctx.lineJoin = "round"
                ctx.lineCap = "round"
                ctx.strokeStyle = Look.ink
                for (const stroke of input.strokes) {
                    if (stroke.length < 2) continue
                    ctx.beginPath()
                    ctx.moveTo(stroke[0].x, stroke[0].y)
                    for (let i = 1; i < stroke.length; i++) ctx.lineTo(stroke[i].x, stroke[i].y)
                    ctx.stroke()
                }
            }
        }

        MouseArea {
            id: input
            objectName: "grid.ink"
            anchors.fill: parent
            preventStealing: true
            property int cell: -1
            property bool down: false
            property var strokes: []
            property real length: 0

            function addPoint(mouse, first) {
                const size = grid.cellSize
                const x = Math.max(4, Math.min(size - 4, mouse.x - Rules.col(cell) * size))
                const y = Math.max(4, Math.min(size - 4, mouse.y - Rules.row(cell) * size))
                const point = {x: x, y: y}
                if (first) {
                    strokes.push([point])
                    return
                }
                const stroke = strokes[strokes.length - 1]
                const last = stroke[stroke.length - 1]
                const distance = Math.hypot(x - last.x, y - last.y)
                if (distance < 3 || stroke.length >= 120) return
                stroke.push(point)
                length += distance
                ink.requestPaint()
            }

            onPressed: mouse => {
                const index = Math.floor(mouse.y / grid.cellSize) * Rules.SIZE + Math.floor(mouse.x / grid.cellSize)
                if (cell !== index || strokes.length >= 4) board.cancelInk()
                recognizeTimer.stop()
                cell = index
                down = true
                if (!board.clues[cell]) addPoint(mouse, true)
            }

            onPositionChanged: mouse => {
                if (down && !board.clues[cell]) addPoint(mouse, false)
            }

            onReleased: mouse => {
                if (!down) return
                const index = cell
                down = false
                if (mouse.x < -30 || mouse.y < -30 || mouse.x > width + 30 || mouse.y > height + 30) {
                    board.cancelInk()
                    return
                }
                if (!board.clues[index]) addPoint(mouse, false)
                if (length >= 14) recognizeTimer.restart()
                else {
                    board.cancelInk()
                    board.selectCell(index)
                }
            }

            onCanceled: board.cancelInk()
        }

        Timer {
            id: recognizeTimer
            interval: 620
            onTriggered: {
                const target = input.cell
                const digit = Ink.recognize(input.strokes)
                board.cancelInk()
                if (digit) board.enterDigit(target, digit)
                else board.unclear(target)
            }
        }
    }

    Row {
        y: grid.y + grid.height + Theme.gap
        width: grid.width
        anchors.horizontalCenter: parent.horizontalCenter
        spacing: Theme.gap

        Repeater {
            model: Rules.SIZE
            ActionButton {
                required property int index
                objectName: "digit." + (index + 1)
                width: (parent.width - (Rules.SIZE - 1) * parent.spacing) / Rules.SIZE
                kind: "secondary"
                text: String(index + 1)
                textSize: 46
                enabled: board.editable
                onClicked: {
                    board.cancelInk()
                    board.enterDigit(board.selected, index + 1)
                }
            }
        }
    }

    Row {
        anchors.bottom: parent.bottom
        width: parent.width
        spacing: Theme.gap

        ActionButton {
            objectName: "board.erase"
            width: (parent.width - 2 * Theme.gap) / 3
            kind: "secondary"
            text: board.word("erase")
            enabled: board.editable && Boolean(board.cells[board.selected])
            onClicked: {
                board.cancelInk()
                board.enterDigit(board.selected, 0)
            }
        }
        ActionButton {
            objectName: "board.undo"
            width: (parent.width - 2 * Theme.gap) / 3
            kind: "secondary"
            text: board.word("undo")
            enabled: board.canUndo
            onClicked: {
                board.cancelInk()
                board.undo()
            }
        }
        ActionButton {
            objectName: "board.rules"
            width: (parent.width - 2 * Theme.gap) / 3
            kind: "quiet"
            text: "Spielregeln"
            onClicked: board.help()
        }
    }
}
