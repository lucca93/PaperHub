import QtQuick
import PaperHub 1.4
import "../../rules/campaign/missions.mjs" as Missions
import "einsatz.mjs" as Einsatz
import "style.mjs" as Style

// Order in the briefing: goal, weather, restrictions, bonus goals and reward.
Plate {
    id: plate
    property var profile
    property var brief                  // briefing()
    readonly property var entry: Missions.missionById(brief.id)
    readonly property var extras: Einsatz.extraRows(profile, brief)

    title: "Auftrag"
    note: (entry.repeat ? "Stufe " + (brief.wins + 1) + ", höchstens " : "Höchstens ") + brief.turnLimit + " Runden"
    rivets: false
    // Several restrictions need several lines: then everything moves a bit closer together.
    readonly property bool dense: brief.limits.length > 1
    readonly property int size: dense ? 28 : 32
    pad: dense ? 20 : 28

    Column {
        objectName: "order.facts"
        width: parent.width
        spacing: plate.dense ? 2 : 5
        GoalRow { width: parent.width; icon: 60; size: 36; strength: 750; picture: "goal-" + plate.brief.goal.kind + ".svg"; text: plate.brief.goal.text }
        GoalRow { width: parent.width; size: plate.size; picture: "weather-" + plate.brief.weather.id + ".svg"; text: plate.brief.weather.name + ": " + plate.brief.weather.text }
        Repeater {
            model: plate.brief.limits
            GoalRow {
                required property string modelData
                readonly property bool help: modelData.startsWith("Die Kompanie stellt")
                width: parent.width; size: plate.size
                sign: help ? "plus" : "warn"
                tint: help ? Style.C.oliveDark : Style.C.rust
                strength: 700
                text: modelData
            }
        }
        Item {
            width: parent.width; height: 50
            Rectangle { width: parent.width; height: 3; color: Style.C.sandLine }
            Label { y: 8; height: 42; font.pixelSize: 32; font.variableAxes: ({ wght: 750, wdth: 82 }); text: I18n.tr("Zusatzziele") }
            Label { y: 8; width: parent.width; height: 42; horizontalAlignment: Text.AlignRight; font.pixelSize: 28; font.variableAxes: ({ wght: 550, wdth: 80 }); color: Style.C.muted; text: I18n.tr(plate.extras.note) }
        }
        Repeater {
            model: plate.extras.list
            GoalRow { required property var modelData; width: parent.width; size: plate.size; extra: true; mark: modelData.mark; text: modelData.text }
        }
        Item {
            width: parent.width; height: 50
            Rectangle { width: parent.width; height: 3; color: Style.C.sandLine }
            Label { y: 8; height: 42; font.pixelSize: 32; font.variableAxes: ({ wght: 750, wdth: 82 }); text: I18n.tr("Lohn") }
            Label {
                y: 8; width: parent.width; height: 42
                horizontalAlignment: Text.AlignRight
                font.pixelSize: 28
                font.variableAxes: ({ wght: 550, wdth: 80 })
                color: Style.C.muted
                text: I18n.tr(plate.brief.state === "gewonnen" && !plate.entry.repeat ? "Wiederholung" : plate.entry.stages !== null ? "" : "bei einem Sieg")
            }
        }
        RewardRow { width: parent.width; reward: Einsatz.rewardList(plate.profile, plate.brief.id); columns: reward.items.length > 2 ? 2 : 1 }
    }
}
