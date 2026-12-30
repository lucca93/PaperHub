import QtQuick
import PaperHub 1.4
import "palette.mjs" as P
import "../rules/game.mjs" as G

Rectangle {
    id: board
    required property var state
    property bool interactive: false
    property bool review: false
    property int draft: -1
    readonly property var o: state.o
    readonly property int size: o.n
    readonly property var colors: P.skins[o.skin]
    readonly property var look: P.tables[o.skin]
    readonly property int unit: Math.floor(width*0.965/size)
    readonly property int line: width>900 ? 4 : 2
    signal picked(int cell)
    height: width; radius: Theme.radius; color: colors[3]
    border.width: line; border.color: P.edge
    Rectangle {
        anchors.centerIn: parent
        width: grid.width+board.line*4; height: width
        color: board.colors[1]; border.color: board.look.trim; border.width: board.line
    }
    Repeater {
        model: 4
        Item {
            required property int index
            width: board.width; height: width; rotation:index*90
            Rectangle {
                x: board.line*2; y:x; width:board.line*3; height:width; rotation:45
                color:board.look.trim
            }
            Rectangle {
                anchors.horizontalCenter:parent.horizontalCenter
                y:board.line*2; width:parent.width*0.18; height:board.line
                color:board.look.trim
                Rectangle {
                    anchors.centerIn:parent; width:board.line*3; height:width; rotation:45
                    color:board.look.trim
                }
            }
        }
    }
    Item {
        id: grid
        objectName: "grid"
        width: board.unit*board.size; height: width
        anchors.centerIn: parent
        // Areas in four still tiles. The grain runs through under the lines.
        Repeater {
            model: board.look.surface ? 4 : 0
            Rectangle {
                required property int index
                width: grid.width/2; height: width
                x: (index%2)*width; y: Math.floor(index/2)*height
                color:board.colors[0]
                Image {
                    anchors.fill:parent; sourceSize:Qt.size(width,height)
                    source:board.look.surface ? "../art/"+board.look.surface+".svg" : ""
                    mirror:index%2===1
                    mirrorVertically:index>1
                }
            }
        }
        Repeater {
            model: board.size*board.size
            delegate: Rectangle {
                id: tile
                required property int index
                readonly property int occupant: board.state.cells[index] ?? G.EMPTY
                readonly property int flips: (board.state.targets[index] || []).length
                readonly property bool marked: (board.review || board.o.last) && board.state.moves[board.state.moves.length-1]===index
                readonly property bool turned: (board.review || board.o.changed) && board.state.changed.includes(index)
                readonly property bool candidate: board.draft===index
                readonly property bool hinted: !board.review && flips>0 && (board.o.hints || board.o.counts)
                readonly property bool pressed: pointer.down===index
                x: (index%board.size)*board.unit
                y: Math.floor(index/board.size)*board.unit
                width: board.unit; height: width
                border.color:board.colors[1]; border.width:Math.max(2,board.line/2)
                color: pressed ? board.colors[2] : board.look.surface ? "transparent" : board.colors[0]
                Rectangle {
                    visible: tile.occupant===G.WALL
                    anchors.centerIn: parent; width: parent.width*0.61; height: width
                    radius: 6; color: board.colors[1]; border.width: board.line; border.color: board.look.trim
                    Repeater {
                        model: 2
                        Rectangle {
                            required property int index
                            anchors.centerIn: parent; width: parent.width*0.74; height: board.line*2
                            rotation: index ? -45 : 45; color: P.ivory
                        }
                    }
                }
                Loader {
                    anchors.centerIn: parent; width: Math.round(parent.width*0.80); height: width
                    active: tile.occupant>=0 || tile.candidate
                    sourceComponent: Stone {
                        skin: board.o.skin
                        side: Number((tile.occupant>=0 ? tile.occupant : board.state.turn)!==Number(board.o.swap))
                    }
                }
                Rectangle {
                    anchors.fill: parent; anchors.margins: board.line*1.5
                    visible: tile.marked || tile.candidate
                    color: "transparent"; radius: 8
                    border.width: board.line*2; border.color: board.colors[2]
                }
                Rectangle {
                    visible: tile.turned || (tile.hinted && !tile.candidate)
                    x: (parent.width-width)/2
                    y: tile.turned && board.o.skin===4 ? 0 : (parent.height-height)/2
                    readonly property bool numbered: !tile.turned && board.o.counts
                    width: Math.round(parent.width*(numbered ? 0.48 : 0.18)); height: width; radius: width/2
                    color: tile.turned ? (tile.occupant===Number(board.o.swap) ? P.ivory : P.edge) : board.colors[2]
                    border.color: tile.turned ? board.look.trim : board.colors[1]; border.width: board.line
                    Label {
                        anchors.centerIn: parent
                        visible: parent.numbered
                        text: I18n.tr(String(tile.flips)); role: "heading"
                        font.pixelSize: board.unit<100 ? 28 : board.unit<150 ? 32 : 46
                        color: board.o.skin===0 || board.o.skin===3 ? Theme.ink : Theme.white
                    }
                }
            }
        }
        Repeater {
            model: 4
            Rectangle {
                required property int index
                readonly property int inset: Math.floor(board.size/4)
                width: board.line*4; height:width
                x: (index%2 ? board.size-inset : inset)*board.unit-width/2
                y: (index<2 ? inset : board.size-inset)*board.unit-height/2
                radius: board.o.skin===1 ? width/2 : 0
                rotation:45; color:board.look.trim
                border.color:board.colors[1]; border.width:Math.max(2,board.line/2)
            }
        }
        MouseArea {
            id: pointer
            enabled: board.interactive
            anchors.fill: parent
            property int down: -1
            function cell(x,y) {
                if (x<0 || y<0 || x>=width || y>=height) return -1
                return Math.floor(y/board.unit)*board.size+Math.floor(x/board.unit)
            }
            onPressed: mouse => down=cell(mouse.x,mouse.y)
            onCanceled: down=-1
            onReleased: mouse => {
                const i=down
                down=-1
                if (i>=0 && i===cell(mouse.x,mouse.y)) board.picked(i)
            }
        }
    }
}
