import QtQuick
import PaperHub 1.4
import "style.mjs" as Style
import "workbench.mjs" as Bench

// Drawing sheet of the workshop: the tank as a technical drawing or in colour, around it the labels of all slots with
// leader lines. Tapping a label or the part in the drawing selects the slot.
Item {
    id: sheet
    property var own: null              // Vehicle from the profile
    property var loadout: null          // shown equipment, null = installed
    property string caption             // what is shown differently, empty = nothing
    property string slot                // chosen slot, empty = none
    property int index: 0
    property string style: "plan"       // or "farbe"
    signal picked(string slot, int index)
    signal styled(string style)

    readonly property var places: own ? Bench.placesOf(own) : []
    readonly property var look: own ? Bench.lookOf(own, loadout) : null
    readonly property var layout: ({ tagWidth: 276, tagHeight: 104, gap: 14, rows: [0, 120, height - 242, height - 104], unit: tank.unit, x: tank.x, y: tank.y })
    readonly property var lines: own ? Bench.linesOf(own, look, layout) : []
    width: 1146; height: 1172

    TankArt {
        id: tank
        readonly property real scale3: 3.44
        x: 78; y: sheet.height - 242 - 44 - height
        width: 288 * scale3; height: 176 * scale3
        look: sheet.look
        style: sheet.style
        highlight: sheet.slot
        paper: Style.C.plan
    }
    MouseArea {
        objectName: "blueprint.tank"
        x: 0; y: 236; width: parent.width; height: sheet.height - 242 - 24 - y
        onClicked: mouse => {
            if (!sheet.own) return
            const zone = Bench.zoneAt(sheet.look, (mouse.x + x - tank.x) / tank.unit, (mouse.y + y - tank.y) / tank.unit, 10)
            if (zone) sheet.pick(zone.slot, zone.index)
        }
    }
    Canvas {
        id: ink
        anchors.fill: parent
        renderStrategy: Canvas.Immediate
        readonly property string key: JSON.stringify(sheet.lines) + sheet.slot + sheet.index
        onKeyChanged: requestPaint()
        onPaint: {
            const ctx = getContext("2d")
            ctx.reset()
            ctx.lineJoin = "round"
            // Light stroke on a dark edge, so that it stands equally well on drawing and colour. The chosen one last.
            const trace = (line, width, color) => {
                ctx.strokeStyle = color
                ctx.lineWidth = width
                ctx.beginPath()
                ctx.moveTo(line.points[0], line.points[1])
                for (let i = 2; i < line.points.length; i += 2) ctx.lineTo(line.points[i], line.points[i + 1])
                ctx.stroke()
            }
            const dot = (line, radius, color) => {
                const n = line.points.length
                ctx.beginPath()
                ctx.arc(line.points[n - 2], line.points[n - 1], radius, 0, 2 * Math.PI)
                ctx.fillStyle = color
                ctx.fill()
            }
            const mine = line => line.slot === sheet.slot && line.index === sheet.index
            for (const line of sheet.lines) if (!mine(line)) trace(line, 7, Style.C.steelDark)
            for (const line of sheet.lines) if (!mine(line)) { trace(line, 2.5, Style.C.planLine); dot(line, 9, Style.C.steelDark); dot(line, 6, Style.C.planLine) }
            for (const line of sheet.lines) if (mine(line)) { trace(line, 12, Style.C.steelDark); trace(line, 6, Style.C.yellow); dot(line, 15, Style.C.steelDark); dot(line, 11, Style.C.yellow) }
        }
    }
    Badge {
        objectName: "blueprint.caption"
        visible: sheet.caption !== ""
        x: (parent.width - width) / 2; y: 124
        tone: "gelb"
        text: sheet.caption
    }
    Repeater {
        model: sheet.places.length
        SlotTag {
            required property int index
            readonly property var place: sheet.places[index] || sheet.places[0]
            objectName: "slot." + place.slot + "." + place.index
            x: place.cell[0] * 290; y: sheet.layout.rows[place.cell[1]]
            slot: place.slot
            title: place.name
            part: place.part ? place.part.name : ""
            none: place.none
            chosen: place.slot === sheet.slot && place.index === sheet.index
            onClicked: sheet.pick(place.slot, place.index)
        }
    }
    // Switch in the place of the title block
    Rectangle {
        x: 870; y: sheet.layout.rows[3]
        width: 276; height: 104
        radius: 8
        color: Style.C.sandLight
        border.color: Style.C.ink
        border.width: 3
        Repeater {
            model: [{ id: "plan", text: "Plan" }, { id: "farbe", text: "Farbe" }]
            Rectangle {
                id: half
                required property var modelData
                required property int index
                readonly property bool chosen: sheet.style === modelData.id
                objectName: "blueprint." + modelData.id
                x: 4 + index * 140; y: 4; width: 128; height: 96
                radius: 6
                color: chosen ? Style.C.steelDark : touch.pressed ? Style.C.yellow : "transparent"
                Sign { visible: half.chosen; anchors.horizontalCenter: parent.horizontalCenter; y: 12; width: 28; height: 28; name: "check"; tint: Style.C.yellow }
                Label {
                    width: parent.width; height: 44; y: half.chosen ? 42 : 26
                    horizontalAlignment: Text.AlignHCenter
                    font.pixelSize: 32
                    font.variableAxes: ({ wght: 700, wdth: 80 })
                    color: half.chosen ? Style.C.white : Style.C.ink
                    text: I18n.tr(half.modelData.text)
                }
                MouseArea { id: touch; objectName: "tap"; anchors.fill: parent; enabled: !half.chosen; onClicked: sheet.styled(half.modelData.id) }
            }
        }
    }

    function pick(slot, index) {
        // With several free slots the first one always applies, the part goes there.
        let free = index
        for (const place of places) if (place.slot === slot && !place.part && !place.none && place.index < free) free = place.index
        for (const place of places) if (place.slot === slot && place.index === index && place.part) free = index
        picked(slot, free)
    }
}
