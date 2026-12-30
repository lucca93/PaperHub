import QtQuick
import "look.mjs" as Look

// Ink symbol from art/zeichen. light: light version for dark backgrounds.
Image {
    property string name
    property bool light: false
    property int size: 56
    width: size
    height: size
    source: name === "" ? "" : Look.sign(name, light)
    sourceSize: Qt.size(72, 72)
    fillMode: Image.PreserveAspectFit
    smooth: true
}
