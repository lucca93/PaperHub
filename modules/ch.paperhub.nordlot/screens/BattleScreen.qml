import QtQuick
import PaperHub 1.5
import "../rules/nordlot.mjs" as Rules
import "../parts"

// Shared battle. Draws only from publicView(). Both charts stay in their place
// and are oriented the same way, the active one carries the golden margin mark.
Rectangle {
    id: screen
    property var view
    property string notice: ""
    signal fire(int index, int revision)
    signal pauseRequested()
    signal rulesRequested()

    property int target: -1
    property string refusal: ""     // why a square cannot be selected
    readonly property int size: view.rules.size
    readonly property int revision: view.revision
    readonly property int enemy: view.turn < 0 ? -1 : 1 - view.turn
    readonly property var water: view.waters[Math.max(0, enemy)]
    readonly property var last: view.last
    readonly property string enemyName: view.names[Math.max(0, enemy)]
    onRevisionChanged: { target = -1; refusal = "" }
    color: Theme.paper

    function choose(index) {
        if (index < 0) return
        const state = water.cells[index]
        target = state === 0 ? index : -1
        refusal = state === 0 ? "" : "Auf " + Rules.coord(index, size) + " wurde schon geschossen: " + ["", "Wasser", "Treffer", "versenkt"][state] + "."
    }
    function afloat(water) { return "noch " + water.remaining + " von " + water.fleet.length }
    function shoot() {
        const index = target
        target = -1
        fire(index, view.revision)
    }

    Repeater {
        model: 2
        WaterSide {
            required property int index
            readonly property bool active: index === screen.enemy
            side: index
            name: screen.view.names[index]
            tag: active ? "Zielgebiet" : ""
            remaining: screen.afloat(screen.view.waters[index])
            chart.size: screen.size
            chart.cells: screen.view.waters[index].cells
            chart.ships: screen.view.waters[index].sunkShips
            chart.active: active
            chart.enabled: active
            chart.target: active ? screen.target : -1
            chart.last: screen.last && screen.last.owner === index ? screen.last.index : -1
            chart.onReleased: at => screen.choose(at)
        }
    }

    BattleConsole {
        // left: whose turn it is, what happened last
        Label {
            objectName: "turn"
            x: 48; y: 30; width: 610; height: 84
            role: "title"
            font.pixelSize: 84
            color: Theme.white
            fontSizeMode: Text.HorizontalFit
            minimumPixelSize: 46
            text: I18n.playerName(screen.view.names[Math.max(0, screen.view.turn)])
        }
        Label { x: 48; y: 120; height: 48; color: Theme.mist; text: I18n.tr("ist am Zug") }
        Rectangle { x: 48; y: 184; width: 610; height: 2; color: Theme.line }
        ShotSymbol { x: 48; y: 212; last: screen.last }
        Label {
            objectName: "result"
            x: screen.last ? 184 : 48; y: 206; width: 474; height: 64
            role: "heading"
            font.pixelSize: 60
            fontSizeMode: Text.HorizontalFit
            minimumPixelSize: 46
            color: Theme.white
            text: screen.last ? screen.last.coord + ": " + I18n.tr(({ wasser: "Wasser", treffer: "Treffer", versenkt: "Versenkt" })[screen.last.result])
                              : I18n.tr("Noch kein Schuss")
        }
        Label {
            objectName: "resultDetail"
            x: 184; y: 272; width: 474; height: 48
            color: Theme.mist
            fontSizeMode: Text.HorizontalFit
            minimumPixelSize: 28
            elide: Text.ElideRight
            text: !screen.last ? "" : screen.last.kind ? I18n.tr(screen.last.name)
                : I18n.format("Schuss von %1", [I18n.playerName(screen.view.names[screen.last.shooter])])
        }
        Ship {      // the ship just sunk
            objectName: "resultShip"
            readonly property bool shown: !!screen.last && !!screen.last.kind
            visible: shown
            x: 184; y: 326
            kind: shown ? screen.last.kind : ""
            length: shown ? screen.last.length : 1
            cell: 44
            tint: Theme.white
        }
        Label {
            objectName: "round"
            readonly property int shots: screen.view.log.length
            x: 48; y: 380; height: 72
            color: Theme.white
            text: I18n.tr("Runde " + screen.view.round + (shots === 0 ? "" : shots === 1 ? ", 1 Schuss" : ", " + shots + " Schüsse"))
        }

        // middle: note and fire button
        Rectangle { x: 720; y: 40; width: 10; height: 96; color: screen.refusal || screen.notice ? Theme.gold : Theme.muted }
        Label {
            objectName: "message"
            x: 750; y: 33; width: 690; height: 110
            wrapMode: Text.WordWrap
            maximumLineCount: 2
            elide: Text.ElideRight
            color: Theme.white
            text: screen.refusal || screen.notice ? I18n.tr(screen.refusal || screen.notice)
                : screen.target < 0 ? I18n.format("Tippe auf ein Feld im Gewässer von %1.",
                                                  [Theme.unbroken(I18n.playerName(screen.enemyName))])
                : I18n.tr("Ein anderes Feld ändert das Ziel.")
        }
        ConsoleButton {
            objectName: "fire"
            x: 720; y: 164; width: 720; height: 276
            enabled: screen.target >= 0
            fill: Theme.red
            textSize: enabled ? 84 : 60
            text: enabled ? "Feuer auf " + Rules.coord(screen.target, screen.size) : "Ziel wählen"
            onClicked: screen.shoot()
        }

        // right: at the very top "Game rules" and "Pause" (the charts leave no room at the top),
        // below it the fleet in the target area
        ConsoleButton { objectName: "rules"; x: 1488; y: 34; text: "Spielregeln"; onClicked: screen.rulesRequested() }
        ConsoleButton { objectName: "pause"; x: screen.width - Theme.margin - width; y: 34; text: "Pause"; onClicked: screen.pauseRequested() }
        Label {
            x: 1492; y: 168; width: 400; height: 56
            font.pixelSize: 32
            font.variableAxes: ({ wght: 450, wdth: 85 })
            elide: Text.ElideRight
            color: Theme.white
            text: I18n.format("Flotte von %1", [I18n.playerName(screen.enemyName)])
        }
        Label {
            objectName: "remaining"
            x: 1902; y: 168; width: 210; height: 56
            font.pixelSize: 32
            font.variableAxes: ({ wght: 450, wdth: 85 })
            horizontalAlignment: Text.AlignRight
            color: Theme.mist
            text: I18n.tr(screen.afloat(screen.water))
        }
        FleetList {
            x: 1492; y: 236; width: 620
            cell: fleet.length > 5 ? 52 : 62
            fleet: screen.water.fleet
        }
    }
}
