import QtQuick
import PaperHub 1.4
import "../palette.mjs" as Palette
import "style.mjs" as Style

// Situation picture of a mission: landscape, in front of it all participants side by side on the ground.
// No image of the real battlefield, only who is waiting there and in which order.
//   figures  [{ kind: "panzer" | "bau", look, build, side, size, name, tag, mine }], from left to right
//   captions true = names in the ground, figures tappable (picked). backdrop false = colour areas only, draws faster
Rectangle {
    id: scene
    property string land
    property string weather             // Id from weather.mjs, empty = clear
    readonly property string veil: ({ nacht: "#CC1E3350", nebel: "#80DDE4E6", sandsturm: "#80E0A34A", asche: "#8076706E" })[weather] || ""
    property var figures: []
    property bool captions: false
    property bool backdrop: true
    property int chosen: -1
    property int groundHeight: captions ? 124 : 44
    readonly property var palette: Palette.paletteOf(land)
    readonly property int ground: height - groundHeight
    readonly property real cell: figures.length > 0 ? (width - 16) / figures.length : width
    readonly property real most: figures.reduce((sum, figure) => Math.max(sum, figure.size || 1), 1)
    // All at the same scale, as large as width and height allow
    readonly property real zoom: Math.min(1.7, 0.86 * cell / (144 * most), (ground - 40) / (112 * most))
    signal picked(int index)

    color: palette.sky
    border.color: Style.C.ink
    border.width: 4
    Item {
        x: 4; y: 4; width: parent.width - 8; height: parent.height - 8
        clip: true
        Image {
            // The illustrated strip lies in the top third of the drawing and should reach down to the ground
            readonly property real grow: Math.max(scene.width / 2160, scene.ground / 660)
            visible: scene.backdrop
            width: 2160 * grow; height: 1040 * grow
            x: (parent.width - width) / 2; y: scene.ground - 660 * grow
            source: scene.backdrop && scene.land !== "" ? Qt.resolvedUrl("../../art/land-" + scene.land + ".svg") : ""
            sourceSize: Qt.size(Math.ceil(width), Math.ceil(height))
        }
        // Weather that changes visibility lies over the landscape and behind the figures.
        Rectangle { visible: scene.veil !== ""; width: parent.width; height: scene.ground; color: scene.veil === "" ? "transparent" : scene.veil }
        Rectangle { visible: scene.weather === "nacht"; x: parent.width - 96; y: 26; width: 60; height: 60; radius: 30; color: "#FFF1BF"; border.color: Style.C.ink; border.width: 4 }
        Repeater {      // Stars, flakes or ash
            model: ["nacht", "schnee", "asche"].includes(scene.weather) ? 14 : 0
            Rectangle {
                required property int index
                x: (index * 197 + 61) % Math.max(1, scene.width - 120); y: 14 + (index * 71) % Math.max(1, scene.ground - 90)
                width: scene.weather === "nacht" ? 8 : 12; height: width; radius: width / 2
                color: scene.weather === "asche" ? Style.C.steelDark : Style.C.white
                border.color: Style.C.steel; border.width: scene.weather === "schnee" ? 2 : 0
            }
        }
        Repeater {      // Banks of fog
            model: scene.weather === "nebel" ? 4 : 0
            Rectangle {
                required property int index
                x: index % 2 * scene.width * 0.3 - 60; y: scene.ground * (0.2 + index * 0.2)
                width: scene.width * 0.8; height: scene.ground * 0.11; radius: height / 2
                color: "#D9F4F7F8"
            }
        }
        Rectangle { y: scene.ground - 4; width: parent.width; height: parent.height - y; color: scene.palette.soil }
        Rectangle { y: scene.ground - 4; width: parent.width; height: 18; color: scene.palette.soilTop }
        Rectangle { y: scene.ground - 6; width: parent.width; height: 4; color: Style.C.ink }
    }
    Repeater {
        model: scene.figures
        Item {
            id: figure
            required property var modelData
            required property int index
            readonly property bool chosen: index === scene.chosen
            readonly property bool tank: modelData.kind === "panzer"
            objectName: "figure." + index
            x: 8 + index * scene.cell; width: scene.cell; height: scene.height
            TankArt {
                visible: figure.tank
                width: 144 * (figure.modelData.size || 1) * scene.zoom; height: width * 176 / 288
                x: (parent.width - width) / 2; y: scene.ground - height + 4
                look: figure.tank ? figure.modelData.look : null
                mirrored: figure.modelData.side === 1
            }
            BuildView {
                visible: !figure.tank
                x: parent.width / 2; y: scene.ground
                scale: Math.min(1.25, scene.zoom)
                transformOrigin: Item.TopLeft
                kind: figure.tank ? "" : figure.modelData.build
                side: figure.modelData.side
            }
            Rectangle {     // Your own tank carries a flat label without a frame: it cannot be tapped
                visible: scene.captions
                x: 6; y: scene.ground + 12; width: parent.width - 12; height: scene.groundHeight - 22
                radius: 8
                color: figure.modelData.mine ? Style.C.oliveDark : figure.chosen ? Style.C.yellow : Style.C.sandLight
                border.color: touch.pressed ? Style.C.white : Style.C.ink
                border.width: figure.modelData.mine ? 0 : figure.chosen ? 7 : 4
                Label {
                    x: 8; y: figure.modelData.tag ? 8 : 0; width: parent.width - 16; height: figure.modelData.tag ? 46 : parent.height
                    horizontalAlignment: Text.AlignHCenter
                    wrapMode: figure.modelData.tag ? Text.NoWrap : Text.WordWrap
                    fontSizeMode: Text.Fit
                    font.pixelSize: 34
                    minimumPixelSize: 28
                    lineHeight: 0.88
                    font.variableAxes: ({ wght: 750, wdth: figure.modelData.name.length > 11 ? 62 : 78 })
                    color: figure.modelData.mine ? Style.C.white : Style.C.ink
                    text: I18n.tr(Theme.unbroken(figure.modelData.name))
                }
                Label {
                    visible: text !== ""
                    x: 8; y: 52; width: parent.width - 16; height: 40
                    horizontalAlignment: Text.AlignHCenter
                    font.pixelSize: 28
                    font.variableAxes: ({ wght: 550, wdth: 72 })
                    fontSizeMode: Text.HorizontalFit
                    minimumPixelSize: 28
                    color: figure.modelData.mine ? Style.C.white : Style.C.ink
                    text: I18n.tr(figure.modelData.tag || "")
                }
            }
            MouseArea { id: touch; objectName: "tap"; anchors.fill: parent; anchors.leftMargin: 6; anchors.rightMargin: 6; visible: scene.captions; enabled: !figure.modelData.mine; onClicked: scene.picked(figure.index) }
        }
    }
}
