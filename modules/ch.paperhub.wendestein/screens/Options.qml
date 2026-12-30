import QtQuick
import PaperHub 1.4
import "../parts"
import "../parts/texts.mjs" as T
import "../parts/palette.mjs" as P
import "../rules/game.mjs" as G

Item {
    id: root
    required property var app
    Label { x:60; y:278; width:1500; wrapMode:Text.WordWrap; lineHeight:1.15; color:app.table.panel; text:I18n.tr(T.settingsHint) }
    Column {
        x:60; y:428; spacing:24
        Repeater {
            model:T.aids
            Item {
                required property var modelData
                width:1500; height:184
                Label { role:"heading"; text:I18n.tr(parent.modelData[1]) }
                Label { y:70; width:826; wrapMode:Text.WordWrap; role:"caption"; color:Theme.muted; text:I18n.tr(parent.modelData[2]) }
                Choice {
                    x:876; width:624; y:16; tag:parent.modelData[0]; labels:T.toggles; current:app.options[tag]?0:1
                    onChosen:i=>{ const value={}; value[tag]=!i; app.choose(value) }
                }
                Rectangle { y:182; width:parent.width; height:2; color:Theme.line }
            }
        }
    }
}
