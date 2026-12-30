import QtQuick
import PaperHub 1.5
import "../parts"
import "../parts/texts.mjs" as T
import "../parts/palette.mjs" as P
import "../rules/game.mjs" as G

Item {
    id: root
    required property var app
    property int pos:0
    readonly property int end:app.frames.length-1
    readonly property var s:app.frames[pos]
    Repeater {
        model:2
        Item {
            required property int index
            x:60+index*774; y:282; width:726; height:96
            Stone { width:96; skin:root.s.o.skin; side:Number(parent.index!==Number(root.s.o.swap)) }
            Label { x:120; height:96; text:Theme.unbroken(I18n.playerName(root.s.o.names[parent.index])) }
            Label { x:600; width:116; height:96; role:"heading"; horizontalAlignment:Text.AlignRight; text:I18n.tr(root.s.count[parent.index]) }
        }
    }
    Board { x:100; y:400; width:1420; state:root.s; review:true }
    Label {
        x:60; y:1842; width:1500; height:94; horizontalAlignment:Text.AlignHCenter; role:"heading"
        text: {
            const progress=I18n.tr(T.turn+" "+root.pos+" / "+root.end)
            if (root.s.timeout || root.pos===0 || root.pos===root.end)
                return progress+"    ·    "+I18n.tr(root.s.timeout ? T.expired : root.pos===0 ? T.startBoard : T.endBoard)
            if (root.s.passed>=0) {
                const name=Theme.unbroken(I18n.playerName(root.s.o.names[root.s.passed]))
                return progress+"    ·    "+I18n.format("%1 "+T.pass,[name])
            }
            return progress+"    ·    "+T.cell(root.s.o.n,root.s.moves[root.pos-1])+"   ·   "+I18n.format("%1 "+T.placed,[root.s.changed.length])
        }
    }
    Row {
        x:60; y:1984; spacing:24
        Repeater {
            model:[T.startBoard,T.previousMove,T.nextMove,T.endBoard]
            ActionButton {
                required property int index
                required property string modelData
                objectName:"step."+index; width:357; text:modelData; kind:index===2?"primary":"secondary"
                enabled:index<2 ? root.pos>0 : root.pos<root.end
                onClicked:{ root.pos=[0,root.pos-1,root.pos+1,root.end][index]; app.refresh() }
            }
        }
    }
}
