import QtQuick
import "style.mjs" as Style

// Box of a bonus goal: empty open, with a check mark fulfilled, with a cross missed.
// Stars show only the mission rating, because not every bonus goal brings one of its own.
Rectangle {
    id: box
    property string mark: "offen"      // "offen", "erfuellt" or "verfehlt"
    width: 42; height: 42; radius: 6
    color: mark === "erfuellt" ? Style.C.oliveDark : Style.C.white
    border { width: 4; color: mark === "verfehlt" ? Style.C.red : Style.C.ink }
    Sign {
        visible: box.mark !== "offen"
        anchors.centerIn: parent
        width: 30; height: 30
        name: box.mark === "erfuellt" ? "check" : "cross"
        tint: box.mark === "erfuellt" ? Style.C.white : Style.C.red
    }
}
