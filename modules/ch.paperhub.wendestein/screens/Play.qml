import QtQuick
import PaperHub 1.5
import "../parts"
import "../parts/texts.mjs" as T
import "../parts/palette.mjs" as P
import "../rules/game.mjs" as G

Item {
    id: root
    required property var app
    readonly property var s:app.match
    readonly property var o:s.o
    readonly property var totals:G.totals(s)
    readonly property int last:s.moves[s.moves.length-1] ?? -1
    readonly property string moveText: I18n.tr(T.turn+" "+(s.moves.length+1))
    Label {
        x:784; y:60; width:446; height:116; horizontalAlignment:Text.AlignHCenter; role:"mono"
        text:I18n.tr(T.roundLabel(root.s)+"\n"+root.s.free+" "+T.free+(root.o.minutes ? " · "+T.time(root.s.ms) : ""))
    }
    Repeater {
        model:2
        Rectangle {
            id: bar
            required property int index
            readonly property bool active:root.s.turn===index
            rotation:index && root.o.rotate ? 180 : 0
            x:60; y:(index ? 226 : 1824)+(app.message && index ? 48 : 0)
            width:1500; height:124; radius:Theme.radius; color:active?app.table.panel:P.ivory
            border.width:active?6:3; border.color:app.table.panel
            readonly property color ink:active?Theme.white:Theme.ink
            Stone { x:24; y:16; width:92; skin:root.o.skin; side:Number(bar.index!==Number(root.o.swap)) }
            Label { x:144; height:124; role:"heading"; color:bar.ink; text:Theme.unbroken(I18n.playerName(root.o.names[bar.index])) }
            Rectangle {
                visible:bar.active; x:752; y:28; width:178; height:68; radius:34
                color:app.table.trim
                Label { anchors.centerIn:parent; role:"body"; font.variableAxes:({wght:700,wdth:85}); text:I18n.tr(T.active) }
            }
            Label { x:944; width:244; height:124; horizontalAlignment:Text.AlignRight; role:"mono"; color:bar.ink; text:I18n.tr(root.o.rounds>1 ? T.scored(root.totals.points[bar.index], I18n.language) : "") }
            Rectangle { x:1208; y:22; width:3; height:80; color:bar.active?app.table.trim:app.table.rail }
            Label { x:1220; width:258; height:124; horizontalAlignment:Text.AlignRight; role:"heading"; color:bar.ink; text:I18n.tr(T.held(root.s.count[bar.index])) }
        }
    }
    Board {
        objectName:"board"; anchors.horizontalCenter:parent.horizontalCenter
        y:app.message ? 410 : 362; width:app.message ? 1400 : 1450
        state:root.s; interactive:true; draft:app.draft; onPicked:i=>app.pick(i,false)
    }
    Label {
        x:60; y:1972; width:app.draft>=0?680:1500; height:128
        horizontalAlignment:Text.AlignHCenter; role:app.draft>=0?"body":"heading"; wrapMode:Text.WordWrap
        text: {
            if (app.feedback) return I18n.tr(app.feedback)
            if (app.draft>=0) {
                const preview=I18n.format(T.tapAgain+"   %1",[T.cell(root.o.n,app.draft)])
                return root.o.counts ? preview+"   ·   "+I18n.format("%1 "+T.placed,[root.s.targets[app.draft].length]) : preview
            }
            if (root.s.passed>=0) {
                const name=Theme.unbroken(I18n.playerName(root.o.names[root.s.passed]))
                return I18n.format("%1 "+T.pass,[name])+"   ·   "+root.moveText
            }
            const lastMove=root.last<0 ? I18n.tr(T.waiting)
                : T.cell(root.o.n,root.last)+"   ·   "+I18n.format("%1 "+T.placed,[root.s.changed.length])
            return root.moveText+"     ·     "+lastMove
        }
    }
    Row {
        x:780; y:1984; spacing:24; visible:app.draft>=0
        ActionButton { objectName:"cancel"; width:360; text:T.cancel; kind:"quiet"; onClicked:app.cancel() }
        ActionButton { objectName:"confirm"; width:396; text:T.accept; onClicked:app.pick(app.draft,true) }
    }
}
