import QtQuick
import PaperHub 1.4
import "../rules/balance.mjs" as Balance
import "../rules/buildings.mjs" as Buildings
import "../rules/engine.mjs" as Engine
import "../rules/words.mjs" as Words
import "../parts/pages.mjs" as Pages
import "../parts"

// score by category and what the businesses deliver
SheetFrame {
    id: page
    property var match
    readonly property var standings: Engine.standings(match)
    // masterpieces that only bring points at the end
    readonly property var late: match.works.map(work => Buildings.kindOf(work.id)).filter(kind => kind.final).map(kind => kind.the.toLowerCase().slice(0, 4) + kind.name)

    title: "Punkte"

    Column {
        width: 1500
        AccountTable { row: 74; players: page.match.players; best: page.standings.filter(row => row.rank === 1).map(row => row.player) }
        Item { width: 1; height: 14 }
        Image { x: 450; width: 600; height: 48; source: "../art/schmuck/trenner.svg"; sourceSize: Qt.size(600, 48) }
        Script { height: 64; size: 46; text: I18n.tr("Lieferung am Zugende") }
        Column {
            spacing: 10
            Repeater {
                model: page.match.players.length
                Plate {
                    id: line
                    required property int index
                    objectName: "income." + index
                    readonly property var player: page.match.players[index]
                    // Whoever has already had their turn in this round only receives the next delivery in the following one.
                    readonly property bool done: index < page.match.current
                    readonly property bool last: done && page.match.round === page.match.rounds
                    readonly property var goods: last ? [0, 0, 0, 0] : Engine.income(Object.assign({}, page.match, { round: page.match.round + (done ? 1 : 0) }), index)
                    width: 1500; height: 104
                    Coat { x: 22; anchors.verticalCenter: parent.verticalCenter; coat: line.player.coat; size: 84 }
                    NameTag { x: 126; anchors.verticalCenter: parent.verticalCenter; width: 400; height: 64; size: 46; text: I18n.tr(line.player.name) }
                    Goods { x: 560; anchors.verticalCenter: parent.verticalCenter; amounts: line.goods; signed: true; size: 60; spacing: 34 }
                    Label { x: 560; height: parent.height; visible: !line.goods.some(amount => amount > 0); text: I18n.tr(line.last ? "Keine Lieferung mehr" : "Noch keine Betriebe") }
                    Label { anchors { right: parent.right; rightMargin: 30 } height: parent.height; text: I18n.tr(page.match.tiles.filter(entry => entry.building !== null && entry.building.owner === line.index).length + " Gebäude") }
                }
            }
        }
        Item { width: 1; height: 20 }
        Label {
            objectName: "later"
            width: 1500
            wrapMode: Text.WordWrap
            lineHeight: 1.05
            text: I18n.tr(Pages.tied("Am Ende kommen offene Gebiete, Mühlen und der Vorrat dazu: Ein offenes Gebiet zählt die Hälfte, je " + Balance.BALANCE.goodsPerPoint + " übrige Rohstoffe bringen " + Words.pointsText(1) + "."
                + (page.late.length ? " Auch " + Words.listText(page.late) + " " + (page.late.length > 1 ? "zählen" : "zählt") + " erst dann ganz." : "")))
        }
    }
}
