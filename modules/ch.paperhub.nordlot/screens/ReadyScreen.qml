import QtQuick
import PaperHub 1.5
import "../parts"

// Both fleets are in place. Last page before the shared battle.
FlowPage {
    id: page
    signal begin()
    readonly property var rules: view.rules
    readonly property int nameWidth: 600

    // Both names get the same size, that of the wider one.
    Label { id: gauge; visible: false; role: "display"; text: page.view.names.map(name => I18n.playerName(name)).join("\n") }

    Image {
        anchors.horizontalCenter: parent.horizontalCenter; y: 160
        width: 620; height: 620
        source: "../art/kompass.svg"
        sourceSize: Qt.size(width, height)
        fillMode: Image.PreserveAspectFit
    }
    Repeater {
        model: 2
        Label {
            required property int index
            objectName: "ready.name." + index
            x: index === 0 ? 120 : page.width - 120 - width
            y: 410; height: 150
            width: page.nameWidth
            role: "display"
            font.pixelSize: Math.floor(gauge.font.pixelSize * Math.min(1, (page.nameWidth - 8) / gauge.implicitWidth))
            horizontalAlignment: index === 0 ? Text.AlignRight : Text.AlignLeft
            text: I18n.playerName(page.view.names[index])
        }
    }
    Column {
        anchors.horizontalCenter: parent.horizontalCenter
        y: 860
        width: 1800
        spacing: 26
        Label { objectName: "ready.first"; width: parent.width; role: "title"; horizontalAlignment: Text.AlignHCenter; text: I18n.format("%1 beginnt", [I18n.playerName(page.view.names[page.view.first])]) }
        Label { width: parent.width; horizontalAlignment: Text.AlignHCenter; text: I18n.tr("Beide Flotten stehen. Legt das Tablet offen zwischen euch.") }
        Label {
            objectName: "ready.rules"
            width: parent.width
            horizontalAlignment: Text.AlignHCenter
            color: Theme.muted
            text: I18n.tr(page.rules.name + ", " + page.rules.size + " × " + page.rules.size + " Felder. "
                  + (page.rules.turnRule === "wechsel" ? "Nach jedem Schuss wechseln. " : "Bei Treffer weiterschiessen. ")
                  + (page.rules.gap ? "Ein Feld Abstand." : "Berühren erlaubt."))
        }
    }
    ActionButton {
        objectName: "ready.begin"
        anchors.horizontalCenter: parent.horizontalCenter
        y: 1220
        width: 760; height: 150
        textSize: 46
        text: "Gefecht beginnen"
        onClicked: page.begin()
    }
}
