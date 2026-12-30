import QtQuick
import "look.mjs" as Look

// Text with a fixed role (Look.TYPE). Setting a width means wrapping.
Text {
    property string role: "body"
    property int size: Look.sizeOf(role)
    color: Look.C.ink
    textFormat: Text.PlainText
    renderType: Text.NativeRendering
    wrapMode: Text.WordWrap
    lineHeight: Look.lineOf(role)
    font: Look.font(role, size)
    verticalAlignment: Text.AlignVCenter
}
