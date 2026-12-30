import QtQuick
import PaperHub 1.4
import PaperHub.Host 1.0

// On-screen keyboard in the Swiss layout for short names.
// On opening and closing, input rests briefly so that a double tap only hits one view.
Rectangle {
    id: board
    property string title
    property string value
    property string placeholder
    property int maximum: 14
    property bool shift: true
    property bool extra: false
    property var callback: null
    readonly property var letters: I18n.isEnglish ? ["qwertyuiop", "asdfghjkl", "zxcvbnm-'"]
                                                : ["qwertzuiopü", "asdfghjklöä", "yxcvbnm-'"]
    readonly property var special: I18n.isEnglish ? ["1234567890.", "äöüéèàçîïôû", "ñøåæœúóáí"]
                                                : ["1234567890.", "éèêëàâçîïôû", "ñøåæœúóáí"]
    readonly property var rows: extra ? special : letters
    readonly property bool full: value.length >= maximum
    readonly property real unit: (width - 2 * Theme.margin + 14) / 11
    readonly property real keyHeight: Math.min(150, unit * 0.95)
    anchors.fill: parent
    visible: false
    color: Theme.paper
    z: 850

    // spec: { title, value, maximum, placeholder }, done(text) or done(null) on cancel
    function open(spec, done) {
        title = spec.title
        placeholder = spec.placeholder || ""
        maximum = spec.maximum || 14
        value = (spec.value || "").slice(0, maximum)
        shift = value === ""
        extra = false
        callback = done
        visible = true
        Input.hold(500)
    }
    function close() { visible = false; callback = null }
    function finish(result) {
        const done = callback
        close()
        Input.hold(500)
        if (done) done(result)
    }
    function add(text) {
        value += text
        shift = text === " " || text === "-"
    }
    function erase() {
        value = value.slice(0, -1)
        shift = value === ""
    }

    component Cap: Rectangle {
        id: cap
        property string text
        property int span: 1
        property bool active: false
        readonly property bool dark: press.pressed || active
        signal clicked()
        width: board.unit * span - 14
        height: board.keyHeight
        radius: Theme.radius
        color: dark ? Theme.ink : Theme.white
        border.color: enabled ? Theme.ink : Theme.line
        border.width: 3
        Label {
            anchors.centerIn: parent
            text: cap.text
            role: "heading"
            color: !cap.enabled ? Theme.line : cap.dark ? Theme.white : Theme.ink
        }
        MouseArea { id: press; anchors.fill: parent; onClicked: cap.clicked() }
    }

    MouseArea { anchors.fill: parent }
    Column {
        x: Theme.margin
        anchors.verticalCenter: parent.verticalCenter
        spacing: 44
        Label { role: "title"; text: I18n.tr(board.title) }
        Rectangle {
            width: board.width - 2 * Theme.margin
            height: 150
            color: Theme.white
            border.color: Theme.petrol
            border.width: 5
            radius: Theme.radius
            Row {
                x: 36
                anchors.verticalCenter: parent.verticalCenter
                Label { role: "title"; text: board.value + "|" }
                Label { visible: board.value === ""; role: "title"; color: Theme.line; text: I18n.tr(board.placeholder) }
            }
            Label {
                anchors { right: parent.right; rightMargin: 36; verticalCenter: parent.verticalCenter }
                role: board.full ? "body" : "caption"
                color: board.full ? Theme.red : Theme.muted
                text: I18n.tr(board.value.length + " / " + board.maximum)
            }
        }
        Column {
            spacing: 14
            Repeater {
                model: board.rows
                Row {
                    id: row
                    required property string modelData
                    required property int index
                    spacing: 14
                    Cap {
                        visible: row.index === 2
                        span: 2
                        text: I18n.isEnglish ? "Shift" : "Gross"
                        active: board.shift
                        objectName: "key.shift"
                        onClicked: board.shift = !board.shift
                    }
                    Repeater {
                        model: row.modelData.length
                        Cap {
                            required property int index
                            readonly property string letter: row.modelData[index]
                            objectName: "key." + letter
                            text: board.shift ? letter.toUpperCase() : letter
                            enabled: !board.full
                            onClicked: board.add(text)
                        }
                    }
                }
            }
            Row {
                spacing: 14
                Cap { span: 2; text: board.extra ? "abc" : "123 é"; objectName: "key.layer"; onClicked: board.extra = !board.extra }
                Cap { span: 6; text: I18n.tr("Leerzeichen"); objectName: "key.space"; enabled: board.value !== "" && !board.full; onClicked: board.add(" ") }
                Cap { span: 3; text: I18n.tr("Löschen"); objectName: "key.erase"; enabled: board.value !== ""; onClicked: board.erase() }
            }
        }
        Row {
            spacing: Theme.gap
            ActionButton { objectName: "keyboard.cancel"; width: board.unit * 4; kind: "secondary"; text: "Abbrechen"; onClicked: board.finish(null) }
            ActionButton { objectName: "keyboard.accept"; width: board.unit * 7 - Theme.gap - 14; text: "Übernehmen"; onClicked: board.finish(board.value.trim()) }
        }
    }
}
