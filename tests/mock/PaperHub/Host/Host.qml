pragma Singleton
import QtQuick
// Substitute for the C++ services in UI tests on the PC.
QtObject {
    readonly property string version: "1.6.1"
    readonly property string firmware: "3.30.0.121"
    property bool gestureReady: false
    readonly property string api: "1.5"
    readonly property string qtVersion: "6.10.3"
    property bool selfTest: false
    property int exits: 0
    property var notes: []
    function exitToRemarkable() { exits++ }
    function note(key, value) { notes.push(key + "=" + value) }
}
