import QtQuick
import PaperHub 1.4
import "../parts"
import "../parts/texts.mjs" as T
import "../parts/palette.mjs" as P
import "../rules/game.mjs" as G

Item {
    id: root
    required property var app
    readonly property var entries:app.book.archive
    readonly property int perPage:7
    readonly property int pages:Math.max(1,Math.ceil(entries.length/perPage))
    Label { x:60; y:290; role:"heading"; text:I18n.tr(root.entries.length ? T.lastMoves : T.empty) }
    Column {
        x:60; y:400; spacing:24
        Repeater {
            model:root.entries.slice(app.archivePage*root.perPage,(app.archivePage+1)*root.perPage)
            Rectangle {
                required property var modelData
                required property int index
                width:1500; height:186; radius:10; color:P.ivory; border.width:4; border.color:app.table.panel
                Label { x:32; y:24; width:1020; role:"body"; font.variableAxes:({wght:700,wdth:80}); text:Theme.unbroken(parent.modelData.o.names.map(name=>I18n.playerName(name)).join("   /   ")) }
                Label { x:32; y:104; text:parent.modelData.count.join(" : ")+"   ·   "+T.dimensions(parent.modelData.o.n)+"   ·   "+I18n.tr(T.round+" "+parent.modelData.round+" / "+parent.modelData.o.rounds) }
                ActionButton { objectName:"review."+parent.index; x:1076; y:35; width:392; text:T.playAgain; kind:"secondary"; onClicked:app.review(parent.modelData) }
            }
        }
    }
    Row {
        visible:root.pages>1; x:60; y:1984; spacing:24
        ActionButton { objectName:"previous"; width:526; kind:"secondary"; text:T.previous; enabled:app.archivePage>0; onClicked:{app.archivePage--;app.refresh()} }
        Label { width:400; height:116; horizontalAlignment:Text.AlignHCenter; role:"heading"; text:I18n.tr((app.archivePage+1)+" / "+root.pages) }
        ActionButton { objectName:"next"; width:526; kind:"secondary"; text:T.next; enabled:app.archivePage+1<root.pages; onClicked:{app.archivePage++;app.refresh()} }
    }
}
