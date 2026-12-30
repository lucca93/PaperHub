import QtQuick
import PaperHub 1.4

// Notice line below the header: frame and warning sign, so recognisable without colour too. Empty = invisible.
Rectangle {
    id: box
    property string text
    visible: text !== ""
    height: Math.max(88, note.implicitHeight + 24)
    radius: Theme.radius
    color: Theme.white
    border.color: Theme.red
    border.width: 5

    Rectangle {
        x: 18
        anchors.verticalCenter: parent.verticalCenter
        width: 52; height: 52; radius: 26
        color: Theme.red
        Rectangle { x: 22; y: 10; width: 8; height: 22; radius: 4; color: Theme.white }
        Rectangle { x: 22; y: 36; width: 8; height: 8; radius: 4; color: Theme.white }
    }
    Label {
        id: note
        objectName: "notice.text"
        x: 88; width: parent.width - 104
        anchors.verticalCenter: parent.verticalCenter
        role: "caption"
        wrapMode: Text.WordWrap
        text: I18n.tr(box.text)
    }
}
