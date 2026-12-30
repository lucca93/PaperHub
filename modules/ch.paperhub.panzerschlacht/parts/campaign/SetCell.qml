import QtQuick
import PaperHub 1.4
import ".."
import "style.mjs" as Style

// Save slot for a loadout. plan comes from planSet().
Item {
    id: cell
    property int number: 1
    property var plan: null
    property bool chosen: false
    signal clicked()
    readonly property bool empty: plan.state === "frei"
    width: 438; height: 256
    Rectangle {
        anchors.fill: parent
        radius: 8
        color: cell.chosen ? Style.C.yellow : touch.pressed ? Style.C.white : cell.empty ? "transparent" : cell.plan.state === "drin" ? Style.C.sand : Style.C.white
        border.color: cell.empty && !cell.chosen ? Style.C.line : Style.C.ink
        border.width: cell.chosen ? 7 : 3
        Rectangle {
            x: 16; y: 16; width: 60; height: 60; radius: 30
            color: cell.empty ? "transparent" : Style.C.steelDark
            border.color: cell.empty ? Style.C.muted : Style.C.ink
            border.width: 3
            Label { anchors.centerIn: parent; font.pixelSize: 36; font.variableAxes: ({ wght: 800, wdth: 80 }); color: cell.empty ? Style.C.muted : Style.C.white; text: I18n.tr(cell.number) }
        }
        NameLabel {
            x: 92; y: 20; width: parent.width - x - 16; height: 52
            size: 38
            color: cell.empty && !cell.chosen ? Style.C.muted : Style.C.ink
            text: I18n.tr(cell.empty ? "Frei" : Theme.unbroken(cell.plan.name))
        }
        Label {
            x: 18; y: 96; width: parent.width - 34; height: 120
            verticalAlignment: Text.AlignTop
            wrapMode: Text.WordWrap
            font.pixelSize: 28
            lineHeight: 0.96
            font.variableAxes: ({ wght: 550, wdth: 76 })
            color: cell.empty && !cell.chosen ? Style.C.muted : Style.C.ink
            text: I18n.tr(cell.empty ? "Hier merkst du dir die jetzige Ausstattung." : cell.plan.state === "fehlt" ? "Es fehlen Teile im Lager, oder sie passen nicht mehr." : cell.plan.note)
        }
    }
    MouseArea { id: touch; objectName: "tap"; anchors.fill: parent; onClicked: cell.clicked() }
}
