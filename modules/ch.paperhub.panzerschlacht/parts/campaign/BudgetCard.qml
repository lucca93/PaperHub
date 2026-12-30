import QtQuick
import PaperHub 1.4
import "style.mjs" as Style

// One of the three budgets as a narrow card: consumption against limit, before, consequence in words.
// budget and before come from budgetsOf().
Rectangle {
    id: card
    property var budget: null
    property var before: null
    readonly property bool changed: before !== null && budget !== null && before.text !== budget.text
    readonly property real mark: 0.8    // Position of the limit in the bar, to the right of it is overload
    width: 366; height: 164
    radius: 10
    color: Style.C.steelDark
    border.color: !budget || budget.ok ? Style.C.planLine : Style.C.yellow
    border.width: !budget || budget.ok ? 3 : 7
    Image { x: 14; y: 14; width: 58; height: 58; source: card.budget ? Qt.resolvedUrl("../../art/campaign/item-" + card.budget.key + ".svg") : ""; sourceSize: Qt.size(58, 58) }
    Label { x: 84; y: 9; height: 36; font.pixelSize: 28; font.variableAxes: ({ wght: 550, wdth: 76 }); color: Style.C.sand; text: I18n.tr(card.budget ? card.budget.label : "") }
    Label {
        visible: card.changed
        x: parent.width - width - 14; y: 9; height: 36
        font.pixelSize: 28
        font.variableAxes: ({ wght: 500, wdth: 68 })
        color: Style.C.steelLight
        text: I18n.tr(card.changed ? "vorher " + String(card.before.used) + "/" + card.before.limit : "")
    }
    Label {
        x: 84; y: 42; width: parent.width - x - 14; height: 40
        font.pixelSize: 32
        font.variableAxes: ({ wght: 800, wdth: 76 })
        color: Style.C.white
        text: I18n.tr(card.budget ? card.budget.text : "")
    }
    Bar { x: 14; y: 86; width: parent.width - 28; height: 26; share: card.budget ? card.budget.share * card.mark : 0; mark: card.mark }
    Sign { visible: card.budget !== null && !card.budget.ok; x: 14; y: 121; width: 30; height: 30; name: "warn"; tint: Style.C.yellow }
    Label {
        x: card.budget && !card.budget.ok ? 49 : 14; y: 116; width: parent.width - x - 12; height: 40
        font.pixelSize: 28
        font.variableAxes: ({ wght: card.budget && !card.budget.ok ? 600 : 500, wdth: 64 })
        color: Style.C.white
        text: I18n.tr(card.budget ? card.budget.note.replace(", so nicht einbaubar", "") : "")
    }
}
