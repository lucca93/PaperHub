import QtQuick
import PaperHub 1.5
import "../parts"

// End of the game. The charts stay where they were in battle and now show both fleets.
Rectangle {
    id: screen
    property var view
    signal rematch()
    signal newGame()
    signal leaveRequested()

    readonly property var rows: [
        { id: "shots", label: "Schüsse", unit: "" },
        { id: "hits", label: "Treffer", unit: "" },
        { id: "accuracy", label: "Trefferquote", unit: " %" },
        { id: "sunk", label: "Versenkt", unit: "" }
    ]
    color: Theme.paper

    Repeater {
        model: 2
        WaterSide {
            required property int index
            side: index
            name: screen.view.names[index]
            tag: index === screen.view.winner ? "Sieg" : ""
            chart.size: screen.view.rules.size
            chart.cells: screen.view.waters[index].cells
            chart.ships: screen.view.fleets ? screen.view.fleets[index] : []
            chart.shipStyle: "farbig"
            chart.marked: index === screen.view.winner
            chart.enabled: false
        }
    }

    BattleConsole {
        Label {
            objectName: "winner"
            x: 48; y: 56; width: 610; height: 116
            role: "display"
            fontSizeMode: Text.HorizontalFit
            minimumPixelSize: 48
            color: Theme.white
            text: I18n.playerName(screen.view.names[Math.max(0, screen.view.winner)])
        }
        Label {
            x: 48; y: 172; height: 84
            role: "title"
            color: Theme.gold
            text: I18n.tr("gewinnt")
        }
        Label {     // reason for the victory
            objectName: "reason"
            x: 48; y: 262; width: 610; height: 110
            wrapMode: Text.Wrap
            fontSizeMode: Text.Fit
            minimumPixelSize: 28
            color: Theme.mist
            text: I18n.format("Die Flotte von %1 ist versenkt.",
                              [Theme.unbroken(I18n.playerName(screen.view.names[screen.view.winner === 0 ? 1 : 0]))])
        }
        Label {
            objectName: "length"
            x: 48; y: 376; height: 72
            color: Theme.white
            text: I18n.tr(screen.view.log.length + " Schüsse in " + screen.view.round + (screen.view.round === 1 ? " Runde" : " Runden"))
        }

        // middle: comparison, columns in the order of the charts
        Repeater {
            model: 2
            Label {
                required property int index
                x: 970 + index * 240; y: 40; width: 230; height: 56
                role: "caption"
                horizontalAlignment: Text.AlignRight
                fontSizeMode: Text.HorizontalFit
                minimumPixelSize: 28
                elide: Text.ElideRight
                color: Theme.white
                text: I18n.playerName(screen.view.names[index])
            }
        }
        Repeater {
            model: screen.rows
            Item {
                id: row
                required property var modelData
                required property int index
                x: 720; y: 104 + index * 84; width: 720; height: 84
                Rectangle { width: parent.width; height: 2; color: Theme.muted }
                Label { height: parent.height; color: Theme.mist; text: I18n.tr(row.modelData.label) }
                Repeater {
                    model: 2
                    Label {
                        required property int index
                        objectName: "stat." + row.modelData.id + "." + index
                        x: 250 + index * 240; width: 230; height: parent.height
                        horizontalAlignment: Text.AlignRight
                        color: Theme.white
                        text: I18n.tr(screen.view.stats[index][row.modelData.id] + row.modelData.unit)
                    }
                }
            }
        }

        // right: "Back to library" in the place of the corner buttons, the main button "Rematch" bottom right.
        // "New game" ends above the spot where "Start game" lies in the set-up.
        ConsoleButton { objectName: "leave"; x: 1492; y: 34; width: screen.width - Theme.margin - x; text: "Zur Spielebibliothek"; onClicked: screen.leaveRequested() }
        ConsoleButton { objectName: "newGame"; x: 1492; y: 162; width: screen.width - Theme.margin - x; height: 96; text: "Neue Partie"; onClicked: screen.newGame() }
        FlowLead { objectName: "rematch"; x: 1492; y: 270; width: screen.width - Theme.margin - x; height: 150; text: "Revanche"; onClicked: screen.rematch() }
    }
}
