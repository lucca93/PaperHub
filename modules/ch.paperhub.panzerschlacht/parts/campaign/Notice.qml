import QtQuick
import PaperHub 1.4
import "style.mjs" as Style

// Message strip for message: answer to an action, refusal or note. Empty = invisible.
Rectangle {
    id: strip
    property string text
    property string kind: "hinweis"     // "hinweis", "gut", "warnung"
    visible: text !== ""
    implicitWidth: 1200
    implicitHeight: Math.max(72, words.implicitHeight + 24)
    radius: 8
    color: kind === "warnung" ? Style.C.yellow : Style.C.white
    border.color: Style.C.ink
    border.width: 4
    Rectangle {
        width: 72; height: parent.height
        topLeftRadius: 8; bottomLeftRadius: 8
        color: strip.kind === "gut" ? Style.C.oliveDark : Style.C.ink
        Sign { anchors.centerIn: parent; width: 40; height: 40; name: strip.kind === "gut" ? "check" : strip.kind === "warnung" ? "warn" : "info"; tint: Style.C.white }
    }
    Label {
        id: words
        x: 92; width: parent.width - x - 20; height: parent.height
        wrapMode: Text.WordWrap
        font.pixelSize: 32
        lineHeight: 0.94
        font.variableAxes: ({ wght: 600, wdth: 85 })
        text: I18n.tr(strip.text)
    }
}
