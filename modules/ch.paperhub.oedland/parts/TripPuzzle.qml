import QtQuick
import PaperHub 1.4
import "look.mjs" as Look

// Puzzle at the location: lamp grid, pipes or symbol lock. Next to it the rule, the state and the way out by force.
Item {
    id: part
    property var page
    property var view
    property var wheels: [0, 0, 0, 0]       // symbols set on the lock
    readonly property var game: page.game
    readonly property var spot: view.spot
    readonly property var puzzle: spot.puzzle
    readonly property real cell: 880 / puzzle.size
    readonly property var none: ({ at: 0 })

    function move(what) { game.act({ type: "tour.raetsel", move: what }) }
    function spin(at, by) { const next = wheels.slice(); next[at] = (next[at] + by + puzzle.signs.length) % puzzle.signs.length; wheels = next }

    Rectangle {
        width: 1524; height: 380; color: Look.C.dim; border.width: 4; border.color: Look.C.ink; clip: true
        Image { anchors.fill: parent; anchors.margins: 4; source: Look.art(part.page.picture(part.view) + ".png"); fillMode: Image.PreserveAspectCrop; smooth: true }
        Rectangle {
            x: 24; anchors.bottom: parent.bottom; anchors.bottomMargin: 24; width: name.implicitWidth + 128; height: 92; color: Look.C.card; border.width: 4; border.color: Look.C.ink
            Sign { x: 16; y: 14; size: 64; name: "ort-raetsel" }
            Txt { id: name; x: 96; height: parent.height; verticalAlignment: Text.AlignVCenter; role: "head"; size: 46; text: I18n.tr(part.spot.title); wrapMode: Text.NoWrap }
        }
    }
    Txt { y: 392; width: 1524; height: 150; verticalAlignment: Text.AlignVCenter; role: "story"; size: 38; text: I18n.tr(part.spot.text); elide: Text.ElideRight; fontSizeMode: Text.VerticalFit; minimumPixelSize: 32 }

    // playing field, for the pipes with the inlet on the left and the outlet on the right
    Rectangle {
        y: 560; width: 976; height: 976; color: Look.C.steel; border.width: 6; border.color: Look.C.ink
        Grid {
            visible: part.puzzle.kind !== "schloss"
            x: 48; y: 48; columns: part.puzzle.size
            Repeater {
                // A fixed number of squares, each reads its values: this way a turn only draws what really changes
                model: part.puzzle.kind === "schloss" ? 0 : part.puzzle.cells.length
                Item {
                    id: field
                    required property int index
                    readonly property var modelData: part.puzzle.cells[index] || part.none
                    readonly property bool lamp: part.puzzle.kind === "schalter"
                    readonly property real mid: width / 2
                    readonly property int pipe: Math.round(width * 0.24)
                    readonly property color flow: modelData.wet ? Look.C.tone : Look.C.dim
                    objectName: "raetsel.feld." + modelData.at
                    width: part.cell; height: part.cell
                    // lamp: bright with a halo of rays or dark
                    Rectangle {
                        visible: field.lamp; anchors.fill: parent; anchors.margins: 10; radius: 14; color: field.modelData.on ? "#F6C65A" : "#22313A"; border.width: 6; border.color: Look.C.ink
                        Rectangle { visible: field.modelData.on === true; anchors.centerIn: parent; width: parent.width * 0.78; height: width; radius: width / 2; color: "#FFF6D8"; border.width: 5; border.color: Look.C.ink }
                        Sign { anchors.centerIn: parent; size: Math.min(120, parent.width * 0.5); name: "lampe"; light: !field.modelData.on; opacity: field.modelData.on ? 1 : 0.45 }
                    }
                    // pipe: arms to the open sides. Dark with water, light when dry
                    Rectangle { visible: !field.lamp; anchors.fill: parent; anchors.margins: 4; color: field.modelData.stuck ? "#22313A" : "#46606C"; border.width: 3; border.color: Look.C.ink }
                    Repeater {
                        model: field.lamp ? 0 : 4
                        Rectangle {
                            required property int index
                            visible: !!field.modelData[["up", "right", "down", "left"][index]]
                            x: index === 1 ? field.mid : index === 3 ? 0 : field.mid - field.pipe / 2; y: index === 2 ? field.mid : index === 0 ? 0 : field.mid - field.pipe / 2
                            width: index % 2 ? field.mid : field.pipe; height: index % 2 ? field.pipe : field.mid
                            color: Look.C.ink
                            Rectangle { x: parent.index % 2 ? 0 : 6; y: parent.index % 2 ? 6 : 0; width: parent.width - (parent.index % 2 ? 0 : 12); height: parent.height - (parent.index % 2 ? 12 : 0); color: field.flow }
                        }
                    }
                    Rectangle { visible: !field.lamp; anchors.centerIn: parent; width: field.pipe + 14; height: width; radius: width / 2; color: field.flow; border.width: 6; border.color: Look.C.ink; Sign { visible: field.modelData.stuck === true; anchors.centerIn: parent; size: Math.min(44, parent.width - 10); name: "schloss" } }
                    MouseArea { objectName: "tap"; anchors.fill: parent; onClicked: part.move({ at: field.modelData.at }) }
                }
            }
        }
        // inlet and outlet
        Rectangle { visible: part.puzzle.kind === "rohre"; x: 0; y: 48 + (part.puzzle.from + 0.5) * part.cell - height / 2; width: 52; height: 84; color: Look.C.tone; border.width: 6; border.color: Look.C.ink; Sign { anchors.centerIn: parent; size: 40; name: "weiter"; light: true } }
        Rectangle { visible: part.puzzle.kind === "rohre"; x: 924; y: 48 + (part.puzzle.to + 0.5) * part.cell - height / 2; width: 52; height: 84; color: Look.C.card; border.width: 6; border.color: Look.C.ink; Sign { anchors.centerIn: parent; size: 40; name: "weiter" } }

        // symbol lock: four wheels
        Item {
            visible: part.puzzle.kind === "schloss"
            anchors.fill: parent
            Row {
                x: 48; y: 60; spacing: 24
                Repeater {
                    model: part.puzzle.kind === "schloss" ? 4 : 0
                    Column {
                        id: wheel
                        required property int index
                        readonly property var face: part.puzzle.signs[part.wheels[index]]
                        spacing: 16
                        Key { objectName: "raetsel.hoch." + wheel.index; width: 202; height: 120; sign: "hoch"; onClicked: part.spin(wheel.index, 1) }
                        Rectangle {
                            width: 202; height: 286; color: Look.C.card; border.width: 8; border.color: Look.C.ink
                            Sign { anchors.horizontalCenter: parent.horizontalCenter; y: 34; size: 148; name: "rad-" + wheel.face.id }
                            Txt { y: 208; width: parent.width; height: 54; horizontalAlignment: Text.AlignHCenter; verticalAlignment: Text.AlignVCenter; role: "strong"; size: 32; text: I18n.tr(wheel.face.name) }
                        }
                        Key { objectName: "raetsel.runter." + wheel.index; width: 202; height: 120; sign: "runter"; onClicked: part.spin(wheel.index, -1) }
                    }
                }
            }
            Key { objectName: "raetsel.pruefen"; x: 48; y: 700; width: 880; height: 132; kind: "main"; size: 42; text: "Am Griff ziehen"; sub: part.puzzle.status; onClicked: part.move({ guess: part.wheels }) }
            Txt { x: 48; y: 852; width: 880; height: 90; horizontalAlignment: Text.AlignHCenter; verticalAlignment: Text.AlignVCenter; size: 30; color: Look.C.card; text: I18n.tr("Zeichen: " + part.puzzle.signs.map(one => one.name).join(", ") + ".") }
        }
    }

    Item {
        x: 1000; y: 560; width: 524; height: 976
        Column {
            width: parent.width; spacing: 14
            Txt { width: parent.width; role: "head"; size: 46; text: I18n.tr(part.puzzle.name) }
            Txt { width: parent.width; size: 32; text: I18n.tr(part.puzzle.goal) }
            Txt { visible: part.puzzle.kind !== "schloss"; width: parent.width; role: "strong"; size: 34; text: I18n.tr(part.puzzle.status) }
            Txt { width: parent.width; size: 30; color: Look.C.soft; text: I18n.tr(part.puzzle.bonus) }
            Txt { visible: part.spot.result !== null; width: parent.width; role: "strong"; size: 32; color: Look.C.bad; text: I18n.tr(part.spot.result ? [part.spot.result.text].concat(part.spot.result.lines).join(" ") : "") }
            // previous attempts: tick = right place, circle = occurs but is in the wrong place
            Repeater {
                model: part.puzzle.rows
                Rectangle {
                    id: tried
                    required property var modelData
                    width: 524; height: 72; color: Look.C.card; border.width: 2; border.color: Look.C.ink
                    Row { x: 10; y: 8; spacing: 8; Repeater { model: tried.modelData.guess; Sign { required property var modelData; size: 56; name: "rad-" + modelData.id } } }
                    Row {
                        anchors { right: parent.right; rightMargin: 12; verticalCenter: parent.verticalCenter } spacing: 6
                        Sign { size: 44; name: "haken" }
                        Txt { width: 40; height: 44; verticalAlignment: Text.AlignVCenter; role: "num"; text: I18n.tr(tried.modelData.right) }
                        Sign { size: 44; name: "tausch" }
                        Txt { width: 30; height: 44; verticalAlignment: Text.AlignVCenter; role: "num"; text: I18n.tr(tried.modelData.near) }
                    }
                }
            }
            Txt { visible: part.puzzle.kind === "schloss" && part.puzzle.rows.length < 5; width: parent.width; size: 28; color: Look.C.soft; text: I18n.tr("Nach jedem Versuch steht hier: Haken für jedes Zeichen am richtigen Platz, Pfeile für jedes, das vorkommt, aber anderswo.") }
        }
        // the rough way
        Repeater {
            model: part.spot.options
            Rectangle {
                id: force
                required property var modelData
                visible: part.puzzle.rows.length < 5
                objectName: "tour.wahl." + modelData.id
                anchors.bottom: parent.bottom; width: 524; height: rough.implicitHeight + 36; color: Look.C.card; border.width: modelData.can ? 5 : 2; border.color: Look.C.ink
                Column {
                    id: rough
                    x: 20; y: 18; width: parent.width - 40; spacing: 4
                    Txt { width: parent.width; role: "strong"; size: 36; text: I18n.tr(force.modelData.text + ": " + force.modelData.chance + " %") }
                    Txt { width: parent.width; size: 28; color: Look.C.soft; text: I18n.tr(force.modelData.outcome) }
                }
                MouseArea { objectName: "tap"; anchors.fill: parent; enabled: force.modelData.can; onClicked: part.game.act(force.modelData.action) }
            }
        }
    }

    TripStatus { objectName: "tour.zustand"; y: 1576; game: part.game; view: part.view }
    Key { objectName: "tour.umkehren"; y: 1708; width: 440; height: 116; sign: "zurueck"; text: part.view.back.text; reason: part.view.back.reason; enabled: part.view.back.can; onClicked: part.page.turnBack() }
    Key { objectName: "tour.weiter"; x: 924; y: 1708; width: 600; height: 116; size: 40; text: part.spot.leave.text; reason: part.spot.leave.reason; enabled: part.spot.leave.can; onClicked: part.game.act(part.spot.leave.action) }
}
