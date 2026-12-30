import QtQuick
import PaperHub 1.4
import "../parts"
import "../parts/texts.mjs" as T
import "../parts/palette.mjs" as P
import "../rules/game.mjs" as G

Item {
    id: root
    required property var app
    readonly property var s:app.match
    Column {
        x:60; y:500; width:1500; spacing:48
        Stone { anchors.horizontalCenter:parent.horizontalCenter; width:324; skin:root.s.o.skin; side:Number(root.s.turn!==Number(root.s.o.swap)) }
        Label { width:1500; horizontalAlignment:Text.AlignHCenter; role:"heading"; text:I18n.tr(T.active) }
        Label { width:1500; horizontalAlignment:Text.AlignHCenter; role:"display"; text:Theme.unbroken(I18n.playerName(root.s.o.names[root.s.turn])) }
        Label { width:1500; horizontalAlignment:Text.AlignHCenter; text:I18n.tr(T.roundLabel(root.s)+"   ·   "+T.turn+" "+(root.s.moves.length+1)) }
    }
    // Between the board and "Apply", below the primary buttons of the result page and above "Start game":
    // no second tap skips the handover. Hence the standard height here.
    ActionButton { objectName:"ready"; x:60; y:1826; width:1500; textSize:46; text:T.ready; onClicked:app.show("play",[]) }
}
