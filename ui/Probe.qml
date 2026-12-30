import QtQuick
import QtQuick.Window
import PaperHub.Host 1.0

// Device test. Walks in five steps through everything that can only be settled on the real display
// and writes the answers into the log as NOTIZ lines.
Window {
    id: win
    width: Screen.width
    height: Screen.height
    visible: true
    color: "white"
    title: "PaperHub device test"

    property int step: 0
    property int fingerMask: 0
    property int markerMask: 0
    property int fingerTaps: 0
    property int markerTaps: 0
    property int cleaning: 0
    property string cleanState: "frage"   // geheim | wäsche | frage
    readonly property var methods: ["Redraw only", "BlinkNow", "BleachNow", "Black, white, BlinkNow"]
    readonly property color ink: "#0B2436"

    component Txt: Text {
        color: win.ink
        font.family: "Noto Sans"
        font.pixelSize: 40
        horizontalAlignment: Text.AlignHCenter
        verticalAlignment: Text.AlignVCenter
        wrapMode: Text.WordWrap
        textFormat: Text.PlainText
    }
    component Key: Rectangle {
        id: key
        property string text
        property color fill: win.ink
        signal clicked()
        width: 460; height: 130; radius: 14
        color: area.pressed ? "#5B7482" : fill
        Txt { anchors.fill: parent; text: key.text; color: "white"; font.bold: true }
        MouseArea { id: area; anchors.fill: parent; onClicked: key.clicked() }
    }

    function next() {
        Input.hold(500)
        step++
        if (step === 4) finish.report()
    }

    Component.onCompleted: {
        Host.note("groesse", width + "x" + height + " dpr=" + Screen.devicePixelRatio + " qt=" + Host.qtVersion)
    }
    Connections {
        target: Display
        function onProbed() {
            const d = Display.details
            for (const k in d) Host.note("display." + k, Array.isArray(d[k]) ? d[k].join(", ") : String(d[k]))
        }
    }
    Connections {
        target: Input
        function onPressed(device, x, y) {
            if (win.step < 2) Host.note("druck", device + " " + Math.round(x) + "," + Math.round(y))
        }
    }

    Rectangle {
        width: parent.width; height: 120; color: win.ink
        Txt { x: 50; height: 120; text: "PAPERHUB DEVICE TEST"; color: "white"; font.bold: true; font.letterSpacing: 4 }
        Txt { x: parent.width - width - 50; height: 120; text: "Step " + Math.min(win.step + 1, 5) + " of 5"; color: "white" }
    }

    // 1: assignment of the inputs
    Item {
        anchors.fill: parent; visible: win.step === 0
        Repeater {
            model: [[40, 160], [win.width - 300, 160], [40, win.height - 300], [win.width - 300, win.height - 300], [win.width / 2 - 130, win.height / 2 - 130]]
            Rectangle {
                id: target
                required property var modelData
                required property int index
                x: modelData[0]; y: modelData[1]; width: 260; height: 260; radius: 130
                color: "white"; border.color: win.ink; border.width: 6
                Txt { width: 260; y: 20; height: 90; text: target.index + 1; font.pixelSize: 64; font.bold: true }
                Txt { width: 260; y: 110; height: 56; text: (win.fingerMask & (1 << target.index)) ? "Finger ●" : "Finger"; font.bold: !!(win.fingerMask & (1 << target.index)) }
                Txt { width: 260; y: 170; height: 56; text: (win.markerMask & (1 << target.index)) ? "Marker ●" : "Marker"; font.bold: !!(win.markerMask & (1 << target.index)) }
                MouseArea {
                    anchors.fill: parent
                    onClicked: {
                        if (Input.device === "Marker") win.markerMask |= 1 << target.index
                        else win.fingerMask |= 1 << target.index
                    }
                }
            }
        }
        Txt { x: 160; y: 500; width: win.width - 320; font.pixelSize: 52; font.bold: true; text: "Tap each of the five circles once with your finger and once with the Marker." }
        Txt { x: 160; y: 700; width: win.width - 320; text: "If something does not respond, tap “Next” anyway." }
        Key {
            anchors.horizontalCenter: parent.horizontalCenter; y: 1500; text: "Next"
            onClicked: { Host.note("marker", String(Input.markerAvailable)); Host.note("ziele", "finger=" + win.fingerMask + " marker=" + win.markerMask + " von 31"); win.next() }
        }
    }

    // 2: duplicate inputs
    Item {
        anchors.fill: parent; visible: win.step === 1
        Txt { x: 160; y: 220; width: win.width - 320; font.pixelSize: 52; font.bold: true; text: "Tap the box ten times with your finger and ten times with the Marker." }
        Rectangle {
            x: 160; y: 480; width: win.width - 320; height: 700; radius: 20; border.color: win.ink; border.width: 6
            Txt { width: parent.width / 2; height: parent.height; font.pixelSize: 90; text: "Finger\n" + win.fingerTaps }
            Txt { x: parent.width / 2; width: parent.width / 2; height: parent.height; font.pixelSize: 90; text: "Marker\n" + win.markerTaps }
            MouseArea { anchors.fill: parent; onClicked: Input.device === "Marker" ? win.markerTaps++ : win.fingerTaps++ }
        }
        Txt { x: 160; y: 1220; width: win.width - 320; text: "Do both numbers match your taps?" }
        Row {
            anchors.horizontalCenter: parent.horizontalCenter; y: 1500; spacing: 60
            Key { text: "Yes, they match"; onClicked: { Host.note("doppelt", "stimmt F" + win.fingerTaps + " M" + win.markerTaps); win.next() } }
            Key { text: "No"; fill: "#A3231C"; onClicked: { Host.note("doppelt", "falsch F" + win.fingerTaps + " M" + win.markerTaps); win.next() } }
        }
    }

    // 3: colours and display modes
    Item {
        anchors.fill: parent; visible: win.step === 2
        Txt { x: 100; y: 150; width: win.width - 200; font.pixelSize: 48; font.bold: true; text: "Which row looks clearest?" }
        Repeater {
            model: ["UI", "Content", ""]
            Item {
                id: strip
                required property string modelData
                required property int index
                x: 60; y: 260 + index * 430; width: win.width - 120; height: 400
                Component.onCompleted: if (modelData !== "") Host.note("modus." + modelData, String(Display.setMode(strip, modelData)))
                Txt { width: 90; height: 280; text: "ABC"[strip.index]; font.pixelSize: 80; font.bold: true }
                Row {
                    x: 100
                    Repeater {
                        model: ["#0B2436", "#14456B", "#00696B", "#5FA8A0", "#FFC21A", "#D6261C", "#FBF6E9", "#8A9BA3"]
                        Rectangle {
                            required property string modelData
                            required property int index
                            width: 175; height: 280; color: modelData
                            Txt { anchors.fill: parent; font.pixelSize: 34; font.bold: true; color: [4, 6].indexOf(parent.index) >= 0 ? win.ink : "white"; text: ["Navy", "Blue", "Teal", "Light", "Yellow", "Red", "Paper", "Grey"][parent.index] }
                        }
                    }
                }
                Txt { x: 100; y: 285; width: 1400; height: 60; font.pixelSize: 26; text: "Text at 26 pixels: Anna's waters, fire at C4, hit rate 38 %"; color: "#00696B" }
                Rectangle { x: 100; y: 348; width: 1400; height: 46; color: win.ink; Txt { anchors.fill: parent; font.pixelSize: 26; color: "#FBF6E9"; text: "Light text on navy at 26 pixels, äöü ÄÖÜ 0123456789" } }
            }
        }
        Row {
            anchors.horizontalCenter: parent.horizontalCenter; y: win.height - 480; spacing: 30
            Repeater {
                model: ["A", "B", "C"]
                Key { required property string modelData; width: 340; text: "Row " + modelData; onClicked: { Host.note("farbe", modelData); win.next() } }
            }
        }
        Key { anchors.horizontalCenter: parent.horizontalCenter; y: win.height - 310; width: 700; fill: "#00696B"; text: "No difference"; onClicked: { Host.note("farbe", "gleich"); win.next() } }
    }

    // 4: cleaning after a secret view
    Item {
        id: cleanStep
        anchors.fill: parent; visible: win.step === 3
        Txt { x: 120; y: 260; width: win.width - 240; font.pixelSize: 52; font.bold: true; text: "Refresh " + (win.cleaning + 1) + " of 4: " + win.methods[win.cleaning] }
        Txt { x: 120; y: 470; width: win.width - 240; text: "Tap “Show ships”, then “Hide”. Then look at the empty area below: can you still make out the shapes of the ships?" }
        Key { id: show; anchors.horizontalCenter: parent.horizontalCenter; y: 720; width: 620; text: "Show ships"; onClicked: { asked.visible = false; win.cleanState = "geheim"; Input.hold(1200) } }
        Row {
            id: asked
            visible: false
            anchors.horizontalCenter: parent.horizontalCenter; y: 900; spacing: 30
            Repeater {
                model: ["Deutlich", "Schwach", "Nichts"]
                Key {
                    required property string modelData
                    required property int index
                    width: 420; text: ["Clearly", "Faintly", "Not at all"][index]; fill: "#00696B"
                    onClicked: {
                        Host.note("schatten." + win.cleaning, win.methods[win.cleaning] + " = " + modelData)
                        asked.visible = false
                        Input.hold(500)
                        if (win.cleaning < 3) win.cleaning++
                        else win.next()
                    }
                }
            }
        }
    }
    Item {
        id: secret
        anchors.fill: parent; visible: win.step === 3 && win.cleanState === "geheim"
        Rectangle { anchors.fill: parent; color: "white" }
        Repeater {
            model: 100
            Rectangle { required property int index; x: 310 + (index % 10) * 100; y: 1080 + Math.floor(index / 10) * 100; width: 101; height: 101; color: "#FBF6E9"; border.color: win.ink; border.width: 2 }
        }
        Repeater {
            model: [[320, 1090, 480, 80], [920, 1290, 80, 380], [320, 1390, 280, 80], [620, 1690, 80, 280], [1120, 1990, 180, 80]]
            Rectangle { required property var modelData; required property int index; x: modelData[0]; y: modelData[1]; width: modelData[2]; height: modelData[3]; radius: 40; color: index % 2 ? "#0B2436" : "#00696B" }
        }
        Txt { x: 120; y: 260; width: win.width - 240; font.pixelSize: 52; font.bold: true; text: "Secret fleet (example)" }
        Key { anchors.horizontalCenter: parent.horizontalCenter; y: 720; width: 620; text: "Hide"; fill: "#A3231C"; onClicked: hide.begin() }
    }
    Rectangle { id: wash; anchors.fill: parent; visible: false; color: "black" }
    QtObject {
        id: hide
        function begin() {
            Input.hold(4000)
            if (win.cleaning === 3) { wash.color = "black"; wash.visible = true; win.cleanState = "frage"; phase.stage = 0; phase.interval = 700; phase.restart() }
            else { win.cleanState = "frage"; phase.stage = 1; phase.interval = 350; phase.restart() }
        }
    }
    Timer {
        id: phase
        property int stage: 0
        onTriggered: {
            if (stage === 0) { wash.color = "white"; stage = 1; interval = 700; restart(); return }
            wash.visible = false
            if (stage === 1) {
                stage = 2
                if (win.cleaning === 1 || win.cleaning === 3) Host.note("ghost", "BlinkNow " + Display.ghostControl("BlinkNow"))
                if (win.cleaning === 2) Host.note("ghost", "BleachNow " + Display.ghostControl("BleachNow"))
                interval = 2500; restart(); return
            }
            asked.visible = true
        }
    }

    // 5: end
    Item {
        id: finish
        anchors.fill: parent; visible: win.step >= 4
        function report() { Host.note("fertig", "ja") }
        Txt { x: 160; y: 600; width: win.width - 320; font.pixelSize: 72; font.bold: true; text: "Done, thank you!" }
        Txt { x: 160; y: 800; width: win.width - 320; text: "The button takes you back to the usual interface. This takes a few seconds." }
        Key { anchors.horizontalCenter: parent.horizontalCenter; y: 1100; width: 700; text: "Back to reMarkable"; onClicked: { Input.hold(5000); Host.exitToRemarkable() } }
    }
    Key {
        visible: win.step < 4 && !secret.visible
        x: 40; y: win.height - 480 + 340; width: 420; height: 100; opacity: 1
        anchors.horizontalCenter: win.step === 0 ? parent.horizontalCenter : undefined
        fill: "#5B7482"; text: "Cancel"
        onClicked: Host.exitToRemarkable()
    }
}
