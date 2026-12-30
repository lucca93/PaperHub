import QtQuick
import "../../rules/campaign/missions.mjs" as Missions
import "einsatz.mjs" as Einsatz
import "mapink.mjs" as Ink
import "style.mjs" as Style

// The map of Varland, 1560 × 1400: picture, roads, regions, mission points and selection.
// A tap selects the nearest point, even if it just misses.
Item {
    id: chart
    property var profile
    property string chosen
    signal picked(string id)

    readonly property var spots: profile ? Einsatz.spotsOf(profile) : []
    readonly property var roads: profile ? Einsatz.roadsOf(profile, spots) : []
    readonly property var target: {
        for (const spot of spots) if (spot.id === chosen) return spot
        return null
    }
    // Free places for the labels, away from all mission points
    readonly property var places: ({ grenzmark: [30, 1010], nebelwald: [28, 660], duenenmeer: [1116, 1206], werkstadt: [560, 680],
        hochalb: [28, 246], altenstadt: [1330, 1110], frostkap: [760, 160], kesselberg: [1332, 300] })
    width: 1560; height: 1400

    Image { anchors.fill: parent; source: Qt.resolvedUrl("../../art/campaign/map.png") }
    Repeater {
        model: chart.profile ? Missions.REGIONS : []
        RegionSign {
            required property var modelData
            readonly property var progress: Missions.regionState(chart.profile, modelData.id)
            objectName: "region." + modelData.id
            x: chart.places[modelData.id][0]; y: chart.places[modelData.id][1]
            name: modelData.name
            won: progress.won; total: progress.total; open: progress.open
        }
    }
    Canvas {
        id: ink
        objectName: "map.ink"
        anchors.fill: parent
        renderStrategy: Canvas.Immediate
        readonly property var spots: chart.spots
        onSpotsChanged: requestPaint()
        onPaint: {
            const ctx = getContext("2d")
            ctx.reset()
            // Important things last: won and open roads lie above the locked ones
            for (const state of ["gesperrt", "gewonnen", "offen"]) for (const road of chart.roads) if (road.state === state) Ink.paintRoad(ctx, road)
            for (const spot of chart.spots) Ink.paintNode(ctx, spot, spot.x, spot.y, 1)
        }
    }
    Repeater {      // Open points show the mission type
        model: chart.spots.filter(spot => spot.state === "offen")
        Image {
            required property var modelData
            readonly property int size: modelData.kind === "haupt" || modelData.kind === "neben" ? 48 : 56
            x: modelData.x - size / 2; y: modelData.y - size / 2 - (modelData.kind === "turnier" ? 5 : 0)
            width: size; height: size
            source: Qt.resolvedUrl("../../art/campaign/type-" + modelData.type + ".svg")
            sourceSize: Qt.size(size, size)
        }
    }
    Item {      // Selection: frame with four corners, moves on its own
        id: frame
        readonly property int half: chart.target ? Math.max(40, Ink.radiusOf(chart.target) + 16) : 0
        objectName: "map.frame"
        visible: chart.target !== null
        x: chart.target ? chart.target.x - half : 0; y: chart.target ? chart.target.y - half : 0
        width: 2 * half; height: 2 * half
        Repeater {
            model: 8
            Rectangle {     // one lying and one standing leg per corner
                required property int index
                readonly property bool flat: index % 2 === 0
                readonly property bool atRight: index > 3
                readonly property bool atBottom: Math.floor(index / 2) % 2 === 1
                width: flat ? 34 : 14; height: flat ? 14 : 34
                x: atRight ? frame.width - width + 7 : -7
                y: atBottom ? frame.height - height + 7 : -7
                color: Style.C.red
                border.color: Style.C.white
                border.width: 3
            }
        }
    }
    MouseArea {
        objectName: "map.touch"
        anchors.fill: parent
        onClicked: mouse => {
            const spot = Einsatz.spotAt(chart.spots, mouse.x, mouse.y)
            if (spot !== null && spot.id !== chart.chosen) chart.picked(spot.id)
        }
    }
}
