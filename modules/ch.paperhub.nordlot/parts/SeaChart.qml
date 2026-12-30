import QtQuick
import PaperHub 1.0

// Grid as a nautical chart. Chart background, symbols and markers lie in separate layers,
// so that a shot-at square only redraws itself.
//   pressed(index)   finger put down
//   dragged(index)   finger moved into another square, -1 = outside the grid
//   released(index)  finger lifted, -1 = outside the grid
Item {
    id: chart
    property int size: 10
    property int cell: 88
    property int chartSeed: 0           // chart background, fixed per player: 0 or 1
    property var cells: []              // 0 unknown, 1 water, 2 hit, 3 sunk
    property var ships: []              // { kind, length, r, c, vertical }
    property string shipStyle: "umriss" // "umriss" or "farbig"
    property bool active: true
    property bool marked: active        // golden margin mark
    property int target: -1
    property int last: -1
    property var preview: null          // { cells, ok }
    property var conflicts: []          // interfering squares, the whole ship is framed
    readonly property int margin: ground.margin
    readonly property int span: size * cell
    readonly property var noShip: ({ kind: "", length: 1, r: 0, c: 0, vertical: false })
    readonly property var blockers: ships.filter(ship => conflicts.some(index => covers(ship, index)))
    signal pressed(int index)
    signal dragged(int index)
    signal released(int index)

    function xOf(index) { return index % size * cell }
    function yOf(index) { return Math.floor(index / size) * cell }
    function covers(ship, index) {
        const down = Math.floor(index / size) - ship.r, right = index % size - ship.c
        return ship.vertical ? right === 0 && down >= 0 && down < ship.length : down === 0 && right >= 0 && right < ship.length
    }
    // On the locked chart only the last shot stays in full colour.
    function toneOf(index) {
        const water = cells[index] === 1, loud = active || index === last
        return water ? (loud ? Theme.petrol : "#6FA5A5") : loud ? Theme.red : "#D9726C"
    }

    implicitWidth: span + 2 * margin
    implicitHeight: span + 2 * margin

    ChartGround { id: ground; size: chart.size; cell: chart.cell; chartSeed: chart.chartSeed; target: chart.target }
    Rectangle {     // veil of the locked chart
        anchors.fill: parent
        visible: !chart.active
        color: Theme.paper
        opacity: 0.6
    }
    Rectangle {     // sheet edge or golden margin mark
        width: chart.implicitWidth; height: width
        color: "transparent"
        border.color: chart.marked ? Theme.gold : Theme.line
        border.width: chart.marked ? 12 : 2
    }

    Item {
        id: grid
        x: chart.margin; y: chart.margin
        width: chart.span; height: chart.span

        Repeater {
            model: chart.size * chart.size
            ShotField {
                required property int index
                x: chart.xOf(index) + 1; y: chart.yOf(index) + 1
                width: chart.cell - 2; height: width
                value: chart.cells[index] || 0
                tone: chart.toneOf(index)
            }
        }
        Repeater {
            model: chart.ships.length
            Ship {
                required property int index
                readonly property var ship: chart.ships[index] || chart.noShip
                x: ship.c * chart.cell; y: ship.r * chart.cell
                kind: ship.kind
                length: ship.length
                vertical: ship.vertical
                cell: chart.cell
                style: chart.shipStyle
                tint: chart.cells[ship.r * chart.size + ship.c] === 3 ? Theme.white : Theme.ink
            }
        }
        Repeater {
            model: chart.size * chart.size
            Loader {
                required property int index
                readonly property int value: chart.cells[index] || 0
                x: chart.xOf(index); y: chart.yOf(index)
                active: value > 1
                sourceComponent: Cross {
                    width: chart.cell; height: width
                    onShip: value === 3 || chart.shipStyle === "farbig"
                    tone: chart.toneOf(index)
                }
            }
        }
        Repeater {      // ships that are in the way
            model: chart.blockers
            Rectangle {
                required property var modelData
                x: chart.cell * modelData.c - 6; y: chart.cell * modelData.r - 6
                width: chart.cell * (modelData.vertical ? 1 : modelData.length) + 12
                height: chart.cell * (modelData.vertical ? modelData.length : 1) + 12
                color: "transparent"
                border.color: Theme.white
                border.width: 12
                Rectangle { anchors.fill: parent; anchors.margins: 2; color: "transparent"; border.color: Theme.red; border.width: 8 }
            }
        }
        Rectangle {     // preview as a frame, an invalid position additionally with a cross
            readonly property var covered: chart.preview && chart.preview.cells.length > 0 ? chart.preview.cells : [0]
            readonly property bool good: !!chart.preview && chart.preview.ok
            visible: !!chart.preview && chart.preview.cells.length > 0
            x: chart.xOf(covered[0]); y: chart.yOf(covered[0])
            width: chart.xOf(covered[covered.length - 1]) - x + chart.cell
            height: chart.yOf(covered[covered.length - 1]) - y + chart.cell
            color: good ? "#3300696B" : "#33C8201A"
            border.color: good ? Theme.petrol : Theme.red
            border.width: 8
            Cross { visible: !parent.good; anchors.centerIn: parent; width: chart.cell; height: width; onShip: true }
        }
        Corners {
            visible: chart.last >= 0
            x: chart.xOf(chart.last) - 7; y: chart.yOf(chart.last) - 7
            width: chart.cell + 14; height: width
        }
        Crosshair {
            visible: chart.target >= 0
            x: chart.xOf(chart.target) - 8; y: chart.yOf(chart.target) - 8
            width: chart.cell + 16; height: width
        }
        MouseArea {
            objectName: "grid"
            property int current: -1
            anchors.fill: parent
            function at(mouse) {
                const c = Math.floor(mouse.x / chart.cell), r = Math.floor(mouse.y / chart.cell)
                return c >= 0 && c < chart.size && r >= 0 && r < chart.size ? r * chart.size + c : -1
            }
            onPressed: mouse => { current = at(mouse); chart.pressed(current) }
            onPositionChanged: mouse => {
                const index = at(mouse)
                if (index === current) return
                current = index
                chart.dragged(index)
            }
            onReleased: mouse => chart.released(at(mouse))
            onCanceled: chart.released(-1)
        }
    }
}
