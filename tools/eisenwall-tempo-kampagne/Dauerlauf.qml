import QtQuick
import "@PARTS@"

// Creates and discards a page with twelve ever new tanks 60 times. Afterwards memory must not keep growing.
Item {
    id: probe
    width: 1400; height: 900
    readonly property var types: ["hirsch", "luchs", "kranich", "keiler", "korvin", "wisent"]
    property int round: 0
    Loader {
        id: stage
        anchors.fill: parent
        sourceComponent: Grid {
            columns: 4
            Repeater {
                model: 12
                TankArt {
                    required property int index
                    width: 320; height: 196
                    elevation: 5 + (probe.round * 12 + index) % 70 / 2
                    look: ({ type: probe.types[index % 6], paint: "sand", camo: index % 2 ? "raster" : "keine", tint: "rot", mounts: { modul: ["kran"] } })
                }
            }
        }
    }
    Timer {
        interval: 60; repeat: true; running: true
        onTriggered: {
            stage.active = false
            if (++probe.round > 60) { console.log("Finished after", probe.round - 1, "pages"); Qt.exit(0); return }
            stage.active = true
        }
    }
}
