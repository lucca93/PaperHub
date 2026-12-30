import QtQuick
import PaperHub 1.4
import PaperHub.Host 1.0
import ".."
import "gefecht.mjs" as Words
import "../../rules/campaign/missions.mjs" as Missions
import "style.mjs" as Style

// Panel for the order, 2160 × 1450: goal, bonus goals, reinforcements and weather on the left, the history of the last two
// rounds on the right. Rules, settings and giving up are here too.
Item {
    id: sheet
    property var view
    property bool over: false       // decided, giving up no longer applies
    readonly property var mission: Missions.missionById(view.mission)
    readonly property var log: view.log.filter(entry => entry.text !== "").slice().reverse()
    signal closed()
    signal rulesRequested()
    signal settingsRequested()
    signal surrenderWanted()

    width: 2160; height: 1450
    Component.onCompleted: Input.hold(500)

    component Body: Label { wrapMode: Text.WordWrap; verticalAlignment: Text.AlignTop; font.pixelSize: 32; font.variableAxes: ({ wght: 550, wdth: 85 }) }

    MouseArea { anchors.fill: parent }
    Ground { }
    Rectangle { width: parent.width; height: 140; color: Style.C.steelDark }
    Key { objectName: "order.close"; x: Theme.margin; y: 16; width: 300; glyph: "left"; glyphSize: 40; text: "Zurück"; onClicked: sheet.closed() }
    Title { objectName: "order.title"; x: 388; y: 0; width: 1700; height: 140; size: 60; color: Style.C.white; text: I18n.tr(sheet.mission ? sheet.mission.name : "Auftrag") }

    Plate {
        x: 40; y: 170
        width: 1030; height: 1090
        title: "Auftrag"
        note: sheet.view.goal.now + " von " + sheet.view.goal.need
        Column {
            width: parent.width
            spacing: 18
            Row {
                spacing: 20
                Image { width: 96; height: 96; source: Qt.resolvedUrl("../../art/campaign/goal-" + sheet.view.goal.kind + ".svg"); sourceSize: Qt.size(96, 96) }
                Body { objectName: "order.goal"; width: 850; height: Math.max(96, implicitHeight); verticalAlignment: Text.AlignVCenter; font.pixelSize: 38; font.variableAxes: ({ wght: 750, wdth: 82 }); text: I18n.tr(sheet.view.goal.text) }
            }
            Body { objectName: "order.end"; width: parent.width; font.pixelSize: 32; color: Style.C.muted; text: I18n.tr(sheet.view.roundsLeft === 0 ? "Das ist die letzte Runde." : "Runde " + sheet.view.round + " von " + sheet.view.limit + ". Danach ist das Gefecht " + (["ueberleben", "verteidigen"].includes(sheet.view.goal.kind) && (sheet.view.goal.kills === null || sheet.view.goal.kills.now >= sheet.view.goal.kills.need) ? "vorbei." : "verloren.")) }
            Row {       // belongs to the victory, unlike the bonus goals
                visible: sheet.view.goal.kills !== null
                spacing: 18
                readonly property bool met: visible && sheet.view.goal.kills.now >= sheet.view.goal.kills.need
                Badge { width: 170; tone: parent.met ? "oliv" : "hell"; sign: parent.met ? "check" : ""; text: parent.met ? "erfüllt" : "nötig" }
                Body { objectName: "order.kills"; width: 780; text: I18n.tr(parent.visible ? sheet.view.goal.kills.text : "") }
            }
            Title { size: 36; color: Style.C.rust; text: I18n.tr("Zusatzziele") }
            Body { width: parent.width; font.pixelSize: 32; color: Style.C.muted; text: I18n.tr("Der Sieg bringt einen Stern, ein Zusatzziel den zweiten, alle drei den dritten.") }
            Repeater {
                model: sheet.view.extras
                Row {
                    required property var modelData
                    required property int index
                    spacing: 18
                    Badge {
                        width: 170
                        tone: parent.modelData.state === "erfuellt" ? "oliv" : parent.modelData.state === "verfehlt" ? "rost" : "hell"
                        sign: parent.modelData.state === "erfuellt" ? "check" : parent.modelData.state === "verfehlt" ? "cross" : ""
                        text: parent.modelData.state === "erfuellt" ? "erfüllt" : parent.modelData.state === "verfehlt" ? "verfehlt" : "offen"
                    }
                    Body { objectName: "order.extra." + parent.index; width: 780; text: I18n.tr(parent.modelData.text) }
                }
            }
            Title { visible: next.visible; size: 36; color: Style.C.rust; text: I18n.tr("Verstärkung") }
            Body { id: next; objectName: "order.next"; visible: sheet.view.next !== null; width: parent.width; text: I18n.tr(sheet.view.next ? sheet.view.next.text : "") }
            Title { size: 36; color: Style.C.rust; text: I18n.tr("Wetter: " + sheet.view.weather.name) }
            Body { objectName: "order.weather"; width: parent.width; text: I18n.tr(sheet.view.weather.text + (sheet.view.hazard === null ? "" : sheet.view.hazard.kind === "lava" ? " Wer in der Lava steht, verliert am Zugende Lebenspunkte." : " Wer im Wasser steht, verliert am Zugende Lebenspunkte.")) }
        }
    }
    Plate {
        x: 1100; y: 170
        width: 1020; height: 1250
        title: "Verlauf"
        note: "Neustes zuoberst"
        Body { visible: sheet.log.length === 0; width: parent.width; text: I18n.tr("Noch ist nichts geschehen.") }
        Column {
            id: log
            width: parent.width
            spacing: 14
            Repeater {
                model: sheet.log
                Item {
                    id: line
                    required property var modelData
                    required property int index
                    readonly property var who: sheet.view.tanks[modelData.by]
                    objectName: "log." + index
                    opacity: y + height <= log.parent.height ? 1 : 0      // whatever does not fit entirely is left out
                    width: log.width; height: Math.max(48, words.height)
                    Rectangle { x: 0; y: 4; width: 14; height: parent.height - 8; radius: 4; color: line.who.side === 1 ? Style.C.red : Style.C.green }
                    Label { x: 28; y: 2; width: 100; height: 40; font.pixelSize: 28; font.variableAxes: ({ wght: 700, wdth: 78 }); color: Style.C.muted; text: (I18n.isEnglish ? "Rd " : "R. ") + line.modelData.round }
                    Body { id: words; x: 124; width: parent.width - x; font.pixelSize: 32; lineHeight: 0.98; font.variableAxes: ({ wght: line.who.side === 1 ? 700 : 500, wdth: 82 }); text: I18n.tr(line.modelData.text) }
                }
            }
        }
    }
    Key { objectName: "rules.open"; x: 40; y: 1290; width: 327; height: 130; onDark: false; textSize: 38; text: "Spielregeln"; onClicked: sheet.rulesRequested() }
    Key { objectName: "settings.open"; x: 391; y: 1290; width: 327; height: 130; onDark: false; textSize: 38; text: "Einstellungen"; onClicked: sheet.settingsRequested() }
    Key { objectName: "surrender"; visible: !sheet.over; x: 742; y: 1290; width: 328; height: 130; onDark: false; tone: "rot"; textSize: 38; text: "Aufgeben"; onClicked: sheet.surrenderWanted() }
}
