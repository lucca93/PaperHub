import QtQuick
import PaperHub 1.4
import "look.mjs" as Look

// goals of a contract or chapter step: tick or circle, text, progress
Column {
    id: goals
    property var goals: []
    property int size: 32
    property int most: 4
    property int rows: 2                    // rows per goal
    spacing: 8
    Repeater {
        model: goals.goals.slice(0, goals.most)
        Item {
            id: goal
            required property var modelData
            width: goals.width; height: Math.max(48, label.implicitHeight)
            Sign { visible: goal.modelData.done; size: 44; name: "haken" }
            Rectangle { visible: !goal.modelData.done; x: 5; y: 7; width: 34; height: 34; radius: 17; color: "transparent"; border.width: 4; border.color: Look.C.ink }
            Txt { id: label; x: 58; width: goals.width - x - count.implicitWidth - 16; size: goals.size; text: I18n.tr(goal.modelData.text); maximumLineCount: goals.rows; elide: Text.ElideRight }
            Txt { id: count; anchors.right: parent.right; role: "strong"; size: goals.size; text: I18n.tr(goal.modelData.count); color: goal.modelData.done ? Look.C.good : Look.C.ink; wrapMode: Text.NoWrap }
        }
    }
}
