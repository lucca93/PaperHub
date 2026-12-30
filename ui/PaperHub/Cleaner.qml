import QtQuick
import PaperHub.Host 1.0

// Display cleaning. A neutral view must already be set before the call.
//   page    normal page change: flash refresh according to the setting
//   secret  after secret content: black, white, neutral view, refresh
// Input is locked during cleaning.
Rectangle {
    id: cleaner
    property bool running: false
    property real pace: 1       // Tests set 0
    property string level
    property int stage: 0
    property var callbacks: []
    readonly property int refreshEvery: Prefs.refreshEvery
    property int pageRequests: 0
    onRefreshEveryChanged: pageRequests = 0
    readonly property var plan: level === "secret"
        ? [["black", 650], ["white", 650], ["", 350], ["BlinkNow", 1500]]
        : [["", 250], ["BlinkNow", 500]]
    anchors.fill: parent
    visible: false
    z: 1000

    // A running cleaning also covers ordinary requests. Only a new thorough
    // cleaning starts the thorough sequence from the beginning.
    function clean(which, done) {
        if (which === "secret") {
            pageRequests = 0
            begin("secret", done)
        } else if (running) {
            if (done) callbacks.push(done)
        } else if (pageDue()) {
            begin("page", done)
        } else {
            Input.hold(500)
            if (done) Qt.callLater(() => done())
        }
    }
    function pageDue() {
        if (refreshEvery === 0 || ++pageRequests < refreshEvery) return false
        pageRequests = 0
        return true
    }
    function schedulePage() {
        if (!running && pageDue()) Display.ghostControl("BlinkLater")
    }
    function cleanImportant() {
        pageRequests = 0
        if (!running || level !== "secret") begin("page")
    }
    function begin(which, done) {
        level = which
        if (done) callbacks.push(done)
        running = true
        stage = 0
        advance()
    }
    function advance() {
        if (stage >= plan.length) {
            running = false
            visible = false
            const finished = callbacks
            callbacks = []
            for (const done of finished) done()
            return
        }
        const [step, duration] = plan[stage++]
        visible = step === "black" || step === "white"
        if (visible) color = step
        else if (step !== "") Display.ghostControl(step)
        const wait = Math.round(duration * pace)
        Input.hold(wait + 150)
        clock.interval = wait
        clock.restart()
    }
    Timer { id: clock; onTriggered: cleaner.advance() }
    MouseArea { anchors.fill: parent }
}
