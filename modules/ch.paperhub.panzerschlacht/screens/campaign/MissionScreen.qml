import QtQuick
import PaperHub 1.0
import PaperHub.Host 1.0
import "../../parts"
import "../../parts/campaign"
import "../../parts/campaign/gefecht.mjs" as Words

// Battle of the campaign: header with task, playing field across the whole width, desk. Draws only from view and
// terrain and reports intentions, the rules decide. Controls like BattleScreen in the duel.
//
// SEQUENCE, controlled by Campaign.qml
//   own shot         before = state before it, stage 1 trajectory, 2 impact, 0 result
//   opponent         thinking = true while computing. Drive and ability: only set view and terrain, one screen change.
//                    Shot: before = state before it, straight to stage 2, then 0, so two screen changes.
//   order            set before and stage before view and terrain, for the result stage = 0 last
//   locked           no input. If an opponent is to move, the page locks on its own
//   over             battle decided: the field stays, proceeded() leads to the evaluation
Rectangle {
    id: screen
    property var view
    property var terrain
    property var preview: []
    property var reach: ({ from: 0, to: 0, shotFrom: 0, shotTo: 0 })
    property int stage: 0
    property var before: null       // { view, reach }
    property bool over: false
    property string notice
    property var forecast: null     // forecast(x) of the battle
    property bool locked: false
    property bool thinking: false
    property var dialog
    signal aimed(int angle)
    signal powered(int power)
    signal loaded(string id)
    signal driveRequested(real x)
    signal abilityUsed(string kind)
    signal fire(int turn)
    signal turnEnded(int turn)
    signal proceeded()
    signal surrendered()
    signal rulesRequested()
    signal settingsRequested()
    signal pauseRequested()

    property string alarm           // save error, is also shown during the opponents' turns
    property bool direct: false     // "Fire" shoots without confirmation
    property bool armed: false
    property string tray: ""        // "", "geschoss" or "faehigkeit"
    property string sheet: ""       // "", "einheiten" or "auftrag"
    property int leafed: 0          // pages in panel and list, for the cleaning
    readonly property string scene: [sheet, leafed].join()
    property int picked: -1         // unit that is selected in the panel
    property real ghost: -1
    property bool built: false
    readonly property bool busy: stage !== 0
    readonly property var told: busy && before ? before.view : view
    readonly property var tank: Words.ownOf(view)
    readonly property bool closed: over && !busy
    readonly property bool foesTurn: !closed && told.phase === "zug" && !told.tanks[told.active].own
    readonly property bool free: !busy && !over && !locked && !foesTurn
    readonly property int step: 20
    // Cost and hazard at the driving target. The whole drive is recalculated for this, so only once the finger rests.
    property var ahead: null
    onGhostChanged: {
        ahead = null
        if (ghost < 0) return
        stirred = rest.running      // already running: wait once more after it expires
        rest.start()
    }
    property bool stirred: false
    // Consequences of the two arrow keys. Angle and power change nothing, so only what is in whereabouts counts.
    property var leftTrip: null
    property var rightTrip: null
    readonly property string whereabouts: [!!forecast, foesTurn, over, view.turn, tank.x, tank.y, tank.ap, tank.fuel, tank.reachLeft,
        reach.from, reach.to, terrain ? terrain.revision : 0, view.hazard ? view.hazard.level : 0].join()
    onWhereaboutsChanged: weighTrips()
    onBusyChanged: weighTrips()
    // Everything that changes the shot disarms it.
    readonly property string intent: [view.turn, view.phase, tank.angle, tank.power, tank.ammo, tank.x, tank.y, tank.ap].join()
    onIntentChanged: { armed = false; noteCannon() }
    // Last choice of the main weapon, the switch back from the secondary weapon leads there. Empty after loading a save.
    property var cannon: ({ ammo: "", power: 0 })
    property bool second: false     // the secondary weapon was loaded last
    property bool picking: false    // someone is choosing themselves right now
    property bool owed: false       // The secondary weapon is empty, the rules have loaded a substitute: the old choice returns once the page is free
    onFreeChanged: { if (free && owed) Qt.callLater(giveBack); armed = false; tray = ""; ghost = -1; if (sheet !== "") sheet = "" }

    width: 2160; height: 1620
    color: Theme.paper
    Component.onCompleted: { built = true; weighTrips(); noteCannon() }
    Timer {
        id: rest
        interval: 120
        onTriggered: {
            if (screen.stirred) { screen.stirred = false; start() }
            else if (screen.ghost >= 0 && screen.forecast) screen.ahead = screen.forecast(Math.round(screen.ghost))
        }
    }

    function shoot() { armed = false; fire(view.turn) }
    function noteCannon() {
        const before = second
        second = tank.ammo === Words.SECOND
        if (second) return
        if (!picking && (owed || before && cannon.ammo !== "" && tank.weapon.left === 0)) { owed = true; return }
        cannon = { ammo: tank.ammo, power: tank.power }
    }
    function giveBack() {
        if (!free || !owed) return
        const old = cannon
        owed = false
        choose(tank.stock[old.ammo] ? old.ammo : tank.ammo, old.power, tank.power === tank.weapon.maxPower)
    }
    // Some secondary weapons limit the power. If nobody has changed it since, the old one applies again afterwards.
    function choose(id, power, cut) {
        picking = true
        owed = false
        if (tank.ammo !== id) loaded(id)
        if (cut && power > tank.power && tank.ammo === id) powered(power)
        noteCannon()
        picking = false
    }
    function pick(id) { choose(id, cannon.power, tank.ammo === Words.SECOND && tank.power === tank.weapon.maxPower) }
    function swapGun() {
        const next = Words.swapOf(tank, cannon.ammo)
        if (next === null || !next.open) return
        armed = false
        pick(next.id)
        Input.hold(300)     // a double tap does not switch straight back
    }
    function clamped(x) { return Math.max(reach.from, Math.min(reach.to, x)) }
    // consequences of a step with the arrow key, null = it goes no further there
    function tripTo(way) {
        if (!forecast || foesTurn || over || (way < 0 ? reach.from >= tank.x - 1 : reach.to <= tank.x + 1)) return null
        return forecast(Math.round(clamped(tank.x + way * step)))
    }
    // As long as a shot is running, the whole desk stays as it was.
    function weighTrips() {
        if (busy || !built) return
        leftTrip = tripTo(-1)
        rightTrip = tripTo(1)
    }
    function show(name) { armed = false; sheet = name }
    function finishTurn() {
        turnEnded(view.turn)
        Input.hold(500)
    }
    function askEnd() {
        armed = false
        dialog.open({
            title: "Zug beenden?",
            text: "Du hast noch " + Words.count(tank.ap, "Aktionspunkt", "Aktionspunkte") + " und könntest " + Words.canStill(tank) + ".",
            actions: [{ id: "nein", label: "Weiterspielen" }, { id: "ja", label: "Zug beenden" }]
        }, choice => { if (choice === "ja") screen.finishTurn() })
    }
    function askSurrender() {
        dialog.open({
            title: "Partie aufgeben?",
            text: "Der Auftrag gilt dann als gescheitert. Der Schaden bleibt bestehen, verschossene Munition ist verloren.",
            actions: [{ id: "nein", label: "Weiterspielen" }, { id: "ja", label: "Aufgeben", kind: "danger" }]
        }, choice => {
            if (choice !== "ja") return
            screen.sheet = ""
            screen.surrendered()
        })
    }

    MissionHead {
        objectName: "head"
        view: screen.told
        open: screen.free || (screen.closed && !screen.locked) || (screen.busy && !screen.foesTurn)
        still: screen.busy
        onOrderWanted: screen.show("auftrag")
        onFoesWanted: { screen.picked = -1; screen.show("einheiten") }
        onPauseRequested: screen.pauseRequested()
    }
    Field {
        id: field
        objectName: "field"
        y: 170; width: 2160; height: 1040
        view: screen.view
        terrain: screen.built ? screen.terrain : null
        range: screen.reach
        preview: screen.foesTurn ? [] : screen.preview
        stage: screen.stage
        ghostX: screen.ghost
        toll: screen.ahead ? screen.ahead.fall + screen.ahead.danger : 0
        fare: screen.ahead ? Words.apText(screen.ahead.ap) + (pult.lastShot ? ", kein Schuss" : "") : screen.ghost < 0 ? "" : "…"
        aiming: !screen.over
        locked: !screen.free || screen.tray !== "" || screen.sheet !== ""
        onAimed: angle => screen.aimed(angle)
        onAimFinished: angle => screen.aimed(angle)
        onDriveAimed: x => screen.ghost = screen.clamped(x)
        onDriveCanceled: screen.ghost = -1
        onDriveFinished: x => {
            const goal = screen.clamped(x)
            screen.ghost = -1
            if (Math.abs(goal - screen.tank.x) >= 1) screen.driveRequested(goal)
        }
        onUnitTapped: index => { screen.picked = index; screen.show("einheiten") }
    }
    MissionConsole {
        id: pult
        objectName: "console"
        y: 1210
        view: screen.told
        notice: screen.notice
        alarm: screen.alarm
        armed: screen.armed
        busy: screen.busy
        foesTurn: screen.foesTurn
        thinking: screen.thinking
        over: screen.closed
        reach: screen.busy && screen.before ? screen.before.reach : screen.reach
        ahead: screen.ahead
        leftTrip: screen.leftTrip
        rightTrip: screen.rightTrip
        cannon: screen.cannon.ammo
        onSwapWanted: screen.swapGun()
        onDriven: way => screen.driveRequested(screen.clamped(screen.tank.x + way * screen.step))
        onArsenalWanted: { screen.armed = false; screen.tray = "geschoss" }
        onAbilityWanted: { screen.armed = false; screen.tray = "faehigkeit" }
        onTurned: angle => screen.aimed(angle)
        onPowered: power => screen.powered(power)
        onArmRequested: if (screen.direct) screen.shoot(); else screen.armed = true
        onDisarmed: screen.armed = false
        onConfirmed: screen.shoot()
        onEndWanted: if (Words.canStill(screen.tank) === "") screen.finishTurn(); else screen.askEnd()
        onProceeded: screen.proceeded()
    }
    Loader {
        objectName: "tray"
        y: 1210
        active: screen.tray !== ""
        sourceComponent: screen.tray === "geschoss" ? arsenal : abilities
    }
    Component { id: arsenal; ArsenalSheet { tank: screen.tank; onLoaded: id => screen.pick(id); onClosed: screen.tray = ""; onLeafed: screen.leafed += 1 } }
    Component { id: abilities; AbilitySheet { tank: screen.tank; onUsed: kind => { screen.tray = ""; screen.abilityUsed(kind) } onClosed: screen.tray = ""; onLeafed: screen.leafed += 1 } }
    Loader {
        objectName: "sheet"
        y: 170
        active: screen.sheet !== ""
        sourceComponent: screen.sheet === "einheiten" ? units : order
    }
    Component { id: units; FoeSheet { view: screen.view; index: screen.picked; onClosed: { screen.sheet = ""; Input.hold(500) } onLeafed: screen.leafed += 1 } }
    Component {
        id: order
        OrderSheet {
            view: screen.view
            over: screen.over
            onClosed: { screen.sheet = ""; Input.hold(500) }
            onRulesRequested: screen.rulesRequested()
            onSettingsRequested: screen.settingsRequested()
            onSurrenderWanted: screen.askSurrender()
        }
    }
}
