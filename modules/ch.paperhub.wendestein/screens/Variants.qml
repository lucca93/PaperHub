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
    Board { x:60; y:286; width:732; state:G.begin(root.o,0); review:true }
    Column {
        x:840; y:286; width:720; spacing:12
        Label { role:"heading"; text:I18n.tr(T.designs) }
        Repeater {
            model:T.themes
            ActionButton {
                required property int index
                required property string modelData
                objectName:"skin."+index; width:720
                kind:index===root.o.skin?"primary":"secondary"; border.width:index===root.o.skin?8:4
                color:filled ? P.tables[index].panel : P.tables[index].tint
                border.color:P.tables[index].panel
                iconSource:index===root.o.skin?Qt.resolvedUrl("../art/tick.svg"):""
                text:modelData
                Stone { x:22; y:22; width:72; skin:parent.index; side:0 }
                Stone { x:626; y:22; width:72; skin:parent.index; side:1 }
                onClicked:app.choose({skin:index})
            }
        }
    }
    Column {
        x:60; y:1072; width:1500; spacing:24
        Label { role:"heading"; text:I18n.tr(T.size) }
        Choice { width:1500; tag:"size"; labels:G.sizes.map(T.dimensions); current:G.sizes.indexOf(root.o.n); onChosen:i=>app.choose({n:G.sizes[i]}) }
        Label { role:"heading"; text:I18n.tr(T.formation) }
        Choice { width:1500; tag:"layout"; labels:T.layouts; current:root.o.layout; onChosen:i=>app.choose({layout:i}) }
        Label { text:I18n.tr(T.formations[root.o.layout]); width:1500; wrapMode:Text.WordWrap }
        Label { role:"heading"; text:I18n.tr(T.blocks) }
        Choice { width:1500; tag:"walls"; labels:T.toggles; current:root.o.walls?0:1; onChosen:i=>app.choose({walls:!i}) }
        Label { text:I18n.tr(root.o.walls?T.wallInfo:T.normalInfo); width:1500; wrapMode:Text.WordWrap }
    }
}
