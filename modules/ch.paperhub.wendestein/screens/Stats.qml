import QtQuick
import PaperHub 1.4
import "../parts"
import "../parts/texts.mjs" as T
import "../parts/palette.mjs" as P
import "../rules/game.mjs" as G
import "../rules/book.mjs" as B

Item {
    id: root
    required property var app
    readonly property var names:app.options.names
    readonly property var pair:B.compare(app.book,names)
    function metrics(p) {
        const a=B.profile(app.book,names[p])
        return [a.games,a.wins,a.games-a.wins-a.draws,a.draws,a.games ? T.number(Math.round(1000*a.wins/a.games)/10,I18n.language)+" %" : "–",
            a.high,a.margin,a.best,a.games?T.number(Math.round(a.sum*10/a.games)/10,I18n.language):"–"]
    }
    Label { x:60; y:282; role:"heading"; text:I18n.tr(T.statsTitle) }
    Repeater {
        model:2
        Item {
            required property int index
            x:60+index*762; y:386; width:738; height:116
            Label { width:416; height:116; text:Theme.unbroken(I18n.playerName(root.names[parent.index])); role:"body"; font.variableAxes:({wght:700,wdth:75}) }
            ActionButton { objectName:"name."+parent.index; x:432; kind:"secondary"; text:T.change; onClicked:app.nameAt(parent.index) }
        }
    }
    Label { x:60; y:535; role:"caption"; color:Theme.muted; text:I18n.tr(T.profileInfo) }
    Column {
        x:60; y:642; width:1500
        Row {
            x:380
            Repeater {
                model:root.names
                Label {
                    required property string modelData
                    width:552; role:"caption"; text:Theme.unbroken(I18n.playerName(modelData)); horizontalAlignment:Text.AlignRight
                }
            }
        }
        Repeater {
            model:T.metrics
            Item {
                required property int index
                required property string modelData
                width:1500; height:94
                Label { height:94; text:I18n.tr(parent.modelData) }
                Label { x:586; height:94; width:316; horizontalAlignment:Text.AlignRight; role:"mono"; text:I18n.tr(root.metrics(0)[parent.index]) }
                Label { x:1160; height:94; width:316; horizontalAlignment:Text.AlignRight; role:"mono"; text:I18n.tr(root.metrics(1)[parent.index]) }
                Rectangle { y:92; width:1500; height:2; color:Theme.line }
            }
        }
    }
    Rectangle {
        x:60; y:1540; width:1500; height:320; radius:10; color:app.table.tint; border.width:4; border.color:app.table.panel
        Label { x:36; y:28; role:"heading"; text:I18n.tr(T.pair) }
        Label { x:36; y:117; text:Theme.unbroken(root.names.map(name=>I18n.playerName(name)).join("   /   ")) }
        Label { x:36; y:202; role:"heading"; text:I18n.tr(T.wins+"   "+root.pair.wins.join(" : ")+"      ·      "+T.draws+"   "+root.pair.draws) }
    }
    ActionButton { objectName:"history"; x:60; y:1950; width:1500; height:150; textSize:46; text:T.pages.history; onClicked:app.go("history") }
}

