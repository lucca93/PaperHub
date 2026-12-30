import QtQuick
import PaperHub 1.4
import "../rules/nordlot.mjs" as Rules
import "../parts"

// Set-up: names, chart and fleet, rules, who begins. All on one page.
// If an open game still exists, "Continue" is at the very top and is the main button.
Rectangle {
    id: page
    property var names: ["", ""]        // empty = placeholder
    property string variant: "standard"
    property string turnRule: "wechsel"
    property bool gap: true
    property int first: -1              // -1 = draw lots
    property var keyboard
    property string notice
    property string resumable           // summary of the open game, empty = none
    readonly property bool open: resumable !== ""
    // The left column moves down when a note or "Continue" is above it.
    readonly property int headerEnd: note.visible ? note.y + note.height + 16 : 192
    readonly property int namesY: headerEnd + (open ? 174 : 0)
    readonly property int cardsY: namesY + 220
    readonly property int cardHeight: Math.min(372, Math.floor((height - Theme.margin - cardsY - 2 * Theme.gap) / 3))
    signal begin(var options)
    signal resume()
    signal rulesRequested()
    signal leaveRequested()

    color: Theme.paper

    function shownName(player) { return names[player] || "Person " + (player + 1) }
    function editName(player) {
        keyboard.open({
            title: "Name für Person " + (player + 1),
            value: names[player], maximum: 14, placeholder: "Person " + (player + 1)
        }, text => {
            if (text !== null) names = player === 0 ? [text, names[1]] : [names[0], text]
        })
    }

    component NameField: Rectangle {
        id: field
        required property int index
        objectName: "setup.name." + index
        width: 628; height: 132
        radius: Theme.radius
        color: Theme.white
        border.color: Theme.ink
        border.width: typing.pressed ? 8 : 4
        Label {
            anchors { left: parent.left; leftMargin: 32; right: hint.left; rightMargin: 20; verticalCenter: parent.verticalCenter }
            role: "title"
            font.pixelSize: 60
            fontSizeMode: Text.HorizontalFit
            minimumPixelSize: 28
            elide: Text.ElideRight
            text: I18n.playerName(page.shownName(field.index))
            color: page.names[field.index] ? Theme.ink : Theme.muted
        }
        Label {
            id: hint
            anchors { right: parent.right; rightMargin: 32; verticalCenter: parent.verticalCenter }
            role: "caption"
            font.pixelSize: 32
            color: Theme.petrol
            text: I18n.tr("Ändern")
        }
        MouseArea { id: typing; objectName: "tap"; anchors.fill: parent; onClicked: page.editName(field.index) }
    }

    // chart excerpt at a common scale and the fleet as silhouettes
    component VariantRow: Rectangle {
        id: row
        required property string modelData
        readonly property var facts: Rules.VARIANTS[modelData]
        readonly property bool chosen: page.variant === modelData
        readonly property int unit: Math.min(26, Math.floor((height - 32) / Rules.VARIANTS.gross.size))
        objectName: "setup.variant." + modelData
        width: 1280; height: page.cardHeight
        radius: Theme.radius
        color: chosen ? Theme.white : "transparent"
        border.color: chosen || picking.pressed ? Theme.ink : Theme.line
        border.width: chosen ? 10 : picking.pressed ? 8 : 4

        Rectangle {
            x: 200 - width / 2; anchors.verticalCenter: parent.verticalCenter
            width: row.facts.size * row.unit + 2; height: width
            color: Theme.mist
            border.color: Theme.ink
            border.width: 4
            Repeater {
                model: 2 * (row.facts.size - 1)
                Rectangle {
                    required property int index
                    readonly property bool upright: index < row.facts.size - 1
                    readonly property int along: (index % (row.facts.size - 1) + 1) * row.unit
                    x: upright ? along : 4; y: upright ? 4 : along
                    width: upright ? 2 : parent.width - 8; height: upright ? parent.height - 8 : 2
                    color: Theme.line
                }
            }
        }
        FlowMark { x: 400; y: words.y + (name.height - height) / 2; chosen: row.chosen; tint: Theme.ink }
        Column {
            id: words
            x: 470
            anchors.verticalCenter: parent.verticalCenter
            spacing: 24
            Row {
                spacing: 28
                Label { id: name; role: "title"; font.pixelSize: 60; text: I18n.tr(row.facts.name) }
                Label {
                    anchors.baseline: name.baseline
                    color: Theme.muted
                    text: I18n.tr(row.facts.size + " × " + row.facts.size + " Felder, " + row.facts.fleet.length + " Schiffe")
                }
            }
            Flow {
                width: 770
                spacing: 18
                Repeater {
                    model: Rules.fleetOf(row.modelData)
                    Ship {
                        required property var modelData
                        kind: modelData.kind
                        length: modelData.length
                        cell: 40
                    }
                }
            }
        }
        MouseArea { id: picking; objectName: "tap"; anchors.fill: parent; onClicked: page.variant = row.modelData }
    }

    component Rule: Column {
        id: rule
        default property alias options: list.data
        property string title
        width: parent.width
        spacing: 16
        Label { role: "heading"; color: Theme.white; text: I18n.tr(rule.title) }
        Column { id: list; width: parent.width; spacing: 12 }
    }

    Label { id: heading; x: 60; y: 44; height: 116; role: "display"; text: I18n.tr("NORDLOT") }
    Label { anchors { left: heading.right; leftMargin: 28; baseline: heading.baseline } role: "chart"; color: Theme.petrol; text: I18n.tr("Neue Partie") }
    ActionButton { objectName: "rules"; x: 1040; y: 60; width: 300; kind: "secondary"; text: "Spielregeln"; onClicked: page.rulesRequested() }
    FlowNotice { id: note; x: 60; y: 188; width: 1280; text: page.notice }
    ActionButton {
        objectName: "setup.resume"
        visible: page.open
        x: 60; y: page.headerEnd
        width: 600; height: 150
        textSize: 46
        text: "Fortsetzen"
        onClicked: page.resume()
    }
    Label {
        objectName: "setup.summary"
        visible: page.open
        x: 684; y: page.headerEnd
        width: 656; height: 150
        wrapMode: Text.WordWrap
        maximumLineCount: 3
        elide: Text.ElideRight
        color: Theme.muted
        text: I18n.tr(page.resumable)
    }
    Row {
        x: 60; y: page.namesY
        spacing: 24
        NameField { index: 0 }
        NameField { index: 1 }
    }
    Label { x: 60; y: page.namesY + 148; role: "heading"; text: I18n.tr("Karte und Flotte") }
    Column {
        x: 60; y: page.cardsY
        spacing: Theme.gap
        Repeater { model: ["kompakt", "standard", "gross"]; VariantRow {} }
    }

    FlowConsole {
        x: 1400
        width: page.width - x; height: page.height
        ConsoleButton { objectName: "setup.leave"; y: 60; width: parent.width; text: "Zur Spielebibliothek"; onClicked: page.leaveRequested() }
        Column {
            y: 208
            width: parent.width
            spacing: 48
            Rule {
                title: "Wer beginnt"
                FlowChoice { objectName: "setup.first.0"; text: page.shownName(0); playerName: true; chosen: page.first === 0; onClicked: page.first = 0 }
                FlowChoice { objectName: "setup.first.1"; text: page.shownName(1); playerName: true; chosen: page.first === 1; onClicked: page.first = 1 }
                FlowChoice { objectName: "setup.first.lot"; text: "Auslosen"; chosen: page.first === -1; onClicked: page.first = -1 }
            }
            Rule {
                title: "Zugwechsel"
                FlowChoice { objectName: "setup.turnRule.wechsel"; text: "Nach jedem Schuss wechseln"; chosen: page.turnRule === "wechsel"; onClicked: page.turnRule = "wechsel" }
                FlowChoice { objectName: "setup.turnRule.treffer"; text: "Bei Treffer weiterschiessen"; chosen: page.turnRule === "treffer"; onClicked: page.turnRule = "treffer" }
            }
            Rule {
                title: "Abstand der Schiffe"
                FlowChoice { objectName: "setup.gap.on"; text: "Ein Feld frei, auch diagonal"; chosen: page.gap; onClicked: page.gap = true }
                FlowChoice { objectName: "setup.gap.off"; text: "Berühren erlaubt"; chosen: !page.gap; onClicked: page.gap = false }
            }
        }
        FlowLead {
            objectName: "setup.begin"
            y: parent.height - height - Theme.margin
            width: parent.width; height: 150
            lead: !page.open
            text: "Partie beginnen"
            onClicked: page.begin({ names: page.names, variant: page.variant, turnRule: page.turnRule, gap: page.gap, first: page.first })
        }
    }
}
