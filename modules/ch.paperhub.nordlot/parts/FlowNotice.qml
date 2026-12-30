import QtQuick
import PaperHub 1.4

// Note about the saved state or rejected input. Invisible without text.
Rectangle {
    id: note
    property string text
    visible: text !== ""
    height: words.height + 40
    color: Theme.white
    border.color: Theme.ink
    border.width: 4
    radius: Theme.radius
    Label {
        id: words
        objectName: "notice"
        x: 28; y: 20
        width: note.width - 56
        wrapMode: Text.WordWrap
        text: I18n.tr(note.text)
        font.pixelSize: 32
    }
}
