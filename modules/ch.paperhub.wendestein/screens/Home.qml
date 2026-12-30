import QtQuick
import PaperHub 1.4
import "../parts"
import "../parts/texts.mjs" as T
import "../parts/palette.mjs" as P
import "../rules/game.mjs" as G

Item {
    id: root
    required property var app
    readonly property bool open: !!app.match && !app.finalRound
    Rectangle {
        x:60; y:284; width:1500; height:912; radius:Theme.radius; color:P.felt
        Image { anchors.centerIn:parent; width:1480; height:888; source:"../art/preview.svg"; sourceSize:Qt.size(width,height) }
        Rectangle { anchors.fill:parent; anchors.margins:16; border.width:4; border.color:P.gilding; color:"transparent" }
    }
    // Without an open game the line is decoration, otherwise it names the state.
    Label {
        x:60; y:1210; width:1500; height:108; horizontalAlignment:Text.AlignHCenter; wrapMode:Text.WordWrap
        role:root.open?"heading":"chart"; color:P.felt; text:I18n.tr(root.open ? T.summary(app.match) : T.subtitle)
    }
    Column {
        x:150; y:1350; width:1320; spacing:Theme.gap
        ActionButton { objectName:"continue"; visible:root.open; width:parent.width; height:150; textSize:46; text:T.resume; onClicked:app.show(app.match.over?"result":"play",[]) }
        ActionButton { objectName:"new"; width:parent.width; height:root.open?116:150; textSize:root.open?38:46; kind:root.open?"secondary":"primary"; text:T.pages.setup; onClicked:app.go("setup") }
        Repeater {
            model:["stats","rules","options"]
            ActionButton {
                required property string modelData
                objectName:modelData; width:parent.width; text:T.pages[modelData]; kind:"secondary"
                onClicked:app.go(modelData)
            }
        }
    }
}
