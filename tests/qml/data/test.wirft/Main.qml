import QtQuick
import PaperHub 1.0

// Loads correctly, but throws an exception on start.
GameModule {
    function start(resume) { throw new Error("Absicht") }
    Rectangle { anchors.fill: parent; color: Theme.red }
}
