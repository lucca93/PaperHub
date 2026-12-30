import QtQuick
import PaperHub 1.4
import "../parts"
import "../parts/texts.mjs" as T
import "../parts/palette.mjs" as P
import "../rules/game.mjs" as G

Item {
    id: root
    required property var app
    readonly property var o: app.options
    Column {
        x:60; y:290; width:1500; spacing:24
        Repeater {
            model:2
            Rectangle {
                required property int index
                width:1500; height:206; radius:10; color:P.ivory; border.color:app.table.panel; border.width:4
                Stone { x:36; y:35; width:136; skin:root.o.skin; side:Number(parent.index!==Number(root.o.swap)) }
                Label { x:212; y:30; height:58; role:"body"; color:Theme.muted; text:I18n.tr((parent.index?T.there:T.here)+"   ·   "+T.sides[root.o.skin][Number(parent.index!==Number(root.o.swap))]) }
                Label { x:212; y:90; height:78; role:"heading"; text:Theme.unbroken(I18n.playerName(root.o.names[parent.index])) }
                ActionButton { objectName:"name."+parent.index; x:1152; y:45; kind:"secondary"; text:T.change; onClicked:app.nameAt(parent.index) }
            }
        }
        Label { text:I18n.tr(T.profileInfo); role:"caption"; color:Theme.muted }
        ActionButton { objectName:"swap"; width:parent.width; kind:"secondary"; text:T.colors; onClicked:app.choose({swap:!root.o.swap}) }
        Label { role:"heading"; text:I18n.tr(T.first) }
        Choice { width:1500; tag:"first"; labels:[T.here,T.there,T.random]; current:root.o.start; onChosen:i=>app.choose({start:i}) }
        Item { width:1; height:10 }
        Repeater {
            model:["variants","series","options"]
            Rectangle {
                required property string modelData
                required property int index
                width:1500; height:192; color:app.table.tint; radius:10; border.width:4; border.color:app.table.panel
                Label {
                    x:36; y:22; role:"heading"; text:I18n.tr(T.pages[parent.modelData])
                }
                Label {
                    x:36; y:102; role:"body"
                    text:[
                        I18n.tr(T.dimensions(root.o.n)+"   ·   "+T.themes[root.o.skin]+"   ·   "+T.layouts[root.o.layout]+(root.o.walls?"   ·   "+T.blocks:"")),
                        I18n.tr(T.length(root.o))+"   ·   "+I18n.tr(T.clock)+"   "+I18n.tr(T.limit(root.o.minutes)),
                        I18n.tr(T.views)
                    ][parent.index]
                }
                ActionButton {
                    objectName:parent.modelData; x:1152; y:38; kind:"secondary"; text:T.change; onClicked:app.go(parent.modelData)
                }
            }
        }
    }
    ActionButton { objectName:"begin"; x:60; y:1950; width:1500; height:150; textSize:46; text:T.go; onClicked:app.startMatch() }
}
