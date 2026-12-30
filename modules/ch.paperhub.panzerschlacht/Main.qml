import QtQuick
import PaperHub 1.0
import PaperHub.Host 1.0
import "rules/match.mjs" as Rules
import "rules/tanks.mjs" as Tanks
import "rules/campaign/vault.mjs" as Vault
import "parts/ui.mjs" as Ui
import "screens"
import "screens/campaign"

// IRON WALL: start page, duel and storage. The campaign is in Campaign.qml and is only loaded once someone opens it.
// In the duel the phase of the rules determines the page. Only after the last shot of a round does the
// battlefield stay until someone moves on (lingering).
// STORAGE, see rules/campaign/vault.mjs: the save (save) contains duel and running battle side by side, the three
// profiles (vault) are in the settings and thus also survive storage.clear().
GameModule {
    id: game
    property string area: "duell"       // "start", "duell" or "kampagne"
    property var save: Vault.emptySave()
    property var vault: Vault.readVault(null)
    property var stored: ({})           // settings last read or written
    property string battleLine          // Short version of the running battle, for a second attempt
    property bool saveBroken: false     // The save could not be written,
    property bool vaultBroken: false    // the profiles could not be written
    property bool guiding: false        // Guide to the campaign over the start page
    property bool configuring: false    // Settings open, what lies below stays unchanged
    property bool direct: false         // "Fire" shoots without confirmation, applies in the duel and in the campaign
    saveFailed: saveBroken || vaultBroken

    property var match: null
    property var view: null
    property var terrain: null
    property var before: null           // { view, reach } before the shot, as long as it appears in steps
    property var preview: []            // Points of the preview
    property var reach: ({ from: 0, to: 0 })
    property string stand               // Situation that reach applies to
    property bool lingering: false
    property int stage: 0               // Display step of the last shot, see Field.qml
    property string message             // Refusal or note about the loaded save
    property bool started: false        // no page before that, otherwise resuming would first create the preparation
    property bool reading: false        // Rule sheet open, the page below stays unchanged
    property bool unsaved: false        // Angle, power or ammunition changed but not yet saved
    property int quiet: 0               // Input lock that starts again with the next frame
    property int passed: 0              // Turn changes since the last cleaning
    readonly property int washAfter: 8  // After this many turn changes the display is cleaned. Not yet determined on the device.
    readonly property int settingsSchema: 1     // Schema number of the settings file, files without a number count as 1

    property var options: wishFrom({})  // Settings of the preparation, empty names stay empty
    property string mode: ""
    property int seed: 0
    property var sketch: null           // Preview of the first battlefield: { view, terrain, match, key }

    readonly property string page: !started ? "" : area !== "duell" ? area : view === null ? "vorbereitung"
        : view.phase === "zug" || lingering ? "gefecht" : view.phase === "runde" ? "runde" : "ende"
    readonly property string notice: [message, saveFailed ? "Der Spielstand konnte nicht gesichert werden. Die Partie läuft weiter." : ""]
        .filter(text => text !== "").join(" ")
    onPageChanged: still(500)           // a double tap does not hit the next page

    // --- Contract with the shell ---

    function start(resume) {
        open(resume)
        started = true
    }
    function open(resume) {
        // On the device, lists come from C++ for which Array.isArray() is false. The detour turns them into ordinary ones.
        stored = JSON.parse(JSON.stringify(storage.settings() || {}))
        vault = Vault.readVault(stored.campaign)
        // A newer version has written: the file stays as it is, the campaigns stay closed.
        if (stored.schema > settingsSchema) vault = Object.assign({}, vault, { newer: true })
        const fresh = Object.keys(stored).every(key => key === "campaign" || key === "direct" || key === "schema")
        direct = stored.direct === true
        options = wishFrom(stored)
        if (fresh) pickMode("klassisch")
        else mode = Ui.matchingMode(options, stored.mode || "")
        seed = newSeed()
        area = "start"
        const saved = storage.load()
        if (saved.status === "leer") return
        if (saved.status === "neuer" || saved.schema > Vault.SAVE_SCHEMA) {
            refuse("Spielstand stammt von einer neueren Version",
                   "Diese Version von IRON WALL kann ihn nicht öffnen. Er bleibt erhalten, bis du «Neue Partie» wählst.",
                   () => storage.clear())
            return
        }
        const read = saved.status === "defekt" ? null : Vault.readSave(saved.payload, saved.schema, saved.summary)
        if (read === null) {
            if (resume) lost()
            else message = "Der gespeicherte Stand war beschädigt und lässt sich nicht fortsetzen." + spared
            return
        }
        save = read
        if (saved.status === "sicherung") message = "Der letzte Stand war beschädigt. Der vorherige wurde geladen."
        // The save knows of a campaign, the settings contain none: the file is missing or was unreadable.
        if ((save.last === "kampagne" || save.campaign !== null) && !vault.newer && !Vault.hasSlots(vault)) {
            message = (message === "" ? "" : message + " ") + "Die Feldzüge liessen sich nicht lesen. Die drei Plätze sind darum leer."
        }
        if (!resume) return
        if (save.last === "kampagne") openCampaign("weiter")
        else if (save.duel !== null) openDuel()
    }
    // A shot that is currently appearing in steps has long been computed and saved.
    function conceal() {
        if (area === "kampagne") { campaign.item.conceal(); return }
        endShow()
        passed = 0          // The shell cleans the display
        secure()
    }
    function reveal() { if (area === "kampagne" && !configuring) campaign.item.reveal() }
    // Affects only what is currently running: the other game and the profiles stay.
    function restart() {
        configuring = false
        if (area === "kampagne") { campaign.item.restart(); return }
        if (area === "start") return
        if (match !== null) {
            save = Object.assign({}, save, { duel: null, duelLine: "", last: Vault.hasSlots(vault) && !vault.newer ? "kampagne" : "duell" })
            store("")
        }
        setUp()
    }

    // --- Start page ---

    // Way back from the pause menu. Duel and battle stay saved, conceal() has already secured them.
    readonly property bool canOpenMainMenu: started && (area !== "start" || guiding || reading || configuring)
    function openMainMenu() {
        guiding = false
        reading = false
        configuring = false
        goHome()
    }

    function goHome() {
        endShow()
        area = "start"
        message = ""
        campaign.setSource("")
        wash()
    }
    function openDuel() {
        const restored = Rules.restoreMatch(save.duel)
        if (!restored) {
            save = Object.assign({}, save, { duel: null, duelLine: "" })
            lost()
            return
        }
        if (save.last !== "duell") {
            save = Object.assign({}, save, { last: "duell" })
            store("")
        }
        const text = message
        area = "duell"
        take(restored)
        message = text
        if (started) wash()
    }
    function newDuel() {
        if (save.duel === null) { enterSetup(); return }
        dialog.open({
            title: "Gespeichertes Duell ersetzen?",
            text: (save.duelLine !== "" ? "Gespeichert ist: " + Theme.unbroken(save.duelLine) + ". " : "") + "Dieser Stand geht verloren, sobald das neue Duell beginnt.",
            actions: [{ id: "weiter", label: "Fortsetzen" }, { id: "neu", label: "Neues Duell", kind: "danger" }, { id: "nein", label: "Abbrechen", kind: "quiet" }]
        }, choice => {
            still(500)
            if (choice === "weiter") openDuel()
            else if (choice === "neu") enterSetup()
        })
    }
    function enterSetup() {
        setUp()
        area = "duell"
        wash()
    }
    // Profiles from a newer version remain untouched: no way leads into the campaign here, not even "Resume".
    function openCampaign(goal) {
        if (vault.newer) return
        const text = message
        message = ""
        campaign.setSource("Campaign.qml", { host: game })
        area = "kampagne"
        campaign.item.homeRequested.connect(() => game.goHome())
        campaign.item.pauseRequested.connect(() => game.pauseRequested())
        campaign.item.open(goal)
        if (text !== "" && campaign.item.message === "") campaign.item.say(text, "warnung")
    }
    // While over a campaign battle, this one rests as in the pause.
    function configure(open) {
        if (open && area === "kampagne") campaign.item.conceal()
        configuring = open
        if (!open && area === "kampagne") campaign.item.reveal()
        still(500)
        wash()
    }
    function setDirect(on) {
        if (direct === on) return
        direct = on
        vaultBroken = !storeSettings({ direct: on })
    }
    function guide(open) {
        guiding = open
        still(500)
        wash()
    }

    // --- Storage ---

    readonly property string spared: Vault.hasSlots(vault) ? " Deine Feldzüge sind davon nicht betroffen." : ""
    function lost() {
        refuse("Spielstand nicht lesbar", "Die gespeicherte Partie ist beschädigt und lässt sich nicht fortsetzen." + spared, () => {})
    }
    function store(battleLine) {
        saveBroken = !(Vault.isEmpty(save) ? storage.clear() : storage.save(Vault.packSave(save), Vault.lineOf(save, vault, battleLine), Vault.SAVE_SCHEMA))
    }
    /** entry = { slot, run, owner, battle } or null. After that "Resume" leads into the campaign. */
    function storeBattle(entry, line) {
        save = Object.assign({}, save, { last: "kampagne", campaign: entry })
        battleLine = line
        store(line)
    }
    function storeVault(next) {
        if (vault.newer) return         // otherwise whatever only the newer version knows would be lost
        vault = next
        vaultBroken = !storeSettings({ campaign: Vault.vaultData(vault) })
    }
    function forgetCampaign() {
        save = Object.assign({}, save, { last: "duell", campaign: null })
        store("")
    }
    // The duel settings and profiles are in the same file, neither may lose the other.
    // If the duel settings are still missing, they are included: version 1.1.1 would otherwise consider the file complete.
    function storeSettings(part) {
        if (stored.schema > settingsSchema) return true     // never overwrite a newer file
        const wish = stored.mode === undefined ? Object.assign({}, options, { mode: mode }) : {}
        stored = Object.assign({}, stored, wish, part, { schema: settingsSchema })
        return storage.storeSettings(stored)
    }
    /** Makes up for a failed save. */
    function secureStore() {
        if (vaultBroken) vaultBroken = !storage.storeSettings(stored)
        if (saveBroken) store(battleLine)
    }

    // --- Preparation ---

    // Turns saved data into valid settings. The rules put in substitute names for empty names,
    // but in the preparation the field stays empty.
    function wishFrom(raw) {
        const names = raw && raw.names || []
        return Object.assign({}, Rules.readWish(raw), {
            names: [0, 1].map(player => typeof names[player] === "string" ? names[player].slice(0, 14) : "")
        })
    }
    function newSeed() { return Math.floor(Math.random() * 2147483646) + 1 }
    function changeWish(wish) {
        Input.hold(300)     // A double tap does not switch an ammunition type straight back
        const next = wishFrom(wish), moved = next.land !== options.land
        const looks = sketch !== null && ["tanks", "colors"].some(key => next[key].join() !== options[key].join())
        options = next
        mode = Ui.matchingMode(options, mode)
        if (moved || looks) drawSketch(sketch !== null)
    }
    function pickMode(id) {
        const wish = Object.assign({}, options, Ui.modeOf(id).preset)
        if (id === "zufall") {
            wish.tanks = [0, 1].map(() => Tanks.TANKS[Math.floor(Math.random() * Tanks.TANKS.length)].id)
            wish.wind = 1 + Math.floor(Math.random() * 3)
            seed = newSeed()
        }
        const land = options.land
        options = wishFrom(wish)
        mode = id
        if (id === "zufall" || options.land !== land) sketch = null
    }
    // The same match that "Start game" creates later: so the preview shows the real battlefield.
    function drawSketch(wanted) {
        if (!wanted) { sketch = null; return }
        const trial = Rules.createMatch(options, seed)
        sketch = { view: trial.view(), terrain: trial.terrain(), match: trial, key: sketchKey() }
    }
    function sketchKey() { return JSON.stringify([options, seed]) }
    function reroll() {
        seed = newSeed()
        drawSketch(true)
        still(500)
    }
    function setUp() {
        endShow()
        later.stop()
        unsaved = false
        reading = false
        message = ""
        lingering = false
        match = null
        view = null
        terrain = null
        preview = []
        sketch = null
        seed = newSeed()
    }
    function begin() {
        storeSettings(Object.assign({}, options, { mode: mode }))
        message = ""
        // If the preview shows exactly this match, it is not created again.
        take(sketch !== null && sketch.key === sketchKey() ? sketch.match : Rules.createMatch(options, seed))
        sketch = null
        keep()
        wash()
        still(500)      // The power controls now lie under "Start game"
    }
    function read(open) {
        reading = open
        cleaner.clean("page")
        still(500)
    }
    function leave() {
        secure()
        if (!saveFailed) { exitRequested(); return }
        dialog.open({
            title: "Der letzte Stand liess sich nicht sichern",
            text: "Gehst du jetzt, fehlt beim nächsten Mal, was seit dem letzten gelungenen Sichern geschah.",
            actions: [{ id: "nein", label: "Zurück" }, { id: "ja", label: "Trotzdem verlassen", kind: "danger" }]
        }, choice => {
            still(500)
            if (choice === "ja") exitRequested()
        })
    }

    // --- Flow ---

    function refuse(title, text, prepare) {
        dialog.open({ title: title, text: text, actions: [{ id: "bibliothek", label: "Zur Spielebibliothek" }, { id: "neu", label: "Neue Partie", kind: "danger" }] },
                    choice => {
            if (choice === "neu") { still(500); prepare() }
            else exitRequested()
        })
    }
    function keep() {
        later.stop()
        unsaved = false
        save = Object.assign({}, save, { last: "duell", duel: match.serialize(), duelLine: match.summary() })
        store("")
    }
    // Catches up on what is not yet saved, also after a failed attempt.
    function secure() {
        if (match !== null && (unsaved || saveBroken)) keep()
        secureStore()
    }
    // Locks input immediately and again with the next frame: the lock should not expire while painting is going on.
    function still(ms) {
        Input.hold(ms)
        quiet = Math.max(quiet, ms)
    }
    function wash() {
        passed = 0
        cleaner.clean("page")
    }
    // Takes over a new or loaded match. The terrain is set first, because the page appears with view.
    function take(next) {
        endShow()
        lingering = false
        match = next
        terrain = match.terrain()
        stand = ""
        look(match.view())
    }
    // Reads the state of the rules anew and only sets what has changed.
    function refresh() {
        const ground = match.terrain()
        if (ground !== terrain) terrain = ground
        look(match.view())
    }
    function look(next) {
        const tank = next.tanks[next.active], place = [next.turn, next.phase, tank.x, tank.fuel, tank.reach, terrain.revision].join()
        if (place !== stand) {
            stand = place
            reach = next.phase === "zug" ? match.reachable() : { from: tank.x, to: tank.x }
        }
        const line = next.phase === "zug" && next.wish.preview ? match.preview() : []
        if (line.length > 0 || preview.length > 0) preview = line
        view = next
    }
    // Takes over the answer of the rules. lasting: the action has a lasting effect and is saved.
    function proceed(answer, lasting) {
        if (!answer.ok && (answer.reason === "zug" || answer.reason === "phase")) return false
        message = answer.message || ""
        if (!answer.ok) return false
        if (lasting) keep()
        refresh()
        return true
    }
    // Angle, power and ammunition often change in quick succession and are only saved afterwards.
    function adjust(answer) {
        const old = view
        if (!proceed(answer, false) || view === old) return
        unsaved = true
        later.restart()
    }
    function act(answer) {
        const turn = view.turn
        if (answer.ok && match.view().phase !== "zug") lingering = true     // before the new view, otherwise the result page would appear for a moment
        if (!proceed(answer, true)) return false
        if (view.turn === turn && !lingering) return true
        if (stage !== 0) Input.hold(500)        // The shot appears in steps, the result follows at the end
        else handOver()
        return true
    }
    // The result is shown: turn change or end of round
    function handOver() {
        still(lingering ? 1500 : direct ? 1000 : 500)      // directly: a second tap on "Fire" would already shoot for the other person
        if (!lingering && ++passed >= washAfter) wash()
    }
    function fire(turn) {
        const answer = match.fire(turn)
        if (answer.ok && view.wish.show === "schritte") {
            before = { view: view, reach: reach }
            stage = 1       // before the new state, otherwise the result would appear a moment too early
            clock.restart()
        }
        act(answer)
    }
    function endShow() {
        clock.stop()
        stage = 0
        before = null
    }
    // Continue from the standing battlefield to the result page
    function leaveField() {
        lingering = false
        message = ""
        wash()
    }
    function nextRound() { if (proceed(match.nextRound(), true)) wash() }
    function rematch() { if (proceed(match.rematch(newSeed()), true)) wash() }

    Timer {
        id: clock
        interval: 600
        onTriggered: {
            if (game.stage === 1) { game.stage = 2; restart(); return }
            game.endShow()
            game.handOver()
        }
    }
    Timer { id: later; objectName: "later"; interval: 2000; onTriggered: game.secure() }
    Connections {
        target: game.Window.window
        enabled: game.quiet > 0
        function onFrameSwapped() {
            const ms = game.quiet
            game.quiet = 0
            Input.hold(ms)
        }
    }

    Loader {
        objectName: "screenLoader"
        anchors.fill: parent
        visible: !game.reading && !game.guiding && !game.configuring
        sourceComponent: ({ start: homePage, vorbereitung: setupPage, gefecht: battlePage, runde: roundPage, ende: finalPage })[game.page] || null
    }
    Loader {
        anchors.fill: parent
        active: game.reading
        visible: !game.configuring
        sourceComponent: RulesSheet {
            objectName: "rules"
            playing: game.view !== null
            direct: game.direct
            onClosed: game.read(false)
            onSettingsRequested: game.configure(true)
            onPauseRequested: game.pauseRequested()
            onStepChanged: { game.wash(); game.still(500) }
        }
    }

    Loader { id: campaign; objectName: "campaign"; anchors.fill: parent; visible: !game.configuring }
    Loader {
        anchors.fill: parent
        source: game.guiding ? "screens/campaign/GuideSheet.qml" : ""
        onLoaded: {
            item.direct = game.direct
            item.closed.connect(() => game.guide(false))
            item.sceneChanged.connect(() => { game.wash(); game.still(500) })
        }
    }
    Loader {
        anchors.fill: parent
        active: game.configuring
        sourceComponent: SettingsSheet {
            objectName: "settings"
            playing: game.area === "kampagne" || game.view !== null && game.area === "duell"
            direct: game.direct
            notice: game.saveFailed ? "Der Spielstand konnte nicht gesichert werden. Die Partie läuft weiter." : ""
            onDirectPicked: on => game.setDirect(on)
            onClosed: game.configure(false)
            onPauseRequested: game.pauseRequested()
        }
    }

    Component {
        id: homePage
        HomeScreen {
            objectName: "home"
            brief: Vault.briefOf(game.vault, game.vault.last)
            begun: Vault.hasSlots(game.vault)
            newer: game.vault.newer
            fighting: game.save.campaign !== null && game.save.campaign.slot === game.vault.last
            duel: game.save.duel !== null
            duelLine: game.save.duelLine
            duelLast: game.save.last === "duell"
            notice: game.notice
            onCampaignWanted: game.openCampaign("weiter")
            onProfilesWanted: game.openCampaign("profile")
            onFreshWanted: game.openCampaign("neu")
            onDuelResumed: game.openDuel()
            onDuelWanted: game.newDuel()
            onGuideRequested: game.guide(true)
            onSettingsRequested: game.configure(true)
            onLeaveRequested: game.leave()
        }
    }
    Component {
        id: setupPage
        SetupScreen {
            objectName: "setup"
            wish: game.options
            mode: game.mode
            sketch: game.sketch
            keyboard: game.keyboard
            notice: game.notice
            onChanged: wish => game.changeWish(wish)
            onModePicked: id => game.pickMode(id)
            onSketchWanted: game.drawSketch(true)
            onRerolled: game.reroll()
            onBegin: game.begin()
            onRulesRequested: game.read(true)
            onBackRequested: game.goHome()
            onTurned: { game.wash(); game.still(500) }
        }
    }
    Component {
        id: battlePage
        BattleScreen {
            objectName: "battle"
            view: game.view
            terrain: game.terrain
            preview: game.preview
            reach: game.reach
            stage: game.stage
            before: game.before
            over: game.lingering
            notice: game.notice
            direct: game.direct
            forecast: x => game.match.forecast(x)
            onAimed: angle => game.adjust(game.match.aim(angle))
            onPowered: power => game.adjust(game.match.charge(power))
            onLoaded: id => game.adjust(game.match.load(id))
            onDriveRequested: x => game.act(game.match.drive(x))
            onSkillUsed: id => game.act(game.match.useSkill(id))
            onFire: turn => game.fire(turn)
            onProceeded: game.leaveField()
            onRulesRequested: game.read(true)
            onPauseRequested: game.pauseRequested()
        }
    }
    Component {
        id: roundPage
        RoundScreen {
            objectName: "round"
            view: game.view
            notice: game.notice
            onProceeded: game.nextRound()
            onPauseRequested: game.pauseRequested()
        }
    }
    Component {
        id: finalPage
        FinalScreen {
            objectName: "final"
            view: game.view
            notice: game.notice
            onRematch: game.rematch()
            onNewGame: { game.setUp(); game.wash() }
            onLeaveRequested: game.leave()
        }
    }
}
