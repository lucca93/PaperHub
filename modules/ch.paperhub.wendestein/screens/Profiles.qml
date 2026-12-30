import QtQuick
import PaperHub 1.4
import "../parts"
import "../parts/texts.mjs" as T
import "../parts/palette.mjs" as P
import "../rules/game.mjs" as G

Item {
    id: root
    required property var app
    property int pos:0
    readonly property int count:9
    readonly property var people:app.book.people.slice().reverse()
    readonly property int pages:Math.ceil(people.length/count)
    Label { x:60; y:286; role:"heading"; text:I18n.playerName(T.select(app.seat))+"   ·   "+Theme.unbroken(I18n.playerName(app.options.names[app.seat])) }
    Label { x:60; y:378; text:I18n.tr(T.profileChoice) }
    Column {
        x:60; y:482; spacing:24
        Repeater {
            model:root.people.slice(root.pos*root.count,(root.pos+1)*root.count)
            ActionButton {
                required property var modelData
                required property int index
                objectName:"person."+index; width:1500; kind:"secondary"
                text:Theme.unbroken(modelData.name)+"     ·     "+T.metrics[0]+"  "+modelData.games
                onClicked:app.selectName(app.seat,modelData.name)
            }
        }
    }
    Row {
        visible:root.pages>1; x:60; y:1784; spacing:24
        ActionButton { width:526; kind:"secondary"; text:T.previous; enabled:root.pos>0; onClicked:{root.pos--;app.refresh()} }
        Label { width:400; height:116; horizontalAlignment:Text.AlignHCenter; role:"heading"; text:I18n.tr((root.pos+1)+" / "+root.pages) }
        ActionButton { width:526; kind:"secondary"; text:T.next; enabled:root.pos+1<root.pages; onClicked:{root.pos++;app.refresh()} }
    }
    ActionButton { objectName:"name"; x:60; y:1950; width:1500; height:150; textSize:46; text:T.newName; onClicked:app.editName(app.seat) }
}
