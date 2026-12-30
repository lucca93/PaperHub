import QtQuick
import "tankart"

// Picture of a ware from shoplist.mjs. code = type and appearance in one text: "part:{…}", "tank:{…}", "shell:brand", empty = none.
// As text it stays the same after a purchase, and only what looks different is repainted.
Loader {
    id: view
    property string code
    readonly property string art: code.split(":")[0]
    sourceComponent: art === "part" ? part : art === "tank" ? tank : art === "shell" ? shell : null

    // When the type changes, the old picture still lives for a moment, so each one checks whether it is meant.
    function faceOf(code, kind) {
        return code.startsWith(kind + ":") ? code.slice(kind.length + 1) : ""
    }

    Component {
        id: part
        PartPicture {
            readonly property string face: view.faceOf(view.code, "part")
            readonly property var it: face === "" ? ({ slot: "", look: "", id: "" }) : JSON.parse(face)
            slot: it.slot; look: it.look; part: it.id
        }
    }
    Component {
        id: tank
        Item {
            readonly property string face: view.faceOf(view.code, "tank")
            // Barrel and antennas jut out of the grid, so room is left at the top and front.
            TankArt { x: parent.width * 0.02; y: parent.height * 0.16; width: parent.width * 0.88; height: parent.height * 0.84; look: parent.face === "" ? null : JSON.parse(parent.face) }
        }
    }
    Component {
        id: shell
        Image {
            readonly property string face: view.faceOf(view.code, "shell")
            fillMode: Image.PreserveAspectFit
            sourceSize: Qt.size(160, 160)
            source: face === "" ? "" : Qt.resolvedUrl("../../art/campaign/shell-" + face + ".svg")
        }
    }
}
