import QtQuick
import PaperHub 1.4
import "../parts"
import "../parts/texts.mjs" as T
import "../rules/game.mjs" as R

Item {
    id: table
    required property var state
    required property int selected
    required property int deck
    required property int scene
    Landscape {
        anchors.fill: parent; anchors.margins: -24
        scene: table.scene
    }
    Rectangle {
        y: table.tall + 88; width: parent.width; height: 3
        color: Theme.muted
    }
    signal pick(int place)
    signal draw()
    readonly property real cell: (width - (R.COLUMNS - 1) * 12) / R.COLUMNS
    readonly property real tall: cell * 1.38

    component Hit: MouseArea {
        anchors.fill: parent
        onCanceled: {}
    }
    Repeater {
        model: R.COLUMNS
        Item {
            id: spot
            required property int index
            x: index * (table.cell + 12); width: table.cell; height: table.tall + 64
            visible: index !== 2
            Label {
                role: "caption"
                text: I18n.tr(spot.index === 0 ? T.stock + " · " + table.state.stock.length : spot.index === 1 ? T.waste : spot.index === 3 ? T.families : "")
            }
            Card {
                design: table.deck
                y: 56; width: parent.width; height: table.tall
                readonly property int family: spot.index - 3
                card: spot.index === 1 && table.state.waste.length ? R.top(table.state.waste) :
                      family >= 0 && table.state.home[family] ? family * R.RANKS + table.state.home[family] - 1 : -1
                back: spot.index === 0 && table.state.stock.length > 0
                chosen: spot.index === 1 && table.selected === R.COLUMNS
                familyHint: family
                recycle: spot.index === 0 && !back && table.state.waste.length > 0
                mark: recycle ? "" : "–"
                Hit {
                    objectName: "rack." + spot.index
                    onClicked: spot.index === 0 ? table.draw() : table.pick(spot.index === 1 ? R.COLUMNS : R.COLUMNS + 1 + parent.family)
                }
            }
        }
    }
    Repeater {
        model: R.COLUMNS
        Item {
            id: lane
            required property int index
            x: index * (table.cell + 12); y: table.tall + 120
            width: table.cell; height: table.height - y
            readonly property var pile: table.state.columns[index]
            readonly property int down: table.state.hidden[index]
            readonly property real step: Math.min(92, (height - table.tall - down * 24) / Math.max(1, pile.length - down - 1))
            Card { design: table.deck; width: parent.width; height: table.tall; mark: "K" }
            Repeater {
                model: lane.pile.length
                Card {
                    design: table.deck
                    required property int index
                    width: lane.width; height: table.tall
                    y: Math.min(index, lane.down) * 24 + Math.max(0, index - lane.down) * lane.step
                    back: index < lane.down
                    card: back || index >= lane.pile.length ? -1 : lane.pile[index]
                    fullFace: index === lane.pile.length - 1
                    chosen: !back && table.selected === lane.index
                }
            }
            Hit { objectName: "lane." + lane.index; onClicked: table.pick(lane.index) }
        }
    }
}