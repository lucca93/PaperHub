import QtQuick
import PaperHub 1.4
import PaperHub.Host 1.0

// Confirmation dialog over the whole screen. Covers the previous content completely.
// On opening and closing, input rests briefly so that a double tap only hits one view.
Rectangle {
    id: dialog
    property string title
    property string text
    property var actions: []
    property var callback: null
    // true only while the callback of a consequential choice ("danger") is running. Whoever leaves a game
    // in it has already asked the user, and the shell does not ask a second time.
    property bool confirming: false
    anchors.fill: parent
    visible: false
    color: Theme.paper
    z: 800

    // spec: { title, text, actions: [{ id, label, kind }] }
    function open(spec, done) {
        title = spec.title
        text = spec.text || ""
        actions = spec.actions
        callback = done || null
        visible = true
        Input.hold(500)
    }
    function close() { visible = false; callback = null }
    function choose(id) {
        const done = callback
        const grave = actions.some(action => action.id === id && action.kind === "danger")
        close()
        Input.hold(500)
        if (!done) return
        confirming = grave
        try { done(id) } finally { confirming = false }
    }

    MouseArea { anchors.fill: parent }  // nothing underneath reachable
    Column {
        anchors.centerIn: parent
        width: Math.min(parent.width - 2 * Theme.margin, 1180)
        spacing: 40
        Rectangle { width: parent.width; height: 8; color: Theme.ink }
        Label { width: parent.width; role: "title"; wrapMode: Text.WordWrap; text: I18n.tr(dialog.title) }
        Label { width: parent.width; wrapMode: Text.WordWrap; lineHeight: 1.15; text: I18n.tr(dialog.text); visible: text !== "" }
        Item { width: 1; height: 10 }
        Column {
            width: parent.width
            spacing: Theme.gap
            Repeater {
                model: dialog.actions
                ActionButton {
                    required property var modelData
                    required property int index
                    objectName: "action." + modelData.id
                    width: parent.width
                    text: modelData.label
                    kind: modelData.kind || (index === 0 ? "primary" : "secondary")
                    onClicked: dialog.choose(modelData.id)
                }
            }
        }
        Rectangle { width: parent.width; height: 2; color: Theme.ink }
    }
}