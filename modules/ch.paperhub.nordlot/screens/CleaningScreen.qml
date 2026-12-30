import QtQuick
import PaperHub 1.5
import "../parts"

// Check after the display cleanup. Where the chart was before, a white area remains,
// so that leftover shadows stand out.
FlowPage {
    id: page
    property string nextName        // empty after the second deployment
    property bool busy: true
    signal cleanAgain()
    signal finished()
    noticeX: 1450      // right column below "Pause", the test area stays free
    noticeWidth: 610

    Rectangle {     // test area, inside the margin scale
        x: 48; y: 48
        width: 1330; height: parent.height - 96
        color: Theme.white
        Rectangle { x: parent.width; width: 3; height: parent.height; color: Theme.ink }
    }
    Column {
        x: 1450; y: 390
        width: 610
        spacing: 36
        Label { objectName: "cleaning.title"; width: parent.width; role: "title"; wrapMode: Text.WordWrap; lineHeight: 0.98; text: I18n.tr(page.busy ? "Das Display wird gereinigt" : "Sind noch Schatten von Schiffen sichtbar?") }
        Label { width: parent.width; wrapMode: Text.WordWrap; lineHeight: 1.1; text: I18n.tr(page.busy ? "Das Bild wird kurz schwarz und dann weiss." : "Prüfe die weisse Fläche links, auch schräg von der Seite.") }
    }
    Column {
        x: 1450; y: 830
        width: 610
        spacing: 28
        ActionButton { objectName: "cleaning.finish"; width: parent.width; height: 150; textSize: 46; enabled: !page.busy; text: "Keine Schatten sichtbar"; onClicked: page.finished() }
        ActionButton { objectName: "cleaning.again"; width: parent.width; kind: "secondary"; enabled: !page.busy; text: "Nochmals reinigen"; onClicked: page.cleanAgain() }
        Label {
            objectName: "cleaning.next"; width: parent.width; wrapMode: Text.WordWrap; color: Theme.muted
            text: page.nextName !== ""
                ? I18n.format("Danach erhält %1 das Tablet.", [Theme.unbroken(I18n.playerName(page.nextName))])
                : I18n.tr("Danach liegt das Tablet offen zwischen euch.")
        }
    }
}
