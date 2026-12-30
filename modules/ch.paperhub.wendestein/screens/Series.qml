import QtQuick
import PaperHub 1.4
import "../parts"
import "../parts/texts.mjs" as T
import "../parts/palette.mjs" as P
import "../rules/game.mjs" as G

Item {
    id: root
    required property var app
    readonly property var o:app.options
    Column {
        x:60; y:290; width:1500; spacing:24
        Label { role:"heading"; text:I18n.tr(T.rounds) }
        Choice { width:1500; tag:"format"; labels:T.formats; current:root.o.custom?-1:G.lengths.indexOf(root.o.rounds); onChosen:i=>app.choose({custom:false,rounds:G.lengths[i]}) }
        Row {
            spacing:24
            Choice { width:720; tag:"custom"; labels:[T.custom]; current:root.o.custom?0:-1; onChosen:app.choose({custom:true}) }
            ActionButton { objectName:"less"; width:160; kind:"secondary"; text:"−"; enabled:root.o.rounds>1; onClicked:app.choose({custom:true,rounds:root.o.rounds-1}) }
            Label { width:292; height:116; horizontalAlignment:Text.AlignHCenter; role:"title"; text:I18n.tr(root.o.rounds) }
            ActionButton { objectName:"more"; width:160; kind:"secondary"; text:"+"; enabled:root.o.rounds<G.maxRounds; onClicked:app.choose({custom:true,rounds:root.o.rounds+1}) }
        }
        Rectangle {
            width:1500; height:396; color:app.table.tint; radius:10; border.width:4; border.color:app.table.panel
            Label { x:40; y:32; role:"heading"; text:I18n.tr(T.length(root.o)) }
            Label { x:40; y:134; width:1100; wrapMode:Text.WordWrap; lineHeight:1.15; text:I18n.tr(root.o.rounds===1 ? T.singleHint : T.scoring+"\n"+(root.o.custom?T.customHint:T.bestHint)) }
        }
        Item { width:1; height:48 }
        Label { role:"heading"; text:I18n.tr(T.clock) }
        Choice { width:1500; tag:"time"; labels:T.toggles; current:root.o.minutes>0?0:1; onChosen:i=>app.choose({minutes:i===0?root.o.minutes||G.limits[1]:0}) }
        Choice { width:1500; visible:root.o.minutes>0; tag:"minutes"; labels:G.limits.slice(1).map(T.limit); current:G.limits.indexOf(root.o.minutes)-1; onChosen:i=>app.choose({minutes:G.limits[i+1]}) }
        Label { width:1100; wrapMode:Text.WordWrap; lineHeight:1.15; text:I18n.tr(T.timeHint) }
    }
}
