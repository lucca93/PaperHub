import QtQuick
import PaperHub 1.4
import "../rules/balance.mjs" as Balance
import "../rules/board.mjs" as Board
import "look.mjs" as Look

// "Property" overview as a layer above the tiles: landscape pale, coats of arms large, areas outlined and numbered, routes as lines.
// Thick border and dark plate: completed. Thin border and light plate: open. The icon names forest or mountains, below it is who leads.
// It is calculated only once, when the layer is created.
Item {
    id: view
    property var match
    readonly property int unit: parent && parent.unit || 150
    property var regions: []
    property var ways: []               // segments from cell centre to cell centre: [{ x, y, w, h, wet }]
    property var towns: []

    Component.onCompleted: {
        towns = match.tiles.filter(entry => entry.building !== null)
        const known = {}, found = []
        for (const route of match.routes) for (let i = 1; i < route.path.length; i++) {
            const a = Board.pointOf(route.path[i - 1]), b = Board.pointOf(route.path[i]), way = { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y), wet: route.kind === "wasser" }
            const key = [way.x, way.y, way.w, way.wet].join()
            if (!known[key]) { known[key] = true; found.push(way) }
        }
        ways = found
        regions = Board.regionFacts(Board.createBoard(match.tiles), match.players.length).filter(region => region.size >= Balance.BALANCE.areaMinimum)
            .map(region => ({ cells: region.cells.map(Board.pointOf), wood: region.kind === "F", size: region.size, closed: region.open === 0, leaders: region.leaders, at: Board.pointOf(region.label < 0 ? region.cells[0] : region.label), free: region.label >= 0 }))
    }

    Repeater {
        model: view.match.tiles.length
        Rectangle {
            required property int index
            readonly property var entry: view.match.tiles[index]
            x: entry.x * view.unit; y: entry.y * view.unit
            width: view.unit; height: view.unit
            color: "#F7EDD2"
            opacity: 0.85
        }
    }
    Repeater {
        model: view.regions
        Outline {
            required property var modelData
            cells: modelData.cells
            unit: view.unit
            thick: modelData.closed ? Math.round(view.unit * 0.075) : 4
            color: modelData.wood ? "#2E5B2B" : "#6A4A2C"
            seam: false
        }
    }
    // roads dark, water blue with a light core
    Repeater {
        model: view.ways
        Rectangle {
            required property var modelData
            readonly property int breadth: Math.max(12, Math.round(view.unit * 0.1))
            x: (modelData.x + 0.5) * view.unit - breadth / 2; y: (modelData.y + 0.5) * view.unit - breadth / 2
            width: modelData.w * view.unit + breadth; height: modelData.h * view.unit + breadth
            color: modelData.wet ? "#2B6CA3" : Look.FRAME
        }
    }
    Repeater {
        model: view.ways.filter(way => way.wet)
        Rectangle {
            required property var modelData
            readonly property int breadth: Math.max(4, Math.round(view.unit * 0.033))
            x: (modelData.x + 0.5) * view.unit - breadth / 2; y: (modelData.y + 0.5) * view.unit - breadth / 2
            width: modelData.w * view.unit + breadth; height: modelData.h * view.unit + breadth
            color: Look.PLATE
        }
    }
    Repeater {
        model: view.towns
        Coat {
            required property var modelData
            x: modelData.x * view.unit + (view.unit - size) / 2; y: modelData.y * view.unit + (view.unit - size) / 2
            coat: view.match.players[modelData.building.owner].coat
            size: Math.round(view.unit * 0.65)
            grain: 97
        }
    }
    Repeater {
        model: view.regions
        Rectangle {
            id: tag
            required property var modelData
            required property int index
            readonly property int digit: Math.max(32, Math.round(view.unit * (modelData.free ? 0.36 : 0.26)))
            objectName: "region." + index
            x: modelData.at.x * view.unit + (modelData.free ? (view.unit - width) / 2 : 2); y: modelData.at.y * view.unit + (modelData.free ? (view.unit - height) / 2 : 2)
            // Without a free cell the plate lies flat over the top of a coat of arms.
            width: Math.max(modelData.free ? Math.round(view.unit * 0.84) : 0, amount.width + 12); height: modelData.free ? Math.round(view.unit * 0.84) : digit + 2
            radius: 8
            color: modelData.closed ? Theme.ink : Look.PLATE
            border.color: Look.FRAME; border.width: 3
            // Icon and number, so that forest and mountains can be told apart without colour too
            Row {
                id: amount
                anchors.horizontalCenter: parent.horizontalCenter
                height: tag.modelData.free && tag.modelData.leaders.length ? parent.height * 0.52 : parent.height
                spacing: 3
                Sign { objectName: "region.kind"; anchors.verticalCenter: parent.verticalCenter; name: tag.modelData.wood ? "gebiet-wald" : "gebiet-gebirge"; light: tag.modelData.closed; size: Math.round(tag.digit * 0.86) }
                Script { height: parent.height; size: tag.digit; strength: 800; color: tag.modelData.closed ? Look.PLATE : Theme.ink; text: I18n.tr(tag.modelData.size) }
            }
            Row {
                visible: tag.modelData.free
                anchors { horizontalCenter: parent.horizontalCenter; bottom: parent.bottom; bottomMargin: tag.height * 0.06 }
                Repeater {
                    model: tag.modelData.leaders
                    Coat { required property int modelData; coat: view.match.players[modelData].coat; size: Math.round(tag.width * Math.min(0.44, 0.94 / tag.modelData.leaders.length)); grain: 97 }
                }
            }
        }
    }
}
