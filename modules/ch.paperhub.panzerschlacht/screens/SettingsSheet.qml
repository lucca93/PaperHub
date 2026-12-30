import QtQuick
import PaperHub 1.4
import "../parts"
import "../parts/campaign"
import "../parts/campaign/style.mjs" as Style

// Settings, over the start page, the rule sheet of the duel or a battle of the campaign.
// Every choice applies immediately and stays saved. Owns nothing, Main.qml holds the values.
Item {
    id: sheet
    property bool playing: false        // over a running match: shows the pause
    property bool direct: false
    property string notice              // sits directly below the header, for instance a failed save
    signal directPicked(bool on)
    signal closed()
    signal pauseRequested()

    width: 2160; height: 1620

    // button as a picture, takes no tap
    component Sample: Rectangle {
        id: sample
        property string text
        width: 330; height: 150
        radius: 14
        color: Theme.red
        border.color: Style.C.ink
        border.width: 4
        Row {
            anchors.centerIn: parent
            spacing: 18
            Glyph { anchors.verticalCenter: parent.verticalCenter; width: 60; height: 60; name: "flame"; tint: Theme.white }
            Label { anchors.verticalCenter: parent.verticalCenter; font.pixelSize: 38; font.variableAxes: ({ wght: 750, wdth: 85 }); horizontalAlignment: Text.AlignHCenter; color: Theme.white; text: I18n.tr(sample.text) }
        }
    }

    Ground { }
    MouseArea { anchors.fill: parent }      // nothing underneath reachable
    Rectangle {
        width: 2160; height: 148
        color: Style.C.steelDark
        Rectangle { y: 134; width: parent.width; height: 14; color: Style.C.olive }
        Key { objectName: "settings.close"; x: Theme.margin; y: 16; width: 300; glyph: "left"; glyphSize: 40; text: "Zurück"; onClicked: sheet.closed() }
        Title { x: 388; y: 9; width: 900; height: Theme.touch; size: 60; color: Style.C.white; text: I18n.tr("Einstellungen") }
        Key { objectName: "settings.pause"; visible: sheet.playing; x: parent.width - width - Theme.margin; y: 16; width: 300; glyph: "pause"; glyphSize: 40; text: "Pause"; onClicked: sheet.pauseRequested() }
    }
    Notice { objectName: "settings.notice"; x: Theme.margin; y: 164; width: 2040; kind: "warnung"; text: sheet.notice }
    Plate {
        x: Theme.margin; y: 260
        width: 2040; height: 440
        title: "Direkt schiessen"
        note: "Gilt sofort, im Feldzug und im Duell"
        Segment {
            objectName: "settings.direct"
            width: 760
            size: 38
            gap: 24
            title: "Schuss ohne Bestätigung"
            options: [{ value: "ein", text: "Ein" }, { value: "aus", text: "Aus" }]
            value: sheet.direct ? "ein" : "aus"
            onPicked: value => sheet.directPicked(value === "ein")
        }
        Label {
            objectName: "settings.direct.about"
            y: 180; width: 860; height: 180
            verticalAlignment: Text.AlignTop
            wrapMode: Text.WordWrap
            font.pixelSize: 36
            text: I18n.tr(sheet.direct ? "«Feuer» schiesst sofort. Ein Tipp genügt, zurücknehmen lässt sich der Schuss nicht."
                : "«Feuer» lädt nur, erst «Schuss bestätigen» schiesst. So geht kein Schuss aus Versehen los.")
        }
        Label { x: 1000; height: 40; font.pixelSize: 32; font.variableAxes: ({ wght: 650, wdth: 90 }); color: Theme.muted; text: I18n.tr("So läuft ein Schuss ab") }
        Row {
            x: 1000; y: 70
            spacing: 30
            Sample { text: "Feuer" }
            Glyph { visible: !sheet.direct; anchors.verticalCenter: parent.verticalCenter; width: 72; height: 72; name: "right" }
            Sample { visible: !sheet.direct; width: 400; text: "Schuss\nbestätigen" }
        }
    }
}
