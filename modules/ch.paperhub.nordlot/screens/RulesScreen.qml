import QtQuick
import PaperHub 1.5
import "../rules/nordlot.mjs" as Rules
import "../parts/texts.mjs" as Texts
import "../parts"

// Game rules on one page: on the left an example with the symbols, on the right the flow of play.
// The example is produced by the rules themselves and therefore always conforms to them.
Rectangle {
    id: page
    property var current: null      // rules of the running game, null = opened from the set-up
    readonly property var sample: example()
    signal backRequested()
    signal pauseRequested()

    color: Theme.paper

    // waters after a few shots: one sunk ship, hits and water
    function example() {
        const session = Rules.createSession(() => 0)
        session.newGame({ variant: "kompakt", turnRule: "treffer", gap: true, first: 0 })
        const fleet = [[1, 1, false], [3, 6, true], [5, 1, false], [7, 4, false]]
        for (let player = 0; player < 2; player++) {
            session.acceptHandover()
            fleet.forEach((spot, slot) => session.placeShip(slot, spot[0], spot[1], spot[2]))
            session.confirmFleet()
            session.finishCleaning()
        }
        session.startBattle()
        const fire = index => session.fire(index, session.publicView().revision)
        for (const index of [41, 42, 30, 38, 20]) fire(index)      // player 1 until the first water
        fire(63)
        for (const index of [10, 27]) fire(index)
        return session.publicView().waters[1]
    }

    function fleetLine(variant) {
        const lengths = variant.fleet.slice(0, -1).join(", ") + I18n.tr(" und ") + variant.fleet[variant.fleet.length - 1]
        return I18n.format("%1: %2 × %3 Felder, %4 Schiffe, Längen %5",
                           [I18n.tr(variant.name), variant.size, variant.size, variant.fleet.length, lengths])
    }

    component Section: Column {
        id: section
        property string title
        width: parent.width
        spacing: 8
        Label { role: "heading"; text: I18n.tr(section.title) }
    }
    component Body: Label { width: parent.width; wrapMode: Text.WordWrap; lineHeight: 1.1 }

    ActionButton { objectName: "rules.back"; x: Theme.margin; y: 60; width: 300; kind: "secondary"; text: "Zurück"; onClicked: page.backRequested() }
    Label { x: 420; y: 60; width: page.width - 2 * x; height: Theme.touch; role: "title"; horizontalAlignment: Text.AlignHCenter; text: I18n.tr("Spielregeln") }
    ActionButton { objectName: "pause"; visible: page.current !== null; x: page.width - Theme.margin - width; y: 60; width: 300; kind: "secondary"; text: "Pause"; onClicked: page.pauseRequested() }
    Rectangle { x: Theme.margin; y: 196; width: page.width - 2 * x; height: 8; color: Theme.ink }

    Column {    // left: example, symbols, goal and end
        x: Theme.margin; y: 232
        width: 720
        spacing: 32
        SeaChart {
            objectName: "rules.chart"
            width: implicitWidth; height: implicitHeight
            size: Rules.VARIANTS.kompakt.size
            cell: 72
            cells: page.sample.cells
            ships: page.sample.sunkShips
            marked: false
            enabled: false
        }
        Column {    // the symbols of the chart
            spacing: 16
            Repeater {
                model: Texts.MARKS
                Row {
                    id: mark
                    required property var modelData
                    spacing: 28
                    Item {
                        width: 144; height: 72
                        Rectangle {
                            visible: mark.modelData.result === "wasser"
                            x: 36; width: 72; height: 72
                            color: Theme.paper
                            border.color: Theme.line
                            border.width: 2
                            ShotField { x: 2; y: 2; width: 68; height: 68; value: 1 }
                        }
                        Rectangle {
                            visible: mark.modelData.result === "treffer"
                            x: 36; width: 72; height: 72
                            color: Theme.red
                            Cross { anchors.fill: parent }
                        }
                        Item {
                            visible: mark.modelData.result === "versenkt"
                            anchors.fill: parent
                            Rectangle { width: parent.width; height: parent.height; color: Theme.red }
                            Ship { width: 144; height: 72; kind: "schnellboot"; length: 2; cell: 72; tint: Theme.white }
                            Repeater {
                                model: 2
                                Cross { required property int index; x: index * 72; width: 72; height: 72; onShip: true }
                            }
                        }
                    }
                    Label { height: 72; text: I18n.tr(mark.modelData.text) }
                }
            }
        }
        Section { title: "Ziel und Ende"; Body { text: I18n.tr(Texts.GOAL) } Body { text: I18n.tr(Texts.ENDING) } }
    }

    Column {    // right: fleets and flow of play
        x: 860; y: 232
        width: page.width - Theme.margin - x
        spacing: 32
        Body {
            objectName: "rules.current"
            visible: page.current !== null
            color: Theme.petrol
            text: page.current ? I18n.tr(Texts.thisGame(page.current)) : ""
        }
        Section {
            title: "Flotten"
            Repeater {
                model: ["kompakt", "standard", "gross"]
                Column {
                    id: line
                    required property string modelData
                    width: parent.width
                    spacing: 8
                    bottomPadding: 8
                    Body { text: page.fleetLine(Rules.VARIANTS[line.modelData]) }
                    Row {
                        spacing: 16
                        Repeater {
                            model: Rules.fleetOf(line.modelData)
                            Ship {
                                required property var modelData
                                kind: modelData.kind
                                length: modelData.length
                                cell: 32
                            }
                        }
                    }
                }
            }
        }
        Section { title: "Aufstellen"; Body { text: I18n.tr(Texts.PLACING) } }
        Section { title: "Schiessen"; Body { text: I18n.tr(Texts.SHOOTING) } Body { text: I18n.tr(Texts.TURNS) } }
    }
}
