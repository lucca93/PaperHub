import QtQuick
import PaperHub 1.4
import "../parts"
import "../parts/ui.mjs" as Ui

// Battle: header with both panels, playing field across the whole width, control desk.
// Draws only from view and terrain and reports intentions. The rules decide.
Rectangle {
    id: screen
    property var view
    property var terrain
    property var preview: []
    property var reach: ({ from: 0, to: 0 })
    property int stage: 0
    property var before: null       // { view, reach } before the shot, applies to header and desk until the result appears
    property bool over: false
    property string notice
    signal aimed(int angle)
    signal powered(int power)
    signal driveRequested(real x)
    signal loaded(string id)
    signal skillUsed(string id)
    signal fire(int turn)
    signal proceeded()
    signal rulesRequested()
    signal pauseRequested()

    property bool direct: false     // "Fire" shoots without confirmation
    property bool armed: false
    property string tray: ""        // "", "munition" or "faehigkeit"
    property real ghost: -1         // driving target while the finger drags on the tank
    property bool built: false      // The field only paints its terrain once its tiles exist
    readonly property var tank: view.tanks[view.active]
    readonly property bool busy: stage !== 0
    readonly property var told: busy && before ? before.view : view
    property var forecast: null     // forecast(x) of the match
    readonly property var ahead: ghost < 0 || !forecast ? null : forecast(Math.round(ghost))       // consequences of the drive that someone is dragging
    readonly property bool closed: over && !busy        // round decided and result visible
    readonly property int step: 20  // drive per tap on an arrow key, roughly a quarter of a tank length
    // Everything that changes the shot disarms it.
    readonly property string intent: [view.turn, view.phase, tank.angle, tank.power, tank.ammo, tank.x, tank.y, view.skillUsed].join()
    onIntentChanged: armed = false
    onBusyChanged: { armed = false; tray = "" }

    color: Theme.paper
    Component.onCompleted: built = true

    function shoot() { armed = false; fire(view.turn) }
    function clamped(x) { return Math.max(reach.from, Math.min(reach.to, x)) }

    // --- Header ---

    Repeater {
        model: 2
        PlayerPanel {
            required property int index
            objectName: "player." + index
            x: index === 0 ? 0 : 1150
            side: index
            tank: screen.told.tanks[index]
            active: !screen.closed && index === screen.told.active
        }
    }
    Item {
        x: 638; width: 512; height: 170
        Label { x: 6; y: 8; width: 114; height: 38; role: "caption"; font.pixelSize: 28; horizontalAlignment: Text.AlignHCenter; color: Theme.muted; text: I18n.tr("RUNDE") }
        Label { objectName: "round"; x: 6; y: 50; width: 114; height: 100; role: "title"; font.pixelSize: 60; horizontalAlignment: Text.AlignHCenter; text: I18n.tr(screen.told.round + "/" + screen.told.rounds) }
        Rectangle { x: 121; y: 24; width: 2; height: 118; color: Theme.line }
        Label { x: 124; y: 8; width: 126; height: 38; role: "caption"; font.pixelSize: 28; horizontalAlignment: Text.AlignHCenter; color: Theme.muted; text: I18n.tr("STAND") }
        Label { objectName: "score"; x: 124; y: 50; width: 126; height: 100; role: "title"; font.pixelSize: 60; horizontalAlignment: Text.AlignHCenter; text: I18n.tr(screen.told.score[0] + ":" + screen.told.score[1]) }
        Rectangle { x: 251; y: 24; width: 2; height: 118; color: Theme.line }
        WindGauge { x: 252; wind: screen.told.wind }
        Rectangle { x: 0; width: 6; height: 170; color: Theme.ink }
        Rectangle { x: 506; width: 6; height: 170; color: Theme.ink }
        Rectangle { y: 164; width: 512; height: 6; color: Theme.ink }
    }
    // "Pause" is at the top right as on every page of the game and stays reachable during a shot as well.
    Rectangle { x: 1788; y: 164; width: 372; height: 6; color: Theme.ink }
    Key { objectName: "pause"; x: 1800; y: 16; width: 300; onDark: false; glyph: "pause"; glyphSize: 40; text: "Pause"; onClicked: screen.pauseRequested() }

    // --- Playing field ---

    Field {
        id: field
        objectName: "field"
        y: 170; width: 2160; height: 1040
        view: screen.view
        terrain: screen.built ? screen.terrain : null
        range: screen.reach
        preview: screen.preview
        stage: screen.stage
        ghostX: screen.ghost
        toll: screen.ahead ? screen.ahead.fall + screen.ahead.danger : 0
        aiming: !screen.over
        locked: screen.busy || screen.over || screen.tray !== ""
        onAimed: angle => screen.aimed(angle)
        onAimFinished: angle => screen.aimed(angle)
        onDriveAimed: x => screen.ghost = screen.clamped(x)
        onDriveCanceled: screen.ghost = -1
        onDriveFinished: x => {
            const goal = screen.clamped(x)
            screen.ghost = -1
            if (Math.abs(goal - screen.tank.x) >= 1) screen.driveRequested(goal)
        }
    }

    // --- Desk ---

    BattleConsole {
        objectName: "console"
        y: 1210
        view: screen.told
        notice: screen.notice
        armed: screen.armed
        busy: screen.busy
        over: screen.closed
        reach: screen.busy && screen.before ? screen.before.reach : screen.reach
        ahead: screen.ahead
        onDriven: way => screen.driveRequested(screen.clamped(screen.tank.x + way * screen.step))
        onAmmoWanted: { screen.armed = false; screen.tray = "munition" }
        onSkillWanted: { screen.armed = false; screen.tray = "faehigkeit" }
        onTurned: angle => screen.aimed(angle)
        onPowered: power => screen.powered(power)
        onArmRequested: if (screen.direct) screen.shoot(); else screen.armed = true
        onDisarmed: screen.armed = false
        onConfirmed: screen.shoot()
        onProceeded: screen.proceeded()
        onRulesRequested: screen.rulesRequested()
    }
    Loader {
        objectName: "tray"
        y: 1210
        active: screen.tray !== ""
        sourceComponent: AmmoPicker {
            mode: screen.tray
            tank: screen.tank
            wish: screen.view.wish
            skillUsed: screen.view.skillUsed
            onLoaded: id => screen.loaded(id)
            onUsed: id => { screen.tray = ""; screen.skillUsed(id) }
            onClosed: screen.tray = ""
        }
    }
}
