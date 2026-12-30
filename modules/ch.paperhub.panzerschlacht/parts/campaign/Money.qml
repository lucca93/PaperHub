import QtQuick
import PaperHub 1.4
import "style.mjs" as Style

// Amount in crowns with a coin. If the money is not enough, the coin is crossed out.
Item {
    id: money
    property int amount: 0
    property int full: 0                // former price, shown crossed out if it is higher
    property bool showFull: true        // false leaves out the former price when there is no room
    readonly property real longest: content.spacing * 2 + coin.width + now.width + before.width     // Width with the former price
    property bool enough: true
    property bool signed: false         // with + or −, for settlements
    property bool onDark: false
    property int size: 38
    readonly property color front: onDark ? Style.C.sandLight : enough ? Style.C.ink : Style.C.rust
    implicitWidth: content.width
    implicitHeight: Math.round(size * 1.3)
    Row {
        id: content
        height: parent.height
        spacing: Math.round(money.size * 0.25)
        Item {
            id: coin
            width: Math.round(money.size * 1.15); height: width
            anchors.verticalCenter: parent.verticalCenter
            Image { anchors.fill: parent; opacity: money.enough ? 1 : 0.45; source: Qt.resolvedUrl("../../art/campaign/item-geld.svg"); sourceSize: Qt.size(width, height) }
            Rectangle { visible: !money.enough; anchors.centerIn: parent; width: parent.width * 1.2; height: 6; rotation: -45; color: money.front }
        }
        Label {
            id: now
            height: parent.height
            font.pixelSize: money.size
            font.variableAxes: ({ wght: 800, wdth: 78 })
            color: money.front
            text: I18n.tr(Style.money(money.amount, money.signed))
        }
        Label {
            id: before
            visible: money.showFull && money.full > 0 && money.full > money.amount
            height: parent.height
            font.pixelSize: Math.max(28, Math.round(money.size * 0.75))
            font.strikeout: true
            font.variableAxes: ({ wght: 500, wdth: 78 })
            color: money.onDark ? Style.C.steelLight : Style.C.muted
            text: I18n.tr(Style.money(money.full, false))
        }
    }
}
