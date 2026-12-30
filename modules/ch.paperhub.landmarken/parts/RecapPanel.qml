import QtQuick
import PaperHub 1.4
import "../rules/engine.mjs" as Engine
import "../rules/events.mjs" as Events
import "texts.mjs" as Texts
import "look.mjs" as Look

// "What has happened so far" after a long break: last round, own contracts and next event
Item {
    id: panel
    property var match
    property int seat: 0                // player whose contracts are shown
    signal closed()

    readonly property var lines: Texts.fitLines(match.log.slice(-match.players.length).map(entry => { const one = Texts.recapOf(match, entry); return [one.text, one.brief, one.deed] }), 58, event.id ? 10 : 13, line => I18n.tr(line))
    readonly property var orders: Engine.progress(match, seat).filter(order => !order.done)
    readonly property var event: Events.eventById(match.nextEvent || match.event)
    readonly property int most: 7

    Plate {
        width: 940; height: 612
        Script { x: 32; y: 16; height: 60; size: 46; text: I18n.tr("Letzte Runde") }
        Label {
            objectName: "recap.lines"
            x: 32; y: 80; width: parent.width - 64; height: (panel.event.id ? 484 : parent.height) - y - 18
            verticalAlignment: Text.AlignTop
            wrapMode: Text.WordWrap
            font.pixelSize: 32
            fontSizeMode: Text.Fit
            minimumPixelSize: 28
            lineHeight: 0.96
            text: I18n.tr(panel.lines.length ? panel.lines.join("\n") : "Noch hat niemand gespielt.")
        }
        Rectangle { x: 32; y: 484; width: parent.width - 64; height: 2; visible: panel.event.id !== null; color: Look.HAIR }
        Row {
            objectName: "recap.event"
            x: 32; y: 496; spacing: 22
            visible: panel.event.id !== null
            Sign { name: panel.event.id || ""; size: 100 }
            Column {
                anchors.verticalCenter: parent.verticalCenter
                width: 740
                Label { height: 40; font.pixelSize: 32; color: Theme.muted; text: I18n.tr(panel.match.nextEvent ? "Nächste Runde" : "Diese Runde") }
                Script { width: parent.width; height: 54; size: 46; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; text: I18n.tr(panel.event.name) }
            }
        }
    }
    Plate {
        x: 954; width: parent.width - x; height: 470
        Script { x: 28; y: 16; width: parent.width - 56; height: 60; size: 46; text: I18n.tr("Offene Aufträge") }
        Column {
            x: 28; y: 78; width: parent.width - 56
            Repeater {
                model: panel.orders.slice(0, panel.most)
                Item {
                    id: order
                    objectName: "recap.order"
                    required property var modelData
                    width: parent.width; height: 48
                    Label { width: 420; height: parent.height; font.pixelSize: 32; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; text: I18n.tr(order.modelData.name) }
                    Label { anchors.right: parent.right; height: parent.height; font.pixelSize: 32; text: I18n.tr(order.modelData.have + " von " + order.modelData.need) }
                }
            }
            Label { objectName: "recap.more"; visible: panel.orders.length > panel.most; height: 46; font.pixelSize: 32; text: I18n.tr("und " + (panel.orders.length - panel.most) + " weitere") }
            Label { visible: panel.orders.length === 0; height: 48; font.pixelSize: 32; text: I18n.tr(panel.match.orders.length ? "Alle sind erfüllt." : "In dieser Partie gibt es keine.") }
        }
    }
    // While placing, the disabled "Undo" lies below, while building "Bank", never "New display" or "End turn".
    MapButton {
        readonly property bool raising: panel.match.phase === "bauen"
        objectName: "recap.close"
        x: raising ? 954 : 1244; y: 488; width: raising ? 278 : 336; height: 120
        kind: "haupt"; sign: "schliessen"; text: "Schliessen"    // a panel over part of the game, therefore not "Continue"
        onClicked: panel.closed()
    }
}
