import QtQuick
import PaperHub 1.4
import "look.mjs" as Look

// Page of the service book: paper, sheet-metal bar with title, wavy line of the tone, tabs at the foot if wanted.
// The pages put their content in the area in between (space).
Item {
    id: sheet
    property string title
    property string back                    // label of the button top left, empty = none
    property var purse: null                // { money: Text, day: Text } or null
    property int tone: 0                    // chapter of the story, 0 to 7
    property bool wave: true                // show the wavy line; the map reaches up to below the header
    property var tabs: null                 // [{ id, name, sign, mark }] or null
    property string tab
    property string notice                  // message below the header, such as a reason for rejection
    property bool grave: false              // the message is a warning
    readonly property alias space: space
    default property alias content: space.data
    property string leave                   // objectName of the "Back to library" button. On the final page it takes the place of "Pause"
    property bool running: true             // A life is running. Otherwise there is nothing to pause, and "Pause" is absent
    property bool help: false               // button to the game rules next to "Pause"
    signal helpRequested()
    signal leaveRequested()
    signal backRequested()
    signal pauseRequested()
    signal tabRequested(string id)
    anchors.fill: parent

    Image { anchors.fill: parent; source: Look.art("rahmen/papier.png") }
    Image { width: parent.width; height: Look.M.head; source: Look.art("rahmen/kopf.png") }
    Image { visible: sheet.wave; y: Look.M.head - 2; width: parent.width; height: 44; source: Look.art("rahmen/ton-" + sheet.tone + ".png") }

    Key { id: backKey; objectName: "zurueck"; visible: sheet.back !== ""; x: 44; y: 12; height: 96; width: Math.max(200, implicitWidth); sign: "zurueck"; text: sheet.back; size: 32; onClicked: sheet.backRequested() }
    Txt {
        x: sheet.back !== "" ? backKey.x + backKey.width + 32 : 60
        width: right.x - x - 24
        height: Look.M.head - 6
        role: "title"; color: Look.C.card; text: I18n.tr(sheet.title)
        wrapMode: Text.NoWrap; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 36
    }
    Row {
        id: right
        anchors.right: parent.right
        anchors.rightMargin: 44
        y: 12
        height: 96
        spacing: 26
        Row {
            visible: sheet.purse !== null
            spacing: 10
            anchors.verticalCenter: parent.verticalCenter
            Sign { name: "marken"; light: true; size: 48; anchors.verticalCenter: parent.verticalCenter }
            Txt { role: "num"; size: 36; color: Look.C.card; text: I18n.tr(sheet.purse ? sheet.purse.money : ""); wrapMode: Text.NoWrap; anchors.verticalCenter: parent.verticalCenter }
        }
        Txt { visible: sheet.purse !== null && text !== ""; role: "small"; size: 30; color: Look.C.card; text: I18n.tr(sheet.purse && sheet.purse.day ? sheet.purse.day : ""); wrapMode: Text.NoWrap; anchors.verticalCenter: parent.verticalCenter }
        Key { objectName: "regeln"; visible: sheet.help; width: 96; height: 96; sign: "hilfe"; onClicked: sheet.helpRequested() }
        Key { objectName: "pause"; visible: sheet.leave === "" && sheet.running; width: 190; height: 96; text: "Pause"; size: 32; onClicked: sheet.pauseRequested() }
        Key { objectName: sheet.leave; visible: sheet.leave !== ""; width: 400; height: 96; text: "Zur Spielebibliothek"; size: 32; onClicked: sheet.leaveRequested() }
    }

    Item { id: space; x: Look.M.margin; y: Look.M.head + 48; width: parent.width - 2 * Look.M.margin; height: parent.height - y - (sheet.tabs ? Look.M.foot + 10 : 36) }

    Row {
        visible: sheet.tabs !== null
        anchors.bottom: parent.bottom
        Repeater {
            model: sheet.tabs || []
            Item {
                id: flap
                required property var modelData
                readonly property bool on: sheet.tab === modelData.id
                objectName: "reiter." + modelData.id
                width: sheet.width / sheet.tabs.length
                height: Look.M.foot
                Image { anchors.fill: parent; source: Look.art(flap.on ? "rahmen/reiter-an.png" : "rahmen/reiter.png") }
                Sign { anchors.horizontalCenter: parent.horizontalCenter; y: 24; size: 66; name: flap.modelData.sign; light: flap.on }
                Txt { width: parent.width - 20; x: 10; y: 94; height: 44; horizontalAlignment: Text.AlignHCenter; role: "strong"; size: 30; color: flap.on ? Look.C.card : Look.C.ink; text: I18n.tr(flap.modelData.name); wrapMode: Text.NoWrap }
                // small stamp: something is waiting here (points, reward, progress)
                Rectangle {
                    visible: !!flap.modelData.mark
                    x: parent.width / 2 + 26; y: 14; width: Math.max(44, stamp.implicitWidth + 20); height: 44; radius: 22
                    color: Look.C.rust; border.color: Look.C.card; border.width: 3
                    Txt { id: stamp; anchors.centerIn: parent; role: "strong"; size: 28; color: Look.C.card; text: I18n.tr(flap.modelData.mark || ""); wrapMode: Text.NoWrap }
                }
                MouseArea { objectName: "tap"; anchors { fill: parent; topMargin: 2; leftMargin: 6; rightMargin: 6 } onClicked: if (!flap.on) sheet.tabRequested(flap.modelData.id) }
            }
        }
    }
    // Message in the strip of the wavy line: one line covers neither buttons nor content there, two lines (storage error with note) about 20 px
    Rectangle {
        visible: sheet.notice !== ""
        x: Look.M.margin; y: Look.M.head - 8; width: parent.width - 2 * Look.M.margin
        height: Math.max(60, words.implicitHeight + 8)
        color: sheet.grave ? "#F3D0C2" : "#F6DDB8"
        border.color: sheet.grave ? Look.C.bad : Look.C.ink
        border.width: 4
        Row {
            x: 20; height: parent.height; spacing: 14
            Sign { name: sheet.grave ? "warnung" : "info"; size: 44; anchors.verticalCenter: parent.verticalCenter }
            Txt { id: words; objectName: "meldung"; width: sheet.width - 2 * Look.M.margin - 100; anchors.verticalCenter: parent.verticalCenter; role: "strong"; size: text.length > 80 ? 28 : 32; lineHeight: 0.88; text: I18n.tr(sheet.notice) }
        }
    }
}
