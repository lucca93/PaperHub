import QtQuick
import QtQuick.Shapes
import PaperHub 1.5
import PaperHub.Host 1.0
import "../rules/nordlot.mjs" as Rules
import "../parts"

// Secret deployment. The chart on the left, fleet list and tools on the right.
// A ship is only set on release, until then the chart shows just a preview.
Rectangle {
    id: page
    property var view
    property var placement          // null as soon as the page is torn down
    property var actions
    property string notice
    signal confirmed()
    signal pauseRequested()
    signal rulesRequested()

    readonly property int size: view.rules.size
    readonly property var ships: placement ? placement.ships : []
    readonly property int placed: ships.filter(ship => ship.placed).length
    readonly property var current: ships[selected] || null
    property int selected: 0
    property bool vertical: false   // orientation of the next ship not yet placed
    property var grab: null         // { slot, vertical, offset, from } while the finger is down
    property var preview: null
    property var conflicts: []
    property string problem

    color: Theme.paper
    Component.onCompleted: selectOpen()

    // Next open ship. If all are placed, none is selected and only the confirmation is highlighted.
    function selectOpen() { selected = ships.findIndex(ship => !ship.placed) }
    function calm() {
        preview = null
        conflicts = []
        problem = ""
    }
    function show(answer) {
        preview = { cells: answer.cells, ok: answer.ok }
        conflicts = answer.conflicts
        problem = answer.message
    }
    function select(slot) {
        calm()
        selected = slot
    }

    // Position where the grabbed square of the ship lies under the finger.
    function spot(index) {
        return {
            r: Math.floor(index / size) - (grab.vertical ? grab.offset : 0),
            c: index % size - (grab.vertical ? 0 : grab.offset)
        }
    }
    function press(index) {
        calm()
        if (index < 0) return
        const ship = ships.find(s => s.placed && Rules.cellsOf(s, size).includes(index))
        if (ship) {
            selected = ship.slot
            grab = { slot: ship.slot, vertical: ship.vertical, offset: Rules.cellsOf(ship, size).indexOf(index), from: index }
        } else if (current && !current.placed) {   // a placed ship can only be dragged
            grab = { slot: selected, vertical: vertical, offset: 0, from: -1 }
            drag(index)
        }
    }
    function drag(index) {
        if (!grab) return
        if (index < 0 || index === grab.from) { calm(); return }
        const at = spot(index)
        show(actions.checkShip(grab.slot, at.r, at.c, grab.vertical))
    }
    function release(index) {
        if (!grab) return
        const held = grab, at = spot(index), added = !ships[held.slot].placed
        grab = null
        if (index < 0 || index === held.from) { calm(); return }
        const answer = actions.placeShip(held.slot, at.r, at.c, held.vertical)
        if (!answer.ok) { show(answer); return }
        calm()
        if (added) selectOpen()
        Input.hold(500)     // the second tap of a double tap does not already place the next ship
    }
    function rotate() {
        calm()
        if (!current.placed) vertical = !vertical
        else {
            const answer = actions.rotateShip(selected)
            if (!answer.ok) show(answer)
        }
        Input.hold(500)
    }
    // tools: act first, then let input rest briefly
    function remove() {
        calm()
        actions.removeShip(selected)
        Input.hold(500)
    }
    function takeBack() {
        calm()
        actions.undo()
        if (!current) selectOpen()
        Input.hold(500)
    }
    function removeAll() {
        calm()
        actions.clearFleet()
        selectOpen()
        Input.hold(500)
    }
    function placeAll() {
        calm()
        actions.randomFleet()
        selectOpen()
        Input.hold(500)
    }

    readonly property string hint: !placement ? "" : placement.complete ? "Alle Schiffe stehen. Bestätige die Flotte oder verschiebe ein Schiff."
        : !current ? "" : current.placed ? current.name + ": zum Verschieben ziehen."
        : current.name + ": Tippe auf das Feld für das " + (vertical ? "obere" : "linke") + " Ende."

    Label {
        x: 40; y: 24
        width: standing.x - 24 - x; height: 90
        role: "title"
        fontSizeMode: Text.HorizontalFit
        minimumPixelSize: 46
        elide: Text.ElideRight
        text: I18n.format("Flotte von %1", [I18n.playerName(page.view.names[page.view.placing])])
    }
    Column {    // state of the fleet and distance rule, right-aligned above the chart
        id: standing
        x: chart.x + chart.width - width; y: 20
        width: 300
        Label { width: parent.width; horizontalAlignment: Text.AlignRight; text: I18n.tr(page.placed + " von " + page.ships.length + " gesetzt") }
        Label {
            width: parent.width
            horizontalAlignment: Text.AlignRight
            role: "chart"
            font.pixelSize: 32
            color: Theme.petrol
            text: I18n.tr(page.view.rules.gap ? "Ein Feld Abstand" : "Berühren erlaubt")
        }
    }
    Rectangle {     // status line: reason for an invalid position on a red background with a cross
        id: line
        readonly property bool failed: page.problem !== ""
        x: 40; y: 122
        width: chart.width; height: 66
        color: failed ? Theme.red : "transparent"
        Cross { visible: line.failed; x: 14; anchors.verticalCenter: parent.verticalCenter; width: 44; height: 44 }
        Label {
            objectName: "placement.status"
            x: line.failed ? 76 : 0
            width: parent.width - x
            anchors.verticalCenter: parent.verticalCenter
            elide: Text.ElideRight
            color: line.failed ? Theme.white : Theme.ink
            text: I18n.tr(line.failed ? page.problem : page.hint)
        }
    }

    SeaChart {
        id: chart
        objectName: "placement.chart"
        x: 40; y: 200
        width: implicitWidth; height: implicitHeight
        size: page.size
        cell: Math.floor((1380 - 2 * margin) / size)
        chartSeed: page.view.placing
        ships: page.ships.filter(ship => ship.placed)
        preview: page.preview
        conflicts: page.conflicts
        onPressed: index => page.press(index)
        onDragged: index => page.drag(index)
        onReleased: index => page.release(index)

        Rectangle {     // selected ship
            readonly property var ship: page.current && page.current.placed ? page.current : null
            visible: ship !== null
            x: chart.margin + (ship ? ship.c * chart.cell : 0) - 8
            y: chart.margin + (ship ? ship.r * chart.cell : 0) - 8
            width: (ship && !ship.vertical ? ship.length : 1) * chart.cell + 16
            height: (ship && ship.vertical ? ship.length : 1) * chart.cell + 16
            color: "transparent"
            border.color: Theme.ink
            border.width: 10
            Rectangle { anchors.fill: parent; anchors.margins: 2; color: "transparent"; border.color: Theme.gold; border.width: 6 }
        }
    }

    // one row per ship: silhouette, name, placed or open
    component ShipRow: Rectangle {
        id: row
        required property var modelData
        readonly property bool placed: page.ships.length > 0 && page.ships[modelData.slot].placed
        readonly property bool chosen: page.selected === modelData.slot
        readonly property color front: chosen || touch.pressed ? Theme.ink : placed ? Theme.mist : Theme.white
        objectName: "placement.ship." + modelData.kind
        width: parent.width; height: 98
        radius: Theme.radius
        color: chosen ? Theme.gold : touch.pressed ? Theme.white : "transparent"
        border.color: chosen ? Theme.white : Theme.muted
        border.width: chosen ? 8 : 4    // selected state recognisable without colour too, the tick means "placed"
        Ship {
            x: 20; anchors.verticalCenter: parent.verticalCenter
            kind: row.modelData.kind
            length: row.modelData.length
            cell: 36
            tint: row.front
        }
        Label {
            x: 258; width: 256
            anchors.verticalCenter: parent.verticalCenter
            fontSizeMode: Text.HorizontalFit
            minimumPixelSize: 28
            text: I18n.tr(row.modelData.name)
            color: row.front
            font.weight: row.chosen ? 700 : 500
            font.variableAxes: ({ wght: row.chosen ? 700 : 500, wdth: 82 })
        }
        Shape {     // tick for a placed ship
            visible: row.placed
            anchors { right: parent.right; rightMargin: 18; verticalCenter: parent.verticalCenter }
            width: 40; height: 40
            ShapePath {
                strokeColor: row.front
                strokeWidth: 7
                fillColor: "transparent"
                PathPolyline { path: [Qt.point(3, 21), Qt.point(15, 33), Qt.point(37, 7)] }
            }
        }
        MouseArea { id: touch; objectName: "tap"; anchors.fill: parent; onClicked: page.select(row.modelData.slot) }
    }

    FlowConsole {
        x: 1460
        width: page.width - x; height: page.height
        Column {
            y: 188
            width: parent.width
            spacing: 12
            Repeater { model: page.view.rules.fleet; ShipRow {} }
        }
        Item {      // note in the free space above the tools, the instructions stay
            visible: page.notice !== ""
            y: tools.y - height - 12
            width: parent.width; height: remark.height
            Rectangle { width: 10; height: parent.height; color: Theme.gold }
            Label { id: remark; objectName: "placement.notice"; x: 30; width: parent.width - x; wrapMode: Text.WordWrap; font.pixelSize: 28; color: Theme.white; text: I18n.tr(page.notice) }
        }
        Column {
            id: tools
            y: parent.height - height - Theme.margin
            width: parent.width
            spacing: 16
            ConsoleButton { objectName: "placement.rotate"; height: 104; width: parent.width; enabled: !!page.current; text: !page.current || page.current.placed ? "Drehen" : page.vertical ? "Drehen (jetzt senkrecht)" : "Drehen (jetzt waagrecht)"; onClicked: page.rotate() }
            Grid {
                id: grid
                readonly property int cellWidth: Math.floor((parent.width - columnSpacing) / 2)
                columns: 2
                columnSpacing: 12
                rowSpacing: 16
                ConsoleButton { objectName: "placement.remove"; width: grid.cellWidth; height: 104; textSize: 32; enabled: !!page.current && page.current.placed; text: "Entfernen"; onClicked: page.remove() }
                ConsoleButton { objectName: "placement.undo"; width: grid.cellWidth; height: 104; textSize: 32; enabled: !!page.placement && page.placement.canUndo; text: "Zurücknehmen"; onClicked: page.takeBack() }
                ConsoleButton { objectName: "placement.clear"; width: grid.cellWidth; height: 104; textSize: 32; kind: "danger"; enabled: page.placed > 0; text: "Alles entfernen"; onClicked: page.removeAll() }
                ConsoleButton { objectName: "placement.random"; width: grid.cellWidth; height: 104; textSize: 32; text: "Zufällig"; onClicked: page.placeAll() }
            }
            FlowLead { objectName: "placement.confirm"; width: parent.width; height: 150; enabled: !!page.placement && page.placement.complete; text: "Flotte bestätigen"; onClicked: page.confirmed() }
        }
    }
    // top right, in the same spot as on the neutral pages
    ConsoleButton { objectName: "rules"; x: pause.x - width - 12; y: pause.y; text: "Spielregeln"; onClicked: page.rulesRequested() }
    ConsoleButton { id: pause; objectName: "pause"; x: page.width - Theme.margin - width; y: 60; text: "Pause"; onClicked: page.pauseRequested() }
}
