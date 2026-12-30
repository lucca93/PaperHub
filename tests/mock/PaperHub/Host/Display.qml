pragma Singleton
import QtQuick
QtObject {
    property bool epaper: false
    property bool available: false
    property var details: ({})
    property var calls: []
    signal probed()
    function ghostControl(mode) { calls.push(mode); return available }
    function setMode(item, mode) { return false }
}