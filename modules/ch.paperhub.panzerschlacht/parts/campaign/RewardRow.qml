import QtQuick
import PaperHub 1.4
import "style.mjs" as Style

// Reward and items of a mission: crowns and experience on top, the loot below.
// With columns > 1 the items stand side by side.
Column {
    id: root
    property var reward: null           // rewardList()
    property int columns: 1
    spacing: 8
    Row {
        height: 52
        spacing: 26
        Money { anchors.verticalCenter: parent.verticalCenter; size: 38; amount: root.reward ? root.reward.money : 0 }
        Row {
            height: parent.height
            spacing: 8
            Image { width: 44; height: 44; anchors.verticalCenter: parent.verticalCenter; source: Qt.resolvedUrl("../../art/campaign/item-xp.svg"); sourceSize: Qt.size(44, 44) }
            Label { height: parent.height; font.pixelSize: 38; font.variableAxes: ({ wght: 800, wdth: 78 }); text: I18n.tr(root.reward ? root.reward.xp : "") }
            Label { height: parent.height; font.pixelSize: 32; font.variableAxes: ({ wght: 500, wdth: 80 }); text: I18n.tr("Erfahrung") }
        }
    }
    Label {     // In the tournament the full reward only comes at the end
        objectName: "reward.stage"
        visible: root.reward !== null && root.reward.stage > 0
        width: parent.width; height: 38
        font.pixelSize: 32
        fontSizeMode: Text.HorizontalFit
        minimumPixelSize: 28
        font.variableAxes: ({ wght: 600, wdth: 74 })
        text: I18n.tr(visible ? "Für den Pokal, davor je Sieg " + Style.money(root.reward.stage) + " Kronen" : "")
    }
    Flow {
        id: things
        readonly property int count: root.reward ? root.reward.items.length : 0
        width: parent.width
        spacing: 6
        Repeater {
            model: root.reward ? root.reward.items : []
            Item {
                id: thing
                required property var modelData
                required property int index
                readonly property bool alone: root.columns === 1 || (index === things.count - 1 && index % root.columns === 0)     // has the whole line
                width: alone ? root.width : Math.floor((root.width - 6 * (root.columns - 1)) / root.columns); height: 48
                Image { width: 44; height: 44; y: 2; source: Qt.resolvedUrl("../../art/campaign/" + thing.modelData.picture); sourceSize: Qt.size(44, 44) }
                Label {
                    x: 56; width: parent.width - x; height: parent.height
                    font.pixelSize: 32
                    fontSizeMode: Text.HorizontalFit
                    minimumPixelSize: 28
                    font.variableAxes: ({ wght: 650, wdth: 74 })
                    // Side by side there is only room for the short name, the picture shows the projectile
                    text: {
                        const sourceName = thing.modelData.name
                        const name = I18n.isEnglish ? I18n.tr(sourceName) : thing.alone ? sourceName : sourceName.replace(/-?geschoss$/i, "")
                        const note = I18n.tr(thing.modelData.note)
                        return note === "" ? name : name + ", " + note.charAt(0).toLowerCase() + note.slice(1)
                    }
                }
            }
        }
    }
}
