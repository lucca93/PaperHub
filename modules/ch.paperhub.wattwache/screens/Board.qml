import QtQuick
import PaperHub 1.4
import "../parts"
import "../rules/game.mjs" as Rules

Column {
    id: board
    required property var state
    required property bool marking
    required property string feedback
    required property url motif
    signal play(int index)
    signal mode(bool flag)
    signal help()
    property var config: Rules.levels[state.level]
    property var hazards: Rules.shoals(state)
    spacing: 24
    readonly property var colors: Theme.colorsFor(parent)
    Rectangle {
        width:parent.width; height:160; radius:Theme.radius; color:board.colors.ink
        Label { x:36; y:16; color:board.colors.paper; role:"heading"; text:Theme.unbroken(I18n.playerName(board.state.name)) }
        Label { x:36; y:92; color:board.colors.paper; text:I18n.tr(board.config.name + "  ·  Zug " + board.state.moves) }
        Image { x:950; y:20; width:120; height:120; source:"../art/boje.svg"; sourceSize:Qt.size(120,120) }
        Label { x:1100; y:20; color:board.colors.paper; role:"heading"; text:I18n.tr(board.config.mines + " Minen") }
        Label {
            objectName:"board.buoys"
            readonly property int buoys: board.state.cells.filter(v => v === 2).length
            x:1100; y:92; color:board.colors.paper; text:I18n.tr(buoys + (buoys === 1 ? " Boje" : " Bojen"))
        }
    }
    Label { height:48; text:I18n.tr(board.feedback || (board.marking ? "Boje setzen oder entfernen" : "Wähle ein Feld zum Erkunden.")) }
    Rectangle {
        anchors.horizontalCenter:parent.horizontalCenter
        width:1340; height:1340; radius:Theme.radius
        color:board.colors.face; border.width:6; border.color:board.colors.ink
        Grid {
        columns:board.config.size; spacing:4; anchors.centerIn:parent
        Repeater {
            model:board.config.size * board.config.size
            Tile {
                required property int index
                objectName:"tile." + index
                motif:board.motif
                width:Math.floor(1300 / board.config.size) - 4; height:width
                value:board.state.cells[index]
                clue:value === 1 ? Rules.count(board.state,board.hazards,index) : 0
                onTapped:board.play(index)
            }
        }
        }
    }
    Row { spacing:24
        ActionButton { width:500; kind:board.marking ? "secondary" : "primary"; text:"Erkunden"; iconSource:board.marking ? "" : Qt.resolvedUrl("../art/haken.svg"); onClicked:board.mode(false) }
        ActionButton { width:500; kind:board.marking ? "primary" : "secondary"; text:"Boje setzen"; iconSource:board.marking ? Qt.resolvedUrl("../art/haken.svg") : ""; onClicked:board.mode(true) }
        ActionButton { width:452; kind:"quiet"; text:"Spielregeln"; onClicked:board.help() }
    }
}
