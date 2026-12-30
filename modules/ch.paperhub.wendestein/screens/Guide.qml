import QtQuick
import PaperHub 1.4
import "../parts"
import "../parts/texts.mjs" as T
import "../parts/palette.mjs" as P
import "../rules/game.mjs" as G

Item {
    id: root
    required property var app
    readonly property var example:G.begin(G.defaults(),0)
    Row {
        x:60; y:285; spacing:48
        Board { width:580; state:root.example }
        Label { width:244; height:580; role:"display"; horizontalAlignment:Text.AlignHCenter; text:"→" }
        Board { width:580; state:G.apply(root.example,Number(Object.keys(root.example.targets)[0])).state; review:true }
    }
    Column {
        x:60; y:906; width:1500; spacing:24
        Repeater {
            model:T.tips
            Row {
                required property var modelData
                spacing:48; width:1500
                Label { role:"heading"; width:386; text:I18n.tr(parent.modelData[0]); wrapMode:Text.WordWrap; color:P.felt }
                Label { width:1066; text:I18n.tr(parent.modelData[1]); lineHeight:1.15; wrapMode:Text.WordWrap }
            }
        }
    }
}
