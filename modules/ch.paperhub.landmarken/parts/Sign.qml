import QtQuick
import "look.mjs" as Look

// icon from art/zeichen, light for dark backgrounds
Image {
    property string name
    property bool light: false
    property int size: 44
    width: size; height: size
    visible: name !== ""
    source: name === "" ? "" : Look.signArt(name, light)
    sourceSize: Qt.size(size, size)
}
