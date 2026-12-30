pragma Singleton
import QtQuick
QtObject {
    id: input
    property string device: "Finger"
    property bool markerAvailable: true
    property var holds: []
    // With locking = true the block works as on the tablet for its duration: the area in ShellCase
    // then swallows every press. Without it hold() only records.
    property bool locking: false
    property bool blocked: false
    property Timer release: Timer { onTriggered: input.blocked = false }
    signal pressed(string device, real x, real y)
    signal activity(bool marker)
    function hold(ms) {
        holds.push(ms)
        if (!locking) return
        release.interval = Math.max(ms, blocked ? release.interval : 0)
        blocked = true
        release.restart()
    }
    function held() { return blocked }
    function reset() { holds = []; locking = false; blocked = false; release.stop() }
}