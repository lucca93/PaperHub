import QtQuick
import PaperHub 1.4
import "../rules/arsenal.mjs" as Arsenal
import "../rules/lands.mjs" as Lands
import "../rules/match.mjs" as Rules
import "../rules/tanks.mjs" as Tanks
import "../parts"
import "../parts/ui.mjs" as Ui

// Game rules of the duel in three pages, over the setup or the battle. Changes nothing in the match.
// All numbers come from the rules. The buttons are where there is nothing to tap underneath, neither in
// the setup nor in the battle.
Rectangle {
    id: sheet
    property bool playing: false        // over a running match
    property bool direct: false         // "Fire" shoots without confirmation
    property int step: 1
    signal closed()
    signal settingsRequested()
    signal pauseRequested()
    readonly property int span: 664     // width of a card on the first page
    function lossOf(kind) {
        for (const land of Lands.LANDS) if (land.hazard && land.hazard.kind === kind) return land.hazard.damage
        return 0
    }
    readonly property var least: Tanks.TANKS.reduce((a, b) => b.reach < a.reach ? b : a)
    readonly property var most: Tanks.TANKS.reduce((a, b) => b.reach > a.reach ? b : a)
    readonly property var moon: Lands.LANDS.reduce((a, b) => b.gravity < a.gravity ? b : a)
    readonly property int scene: step       // every sheet is a new picture, Main.qml cleans for it

    color: Theme.paper
    MouseArea { anchors.fill: parent }      // nothing underneath reachable

    // --- Header ---

    Key { objectName: "rules.close"; x: Theme.margin; y: 16; width: 300; onDark: false; glyph: "left"; glyphSize: 40; text: "Zurück"; onClicked: sheet.closed() }
    Label { x: 388; y: 16; width: 390; height: Theme.touch; role: "title"; text: I18n.tr("Spielregeln") }
    Key { objectName: "rules.settings"; x: 790; y: 16; width: 300; onDark: false; text: "Einstellungen"; onClicked: sheet.settingsRequested() }
    Key { objectName: "rules.pause"; visible: sheet.playing; x: parent.width - width - Theme.margin; y: 16; width: 300; onDark: false; glyph: "pause"; glyphSize: 40; text: "Pause"; onClicked: sheet.pauseRequested() }
    Repeater {
        model: ["Ablauf", "Arsenal", "Länder"]
        Rectangle {
            id: tab
            required property string modelData
            required property int index
            readonly property bool chosen: sheet.step === index + 1
            objectName: "rules.page." + (index + 1)
            x: 1110 + index * 224; y: 16
            width: 200; height: Theme.touch
            radius: 12
            color: chosen ? Theme.ink : tabTouch.pressed ? Theme.mist : Theme.white
            border.color: Theme.ink
            border.width: 4
            Label { anchors.fill: parent; horizontalAlignment: Text.AlignHCenter; font.pixelSize: 38; font.variableAxes: ({ wght: 700, wdth: 85 }); color: tab.chosen ? Theme.white : Theme.ink; text: I18n.tr(tab.modelData) }
            MouseArea { id: tabTouch; objectName: "tap"; anchors.fill: parent; enabled: !tab.chosen; onClicked: sheet.step = tab.index + 1 }
        }
    }

    Loader { x: 60; y: 172; width: 2040; sourceComponent: [course, arsenal, lands][sheet.step - 1] }

    // card with picture at the top, below it number, title and text
    component Card: Rectangle {
        id: card
        property int nr
        property string title
        property string text
        default property alias scene: stageArea.data
        width: sheet.span; height: 690
        color: Theme.white
        border.color: Theme.ink
        border.width: 4
        Rectangle { x: 4; y: 4; width: parent.width - 8; height: 316; color: Theme.mist; Item { id: stageArea; anchors.fill: parent } }
        Rectangle { y: 320; width: parent.width; height: 4; color: Theme.ink }
        Rectangle {
            x: 26; y: 344; width: 60; height: 60; radius: 30
            color: Theme.ink
            Label { anchors.centerIn: parent; font.pixelSize: 38; font.variableAxes: ({ wght: 800, wdth: 85 }); color: Theme.white; text: I18n.tr(card.nr) }
        }
        Label { x: 104; y: 342; width: parent.width - x - 20; height: 64; role: "heading"; font.pixelSize: 46; text: I18n.tr(card.title) }
        Label { x: 28; y: 414; width: parent.width - 48; height: 266; verticalAlignment: Text.AlignTop; wrapMode: Text.WordWrap; font.pixelSize: 32; lineHeight: 1.02; font.variableAxes: ({ wght: 450, wdth: 88 }); text: I18n.tr(card.text) }
    }
    component Soil: Item {      // ground under a tank
        property int level: 250
        anchors.fill: parent
        Rectangle { y: parent.level; width: parent.width; height: parent.height - y; color: "#7cc043" }
        Rectangle { y: parent.level; width: parent.width; height: 6; color: Theme.ink }
    }
    component Plate: Rectangle {        // picture of a button, takes no tap
        property string text
        property string glyph
        radius: 14
        color: Theme.red
        border.color: Theme.ink
        border.width: 5
        Row {
            anchors.centerIn: parent
            spacing: 14
            Glyph { anchors.verticalCenter: parent.verticalCenter; width: 48; height: 48; name: parent.parent.glyph; tint: Theme.white }
            Label { anchors.verticalCenter: parent.verticalCenter; font.pixelSize: 32; font.variableAxes: ({ wght: 750, wdth: 82 }); color: Theme.white; text: I18n.tr(parent.parent.text) }
        }
    }

    // --- Page 1: sequence of a turn ---

    Component {
        id: course
        Grid {
            columns: 3
            spacing: 24
            Card {
                nr: 1; title: "Ziel"
                text: "Zerstöre den anderen Panzer. " + "Nach " + Rules.TURN_LIMIT + " Zügen gewinnt,"
                    + " wer anteilig mehr Lebenspunkte hat. Wer beginnt, startet mit " + Rules.STARTER_HANDICAP + " weniger. Wer verliert, beginnt die nächste Runde."
                Soil {}
                TankPortrait { x: 24; y: 254 - height; zoom: 1.7; type: "keiler"; tint: "rot" }
                TankPortrait { x: parent.width - width - 24; y: 254 - height; zoom: 1.7; type: "keiler"; tint: "blau"; mirrored: true }
                Glyph { anchors.horizontalCenter: parent.horizontalCenter; y: 34; width: 90; height: 90; name: "aim" }
            }
            Card {
                nr: 2; title: "Fahren"
                text: "Ziehe am Panzer oder tippe auf die Pfeile. Je Zug fährt er " + sheet.least.reach + " (" + sheet.least.name + ") bis " + sheet.most.reach + " Meter (" + sheet.most.name
                    + "). Der Treibstoff muss für die ganze Runde reichen, bergauf braucht es mehr."
                Soil {}
                TankPortrait { anchors.horizontalCenter: parent.horizontalCenter; y: 254 - height; zoom: 1.9; type: "luchs"; tint: "gruen" }
                Glyph { x: 40; y: 130; width: 96; height: 96; name: "left" }
                Glyph { x: parent.width - width - 40; y: 130; width: 96; height: 96; name: "right" }
            }
            Card {
                nr: 3; title: "Munition"
                text: "Wähle ein Geschoss. Starke Geschosse sind knapp, der Vorrat gilt je Runde. Mit Fähigkeiten hast du zusätzlich " + Arsenal.SKILLS.length + " Hilfen, höchstens eine je Zug. Mehr dazu auf der Seite «Arsenal»."
                Repeater {
                    model: Arsenal.AMMO
                    Image {
                        required property var modelData
                        required property int index
                        x: 48 + index % 4 * 148; y: 28 + Math.floor(index / 4) * 142
                        width: 116; height: 116
                        source: Qt.resolvedUrl("../art/ammo-" + modelData.id + ".svg")
                        sourceSize: Qt.size(116, 116)
                    }
                }
            }
            Card {
                nr: 4; title: "Zielen"
                text: "Ziehe über dem Boden, das Rohr folgt. Mit − und + stellst du genau ein, die Taste darunter dreht das Rohr auf die andere Seite. Die Punkte zeigen nur den Anfang der Flugbahn."
                Soil {}
                TankPortrait { x: 60; y: 254 - height; zoom: 1.7; elevation: 40; type: "wisent"; tint: "gelb" }
                Repeater {
                    model: 7
                    Rectangle { required property int index; x: 306 + index * 38; y: 120 - index * 17 + index * index * 1.4; width: 14; height: 14; radius: 7; color: Theme.ink; border.color: Theme.white; border.width: 2 }
                }
                Rectangle { x: 568; y: 24; width: 64; height: 64; radius: 32; color: Theme.gold; border.color: Theme.ink; border.width: 5 }
            }
            Card {
                nr: 5; title: "Stärke und Wind"
                text: "Stelle die Stärke mit dem Schieber ein, von " + ruler.minimum + " bis " + ruler.maximum + ". Der Wind schiebt das Geschoss in Pfeilrichtung und ändert sich mit jedem Zug ein wenig."
                WindGauge { anchors.horizontalCenter: parent.horizontalCenter; y: 6; wind: 4 }
                Rectangle {
                    x: 40; y: 180; width: parent.width - 80; height: 120; radius: 12
                    color: Theme.ink
                    PowerSlider { id: ruler; enabled: false; x: 16; y: 8; width: parent.width - 32; value: 65 }
                }
            }
            Card {
                nr: 6; title: "Feuer"
                text: (sheet.direct ? "«Feuer» schiesst sofort, so steht es in den Einstellungen." : "«Feuer» lädt nur, erst «Schuss bestätigen» schiesst.") + " Zurücknehmen lässt sich das nicht. Danach ist die andere Person am Zug. Die Bahn des Schusses bleibt sichtbar."
                Plate { x: sheet.direct ? 232 : 60; y: 112; width: 200; height: 130; glyph: "flame"; text: "Feuer" }
                Glyph { visible: !sheet.direct; x: 272; y: 144; width: 64; height: 64; name: "right" }
                Plate { visible: !sheet.direct; x: 346; y: 112; width: 276; height: 130; glyph: "flame"; text: "Schuss\nbestätigen" }
            }
        }
    }

    // --- Page 2: ammunition and abilities ---

    component Entry: Rectangle {
        id: entry
        property url picture
        property string title
        property string note
        property string facts
        readonly property bool wordy: facts === ""      // without numbers the whole space below the picture belongs to the text
        color: Theme.white
        border.color: Theme.ink
        border.width: 3
        Image { x: 14; y: 18; width: 92; height: 92; source: entry.picture; sourceSize: Qt.size(92, 92) }
        Label { x: 116; y: 14; width: entry.width - x - 6; height: entry.wordy ? 104 : 48; wrapMode: entry.wordy ? Text.WordWrap : Text.NoWrap; font.pixelSize: entry.wordy ? 28 : 36; fontSizeMode: entry.wordy ? Text.FixedSize : Text.HorizontalFit; minimumPixelSize: 28; font.variableAxes: ({ wght: 750, wdth: entry.wordy ? 70 : 75 }); text: I18n.tr(entry.title) }
        Label { x: entry.wordy ? 20 : 116; y: entry.wordy ? 130 : 62; width: entry.width - x - 12; height: entry.wordy ? 160 : 116; verticalAlignment: Text.AlignTop; wrapMode: Text.WordWrap; font.pixelSize: 32; lineHeight: 0.95; font.variableAxes: ({ wght: 450, wdth: 80 }); text: I18n.tr(entry.note) }
        Label { visible: text !== ""; x: 18; y: entry.height - 96; width: entry.width - 30; height: 84; font.pixelSize: 28; lineHeight: 0.95; font.variableAxes: ({ wght: 650, wdth: 74 }); color: Theme.petrol; text: I18n.tr(entry.facts) }
    }
    Component {
        id: arsenal
        Column {
            spacing: 20
            Label { width: 2040; height: 56; role: "heading"; text: I18n.tr("Munition") }
            Grid {
                columns: 4
                spacing: 20
                Repeater {
                    model: Arsenal.AMMO
                    Entry {
                        required property var modelData
                        width: 495; height: 326
                        picture: Qt.resolvedUrl("../art/ammo-" + modelData.id + ".svg")
                        title: modelData.name
                        note: modelData.note
                        facts: (modelData.harmless ? "Kein Schaden" : "Volltreffer " + modelData.direct + ", Nähe bis " + modelData.blast)
                            + (modelData.fan ? ", je Geschoss" : modelData.split ? ", je Ladung" : "")
                            + "\nVorrat: " + (modelData.stock < 0 ? "unbegrenzt" : modelData.stock) + ", knapp " + modelData.scarce
                    }
                }
            }
            Label { width: 2040; height: 56; role: "heading"; text: I18n.tr("Fähigkeiten, jede einmal je Runde") }
            Row {
                spacing: 20
                Repeater {
                    model: Arsenal.SKILLS
                    Entry {
                        required property var modelData
                        width: 392; height: 300
                        picture: Qt.resolvedUrl("../art/skill-" + modelData.id + ".svg")
                        title: modelData.name
                        note: modelData.note
                    }
                }
            }
            Label { width: 2040; height: 100; wrapMode: Text.WordWrap; font.pixelSize: 32; color: Theme.muted; text: I18n.tr("Der Schaden sinkt mit dem Abstand zum Einschlag, Panzerung mindert ihn. Auch eigene Geschosse verletzen dich, wenn sie zu nah einschlagen. «Knapp» gilt mit der Einstellung «Vorrat knapp».") }
        }
    }

    // --- Page 3: battlefields ---

    Component {
        id: lands
        Column {
            spacing: 24
            Grid {
                columns: 4
                spacing: 20
                Repeater {
                    model: Lands.LANDS
                    Rectangle {
                        id: plate
                        required property var modelData
                        width: 495; height: 500
                        color: Theme.white
                        border.color: Theme.ink
                        border.width: 4
                        Image { x: 4; y: 4; width: 487; height: 280; source: Qt.resolvedUrl("../art/thumb-" + plate.modelData.id + ".svg"); sourceSize: Qt.size(487, 304); fillMode: Image.PreserveAspectCrop }
                        Rectangle { y: 284; width: parent.width; height: 4; color: Theme.ink }
                        Label { x: 20; y: 296; width: 460; height: 54; font.pixelSize: 38; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 30; font.variableAxes: ({ wght: 750, wdth: 80 }); text: I18n.tr(plate.modelData.name) }
                        Label { x: 20; y: 352; width: 460; height: 136; verticalAlignment: Text.AlignTop; wrapMode: Text.WordWrap; font.pixelSize: 32; lineHeight: 0.98; font.variableAxes: ({ wght: 450, wdth: 85 }); text: I18n.tr(plate.modelData.note) }
                    }
                }
            }
            Rectangle {
                width: 2040; height: 370
                color: Theme.ink
                Column {
                    x: 40; y: 26
                    spacing: 12
                    Repeater {
                        model: [
                            { sign: "star", text: "Jeder Einschlag reisst einen Krater. Loser Boden rutscht nach, Fels und Häuser halten, solange sie Halt haben." },
                            { sign: "drive", text: "Verliert ein Panzer den Boden, rutscht oder stürzt er. Ein tiefer Sturz kostet Lebenspunkte." },
                            { sign: "flame", text: "Wer am Ende des eigenen Zugs in der Lava steht, verliert " + sheet.lossOf("lava") + " Lebenspunkte, im Wasser " + sheet.lossOf("wasser") + "." },
                            { sign: "power", text: sheet.moon.name + ": nur " + Math.round(sheet.moon.gravity * 100) + " % der Schwerkraft. Nimm deutlich weniger Stärke." }
                        ]
                        Item {
                            required property var modelData
                            width: 1960; height: 70
                            Glyph { y: 11; width: 48; height: 48; name: parent.modelData.sign; tint: Theme.gold }
                            Label { x: 76; width: 1880; height: 70; wrapMode: Text.WordWrap; font.pixelSize: 32; font.variableAxes: ({ wght: 500, wdth: 88 }); color: Theme.white; text: I18n.tr(parent.modelData.text) }
                        }
                    }
                }
            }
        }
    }
}
