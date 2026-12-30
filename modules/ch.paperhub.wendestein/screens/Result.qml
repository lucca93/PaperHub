import QtQuick
import PaperHub 1.5
import "../parts"
import "../parts/texts.mjs" as T
import "../parts/palette.mjs" as P
import "../rules/game.mjs" as G

Item {
    id: root
    required property var app
    readonly property var s:app.match
    readonly property var t:G.totals(s)
    readonly property bool multi:s.o.rounds>1
    readonly property bool complete:app.finalRound
    readonly property int victor:G.winner(complete && multi?t.points:s.count)
    Label {
        x:60; y:278; width:1500; height:120; role:"title"; horizontalAlignment:Text.AlignHCenter
        text:root.victor<0 ? I18n.tr(T.tied)
            : I18n.format("%1 "+T.won,[Theme.unbroken(I18n.playerName(root.s.o.names[root.victor]))])
    }
    Rectangle {
        x:60; y:440; width:1500; height:362; color:app.table.panel; radius:10
        Repeater {
            model:2
            Item {
                required property int index
                x:index*750; width:750; height:362
                Stone { x:78; y:48; width:156; skin:root.s.o.skin; side:Number(parent.index!==Number(root.s.o.swap)) }
                Label { x:282; y:46; width:448; height:156; color:Theme.white; role:root.multi&&root.complete?"title":"display"; fontSizeMode:Text.HorizontalFit; minimumPixelSize:38; text:root.multi&&root.complete ? I18n.tr(T.scored(root.t.points[parent.index], I18n.language)) : String(root.s.count[parent.index]) }
                Label { width:750; y:234; horizontalAlignment:Text.AlignHCenter; color:Theme.white; role:"heading"; text:Theme.unbroken(I18n.playerName(root.s.o.names[parent.index])) }
            }
        }
        Rectangle { x:748; y:38; width:4; height:286; color:app.table.trim }
    }
    Label { x:60; y:840; width:1500; role:"heading"; text:I18n.tr(T.roundLabel(root.s))+"    ·    "+I18n.format("%1 "+T.stones,[root.s.count.join(" : ")]) }
    Label { x:60; y:932; text:I18n.tr(root.s.timeout?T.expired:root.s.free?T.finished:T.filled) }
    Item {
        visible:root.multi; x:60; y:1060; width:1500; height:486
        Label { id:tableTitle; role:"heading"; text:I18n.tr(root.complete ? T.overall : T.tournament) }
        // Header line: the names right-aligned above their value columns
        Repeater {
            model:root.s.o.names
            Label {
                required property int index
                required property string modelData
                x:index?1034:520; width:430; height:tableTitle.height; horizontalAlignment:Text.AlignRight
                role:"caption"; color:Theme.muted; text:Theme.unbroken(I18n.playerName(modelData))
            }
        }
        Column {
            y:90; spacing:12
            Repeater {
                model:[T.points,T.wins,T.draws,T.stones]
                Item {
                    required property string modelData
                    required property int index
                    readonly property var values:[root.t.points,root.t.wins,[root.t.draws,root.t.draws],root.t.stones][index]
                    width:1500; height:68
                    Label { text:I18n.tr(parent.modelData) }
                    Label { x:650; width:300; horizontalAlignment:Text.AlignRight; text:T.number(parent.values[0], I18n.language); role:"mono" }
                    Label { x:1164; width:300; horizontalAlignment:Text.AlignRight; text:T.number(parent.values[1], I18n.language); role:"mono" }
                    Rectangle { y:64; height:2; width:1500; color:Theme.line }
                }
            }
        }
    }
    Board { visible:!root.multi; x:575; y:1010; width:470; state:root.s; review:true }
    // No button is where "Apply" was, and "New game" is not on "Start game".
    ActionButton { objectName:"replay"; x:60; y:1512; width:1500; text:T.playAgain; kind:"secondary"; onClicked:app.review(app.book.archive[0]) }
    ActionButton {
        objectName:"advance"; x:60; y:1652; width:1500; height:150; textSize:46
        text:root.complete?T.again:T.another; onClicked:app.advance()
    }
    ActionButton { objectName:"new"; visible:root.complete; x:60; y:1826; width:1500; kind:"secondary"; text:T.startOver; onClicked:app.show("setup",["home"]) }
}
