import QtQuick
import PaperHub 1.4
import PaperHub.Host 1.0
import "../rules/engine.mjs" as Engine
import "../rules/chronicle.mjs" as Chronicle
import "../rules/gifts.mjs" as Gifts
import "../parts/look.mjs" as Look
import "../parts/pages.mjs" as Pages
import "../parts"

// Goals of the chapter, gift and contracts of a player with progress. The common contracts apply to everyone.
// The coats of arms have the same resolution as on the map (grain 97) and are therefore already loaded.
SheetFrame {
    id: page
    property var match
    property int seat: 0
    readonly property var person: match.players[seat]
    readonly property var lines: Engine.progress(match, seat)
    readonly property var goals: Chronicle.goalsOf(match)
    readonly property var gift: Gifts.giftOf(match, seat)

    title: "Aufträge"

    component Bar: Rectangle {
        property real share: 0
        property bool done: false
        height: 36
        color: Look.SAND
        border.color: Look.FRAME; border.width: 3
        Rectangle { x: 3; y: 3; height: parent.height - 6; width: (parent.width - 6) * Math.min(1, parent.share); color: parent.done ? "#4E7A3A" : Theme.ink }
    }

    Column {
        spacing: 12
        // goals of the chapter always apply to the human
        Plate {
            visible: page.goals.length > 0
            width: 1500; height: 74 + 58 * page.goals.length
            Script { x: 34; y: 12; height: 56; size: 46; text: I18n.tr(Chronicle.chapterTitle(page.match.setup.chapter)) }
            Column {
                x: 34; y: 66
                Repeater {
                    model: page.goals
                    Item {
                        id: goal
                        required property var modelData
                        required property int index
                        objectName: "goal." + index
                        width: 1432; height: 58
                        Sign { anchors.verticalCenter: parent.verticalCenter; name: goal.modelData.done ? "siegel" : "siegel-leer"; size: 52 }
                        Label { x: 72; width: 1090; height: parent.height; font.pixelSize: 32; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; text: I18n.tr(goal.modelData.text) }
                        Label { anchors.right: parent.right; height: parent.height; font.pixelSize: 32; font.variableAxes: ({ wght: 700, wdth: 95 }); text: I18n.tr(goal.modelData.done ? "Erreicht" : goal.modelData.have + " von " + goal.modelData.need) }
                    }
                }
            }
        }
        Row {
            spacing: 14
            Repeater {
                model: page.match.players.length
                Plate {
                    id: tab
                    required property int index
                    objectName: "tab." + index
                    width: (1500 - 14 * (page.match.players.length - 1)) / page.match.players.length; height: 110
                    picked: page.seat === index
                    down: hit.pressed
                    Coat { x: 18; anchors.verticalCenter: parent.verticalCenter; coat: page.match.players[tab.index].coat; size: 80; grain: 97 }
                    NameTag { x: 110; anchors.verticalCenter: parent.verticalCenter; width: parent.width - x - 14; height: 62; size: 46; text: I18n.tr(page.match.players[tab.index].name) }
                    MouseArea { id: hit; objectName: "tap"; anchors.fill: parent; onClicked: { if (page.seat !== tab.index) { page.seat = tab.index; page.turned() } Input.hold(500) } }
                }
            }
        }
        Item {
            visible: page.gift.id !== null
            width: 1500; height: 92
            Sign { x: 20; anchors.verticalCenter: parent.verticalCenter; name: page.gift.id ? "gabe-" + page.gift.id : ""; size: 84 }
            Label {
                objectName: "gift"
                x: 126; width: 1360; height: parent.height
                wrapMode: Text.WordWrap
                font.pixelSize: 32
                lineHeight: 0.94
                text: I18n.tr(Pages.tied("Gabe «" + page.gift.name + "»: " + page.gift.text))
            }
        }
        Repeater {
            model: page.lines
            Column {
                id: entry
                required property var modelData
                required property int index
                readonly property bool heads: index === 0 || modelData.common !== page.lines[index - 1].common
                Script { visible: entry.heads; width: 1500; height: 58; size: 46; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; text: I18n.tr(entry.modelData.common ? "Gemeinsame Aufträge" : "Eigene Aufträge von " + page.person.name) }
                Plate {
                    objectName: "order." + entry.index
                    width: 1500; height: 154
                    color: entry.modelData.done ? "#DCE6C4" : Look.PLATE
                    Script { x: 34; y: 10; width: 900; height: 50; size: 46; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; text: I18n.tr(entry.modelData.name) }
                    Label { x: 34; y: 56; width: 1190; height: 46; font.pixelSize: 32; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; text: I18n.tr(entry.modelData.text) }
                    Bar { x: 34; y: 104; width: 900; share: entry.modelData.have / entry.modelData.need; done: entry.modelData.done }
                    Label { x: 956; y: 100; height: 44; font.pixelSize: 32; font.variableAxes: ({ wght: 700, wdth: 95 }); text: I18n.tr(entry.modelData.have + " von " + entry.modelData.need) }
                    Points { anchors { right: parent.right; rightMargin: 34 } y: 12; text: "+" + entry.modelData.worth; size: 60 }
                    Row {
                        anchors { right: parent.right; rightMargin: 34 }
                        y: 82
                        spacing: 6
                        Repeater {
                            model: entry.modelData.common ? page.match.orders[entry.index].done : []
                            Coat { required property int modelData; coat: page.match.players[modelData].coat; size: 60; grain: 97 }
                        }
                        Sign { visible: !entry.modelData.common && entry.modelData.done; name: "haken"; size: 60 }
                    }
                }
            }
        }
        Label { visible: page.lines.length === 0; width: 1500; height: 80; text: I18n.tr("In dieser Partie gibt es keine Aufträge.") }
    }
}
