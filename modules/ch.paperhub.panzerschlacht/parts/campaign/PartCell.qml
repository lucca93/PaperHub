import QtQuick
import PaperHub 1.4
import ".."
import "style.mjs" as Style

// A part in the workshop list: picture with level, name and whether it is installed, in stock, buyable or locked.
// choice comes from partChoices(). The list keeps the distance to the neighbour.
Item {
    id: cell
    property var choice: null
    property bool chosen: false
    signal clicked()
    readonly property bool inside: choice.state === "drin" || choice.state === "leer"
    readonly property bool locked: choice.state === "gesperrt"
    readonly property color front: locked && !chosen ? Style.C.muted : Style.C.ink
    readonly property bool roomy: height >= 110        // Room for a third line
    width: 288; height: 96

    Rectangle {
        id: card
        anchors.fill: parent
        radius: 8
        color: cell.chosen ? Style.C.yellow : touch.pressed ? Style.C.white : cell.locked ? Style.C.stone : cell.inside ? Style.C.sand : Style.C.white
        border.color: cell.locked && !cell.chosen ? Style.C.line : Style.C.ink
        border.width: cell.chosen ? 7 : cell.inside ? 5 : 3
        Rectangle {
            id: frame
            x: 6; anchors.verticalCenter: parent.verticalCenter
            width: 62; height: Math.min(parent.height - 16, 94)
            radius: 5
            color: cell.locked ? "transparent" : Style.C.white
            border.color: cell.locked ? Style.C.line : Style.C.ink
            border.width: 2
            PartPicture {
                visible: cell.choice.id !== ""
                x: (parent.width - width) / 2; y: (parent.height - 22 - height) / 2
                part: cell.choice.id
                markSize: 28
                width: height * 4 / 3; height: Math.min(44, parent.height - 24)
                opacity: cell.locked ? 0.45 : 1
                slot: cell.choice.slot; look: cell.choice.look
            }
            Pips {
                visible: cell.choice.grade > 0
                x: (parent.width - width) / 2 + 2; y: parent.height - 26
                shape: "stufe"; size: 22; total: 4; count: cell.choice.grade
            }
            Rectangle { visible: cell.choice.id === ""; anchors.centerIn: parent; width: 44; height: 6; color: Style.C.muted }
        }
        NameLabel {
            id: title
            x: 72; y: (parent.height - (cell.roomy ? 106 : 74)) / 2; width: parent.width - x - 12; height: 38
            size: 32
            strength: 700
            color: cell.front
            text: I18n.tr(cell.choice.name)
        }
        Item {
            id: state
            x: 72; y: title.y + 37; width: parent.width - x - 12; height: 36
            Sign {
                id: mark
                visible: cell.inside || cell.locked || cell.choice.blocked
                anchors.verticalCenter: parent.verticalCenter
                width: 26; height: 26
                name: cell.inside ? "check" : cell.locked ? "lock" : "warn"
                tint: cell.inside && !cell.chosen ? Style.C.oliveDark : cell.front
            }
            Money {
                visible: cell.choice.state === "kaufen" || cell.choice.state === "teuer"
                x: mark.visible ? 32 : 0; anchors.verticalCenter: parent.verticalCenter
                size: 32
                amount: cell.choice.price; enough: cell.choice.state === "kaufen"
            }
            Label {
                visible: text !== ""
                x: mark.visible ? 32 : 0; height: parent.height
                font.pixelSize: 28
                font.variableAxes: ({ wght: cell.inside ? 750 : 600, wdth: 70 })
                color: cell.front
                text: I18n.tr(({ drin: "Eingebaut", leer: "Jetzt so", leeren: "Teil ausbauen", lager: cell.choice.stored + " im Lager",
                    gesperrt: cell.choice.why.replace("Gibt es nur als Belohnung.", "Belohnung").replace(".", "") })[cell.choice.state] || "")
            }
            Sign {
                visible: cell.choice.rarity !== "normal"
                x: parent.width - width; anchors.verticalCenter: parent.verticalCenter
                width: 26; height: 26
                name: cell.choice.rarity === "einzigartig" ? "star" : "diamond"
                tint: cell.chosen ? Style.C.ink : Style.C.rust
            }
        }
        Label {
            visible: cell.roomy
            x: 72; y: state.y + 34; width: parent.width - x - 12; height: 34
            font.pixelSize: 28
            font.variableAxes: ({ wght: 500, wdth: 64 })
            color: cell.front
            text: I18n.tr(cell.choice.trait)
        }
    }
    MouseArea { id: touch; objectName: "tap"; anchors.fill: parent; onClicked: cell.clicked() }
}
