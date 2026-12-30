import QtQuick
import PaperHub 1.0

// Sheet of the neutral pages: chart border with margin scale, "Game rules" and "Pause" top right,
// note directly below or top left.
Rectangle {
    id: page
    property var view
    property string notice
    property alias noticeX: note.x
    property alias noticeWidth: note.width
    readonly property int step: 54      // segment of the margin scale
    readonly property int band: 18
    readonly property int across: 39    // odd, so that all four corners are dark
    readonly property int down: 29
    signal pauseRequested()
    signal rulesRequested()

    color: Theme.paper

    Item {
        id: sheet
        anchors.centerIn: parent
        width: page.across * page.step; height: page.down * page.step
        Rectangle { anchors.fill: parent; color: Theme.white; border.color: Theme.ink; border.width: 3 }
        Repeater {
            model: 2 * page.across
            Rectangle {
                required property int index
                visible: index % page.across % 2 === 0
                x: index % page.across * page.step
                y: index < page.across ? 0 : sheet.height - height
                width: page.step; height: page.band
                color: Theme.ink
            }
        }
        Repeater {
            model: 2 * page.down
            Rectangle {
                required property int index
                visible: index % page.down % 2 === 0
                x: index < page.down ? 0 : sheet.width - width
                y: index % page.down * page.step
                width: page.band; height: page.step
                color: Theme.ink
            }
        }
        Rectangle {
            anchors.fill: parent
            anchors.margins: page.band
            color: Theme.paper
            border.color: Theme.ink
            border.width: 3
        }
    }
    ActionButton {
        objectName: "rules"
        x: pause.x - width - 12; y: pause.y
        width: 300
        kind: "secondary"
        text: "Spielregeln"
        onClicked: page.rulesRequested()
    }
    ActionButton {
        id: pause
        objectName: "pause"
        x: page.width - Theme.margin - width; y: 60
        width: 300
        kind: "secondary"
        text: "Pause"
        onClicked: page.pauseRequested()
    }
    FlowNotice {
        id: note
        x: 100; y: 196
        width: 640
        text: page.notice
    }
}
