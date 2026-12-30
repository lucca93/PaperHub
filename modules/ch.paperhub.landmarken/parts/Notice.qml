import QtQuick
import PaperHub 1.4
import "look.mjs" as Look

// Notice line directly below the header, for instance about a state that could not be saved: with icon and frame, never by colour alone.
// Without text it is absent. It is as wide as the sentence and sits in the middle of room.
Rectangle {
    id: notice
    property string text
    property int room: 1500
    visible: text !== ""
    width: Math.min(room, Math.ceil(line.implicitWidth) + 104)
    height: Math.max(56, Math.ceil(line.height) + 16)
    radius: Theme.radius
    color: Look.PLATE
    border.color: Look.RED
    border.width: 4
    Sign { name: "hinweis"; x: 20; anchors.verticalCenter: parent.verticalCenter; size: 40 }
    Label {
        id: line
        x: 72
        anchors.verticalCenter: parent.verticalCenter
        width: notice.room - 104
        role: "caption"
        text: I18n.tr(notice.text)
        wrapMode: Text.WordWrap
    }
}
