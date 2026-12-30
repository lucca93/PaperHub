import QtQuick
import PaperHub 1.4
import PaperHub.Host 1.0
import "../rules/buildings.mjs" as Buildings
import "../rules/balance.mjs" as Balance
import "../rules/engine.mjs" as Engine
import "../rules/words.mjs" as Words
import "../rules/tiles.mjs" as Tiles
import "../parts/look.mjs" as Look
import "../parts/pages.mjs" as Pages
import "../parts"

// All buildings of this game with terrain, effect, cost, points and influence. Prices apply in this round for the named player.
// The masterpieces are on their own page, with ownership and who could afford them right now.
SheetFrame {
    id: page
    property var match
    property int seat: 0
    property bool great: false          // masterpieces instead of buildings
    readonly property bool several: match.works.length > 0
    readonly property var kinds: Engine.openKinds(match).filter(kind => !kind.work)

    title: great ? "Meisterwerke" : "Gebäude"

    component Facts: Column {
        property string kind
        spacing: 2
        Goods { objectName: "cost." + parent.kind; amounts: Buildings.costOf(page.match, page.seat, parent.kind); size: 50; spacing: 12 }
        Label { height: 44; font.pixelSize: 32; text: I18n.tr("+" + Words.pointsText(Buildings.pointsOf(page.match, parent.kind)) + ", Einfluss " + Balance.BALANCE.buildings[parent.kind].influence) }
    }

    Row {
        id: tabs
        visible: page.several
        spacing: 14
        Repeater {
            model: ["Gebäude", "Meisterwerke"]
            MapButton {
                required property string modelData
                required property int index
                objectName: "tab." + index
                width: 743; height: 116
                sign: page.great === (index === 1) ? "haken" : index ? "werk" : "bauen"; text: modelData
                kind: page.great === (index === 1) ? "haupt" : "neben"
                onClicked: { if (page.great !== (index === 1)) { page.great = index === 1; page.turned() } Input.hold(500) }
            }
        }
    }
    Column {
        y: page.several ? 128 : 0
        visible: !page.great
        spacing: 7
        Repeater {
            model: page.kinds
            Plate {
                id: row
                required property var modelData
                readonly property string landmark: Object.keys(Tiles.LANDMARKS).filter(id => Tiles.LANDMARKS[id].building === modelData.id).map(id => Tiles.LANDMARKS[id].name).join(", ")
                objectName: "building." + modelData.id
                width: 1500; height: 182
                Image { x: 14; anchors.verticalCenter: parent.verticalCenter; width: 172; height: 172; source: Look.buildingArt(row.modelData.id); sourceSize: Qt.size(172, 172) }
                Script { x: 206; y: 8; height: 52; size: 46; text: I18n.tr(row.modelData.name) }
                Label {
                    x: 206; y: 56; width: 800; height: 115       // three lines stay within the frame
                    wrapMode: Text.WordWrap
                    verticalAlignment: Text.AlignTop
                    font.pixelSize: 32
                    fontSizeMode: Text.Fit
                    minimumPixelSize: 28
                    lineHeight: 0.96
                    text: I18n.tr(Pages.tied(row.modelData.ground + " " + row.modelData.text))
                }
                Facts { x: 1030; y: 16; kind: row.modelData.id }
                Label { x: 1030; y: 122; width: 446; height: 44; font.pixelSize: 32; text: I18n.tr(row.landmark ? "Günstig auf " + row.landmark : "") }
            }
        }
        Label { objectName: "prices"; width: 1500; height: 54; font.pixelSize: 32; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; text: I18n.tr("Die Kosten gelten für " + page.match.players[page.seat].name + " in dieser Runde.") }
    }
    Column {
        y: 128
        visible: page.great
        spacing: 24
        Repeater {
            model: page.great ? page.match.works : []
            Plate {
                id: work
                required property var modelData
                readonly property var kind: Buildings.kindOf(modelData.id)
                readonly property bool free: modelData.owner === null
                readonly property var rich: free ? page.match.players.map((player, seat) => seat).filter(seat => Engine.canAfford(page.match, seat, modelData.id)) : []
                objectName: "work." + modelData.id
                width: 1500; height: 400
                Image { x: 24; y: 24; width: 300; height: 300; source: Look.buildingArt(work.modelData.id); sourceSize: Qt.size(300, 300) }
                Script { x: 356; y: 20; height: 66; size: 60; text: I18n.tr(work.kind.name) }
                Label {
                    x: 356; y: 92; width: 660; height: 210
                    wrapMode: Text.WordWrap
                    verticalAlignment: Text.AlignTop
                    font.pixelSize: 32
                    text: I18n.tr(Pages.tied(work.kind.ground + " " + work.kind.text))
                }
                Facts { x: 1046; y: 32; visible: work.free; kind: work.modelData.id }
                Rectangle { x: 340; y: 306; width: 1136; height: 2; color: Look.HAIR }
                Row {
                    x: 356; y: 314; height: 76
                    spacing: 14
                    Label {
                        objectName: "state"
                        height: 76
                        font.pixelSize: 32
                        font.variableAxes: ({ wght: 650, wdth: 95 })
                        text: I18n.tr(!work.free ? "Gehört" : work.rich.length ? "Noch frei. Die Rohstoffe reichen für" : "Noch frei. Zurzeit fehlen allen Rohstoffe.")
                    }
                    Repeater {
                        model: work.free ? work.rich : [work.modelData.owner]
                        Coat { required property int modelData; anchors.verticalCenter: parent.verticalCenter; coat: page.match.players[modelData].coat; size: 70 }
                    }
                    NameTag { visible: !work.free; y: 6; width: 500; height: 64; size: 46; text: I18n.tr(work.free ? "" : page.match.players[work.modelData.owner].name) }
                    Label { visible: !work.free; height: 76; font.pixelSize: 32; text: I18n.tr(work.free ? "" : "seit Runde " + (Math.floor(work.modelData.turn / page.match.players.length) + 1)) }
                }
            }
        }
        Label { width: 1500; wrapMode: Text.WordWrap; lineHeight: 1.1; text: I18n.tr("Jedes Meisterwerk entsteht nur einmal. Es gelten dieselben Bauplätze wie für Gebäude: das neue Plättchen oder ein Feld darum.") }
    }
}
