import QtQuick
import PaperHub 1.4
import PaperHub.Host 1.0
import "rules/campaign/vault.mjs" as Vault
import "rules/campaign/profile.mjs" as Profiles
import "rules/campaign/missions.mjs" as Missions
import "rules/campaign/battle.mjs" as Battles
import "rules/campaign/ai.mjs" as Foes
import "parts/campaign"

// Campaign: owns profile, page sequence and battle, asks the computer opponents and books every battle exactly once.
// Main.qml only loads this file once someone opens the campaign, and it owns the storage (host.vault, host.save).
//
// ORDER AT THE END OF A BATTLE: first the profile with the settlement, then the save without the battle.
// If the device is interrupted in between, Vault.battleFor() recognizes the already booked battle. If the profile cannot
// be saved, the decided battle stays in the save and is booked the next time it is opened.
Item {
    id: root
    property var host                   // Main.qml: vault, save, storeVault(), storeBattle(), still(), wash(), dialog, keyboard
    signal homeRequested()
    signal pauseRequested()

    property int slot: -1
    property var profile: null
    property var trail: []              // [{ page, given }], the last entry is the open page
    readonly property string page: trail.length > 0 ? trail[trail.length - 1].page : ""
    property string message
    property string mood: "info"
    property var gained: null
    property bool guiding: false        // Guide open, the page below stays unchanged
    // The save error is also shown where a page is not showing the last message at the moment.
    readonly property string alarm: host && host.saveFailed ? "Der Spielstand konnte nicht gesichert werden. Die Partie läuft weiter." : ""
    readonly property string notice: [message, alarm].filter(text => text !== "").join(" ")
    readonly property string tone: host && host.saveFailed ? "warnung" : mood

    // --- Battle ---
    property var battle: null
    property var setup: null
    property var view: null
    property var terrain: null
    property var before: null
    property var preview: []
    property var reach: ({ from: 0, to: 0 })
    property string stand
    property int stage: 0
    property bool over: false           // decided, the battlefield stays until someone moves on
    property var outcome: null          // Data for the debriefing
    property bool unsaved: false
    property int passed: 0              // Turn changes since the last cleaning
    readonly property int washAfter: 8
    property int countedTurn: -1        // last turn counted: after a shot the same turn often continues
    property string drafting            // Name of the mission whose battlefield is being created
    property var draft: null            // { mission, choice, setup }
    readonly property bool yours: view !== null && view.phase === "zug" && view.tanks[view.active].own

    // --- Order to the computer opponents ---
    property int job: 0
    property bool thinking: false
    property var order: null
    property var answer: null           // finished step still waiting for the minimum time
    property var refused: []            // rejected in this turn
    property int asked: 0               // Orders in this turn
    property int askedTurn: 0
    property bool halted: false         // pause or rest screen
    property bool owed: false           // a slice is still pending
    property int pace: 900              // Minimum time per enemy action in ms, tests set 0
    property int limit: 12000           // after that comes the simple substitute move

    readonly property var pages: ({
        karte: "screens/campaign/MapScreen.qml", besprechung: "screens/campaign/BriefingScreen.qml", gefecht: "screens/campaign/MissionScreen.qml",
        auswertung: "screens/campaign/DebriefScreen.qml", garage: "screens/campaign/GarageScreen.qml", werkstatt: "screens/campaign/WorkshopScreen.qml",
        haendler: "screens/campaign/ShopScreen.qml", fertigkeiten: "screens/campaign/PerksScreen.qml", akte: "screens/campaign/RecordsScreen.qml",
        profile: "screens/campaign/ProfilesScreen.qml"
    })

    // --- Building the pages ---
    // On the tablet the first opening of garage, trader or workshop takes two to four seconds, afterwards under one.
    // That is why the campaign preloads the other pages one after another as soon as the first is up. Whatever has never been open
    // is first announced by a small notice.
    property var known: ({})            // Pages that have been open before
    property string coming              // Page that is about to be created, "" = none
    property var ahead: ["garage", "haendler", "besprechung", "werkstatt", "fertigkeiten", "gefecht", "auswertung", "akte"]
    property var stock: []              // preloaded pages, kept so that they stay compiled
    property bool idle: false           // preloading may happen after the next frame
    property bool warming: false        // one is loading right now, never two at once
    property var letGo: null            // disconnects from the page that is currently loading
    readonly property var names: ({ gefecht: "Gefecht", karte: "Karte", besprechung: "Besprechung", auswertung: "Auswertung", garage: "Garage", werkstatt: "Werkstatt",
        haendler: "Händler", fertigkeiten: "Fertigkeiten", akte: "Akte", profile: "Feldzüge" })
    function warmUp() {
        if (warming || halted || coming !== "" || battle !== null || draft !== null) return
        while (ahead.length > 0 && known[ahead[0]]) ahead = ahead.slice(1)
        if (ahead.length === 0) return
        const part = Qt.createComponent(pages[ahead[0]], Component.Asynchronous, root)
        ahead = ahead.slice(1)
        const done = () => {
            if (part.status === Component.Loading) return
            if (letGo !== null) { letGo(); letGo = null }
            warming = false
            if (part.status === Component.Ready) stock.push(part)
            Qt.callLater(root.warmUp)
        }
        if (part.status !== Component.Loading) { done(); return }
        warming = true
        part.statusChanged.connect(done)
        letGo = () => part.statusChanged.disconnect(done)
    }
    // Whoever leaves the campaign in the middle of preloading gets no more answer
    Component.onDestruction: if (letGo !== null) letGo()

    // --- Open, pause, restart ---

    /** goal: "weiter" = last played profile, "profile" = the three slots, "neu" = right away a new campaign on the first one */
    function open(goal) {
        if (goal === "weiter" && host.vault.slots[host.vault.last] !== null) enter(host.vault.last)
        else show([{ page: "profile", given: { making: goal === "neu" ? 0 : -1 } }])
    }
    function conceal() {
        halted = true               // also stops opening and the preloading
        patience.stop()
        ceiling.stop()
        endShow()
        passed = 0
        secure()
    }
    function reveal() {
        host.still(500)             // on many pages there are buttons under "Resume"
        if (guiding) return
        halted = false
        idle = true
        if (coming !== "") { opening.restart(); return }
        if (battle === null || over) return
        if (!thinking) { onward(); return }
        if (answer !== null) { patience.restart(); return }
        ceiling.restart()
        if (owed) { owed = false; worker.sendMessage({ id: job }) }
    }
    /** "Restart": a running battle counts as aborted, the mission starts from the beginning. */
    function restart() {
        halted = false
        guiding = false
        muster.stop()
        draft = null
        if (battle === null) {
            hush()
            say("Es läuft kein Gefecht, dein Feldzug bleibt. Einen neuen beginnst du unter «Feldzüge».", "info")
            if (coming !== "") opening.restart()
            return
        }
        const mission = setup.mission, choice = setup.loan ? null : { uid: setup.uid }, ended = over
        if (!over) { battle.giveUp(); book() }
        const note = outcome === null ? "" : !ended ? "Der abgebrochene Versuch ist gebucht." : outcome.won ? "Dein Sieg ist gebucht." : "Die Niederlage ist gebucht."
        closeBattle()
        prepare(mission, choice, note)
    }
    function secure() {
        if (unsaved && battle !== null) keepBattle()
        host.secureStore()
        // The profile could not be saved before, so the booked battle is still in the save.
        if (profile !== null && !host.vaultBroken && Vault.battleFor(host.save, slot, profile) === "gebucht") host.storeBattle(null, "")
    }

    // --- Pages ---

    function show(list) {
        trail = list
        const next = list[list.length - 1].page
        if (loader.item !== null && !known[next]) {
            coming = next
            host.still(500)
            opening.restart()
            return
        }
        arrive()
    }
    function arrive() {
        const top = trail[trail.length - 1]
        coming = ""
        known[top.page] = true
        const live = { message: Qt.binding(() => root.notice), mood: Qt.binding(() => root.tone), profile: Qt.binding(() => root.profile),
            gained: Qt.binding(() => root.gained), locked: Qt.binding(() => root.battle !== null) }
        const fields = ["view", "terrain", "preview", "reach", "stage", "before", "over", "thinking"], start = {}
        if (top.page === "gefecht") {
            for (const key of fields) start[key] = root[key]
            start.forecast = x => root.battle === null ? null : root.battle.forecast(x)     // the page is still up when "Restart" closes the battle
            start.notice = notice
            start.locked = !yours && !over      // decided: looking is still possible, acting is prevented by over
            start.dialog = host.dialog
            start.direct = host.direct
        } else if (top.page === "profile") {
            Object.assign(start, { slots: slotList(), making: top.given.making === 0 ? 0 : -1, keyboard: host.keyboard, dialog: host.dialog, message: notice, mood: tone })
        } else {
            Object.assign(start, { profile: profile, given: top.given, message: notice, mood: tone, gained: gained, keyboard: host.keyboard, dialog: host.dialog })
        }
        loader.setSource(pages[top.page], start)
        const item = loader.item
        if (item === null) return
        item.objectName = "page." + top.page
        if (item.alarm !== undefined) item.alarm = Qt.binding(() => root.alarm)
        // The bindings only follow after setup: setSource() sets only fixed values.
        if (top.page === "gefecht") {
            for (const key of fields) item[key] = Qt.binding(() => root[key])
            item.notice = Qt.binding(() => root.notice)
            item.direct = Qt.binding(() => root.host.direct)
            item.locked = Qt.binding(() => !root.yours && !root.over)
        } else if (top.page === "profile") {
            for (const key of ["message", "mood"]) item[key] = live[key]
        } else {
            for (const key in live) item[key] = live[key]
        }
        for (const name in wires) if (item[name] !== undefined && typeof item[name].connect === "function") item[name].connect(wires[name])
        // Changed sheet, tab or page: cleaned and locked as on a page change.
        if (item.scene !== undefined) item.sceneChanged.connect(() => root.turned())
        // "Fire" lies partly where "Start battle" just was
        host.still(top.page === "gefecht" && host.direct ? 1500 : 500)
        host.wash()
        idle = true
    }
    readonly property var wires: ({
        act: action => root.act(action), go: (page, given) => root.go(page, given), back: () => root.back(), pauseRequested: () => root.pauseRequested(),
        begin: choice => root.begin(choice), remembered: more => root.remember(more), again: () => root.again(), proceeded: () => root.proceeded(),
        aimed: angle => root.adjust(() => root.battle.aim(angle)), powered: power => root.adjust(() => root.battle.charge(power)),
        loaded: id => root.adjust(() => root.battle.load(id)), driveRequested: x => root.move(() => root.battle.drive(x)),
        abilityUsed: kind => root.move(() => root.battle.useAbility(kind)), fire: turn => root.shoot(turn),
        turnEnded: turn => root.move(() => root.battle.endTurn(turn)), surrendered: () => root.surrender(), rulesRequested: () => root.guide(true),
        settingsRequested: () => root.host.configure(true),
        chosen: nr => root.enter(nr), created: (nr, wish) => root.create(nr, wish), dropped: nr => root.drop(nr)
    })
    function turned() {
        host.wash()
        host.still(500)
    }
    function hush() {
        message = ""
        mood = "info"
        gained = null
    }
    /** The open page remembers something in case "Back" leads to it again. */
    function remember(more) {
        const top = trail[trail.length - 1]
        trail = trail.slice(0, trail.length - 1).concat([{ page: top.page, given: Object.assign({}, top.given, more) }])
    }
    function go(page, given) {
        if (page === "gefecht") { if (battle !== null) show([{ page: "karte", given: {} }, { page: "gefecht", given: {} }]); return }
        if (pages[page] === undefined) return
        hush()
        const next = { page: page, given: given || {} }
        // A page that is already open is not stacked a second time, otherwise "Back" would go in circles.
        const at = trail.findIndex(entry => entry.page === page)
        show(page === "karte" ? [next] : trail.slice(0, at < 0 ? trail.length : at).concat([next]))
    }
    function back() {
        hush()
        if (trail.length < 2) { conceal(); homeRequested(); return }
        show(trail.slice(0, trail.length - 1))
    }
    // Under the guide the battle rests as in the pause.
    function guide(open) {
        if (open) conceal()
        guiding = open
        if (!open) reveal()
        host.still(500)
        host.wash()
    }

    // --- Profiles ---

    /** Like Vault.openSlot(), plus the state «neuer»: a profile from a newer version does not count as damaged and
     *  is not replaced by its predecessor. */
    function openSlot(nr) {
        const found = Vault.openSlot(host.vault, nr, Profiles.readProfile)
        if (found.status !== "sicherung" && found.status !== "defekt") return found
        let raw = null
        try { raw = JSON.parse(host.vault.slots[nr].now) } catch (error) { return found }
        if (raw === null || !Number.isInteger(raw.v) || raw.v <= Profiles.createProfile({}, 1).v) return found
        return { status: "neuer", profile: null, vault: host.vault }
    }
    function slotList() {
        return host.vault.slots.map((entry, nr) => {
            const found = openSlot(nr), fight = host.save.campaign
            return { status: found.status, last: host.vault.last === nr, brief: found.profile === null ? null : briefOf(found.profile),
                fighting: found.profile !== null && fight !== null && Vault.battleFor(host.save, nr, found.profile) === "offen" }
        })
    }
    function briefOf(p) {
        const own = Profiles.vehicleOf(p, p.active)
        return Object.assign(Profiles.summaryOf(p), {
            difficulty: Profiles.DIFFICULTIES.filter(entry => entry.id === p.difficulty)[0].name, vehicles: p.vehicles.length,
            cup: p.cup === null ? "" : Missions.missionById(p.cup.mission).name,
            look: { type: own.type, paint: own.paint, camo: own.camo, tint: own.tint, mounts: Missions.mountsOf(own.loadout) }
        })
    }
    function keepProfile() { host.storeVault(Vault.putSlot(host.vault, slot, profile, briefOf(profile))) }
    function say(text, kind) {
        message = text
        mood = kind
    }
    function enter(nr) {
        hush()
        const found = openSlot(nr)
        if (found.profile === null) {
            if (found.status === "neuer") say("Der Feldzug auf Platz " + (nr + 1) + " stammt von einer neueren Version. Er bleibt erhalten, lässt sich hier aber nicht öffnen.", "warnung")
            if (found.status === "defekt") say("Der Feldzug auf Platz " + (nr + 1) + " ist beschädigt, auch der Stand davor. Er bleibt liegen, bis du ihn löschst.", "warnung")
            show([{ page: "profile", given: {} }])
            return
        }
        slot = nr
        profile = found.profile
        if (found.status === "sicherung") say("Der letzte Stand war beschädigt. Der vorherige wurde geladen.", "warnung")
        if (found.status === "sicherung" || host.vault.last !== nr) host.storeVault(Object.assign({}, found.vault, { last: nr }))
        const state = Vault.battleFor(host.save, nr, profile)
        if (state === "offen" && resumeBattle()) return
        if (state === "offen") say("Das begonnene Gefecht war nicht lesbar. Dein Feldzug ist davon nicht betroffen.", "warnung")
        if (state === "fremd") say("Das begonnene Gefecht passt nicht zu diesem Stand und wurde verworfen.", "warnung")
        host.storeBattle(state === "keins" ? host.save.campaign : null, "")
        show(home())
    }
    /** Map, in a running tournament directly the briefing of the next battle */
    function home() {
        const map = { page: "karte", given: {} }
        if (profile.cup === null) return [map]
        const given = { mission: profile.cup.mission }
        return [{ page: "karte", given: given }, { page: "besprechung", given: given }]
    }
    function create(nr, wish) {
        if (host.vault.slots[nr] !== null) return
        hush()
        slot = nr
        profile = Profiles.createProfile(wish, host.newSeed())
        keepProfile()
        host.storeBattle(host.save.campaign, "")
        show([{ page: "karte", given: {} }])
    }
    // First the battle, then the profile: after a crash in between, nothing is left without an owner.
    function drop(nr) {
        hush()
        const fight = host.save.campaign
        const vault = Vault.dropSlot(host.vault, nr)
        if (fight !== null && fight.slot === nr) host.storeBattle(null, "")
        host.storeVault(vault)
        if (slot === nr) { slot = -1; profile = null }
        if (!Vault.hasSlots(vault)) host.forgetCampaign()
        else if (host.save.last === "kampagne") host.storeBattle(host.save.campaign, host.battleLine)      // the library card now names a different campaign
        say("Platz " + (nr + 1) + " ist wieder frei.", "gut")
        show([{ page: "profile", given: {} }])
    }

    function act(action) {
        if (profile === null) return
        // During a battle everything stays as it lined up: its settlement belongs to this state.
        if (battle !== null && !over && action.type !== "gelesen") { say("Beende zuerst das laufende Gefecht.", "warnung"); return }
        const result = Profiles.act(profile, action)
        gained = result.gained
        say(result.message, result.ok ? "gut" : "warnung")
        if (!result.ok) return
        profile = result.profile
        keepProfile()
        if (action.type !== "weiterfuehren") return
        host.storeBattle(host.save.campaign, host.battleLine)       // Rank and missions on the library card
        host.wash()
    }

    // --- Start battle ---

    function begin(choice) {
        const top = trail[trail.length - 1]
        prepare(top.given.mission, choice, "")
    }
    /** intro is shown before a refusal and at the start of the battle. */
    function prepare(mission, choice, intro) {
        if (battle !== null || draft !== null) return
        hush()
        const built = Missions.buildSetup(profile, mission, choice)
        if (!built.ok) {
            say((intro === "" ? "" : intro + " ") + built.reason, "warnung")
            if (page !== "besprechung") show([{ page: "karte", given: { mission: mission } }, { page: "besprechung", given: { mission: mission } }])
            return
        }
        const fight = host.save.campaign
        if (fight !== null && fight.slot !== slot) { askForOther(fight, () => draw(mission, built.setup, intro)); return }
        draw(mission, built.setup, intro)
    }
    // Creating the battlefield takes a few seconds on the tablet. So first it shows what is happening.
    function draw(mission, plan, intro) {
        // A battle whose settlement is not yet in storage exists only in the save. The new one would displace it there.
        host.secureStore()
        if (host.vaultBroken) {
            say((intro === "" ? "" : intro + " ") + "Das nächste Gefecht wartet, bis dein Feldzug gesichert ist.", "warnung")
            if (page !== "besprechung") show([{ page: "karte", given: { mission: mission } }, { page: "besprechung", given: { mission: mission } }])
            return
        }
        known.gefecht = true            // the "March" already announces it
        const entry = Missions.missionById(mission)
        draft = { mission: mission, setup: plan, intro: intro }
        drafting = entry.stages === null ? entry.name : entry.name + ", Gefecht " + (plan.stage + 1) + " von " + entry.stages.length
        host.still(500)
        muster.restart()
    }
    function launch() {
        const plan = draft
        const fresh = plan === null ? null : Battles.createBattle(plan.setup, host.newSeed())
        draft = null
        drafting = ""
        if (plan === null) return
        if (fresh === null) { say("Dieses Schlachtfeld liess sich nicht vorbereiten. Versuche es noch einmal.", "warnung"); return }
        take(fresh, plan.setup)
        say(plan.intro, "info")
        keepBattle()
        openField()
    }
    function openField() {
        show([{ page: "karte", given: { mission: setup.mission } }, { page: "gefecht", given: {} }])
        onward()
    }
    // There is only one slot for a running battle. That of another profile counts as aborted.
    function askForOther(fight, next) {
        const found = openSlot(fight.slot), other = found.profile
        if (found.status === "neuer") {
            host.dialog.open({
                title: "Anderes Gefecht abbrechen?",
                text: "Im Feldzug auf Platz " + (fight.slot + 1) + " läuft noch ein Gefecht einer neueren Version. Beginnst du dieses hier, entfällt jenes. Der Feldzug selbst bleibt erhalten.",
                actions: [{ id: "nein", label: "Zurück" }, { id: "ja", label: "Gefecht abbrechen", kind: "danger" }]
            }, choice => {
                host.still(500)
                if (choice !== "ja") return
                host.storeBattle(null, "")
                next()
            })
            return
        }
        if (other === null || Vault.battleFor(host.save, fight.slot, other) !== "offen") { host.storeBattle(null, ""); next(); return }
        host.dialog.open({
            title: "Anderes Gefecht abbrechen?",
            text: "Im Feldzug von " + other.name + " läuft noch ein Gefecht. Beginnst du dieses hier, gilt jenes als verloren und wird abgerechnet.",
            actions: [{ id: "nein", label: "Zurück" }, { id: "ja", label: "Gefecht abbrechen", kind: "danger" }]
        }, choice => {
            host.still(500)
            if (choice !== "ja") return
            const mine = slot, old = Battles.restoreBattle(fight.battle)
            if (old !== null) {
                if (old.view().phase === "zug") old.giveUp()
                const end = old.view(), booked = Profiles.act(other, { type: "abrechnen", setup: JSON.parse(fight.battle).data.setup, tally: end.tally, won: end.result.won })
                if (booked.ok) host.storeVault(Object.assign({}, Vault.putSlot(host.vault, fight.slot, booked.profile, briefOf(booked.profile)), { last: mine }))
            }
            if (!host.vaultBroken) host.storeBattle(null, "")
            next()
        })
    }
    function resumeBattle() {
        const text = host.save.campaign.battle, old = Battles.restoreBattle(text)
        if (old === null) return false
        take(old, JSON.parse(text).data.setup)
        if (view.phase === "ende") { book(); proceeded() }
        else { host.storeBattle(host.save.campaign, battle.summary()); openField() }
        return true
    }

    // --- Course of the battle ---

    function take(next, plan) {
        cancelJob()
        endShow()
        over = false
        outcome = null
        unsaved = false
        passed = 0
        askedTurn = 0
        battle = next
        setup = plan
        stand = ""
        terrain = battle.terrain()
        look(battle.view())
    }
    function closeBattle() {
        cancelJob()
        endShow()
        later.stop()
        unsaved = false
        battle = null               // over remains until take() brings a new one: that long the battlefield is still there
        setup = null
    }
    function refresh() {
        const ground = battle.terrain()
        if (ground !== terrain) terrain = ground
        look(battle.view())
    }
    function look(next) {
        const tank = next.tanks[next.active], mine = next.phase === "zug" && tank.own
        const place = [next.turn, next.phase, tank.x, tank.fuel, tank.ap, tank.reachLeft, tank.stunned, terrain.revision].join()
        if (place !== stand) {
            stand = place
            reach = mine ? battle.reachable() : { from: tank.x, to: tank.x }
        }
        const line = mine ? battle.preview() : []
        if (line.length > 0 || preview.length > 0) preview = line
        view = next
    }
    function keepBattle() {
        later.stop()
        unsaved = false
        host.storeBattle({ slot: slot, run: setup.run, owner: profile.seed, battle: battle.serialize() }, battle.summary())
    }
    function ready() { return battle !== null && yours && !over && stage === 0 && !thinking }
    // Takes over the answer of the rules. A late tap on an old turn gets no message.
    function heard(result) {
        if (!result.ok && (result.reason === "zug" || result.reason === "phase")) return false
        say(result.message || "", result.ok ? "info" : "warnung")
        return result.ok
    }
    function adjust(task) {
        if (!ready()) return
        const old = view
        if (!heard(task())) return
        refresh()
        if (view === old) return
        unsaved = true
        later.restart()
    }
    function move(task) {
        if (!ready() || !heard(task())) return
        settle(0)
    }
    function shoot(turn) {
        if (!ready()) return
        const old = { view: view, reach: reach }
        if (!heard(battle.fire(turn))) return
        before = old
        settle(1)
    }
    /** After every action: book or save, show, continue. first = first display step of the shot, 0 = immediately */
    function settle(first) {
        const mine = yours, turn = view.turn, next = battle.view()
        stage = first               // before the new state, otherwise the result would appear a moment too early
        if (next.phase === "ende") over = true
        refresh()
        if (over) book()
        else if (mine || yours) keepBattle()
        else unsaved = true         // After a crash, the enemies' turns play out exactly the same again
        if (first !== 0) {
            Input.hold(500)
            clock.interval = mine ? 600 : 1200
            clock.restart()
            return
        }
        if (over || view.turn !== turn) handOver()
        onward()
    }
    function handOver() {
        host.still(over ? 1500 : 500)
        if (view.turn !== countedTurn) { countedTurn = view.turn; passed += 1 }
        if (yours && passed >= washAfter) { passed = 0; host.wash() }
    }
    function endShow() {
        clock.stop()
        stage = 0
        before = null
    }
    // Continue as soon as the result of the last action is shown
    function onward() {
        if (battle === null || over || halted || stage !== 0 || yours) return
        ask()
    }
    // The page has already asked.
    function surrender() {
        if (battle === null || over || !battle.giveUp().ok) return
        cancelJob()
        endShow()
        over = true
        refresh()
        book()
        proceeded()
    }
    function book() {
        const end = battle.view()
        const result = Profiles.act(profile, { type: "abrechnen", setup: setup, tally: end.tally, won: end.result.won })
        later.stop()
        unsaved = false
        if (!result.ok) {
            outcome = null
            say(result.message, "warnung")
            host.storeBattle(null, "")
            return
        }
        profile = result.profile
        gained = result.gained
        outcome = { mission: setup.mission, won: end.result.won, result: end.result, gained: result.gained, tally: end.tally }
        keepProfile()
        if (host.vaultBroken) host.storeBattle({ slot: slot, run: setup.run, owner: profile.seed, battle: battle.serialize() }, battle.summary())
        else host.storeBattle(null, "")
    }
    /** From the decided battlefield to the debriefing, from there to the map or into the next battle of the tournament */
    function proceeded() {
        if (page === "auswertung") {
            const given = trail[trail.length - 1].given
            hush()
            // After a defeat the map stays on this mission, after a victory it shows the next one.
            show(given.won || profile.cup !== null ? home() : [{ page: "karte", given: { mission: given.mission } }])
            return
        }
        if (battle !== null && !over && view.phase !== "ende") return
        const end = outcome
        closeBattle()
        outcome = null
        if (end === null) { show(home()); return }
        say("", "info")
        show([{ page: "karte", given: { mission: end.mission } }, { page: "auswertung", given: end }])
    }
    function again() {
        const given = { mission: trail[trail.length - 1].given.mission }
        hush()
        show([{ page: "karte", given: given }, { page: "besprechung", given: given }])
    }

    // --- Computer opponents ---

    function ask() {
        if (askedTurn !== view.turn) { askedTurn = view.turn; asked = 0; refused = [] }
        asked += 1
        if (asked > Foes.MOST_STEPS) { carryOut([{ act: "endTurn", value: view.turn }]); return }
        order = Foes.orderFor(view, terrain, refused)
        answer = null
        owed = false
        thinking = true
        job += 1
        patience.restart()
        ceiling.restart()
        worker.sendMessage({ id: job, order: order })
    }
    function cancelJob() {
        job += 1
        thinking = false
        answer = null
        owed = false
        patience.stop()
        ceiling.stop()
    }
    // One answer is one step of the turn, such as load, aim and fire. If something is rejected, the rest is dropped.
    function carryOut(moves) {
        cancelJob()
        let shot = false
        const turn = view.turn
        for (const step of moves) {
            const old = step.act === "fire" ? { view: battle.view(), reach: reach } : null
            const result = battle[step.act](step.value)
            if (!result.ok) {
                refused = refused.concat([step.act === "useAbility" || step.act === "load" ? step.value : step.act])
                break
            }
            if (old !== null) { shot = true; before = old }
            // After that someone else is up, whatever is still in the list would apply to the wrong one.
            if (battle.view().turn !== turn || battle.view().phase !== "zug") break
        }
        message = ""
        settle(shot ? 2 : 0)
    }
    Timer { id: patience; interval: root.pace; onTriggered: if (root.answer !== null) root.carryOut(root.answer) }
    Timer { id: ceiling; interval: root.limit; onTriggered: if (root.thinking) root.carryOut(Foes.plainMoves(root.order)) }
    WorkerScript {
        id: worker
        source: "rules/campaign/aiworker.mjs"
        onMessage: message => {
            if (message.id !== root.job) return
            if (!message.done) {
                if (root.halted) root.owed = true
                else sendMessage({ id: message.id })
                return
            }
            // The detour turns what the computing thread delivers into ordinary lists.
            root.answer = JSON.parse(JSON.stringify(message.moves))
            if (!root.halted && !patience.running) root.carryOut(root.answer)
        }
    }

    // --- Timers and display ---

    Timer {
        id: clock
        onTriggered: {
            if (root.stage === 1) { root.stage = 2; restart(); return }
            root.endShow()
            root.handOver()
            root.onward()
        }
    }
    Timer { id: later; objectName: "later"; interval: 2000; onTriggered: root.secure() }
    Timer { id: muster; interval: 150; onTriggered: root.launch() }
    Timer { id: opening; interval: 120; onTriggered: if (root.coming !== "" && !root.halted) root.arrive() }        // gives the notice time to appear
    Connections {
        target: root.Window.window
        enabled: root.idle && !root.halted
        function onFrameSwapped() { root.idle = false; Qt.callLater(root.warmUp) }     // the open page is painted
    }

    Loader { id: loader; objectName: "pageLoader"; anchors.fill: parent; visible: !root.guiding && root.draft === null }
    Loader {
        anchors.fill: parent
        active: root.guiding
        source: active ? "screens/campaign/GuideSheet.qml" : ""
        onLoaded: {
            item.playing = root.battle !== null
            item.direct = root.host.direct
            item.closed.connect(() => root.guide(false))
            item.pauseRequested.connect(() => root.pauseRequested())
            item.sceneChanged.connect(() => root.turned())
        }
    }
    Loader {        // lies small over the old page, the cleaning only follows with the new one
        anchors.fill: parent
        active: root.coming !== "" && root.draft === null
        sourceComponent: Item {
            objectName: "coming"
            MouseArea { anchors.fill: parent }
            Plate {
                anchors.centerIn: parent
                width: 760; height: 190
                rivets: false
                tone: "stahl"
                Title { width: parent.width; height: parent.height; size: 60; least: 32; horizontalAlignment: Text.AlignHCenter; color: parent.parent.front; text: I18n.tr((root.names[root.coming] || "Seite") + " wird geöffnet") }
            }
        }
    }
    Loader {
        anchors.fill: parent
        active: root.draft !== null
        sourceComponent: Item {
            objectName: "muster"
            Ground { tone: "sand" }
            MouseArea { anchors.fill: parent }
            Plate {
                anchors.centerIn: parent
                width: 1240; height: 360
                title: "Aufmarsch"
                Title { y: 6; width: parent.width; size: 60; least: 32; text: I18n.tr(root.drafting) }
                Label { y: 112; width: parent.width; wrapMode: Text.WordWrap; text: I18n.tr("Das Schlachtfeld wird vorbereitet.") }
            }
        }
    }
}
