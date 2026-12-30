import QtQuick
import PaperHub 1.4
import "../parts"

// Neutral page before every secret deployment. Says nothing about the state of the fleet.
FlowPage {
    id: page
    property string playerName
    property string other
    readonly property string receiver: Theme.unbroken(playerName)
    signal accepted()

    Column {
        x: 140
        anchors.verticalCenter: parent.verticalCenter
        width: 1190
        spacing: 44
        Label { objectName: "handover.title"; width: parent.width; role: "display"; wrapMode: Text.Wrap; lineHeight: 0.95; text: I18n.tr("Tablet an " + page.receiver + " übergeben") }
        Label { width: parent.width; font.pixelSize: 46; wrapMode: Text.WordWrap; text: I18n.tr(Theme.unbroken(page.other) + " schaut jetzt weg. Danach stellt " + page.receiver + " die Flotte geheim auf.") }
        Item { width: 1; height: 12 }
        ActionButton { objectName: "handover.accept"; width: 760; height: 150; textSize: 46; text: "Ich bin bereit"; onClicked: page.accepted() }
    }
    Image {
        x: 1370; anchors.verticalCenter: parent.verticalCenter
        width: 640; height: 640
        source: "../art/uebergabe.svg"
        sourceSize: Qt.size(width, height)
        fillMode: Image.PreserveAspectFit
    }
}
