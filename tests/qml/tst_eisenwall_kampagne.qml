import QtQuick
import QtTest
import PaperHub.Host 1.0
import "../../modules/ch.paperhub.panzerschlacht/rules/match.mjs" as Duel
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/battle.mjs" as Battles
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/missions.mjs" as Missions
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/perks.mjs" as Perks
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/profile.mjs" as Profiles
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/vault.mjs" as Vault
import "data/eisenwall-fortschritt.mjs" as Samples
import "data/eisenwall-abstand.mjs" as Gaps

// Campaign of IRON WALL in the real shell: start page, campaigns, page order, battle with computer opponents, storage.
// How each page looks and reacts on its own is checked by the tests of the pages.
Item {
    width: 810; height: 1080

    ShellCase {
        id: suite
        name: "EisenwallKampagne"
        readonly property string code: "ch.paperhub.panzerschlacht"
        readonly property url home: Qt.resolvedUrl("../../modules/ch.paperhub.panzerschlacht/")
        readonly property var store: Modules.storage(code)
        readonly property var game: stage ? stage.game : null
        Component { id: sack; QtObject { property list<var> of } }          // a list that is not a JavaScript array, as from C++
        Component {                                                         // storage whose settings cannot be written
            id: fullStore
            QtObject {
                property var inner
                property bool failSettings: false
                property bool exists: inner.exists
                property string summary: inner.summary
                function load() { return inner.load() }
                function save(p, s, v) { return inner.save(p, s, v) }
                function clear() { return inner.clear() }
                function settings() { return inner.settings() }
                function storeSettings(map) { return failSettings ? false : inner.storeSettings(map) }
            }
        }
        games: [Modules.module(nordlot), {
            id: code, title: "EISENWALL", subtitle: "Artillerie-Duell und Feldzug", description: "", version: "1.3.0", players: "1–2", landscape: true, slots: true,
            ok: true, problem: "", entry: home + "Main.qml", preview: home + "art/preview.svg"
        }]

        // As in ShellCase, but allows the message that Qt 6.10 itself prints when starting every compute thread.
        function init() {
            failOnWarning(/^(?!.*invalid nullptr parameter)/)
            Modules.reset()
            Modules.list = games
            Power.asleep = false
            Host.selfTest = false
            Host.exits = 0
            Host.notes = []
            Display.calls = []
            Input.holds = []
            match = null
            boot()
        }

        // Otherwise Qt 6.10 accesses already released memory on quitting
        function cleanupTestCase() { if (stage) stage.destroy(); wait(0); gc(); wait(300) }

        // As in ShellCase, but also waits for a campaign page that has only been announced so far.
        function settle() {
            const at = stage.game ? Array.from(stage.game.children).find(item => item.objectName === "campaign") : null
            if (at && at.item) tryVerify(() => !at.item || at.item.coming === "" || at.item.halted, 20000, "Seite entsteht nicht")
            tryVerify(() => !stage.cleaner.running, 8000, "Reinigung endet nicht")
            waitForPolish(stage.Window.window)
        }

        // --- Paths ---

        function camp() { return find("campaign", stage.game).item }
        function openHome() { tap("card.new", card(code)); page("home") }
        function resume() { tap("card.resume", card(code)); settle(); if (camp()) camp().pace = 0 }
        function reopen() { boot(); resume() }
        function leave() { tap("pause"); tap("pause.leave"); settle(); compare(stage.game, null) }
        function saved() { return Vault.readSave(store.payload, Vault.SAVE_SCHEMA, "") }
        function vault() { return Vault.readVault(store.values.campaign) }
        function kept(nr) { return Vault.openSlot(vault(), nr, Profiles.readProfile).profile }
        function briefOf(p) {
            const own = Profiles.vehicleOf(p, p.active)
            return Object.assign(Profiles.summaryOf(p), { difficulty: "Soldat", vehicles: p.vehicles.length, cup: "",
                look: { type: own.type, paint: own.paint, camo: own.camo, tint: own.tint, mounts: Missions.mountsOf(own.loadout) } })
        }
        // Stores profiles as after an earlier session. The last entry counts as most recently played.
        function put(profiles) {
            let next = Vault.readVault(null)
            profiles.forEach((p, nr) => { if (p !== null) next = Vault.putSlot(next, nr, p, briefOf(p)) })
            store.values = { campaign: Vault.vaultData(next) }
            store.save(Vault.packSave(Object.assign(Vault.emptySave(), { last: "kampagne" })), "Kampagne", Vault.SAVE_SCHEMA)
        }
        function fresh(name) { return Profiles.createProfile({ name: name || "Lena", tank: "keiler" }, 77) }
        function startMission(id) {
            camp().go("besprechung", { mission: id })
            page("page.besprechung")
            tap("begin")
            see("muster")
            tryVerify(() => camp().battle !== null, 20000, "kein Gefecht")
            page("page.gefecht")
        }
        // fresh profile in the first mission
        function inBattle() {
            put([fresh()])
            resume()
            startMission("erste-spur")
        }
        function yours() { tryVerify(() => (camp().yours || camp().over) && camp().stage === 0, 40000, "Gegner wird nicht fertig") }

        function seal(raw) {
            const data = JSON.stringify(raw.data)
            let h = 0x811c9dc5
            for (let i = 0; i < data.length; i++) h = Math.imul(h ^ data.charCodeAt(i), 0x01000193)
            raw.check = h >>> 0
            return JSON.stringify(raw)
        }
        // changes the saved battle and loads it anew
        function forge(change) {
            camp().secure()
            const now = saved(), raw = JSON.parse(now.campaign.battle)
            change(raw.data.state)
            now.campaign.battle = seal(raw)
            verify(Battles.restoreBattle(now.campaign.battle) !== null, "umgebautes Gefecht ungültig")
            store.save(Vault.packSave(now), store.summary, Vault.SAVE_SCHEMA)
            reopen()
            page("page.gefecht")
        }
        // Looks for the shot that wins the battle and fires it with the buttons. All opponents are almost defeated for this.
        function winBattle() {
            forge(state => state.units.forEach((unit, n) => { if (n > 0) unit.hp = 1 }))
            for (let guard = 0; !camp().over; guard++) {
                verify(guard < 12, "Gefecht endet nicht")
                yours()
                if (camp().over) break
                const text = camp().battle.serialize(), tanks = camp().view.tanks, me = tanks[0], turn = camp().view.turn
                const foe = tanks.find(tank => tank.side === 1 && tank.alive && !tank.incoming), right = foe.x > me.x
                let best = null
                for (const steep of [50, 62, 40, 72]) {
                    for (let power = 20; power <= 100 && best === null; power += 3) {
                        const copy = Battles.restoreBattle(text)
                        copy.aim(right ? steep : 180 - steep); copy.charge(power)
                        if (copy.fire(turn).ok && copy.view().tanks[0].alive && !copy.view().tanks[foe.id].alive) best = [right ? steep : 180 - steep, power]
                    }
                }
                if (best !== null) { camp().adjust(() => camp().battle.aim(best[0])); camp().adjust(() => camp().battle.charge(best[1])) }
                shoot()
            }
            compare(camp().view.result.won, true)
        }
        function shoot() {
            tap("fire")
            tap("fire.confirm")
            tryVerify(() => camp().stage === 0, 5000)
            settle()
        }

        // --- Tap areas and layout, as in tst_eisenwall.qml ---

        function placeOf(name) { const item = see(name, topmost()); return item.mapToItem(stage, 0, 0, item.width, item.height) }
        function keysAt(spot) {
            const list = []
            settle()
            const plate = find("confirm.plate", topmost())
            eachVisible(plate || topmost(), item => {
                if (item.objectName !== "tap" || !item.enabled || item.width === 0) return
                const r = item.mapToItem(stage, 0, 0, item.width, item.height)
                if (r.x + 1 < spot.x + spot.width && spot.x + 1 < r.x + r.width && r.y + 1 < spot.y + spot.height && spot.y + 1 < r.y + r.height) list.push(item.parent.objectName)
            })
            return list
        }
        // After a page change input is blocked. Without the block nothing else may be at the same spot.
        function tapOnce(name) {
            const spot = placeOf(name)
            Input.holds = []
            tap(name)
            const keys = keysAt(spot)
            verify(keys.length === 0 || Input.holds.some(ms => ms >= 500), "zweiter Tipp nach " + name + " trifft " + keys)
        }
        function layout(where) {
            settle()
            const list = [], items = []
            eachVisible(topmost(), item => {
                if (item.contentWidth !== undefined && item.text) items.push(item)
                if (item.containsPress !== undefined && item.width < 1500 && (item.width < 96 || item.height < 96)) list.push("Tippfläche " + item.parent.objectName + " " + item.width + "x" + item.height)
            })
            // a panel covers the page underneath
            const layer = item => { for (let at = item; at; at = at.parent) if (["confirm.plate", "sheet"].includes(at.objectName)) return at; return null }
            const boxes = items.map(text => {
                const ax = text.effectiveHorizontalAlignment === Text.AlignRight ? 1 : text.effectiveHorizontalAlignment === Text.AlignHCenter ? 0.5 : 0
                const ay = text.verticalAlignment === Text.AlignBottom ? 1 : text.verticalAlignment === Text.AlignVCenter ? 0.5 : 0
                return stage.mapFromItem(text, ax * (text.width - text.contentWidth), ay * (text.height - text.contentHeight), text.contentWidth, text.contentHeight)
            })
            items.forEach((text, i) => {
                const b = boxes[i], name = "«" + text.text + "»"
                if (text.contentWidth > text.width + 1) list.push(name + " braucht " + Math.round(text.contentWidth) + ", hat " + Math.round(text.width))
                if (text.contentHeight > text.height + 6 && text.wrapMode !== Text.NoWrap) list.push(name + " braucht Höhe " + Math.round(text.contentHeight) + ", hat " + Math.round(text.height))
                if (text.truncated) list.push(name + " gekürzt")
                if (text.fontInfo.pixelSize < 28) list.push(name + " nur " + text.fontInfo.pixelSize + " Pixel")
                if (b.x < 0 || b.y < -4 || b.x + b.width > stage.width || b.y + b.height > stage.height + 4) list.push(name + " über den Rand")
                for (let k = i + 1; k < boxes.length; k++) {
                    const c = boxes[k]
                    if (layer(text) !== layer(items[k])) continue
                    if (b.x + 1 < c.x + c.width - 1 && c.x + 1 < b.x + b.width - 1 && b.y + b.height * 0.2 < c.y + c.height * 0.8 && c.y + c.height * 0.2 < b.y + b.height * 0.8)
                        list.push(name + " überlappt «" + items[k].text + "»")
                }
            })
            // under a sheet nothing is reachable, then only its own targets count
            const cover = find("sheet")
            for (const pair of Gaps.tightPairs(cover || topmost(), 12)) list.push("Ziele zu nah: " + pair)
            compare(list, [], where)
        }

        // --- Start page, campaigns, guide ---

        function test_01_firstCampaign() {
            openHome()
            layout("Startseite leer")
            compare(store.exists, false)
            tapOnce("home.guide")
            for (const leaf of ["gefecht", "panzer", "duell", "feldzug"]) {
                Display.calls = []
                Input.holds = []
                tap("guide.tab." + leaf)
                verify(stage.cleaner.running || Display.calls.length > 0, "Blatt ohne Reinigung")
                verify(Input.holds.some(ms => ms >= 500), "Blatt ohne Sperre")
                layout("Spielregeln " + leaf)
            }
            tapOnce("guide.close")
            page("home")
            tapOnce("home.settings")
            layout("Einstellungen")
            compare(find("settings.pause"), null)
            tap("settings.direct.ein"); compare(store.values.direct, true)
            layout("Einstellungen, direkt")
            tap("settings.direct.aus"); compare(store.values.direct, false)
            tapOnce("settings.close")
            page("home")
            // Without a campaign the primary button leads straight to creating one, the way back is direct.
            compare(find("home.resume"), null)
            tapOnce("home.profiles")
            page("page.profile")
            layout("neuer Feldzug")
            tapOnce("top.back"); page("home")
            tap("home.profiles")
            tap("profiles.name.edit"); type("Nora"); tap("keyboard.accept")
            compare(textOf("profiles.name.value"), "Nora")
            tap("profiles.name.edit"); tap("keyboard.cancel")
            compare(textOf("profiles.name.value"), "Nora")
            for (const id of ["baer", "adler", "steinbock", "blitz", "stern"]) if (find("profiles.emblem." + id)) tap("profiles.emblem." + id)
            for (const id of ["rekrut", "soldat", "veteran"]) { tap("profiles.difficulty." + id); compare(see("page.profile").difficulty, id) }
            tap("profiles.tank.luchs")
            tapOnce("profiles.create")
            page("page.karte")
            const own = kept(0)
            compare([own.name, own.emblem, own.difficulty, own.vehicles[0].type], ["Nora", "stern", "veteran", "luchs"])
            compare(vault().last, 0)
            compare(store.summary, "Kampagne: Rang 1, 0 von " + Missions.COUNTED.length + " Missionen")
            // The card in the library leads here again.
            reopen()
            page("page.karte")
            compare(camp().profile.name, "Nora")
            tap("top.back"); page("home")
            compare(textOf("home.name"), "Nora")
            // a second campaign in the middle slot
            tap("home.profiles"); page("page.profile")
            layout("ein Feldzug, zwei freie Plätze")
            tapOnce("profiles.new.1")
            tapOnce("top.back"); see("profiles.new.1")
            tap("profiles.new.1"); compare(see("page.profile").difficulty, "rekrut")
            tapOnce("profiles.create"); page("page.karte")
            compare([kept(0).name, kept(1).name, vault().last], ["Nora", "Wacholder", 1])
            tap("top.back"); page("home")
            tap("home.leave"); settle()
            compare(stage.game, null)
        }
        function test_02_layouts_data() {
            return [{ tag: "frisch", p: Samples.fresh() }, { tag: "mitte", p: Samples.midway() }, { tag: "spät", p: Samples.late() }, { tag: "breit", p: Samples.wide() }]
        }
        function test_02_layouts(data) {
            put([data.p, null, data.p])
            openHome()
            layout("Startseite")
            tap("home.profiles"); page("page.profile")
            layout("Feldzüge")
            tapOnce("profiles.delete.0"); layout("Löschen links"); tapOnce("action.nein")
            tapOnce("profiles.delete.2"); layout("Löschen rechts"); tapOnce("action.nein")
            compare(vault().slots.filter(slot => slot !== null).length, 2)
        }
        function test_03_everyPage() {
            put([Samples.midway()])
            resume()
            page("page.karte")
            for (const area of ["garage", "werkstatt", "haendler", "fertigkeiten", "akte"]) {
                camp().go(area, {})
                page("page." + area)
                compare(camp().trail.length, 2, area)
                tap("top.back")
                page("page.karte")
            }
            // An open page is not stacked twice.
            camp().go("garage", {}); camp().go("werkstatt", {}); camp().go("garage", { uid: 2 })
            compare(camp().trail.map(entry => entry.page), ["karte", "garage"])
            compare(camp().trail[1].given.uid, 2)
        }
        function test_04_deleteInTwoSteps() {
            put([fresh("Lena"), fresh("Jonas")])
            openHome()
            tap("home.profiles")
            tapOnce("profiles.delete.0")
            tapOnce("action.ja")
            compare(vault().slots[0], null)
            compare(kept(1).name, "Jonas")
            layout("nach dem Löschen")
            tap("profiles.delete.1"); tap("action.ja")
            compare(store.exists, false)                // nothing left to continue
            tap("top.back"); page("home")
            see("home.pitch")
        }

        // --- Battle ---

        function test_10_missionStartsAndResumes() {
            inBattle()
            const fight = saved().campaign
            compare([fight.slot, fight.run], [0, 1])
            verify(store.summary.startsWith("Kampagne: Runde 1"), store.summary)
            compare(camp().yours, true)
            const seen = JSON.stringify(camp().view)
            reopen()
            page("page.gefecht")
            compare(JSON.stringify(camp().view), seen)
            compare(camp().setup.mission, "erste-spur")
            leave()
            openHome()                                  // "New game" deletes nothing
            verify(says("Ein Gefecht wartet"))
            tap("home.resume"); page("page.gefecht")
            compare(JSON.stringify(camp().view), seen)
        }
        function test_11_foeAnswers() {
            inBattle()
            const turn = camp().view.turn
            tap("fire")
            press(see("fire.confirm"))
            compare(camp().stage, 1)
            tryVerify(() => camp().stage === 2, 4000)
            tryVerify(() => camp().stage === 0, 4000)
            if (camp().yours) { settle(); camp().move(() => camp().battle.endTurn(camp().view.turn)) }
            yours()
            verify(camp().view.turn > turn)
            tryVerify(() => camp().stage === 0, 5000)
            compare(JSON.parse(saved().campaign.battle).data.state.turn, camp().view.turn)      // saved as soon as it is your turn again
        }
        // Pause and sleep screen halt the opponent, afterwards it continues at the same point.
        function test_12_pauseWhileThinking() {
            inBattle()
            camp().pace = 1500
            camp().move(() => camp().battle.endTurn(camp().view.turn))
            compare(camp().thinking, true)
            const turn = camp().view.turn
            mouseClick(see("pause")); settle()
            compare(topmost().objectName, "pauseMenu")
            wait(2500)
            compare([camp().view.turn, camp().stage, camp().thinking], [turn, 0, true])
            camp().pace = 0
            tap("pause.continue")
            yours()
            verify(camp().view.turn > turn || camp().over)
            camp().move(() => camp().battle.endTurn(camp().view.turn))
            Power.asleep = true; settle(); wait(600)
            const at = JSON.stringify(camp().view)
            wait(800)
            compare(JSON.stringify(camp().view), at)
            Power.asleep = false; settle(); tap("pause.continue")
            yours()
        }
        // If no answer arrives, the simple substitute move is played.
        function test_13_slowThinking() {
            inBattle()
            camp().limit = 1
            for (let n = 0; n < 2 && !camp().over; n++) {
                const turn = camp().view.turn
                camp().move(() => camp().battle.endTurn(turn))
                yours()
                verify(camp().view.turn > turn)
            }
        }
        function test_14_winIsBookedOnce() {
            inBattle()
            const money = kept(0).money
            winBattle()
            see("proceed")                              // the battlefield stays
            const p = kept(0)
            compare([p.settled, p.stats.wins], [1, 1])
            verify(p.money > money)
            compare(saved().campaign, null)
            tap("proceed"); page("page.auswertung")
            compare(textOf("verdict"), "Sieg")
            camp().proceeded()
            page("page.karte")
            compare(kept(0).settled, 1)
        }
        // Crash between profile and save: the profile is already booked, the old battle is still there.
        function test_15_crashBetweenTheFiles() {
            inBattle()
            forge(state => state.units.forEach((unit, n) => { if (n > 0) unit.hp = 1 }))
            const old = store.payload
            winBattle()
            const money = kept(0).money
            store.payload = old
            reopen()
            page("page.karte")
            compare([kept(0).settled, kept(0).money], [1, money])
            compare(saved().campaign, null)
            compare(camp().notice, "")
        }
        function test_16_surrender() {
            inBattle()
            tap("order.open"); tapOnce("surrender"); layout("Aufgeben"); tapOnce("action.nein")
            compare(camp().over, false)
            tap("surrender"); tapOnce("action.ja")
            page("page.auswertung")
            compare(textOf("verdict"), "Abgebrochen")
            compare([kept(0).settled, kept(0).stats.losses], [1, 1])
            compare(saved().campaign, null)
        }
        function test_17_restartCountsAsLost() {
            inBattle()
            const first = camp().battle
            tap("pause"); tap("pause.restart"); tap("action.nein")
            compare(camp().battle, first)
            tap("pause"); tap("pause.restart"); tap("action.ja")
            tryVerify(() => camp().battle !== null && camp().battle !== first, 20000)
            page("page.gefecht")
            compare([kept(0).settled, kept(0).stats.losses], [1, 1])
            compare(saved().campaign.run, 2)
            verify(says("gebucht"))
            verify(says("Der abgebrochene Versuch ist gebucht."))
            // Outside a battle "Restart" stays on the page and says what applies.
            tap("order.open"); tap("surrender"); tap("action.ja"); page("page.auswertung")
            const p = JSON.stringify(kept(0))
            tap("top.pause"); tap("pause.restart"); tap("action.ja")
            page("page.auswertung")
            verify(says("Es läuft kein Gefecht, dein Feldzug bleibt."))
            layout("Neu starten ohne Gefecht")
            compare(JSON.stringify(kept(0)), p)
        }
        // If the decided battlefield is still there, there is nothing left to abort.
        function test_17_restartAfterWin() {
            inBattle()
            winBattle()
            tap("pause"); tap("pause.restart"); tap("action.ja")
            tryVerify(() => camp().battle !== null && !camp().over, 20000)
            page("page.gefecht")
            compare([kept(0).settled, kept(0).stats.wins, kept(0).stats.losses], [1, 1, 0])
            compare(camp().notice, "Dein Sieg ist gebucht.")
        }
        // After the end the history and the opponents can be looked up, no more actions are taken.
        function test_17_readAfterTheEnd() {
            inBattle()
            winBattle()
            tap("order.open"); see("order.close"); compare(find("surrender"), null); tap("order.close")
            tap("foes.open"); tap("foes.close")
            const seen = JSON.stringify(camp().view), field = see("field"), me = camp().view.tanks[0]
            mouseDrag(field, 2 * me.x * field.scale, 2 * me.y - 30, 120, 0)
            for (const name of ["fire", "end", "drive.right"]) compare(find(name), null)
            compare(JSON.stringify(camp().view), seen)
            tap("proceed"); page("page.auswertung")
        }
        // A lost mission stays selected on the map.
        function test_17_mapAfterDefeat() {
            const p = Samples.midway()
            clearWay(p, "waldschrat")
            put([p]); resume()
            startMission("waldschrat")
            tap("order.open"); tap("surrender"); tap("action.ja"); page("page.auswertung")
            camp().proceeded()
            compare(page("page.karte").chosen, "waldschrat")
        }
        function test_18_guideInBattle() {
            inBattle()
            const view = camp().view
            tap("order.open"); tap("rules.open")
            see("guide.pause")
            layout("Anleitung im Gefecht")
            tap("guide.pause"); tap("pause.continue")
            tapOnce("guide.close")
            page("page.gefecht")
            compare(camp().view, view)
            compare(camp().halted, false)
        }
        // Settings in battle: it rests as in the pause, afterwards "Fire" shoots immediately.
        function test_19_settingsInBattle() {
            inBattle()
            const base = camp(), view = base.view, slots = JSON.stringify(vault().slots)
            tap("order.open"); tapOnce("settings.open")
            layout("Einstellungen im Gefecht")
            compare(base.halted, true)
            game.conceal(); game.reveal()
            compare(base.halted, true, "ruht, solange die Einstellungen offen sind")
            tap("settings.direct.ein")
            compare(store.values.direct, true)
            compare(JSON.stringify(vault().slots), slots)
            tap("settings.pause"); tap("pause.continue")
            tapOnce("settings.close")
            page("page.gefecht")
            compare(camp().halted, false)
            compare(camp().view, view)
            tap("order.close")
            tap("fire")
            verify(camp().view.tally.shots === 1)
            tryVerify(() => camp().stage === 0, 5000)
            reopen(); page("page.gefecht")
            compare(game.direct, true)
            // "Restart" from the pause also closes the settings
            yours()
            tap("order.open"); tap("settings.open"); tap("settings.pause"); tap("pause.restart"); tap("action.ja")
            settle()
            compare(game.configuring, false)
            tryVerify(() => camp().battle !== null, 20000)
            page("page.gefecht")
        }
        // wins everything that lies before this mission
        function clearWay(p, id) {
            for (const need of Missions.missionById(id).needs[0] || []) {
                clearWay(p, need)
                if (!p.missions[need]) p.missions[need] = { tries: 1, wins: 1, stars: 1, extras: [false, false, false], best: { turns: 9, hits: 50, taken: 10 } }
            }
        }
        function test_19_tournament() {
            const p = Samples.midway(), cup = "duenenpokal"
            clearWay(p, cup)
            put([p])
            resume()
            compare(Missions.stateOf(camp().profile, cup), "offen")
            startMission(cup)
            winBattle()
            tap("proceed"); page("page.auswertung")
            compare(textOf("verdict"), "Etappensieg")
            compare(kept(0).cup.mission, cup)
            camp().again(); page("page.besprechung")
            // In the middle of a tournament "Continue" leads to the next briefing.
            leaveFrom("top.pause")
            resume()
            page("page.besprechung")
            compare(camp().trail[1].given.mission, cup)
            tap("begin")
            tryVerify(() => camp().battle !== null, 20000)
            compare(camp().setup.stage, 1)
        }
        function leaveFrom(key) { tap(key); tap("pause.leave"); settle(); compare(stage.game, null) }
        function test_20_newCampaignPlus() {
            const p = Samples.late(), ng = p.ng
            put([p])
            resume()
            camp().act({ type: "weiterfuehren" })
            compare(camp().mood, "gut", camp().message)
            compare(kept(0).ng, ng + 1)
            compare(kept(0).vehicles.length, p.vehicles.length)
            reopen(); page("page.karte")
            compare(camp().profile.ng, ng + 1)
        }
        function test_21_lockedWhileFighting() {
            inBattle()
            const money = kept(0).money
            camp().act({ type: "kaufen", kind: "shell", id: "spreng", count: 1 })
            compare([camp().mood, kept(0).money], ["warnung", money])
            camp().back(); page("page.karte")
            camp().go("gefecht", {}); page("page.gefecht")
            camp().back(); camp().back(); page("home")  // the battle is waiting
            verify(says("Ein Gefecht wartet"))
        }

        // What has never been open yet is announced. Preloading happens one at a time, never in the pause or in battle.
        function test_22_pagesWarmUp() {
            put([Samples.midway()]); resume(); page("page.karte")
            const root = camp()
            mouseClick(see("top.area.garage"))
            compare(root.coming, "garage"); see("coming"); verify(says("Garage wird geöffnet"))
            verify(Input.holds.some(ms => ms >= 500))
            page("page.garage"); compare(find("coming"), null)
            tap("top.back"); page("page.karte")
            mouseClick(see("top.area.garage"))
            compare(root.coming, ""); page("page.garage")               // the second time without a notice
            tryVerify(() => root.ahead.length === 0 && !root.warming, 40000, "Vorladen endet nicht")
            verify(root.stock.length >= 6)
            leaveFrom("top.pause")
            resume(); page("page.karte")
            const other = camp(), left = other.ahead.length
            mouseClick(see("top.pause")); settle(); wait(1200)
            verify(!other.warming); compare(other.ahead.length, left)
            tap("pause.continue")
        }
        // From the trader "Back" leads into the ammunition sheet again, with the changed load.
        function test_23_ammoAndShop() {
            put([Samples.midway()]); resume(); page("page.karte")
            tap("card.open"); page("page.besprechung")
            tap("ammo.change")
            const own = () => camp().profile.vehicles.find(entry => entry.uid === camp().profile.active)
            verify(Object.keys(own().shells).length > 0)
            tap("ammo.clear"); tap("ammo.shop"); page("page.haendler")
            compare(Object.keys(own().shells).filter(id => own().shells[id] > 0).length, 0)
            compare(see("page.haendler").area, "munition")
            tap("top.back"); page("page.besprechung")
            compare(see("page.besprechung").sheet, "munition")
            tap("top.back"); page("page.besprechung"); compare(see("page.besprechung").sheet, "")
            tap("top.back"); page("page.karte")
        }
        // The library card names the correct state after deleting and in the new run.
        function test_24_libraryLine() {
            const old = Samples.late(), all = Missions.COUNTED.length
            put([fresh("Lena"), old]); resume(); page("page.karte")
            camp().act({ type: "weiterfuehren" }); compare(camp().mood, "gut", camp().message)
            verify(store.summary.includes("0 von " + all), store.summary)
            put([fresh("Lena"), Samples.midway()])
            store.save(store.payload, "Kampagne: alt", Vault.SAVE_SCHEMA)
            boot(); openHome(); tap("home.profiles")
            tap("profiles.delete.1"); tap("action.ja")
            compare(store.summary, "Kampagne: Rang 1, 0 von " + all + " Missionen")
        }

        // --- Several saves side by side ---

        function test_30_duelAndBattle() {
            inBattle()
            const fight = JSON.stringify(camp().view)
            leave()
            openHome(); tap("home.duel"); page("setup"); tap("setup.begin"); page("battle")
            const duel = JSON.stringify(game.view)
            verify(saved().campaign !== null)
            reopen(); page("battle")                    // the duel last
            compare(JSON.stringify(game.view), duel)
            leave()
            openHome()
            layout("beides gespeichert, zuletzt das Duell")
            tap("home.resume"); page("battle"); leave(); openHome()
            tap("home.profiles"); tap("profiles.play.0"); page("page.gefecht"); compare(JSON.stringify(camp().view), fight)
            reopen(); page("page.gefecht")              // the battle last
            leave()
            openHome()
            layout("beides gespeichert, zuletzt das Gefecht")
            tap("home.duel"); tap("action.weiter"); page("battle")
            compare(JSON.stringify(game.view), duel)
            reopen(); page("battle")
            tap("pause"); tap("pause.restart"); tap("action.ja"); page("setup")
            compare(saved().duel, null)
            verify(saved().campaign !== null && kept(0) !== null)
            tap("setup.back"); page("home"); tap("home.leave"); settle(); resume()
            page("page.gefecht")
        }
        // From the setup "Back" leads to the start page, a saved duel stays.
        function test_30_backFromSetup() {
            openHome(); tap("home.duel"); page("setup")
            layout("Vorbereitung")
            tapOnce("setup.back"); page("home")
            compare(store.exists, false)
            tap("home.duel"); page("setup"); tap("setup.begin"); page("battle")
            const duel = JSON.stringify(game.view)
            leave(); openHome()
            tap("home.duel"); tap("action.neu"); page("setup")
            tapOnce("setup.back"); page("home")
            verify(saved().duel !== null)
            tap("home.duel"); tap("action.weiter"); page("battle")
            compare(JSON.stringify(game.view), duel)
        }
        function test_31_oldDuel() {
            store.save(Duel.createMatch({}, 5).serialize(), "Runde 1", 1)
            openHome()
            see("home.resume")
            tap("home.duel"); layout("Duell ersetzen"); tap("action.nein"); page("home")
            tap("home.duel"); tap("action.weiter"); page("battle")
        }
        function test_32_onlyOneBattle() {
            put([fresh("Lena"), fresh("Jonas")])
            openHome(); tap("home.profiles"); tap("profiles.play.0"); page("page.karte")
            startMission("erste-spur")
            leave(); openHome(); tap("home.profiles")
            verify(says("Gefecht läuft", see("profiles.slot.0")))
            tap("profiles.play.1"); page("page.karte")
            camp().go("besprechung", { mission: "erste-spur" }); tap("begin")
            verify(says("Lena"))
            layout("anderes Gefecht")
            tap("action.nein"); compare(camp().battle, null)
            compare(saved().campaign.slot, 0)
            tap("begin"); tap("action.ja")
            tryVerify(() => camp().battle !== null, 20000)
            compare([kept(0).settled, kept(1).settled], [1, 0])
            compare([saved().campaign.slot, vault().last], [1, 1])
        }
        function test_33_deleteWithBattle() {
            inBattle(); leave(); openHome(); tap("home.profiles")
            tap("profiles.delete.0"); tap("action.ja")
            compare([store.exists, vault().slots[0]], [false, null])
        }

        // --- Damaged storage ---

        function damage(nr, both) {
            const data = JSON.parse(JSON.stringify(store.values))
            data.campaign.slots[nr].now = data.campaign.slots[nr].now.replace('"money":', '"money":1')
            if (both) data.campaign.slots[nr].old = "kaputt"
            store.values = data
        }
        function test_40_damagedProfile() {
            put([fresh()]); resume()
            camp().act({ type: "schwierigkeit", value: "rekrut" })
            camp().act({ type: "schwierigkeit", value: "veteran" })
            damage(0, false)
            reopen(); page("page.karte")
            verify(camp().notice.includes("Der vorherige wurde geladen"), camp().notice)
            compare(camp().profile.difficulty, "rekrut")
            compare(kept(0).difficulty, "rekrut")
            reopen()
            compare(camp().notice, "")
            damage(0, true)
            reopen(); page("page.profile")
            verify(says("beschädigt"))
            layout("beschädigter Feldzug")
            compare(find("profiles.play.0"), null)
            tap("profiles.delete.0"); tap("action.ja")
            see("profiles.new.0")
        }
        function test_41_damagedBattle() {
            inBattle()
            const now = saved()
            now.campaign.battle = now.campaign.battle.replace('"turn":1', '"turn":2')
            store.save(Vault.packSave(now), "Test", Vault.SAVE_SCHEMA)
            reopen(); page("page.karte")
            verify(camp().notice.includes("nicht lesbar"))
            compare([saved().campaign, kept(0).settled], [null, 0])
        }
        function test_42_damagedSave() {
            put([fresh()])
            store.save("{", "Test", Vault.SAVE_SCHEMA)
            resume()
            verify(says("Deine Feldzüge sind davon nicht betroffen"))
            layout("Meldung")
            tap("action.neu"); page("home")
            tap("home.resume"); page("page.karte")
            store.status = "defekt"; boot(); openHome() // without a confirmation question, but with a notice
            verify(says("beschädigt", see("home.notice")))
            layout("Startseite mit Hinweis")
        }
        function test_43_newerVault() {
            put([fresh()])
            const data = JSON.parse(JSON.stringify(store.values))
            data.campaign.v = 2
            store.values = data
            openHome()
            layout("neuere Feldzüge")
            compare([find("home.resume"), find("home.profiles")], [null, null])
            tap("home.duel"); page("setup"); tap("setup.begin"); page("battle")
            compare(store.values.campaign.v, 2)         // stays unchanged
            // "Restart" in the duel does not make the campaign the last game
            tap("pause"); tap("pause.restart"); tap("action.ja"); page("setup")
            compare(saved() === null || saved().last === "duell", true)
            compare(store.values.campaign.v, 2)
        }
        // "Continue" in the library does not bypass the lock.
        function test_43_newerVaultResumed() {
            put([fresh()])
            const data = JSON.parse(JSON.stringify(store.values))
            data.campaign.v = 2; data.campaign.extra = "neu"
            store.values = data
            tap("card.resume", card(code)); page("home")
            compare(find("home.profiles"), null)
            verify(says("neueren Version"))
            layout("neuere Feldzüge, fortgesetzt")
            game.storeVault(game.vault)
            compare([store.values.campaign.v, store.values.campaign.extra], [2, "neu"])
        }
        // A single profile of a newer version is not damaged and stays.
        function test_43_newerProfile() {
            put([fresh("Lena"), fresh("Jonas")])
            const data = JSON.parse(JSON.stringify(store.values)), slot = data.campaign.slots[1]
            slot.now = JSON.stringify(Object.assign(JSON.parse(slot.now), { v: 99 }))
            store.values = data
            resume(); page("page.profile")
            verify(says("neueren Version")); verify(!says("beschädigt"))
            layout("ein neuerer Feldzug")
            compare(find("profiles.play.1"), null)
            tap("profiles.play.0"); page("page.karte")
            compare(store.values.campaign.slots[1].now, slot.now)
        }
        // If a battle is still running there, another campaign asks first. The newer profile stays as it is.
        function test_43_newerProfileInBattle() {
            put([fresh("Lena"), fresh("Jonas")])
            openHome(); tap("home.profiles"); tap("profiles.play.1"); page("page.karte")
            startMission("erste-spur")
            leave()
            const data = JSON.parse(JSON.stringify(store.values)), slot = data.campaign.slots[1]
            slot.now = JSON.stringify(Object.assign(JSON.parse(slot.now), { v: 99 }))
            store.values = data
            openHome(); tap("home.profiles"); tap("profiles.play.0"); page("page.karte")
            camp().go("besprechung", { mission: "erste-spur" }); tap("begin")
            verify(says("neueren Version"))
            layout("anderes Gefecht, neuere Version")
            tap("action.nein"); compare([camp().battle, saved().campaign.slot], [null, 1])
            tap("begin"); tap("action.ja")
            tryVerify(() => camp().battle !== null, 20000)
            compare(saved().campaign.slot, 0)
            compare(store.values.campaign.slots[1].now, slot.now)
        }
        // The settings are missing, the save still knows of a battle: that is said.
        function test_43_lostSettings() {
            inBattle(); leave()
            store.values = ({})
            resume(); page("page.profile")
            verify(says("Die Feldzüge liessen sich nicht lesen."))
            layout("verlorene Feldzüge")
            leaveFrom("top.pause")
            store.values = ({})
            openHome()
            verify(says("Die Feldzüge liessen sich nicht lesen."))
            layout("verlorene Feldzüge, Startseite")
        }
        // On the device the storage delivers lists from C++. For them Array.isArray() is false.
        function test_44_listsFromTheDevice() {
            put([fresh(), null, Samples.midway()])
            const data = JSON.parse(JSON.stringify(store.values))
            data.campaign.slots = sack.createObject(suite, { of: data.campaign.slots }).of
            verify(!Array.isArray(data.campaign.slots))
            store.values = data
            openHome()
            tap("home.profiles"); page("page.profile")
            see("profiles.play.0"); see("profiles.new.1"); see("profiles.play.2")
        }

        // --- Full storage ---

        function test_50_fullStorage() {
            const inner = Modules.storage(code), full = fullStore.createObject(suite, { inner: inner })
            Modules.storages[code] = full
            put([fresh()])
            resume()
            startMission("erste-spur")
            forge(state => state.units.forEach((unit, n) => { if (n > 0) unit.hp = 1 }))
            full.failSettings = true
            winBattle()
            verify(camp().notice.includes("nicht gesichert"), camp().notice)
            compare(game.saveFailed, true)
            compare(kept(0).settled, 0)
            verify(saved().campaign !== null)           // the decided battle waits to be booked
            const text = inner.payload
            // Crash now: it is booked the next time it is opened.
            full.failSettings = false
            reopen(); page("page.auswertung")
            compare([kept(0).settled, saved().campaign], [1, null])
            // Without a crash the pause catches up on it.
            put([fresh()])
            inner.save(text, "Test", Vault.SAVE_SCHEMA)
            full.failSettings = true
            reopen(); page("page.auswertung")
            compare(kept(0).settled, 0)
            full.failSettings = false
            tap("top.pause")
            compare(textOf("pause.saved"), "Der Spielstand ist gesichert.")
            compare([kept(0).settled, saved().campaign], [1, null])
        }
        // A booked battle that only exists in the save is not displaced by any new one.
        function test_50_nextBattleWaits_data() { return [{ tag: "besprechung" }, { tag: "neu starten" }] }
        function test_50_nextBattleWaits(data) {
            const full = fullStore.createObject(suite, { inner: Modules.storage(code) })
            Modules.storages[code] = full
            put([fresh()]); resume(); startMission("erste-spur")
            forge(state => state.units.forEach((unit, n) => { if (n > 0) unit.hp = 1 }))
            full.failSettings = true
            winBattle()
            const money = camp().profile.money, waiting = saved().campaign.battle
            if (data.tag === "besprechung") {
                tap("proceed"); page("page.auswertung"); camp().go("besprechung", { mission: "zwei-am-hang" }); page("page.besprechung")
                tap("begin")
            } else { tap("pause"); tap("pause.restart"); tap("action.ja") }
            page("page.besprechung"); wait(300)
            compare(camp().battle, null)
            verify(says("bis dein Feldzug gesichert ist"))
            layout("nächstes Gefecht wartet")
            compare(saved().campaign.battle, waiting)
            full.failSettings = false
            tap("begin"); tryVerify(() => camp().battle !== null, 20000); page("page.gefecht")
            compare([kept(0).settled, kept(0).money], [1, money])
        }
        function test_51_fullSave() {
            inBattle()
            store.failSave = true
            camp().move(() => camp().battle.endTurn(camp().view.turn))
            yours()
            verify(says("nicht gesichert"))
            store.failSave = false
            tap("pause")
            compare(textOf("pause.saved"), "Der Spielstand ist gesichert.")
            compare(JSON.parse(saved().campaign.battle).data.state.turn, camp().view.turn)
        }
        // With a save error the way to the library is only after a confirmation question.
        function test_52_leaveWithoutSaving() {
            const full = fullStore.createObject(suite, { inner: Modules.storage(code) })
            Modules.storages[code] = full
            put([fresh()])
            openHome()
            full.failSettings = true
            tap("home.resume"); tap("campaign", page("page.karte")); tap("level.veteran")
            verify(says("nicht gesichert"))
            tap("top.back"); page("home")
            tapOnce("home.leave")
            layout("Verlassen ohne Sichern")
            tapOnce("action.nein"); page("home")
            tap("home.leave"); tap("action.ja"); settle()
            compare(stage.game, null)
            // If it works on the second attempt, nobody is asked.
            openHome(); tap("home.resume"); tap("campaign", page("page.karte")); tap("level.veteran"); tap("top.back"); page("home")
            full.failSettings = false
            tap("home.leave"); settle()
            compare(stage.game, null)
            compare(kept(0).difficulty, "veteran")
        }

        // --- Whole sequences by tapping alone ---
        // The rules here only calculate which shot would be good. It is set and fired with the buttons.

        function tapAt(name, x, y) {
            settle()
            const item = see(name, topmost())
            verify(within(item, topmost()), "verdeckt: " + name)
            mouseClick(item, x, y)
            settle()
        }
        function tapSpot(id) {
            const spot = see("chart").spots.find(entry => entry.id === id)
            tapAt("map.touch", spot.x, spot.y)
            compare(see("page.karte").chosen, id)
        }
        function aimTo(angle, power) {
            const me = () => camp().view.tanks[0]
            for (let n = 0; me().angle !== angle; n++) {
                const gap = angle - me().angle
                verify(n < 40, "Winkel " + angle + " nicht erreicht, steht auf " + me().angle)
                tap(gap >= 10 ? "angle.more10" : gap <= -10 ? "angle.less10" : gap > 0 ? "angle.more" : "angle.less")
            }
            if (Math.abs(me().power - power) > 10) tapAt("power.slider", see("power.slider").place(power), 50)
            for (let n = 0; me().power !== power; n++) {
                verify(n < 40, "Stärke " + power + " nicht erreicht, steht auf " + me().power)
                tap(me().power < power ? "power.more" : "power.less")
            }
        }
        // the best of about fifty shots: as much damage as possible, otherwise as close to the target as possible
        function bestShot() {
            const text = camp().battle.serialize(), turn = camp().view.turn, tanks = camp().view.tanks, me = tanks[0]
            const open = tanks.filter(tank => tank.side === 1 && tank.alive && !tank.incoming), builds = open.filter(tank => tank.kind === "bau")
            const aims = camp().view.goal.kind === "zerstoeren" && builds.length > 0 ? builds : open
            const foe = aims.reduce((a, b) => Math.abs(a.x - me.x) <= Math.abs(b.x - me.x) ? a : b), right = foe.x > me.x
            let best = [-1e6, me.angle, me.power]
            const weigh = (angle, power) => {
                const copy = Battles.restoreBattle(text)
                if (!copy.aim(angle).ok || !copy.charge(power).ok || !copy.fire(turn).ok) return
                const after = copy.view().tanks, past = after[0].past, hit = past[past.length - 1].hitX
                const hurt = aims.reduce((sum, tank) => sum + Math.max(0, tank.hp - after[tank.id].hp), 0)
                const worth = after[0].hp < me.hp ? -2000 : hurt > 0 ? 1000 + hurt : hit < 0 ? -3000 : -Math.abs(hit - foe.x)
                if (worth > best[0]) best = [worth, angle, power]
            }
            for (const steep of [48, 66]) for (let power = 28; power <= 100; power += 6) weigh(right ? steep : 180 - steep, power)
            const angle = best[1], middle = best[2]
            for (let power = Math.max(10, middle - 5); power <= Math.min(100, middle + 5); power++) weigh(angle, power)
            return best
        }
        function endTurn() {
            tap("end")
            if (part("dialog").visible) tap("action.ja")
            settle()
        }
        // Plays the open battle to the end and goes to the evaluation.
        function fight(shooting) {
            for (let guard = 0; !camp().over; guard++) {
                verify(guard < 45, "Gefecht endet nicht")
                yours()
                if (camp().over) break
                if (shooting) {
                    const shot = bestShot()
                    aimTo(shot[1], shot[2])
                    shoot()
                    if (camp().over || !camp().yours) continue
                }
                endTurn()
            }
            tryVerify(() => camp().stage === 0, 5000)
            tap("proceed"); page("page.auswertung")
        }
        function enterMission(id) {
            page("page.karte"); tapSpot(id)
            tap("card.open"); page("page.besprechung")
            if (camp().profile.vehicles.find(own => own.uid === camp().profile.active).hp < 0.6) { tap("own.repair"); tap("confirm.yes") }
            tap("begin")
            tryVerify(() => camp().battle !== null, 20000, "kein Gefecht")
            page("page.gefecht")
            camp().pace = 0
        }
        // A defeat is part of it, then once more.
        function winMission(id) {
            for (let tries = 0; ; tries++) {
                verify(tries < 4, id + " nicht zu gewinnen")
                enterMission(id)
                fight(true)
                layout("Auswertung " + id)
                const won = textOf("verdict") === "Sieg"
                tap(won ? "first" : "second")
                page("page.karte")
                if (won) break
            }
            verify(kept(0).missions[id].wins > 0)
        }
        // After a restart everything is as before.
        function sameAfterRestart() {
            const p = JSON.stringify(kept(0))
            reopen(); page("page.karte")
            compare(JSON.stringify(camp().profile), p)
        }

        function test_70_threeMissions() {
            openHome()
            tap("home.profiles")
            tap("profiles.name.edit"); type("Mara"); tap("keyboard.accept")
            tap("profiles.create")
            winMission("erste-spur")
            verify(kept(0).money > 0)
            winMission("zwei-am-hang")

            // buy an affordable part from the trader that fits, and install it right away
            tap("top.area.haendler"); page("page.haendler")
            tap("area.bauteile"); tap("filter.switch.fit"); tap("filter.switch.cheap")
            layout("Händler, bezahlbar")
            const shop = see("page.haendler"), at = shop.list.findIndex(ware => ware.kind === "part" && ware.lock === "" && ware.stored + ware.mounted === 0)
            verify(at >= 0 && at < shop.per, "nach zwei Missionen gibt es nichts Bezahlbares")
            tap("card." + at)
            const part = shop.current.id, money = kept(0).money
            tap("detail.buy")
            if (find("confirm.yes", topmost())) tap("confirm.yes")
            compare(kept(0).parts[part], 1)
            verify(kept(0).money < money)
            layout("Händler, gekauft")
            tap("detail.forward"); page("page.werkstatt")
            layout("Werkstatt mit neuem Teil")
            tap("deed")
            verify(JSON.stringify(kept(0).vehicles[0].loadout).includes(part), part + " ist nicht eingebaut")
            sameAfterRestart()

            winMission("talspeicher")
            compare(kept(0).stats.wins, 3)

            // skill
            tap("top.area.fertigkeiten"); page("page.fertigkeiten")
            const perk = Perks.PERKS.find(entry => Perks.perkBlock([], entry.id, see("page.fertigkeiten").points.free) === "")
            verify(perk, "nach drei Missionen gibt es keinen Fertigkeitspunkt")
            tap("perk." + perk.id); tapOnce("learn"); layout("Fertigkeit bestätigen"); tapOnce("learn.yes")
            compare(kept(0).perks, [perk.id])
            layout("Fertigkeit gelernt")

            // paint
            tap("top.area.garage"); page("page.garage")
            tap("tab.aussehen")
            const paint = see("page.garage").options.paint.find(entry => entry.state === "kaufen" && entry.enough)
            verify(paint, "nach drei Missionen gibt es keinen bezahlbaren Lack")
            tap("paint.paint." + paint.id); layout("Lack in Vorschau"); tapOnce("paint.buy"); tapOnce("confirm.yes")
            compare(kept(0).vehicles[0].paint, paint.id)
            layout("neuer Lack")
            sameAfterRestart()
        }
        // Whoever only watches loses, and is told what caused it.
        function test_71_defeat() {
            put([fresh()]); resume()
            enterMission("erste-spur")
            fight(false)
            compare(textOf("verdict"), "Niederlage")
            layout("Niederlage")
            see("advicePlate")
            compare([kept(0).stats.losses, kept(0).missions["erste-spur"].wins], [1, 0])
            tapOnce("first"); page("page.besprechung")
            layout("Besprechung nach der Niederlage")
            if (kept(0).vehicles[0].hp < 1) {
                tapOnce("own.repair"); layout("Reparatur nach der Niederlage"); tapOnce("confirm.yes")
                verify(kept(0).vehicles[0].hp > 0)
            }
            tap("begin")
            tryVerify(() => camp().battle !== null, 20000)
        }
        function weaken() { forge(state => state.units.forEach((unit, n) => { if (n > 0) unit.hp = 1 })) }
        // all battles of a tournament, quit and continued every time in between
        function test_72_wholeTournament() {
            const p = Samples.midway(), cup = "duenenpokal", stages = Missions.missionById(cup).stages.length
            clearWay(p, cup)
            put([p]); resume()
            enterMission(cup)
            for (let stage = 0; stage < stages; stage++) {
                compare(camp().setup.stage, stage)
                weaken(); fight(true)
                layout("Turnier, Gefecht " + (stage + 1))
                if (stage === stages - 1) break
                compare(textOf("verdict"), "Etappensieg")
                leaveFrom("top.pause"); resume(); page("page.besprechung")
                layout("Turnier, Besprechung " + (stage + 2))
                tap("begin")
                tryVerify(() => camp().battle !== null, 20000)
                camp().pace = 0
            }
            compare(textOf("verdict"), "Pokal gewonnen")
            compare(kept(0).cup, null)
            tap("first"); page("page.karte")
        }
        function test_73_boss_data() { return [{ tag: "waldschrat", p: Samples.midway() }, { tag: "korvin", p: Samples.late() }] }
        function test_73_boss(data) {
            clearWay(data.p, data.tag)
            data.p.cup = null
            const wins = data.p.missions[data.tag] ? data.p.missions[data.tag].wins : 0
            put([data.p]); resume()
            enterMission(data.tag)
            compare(camp().view.goal.kind, "boss")
            layout(data.tag)
            weaken(); fight(true)
            compare(textOf("verdict"), "Sieg")
            layout("Sieg über " + data.tag)
            compare(kept(0).missions[data.tag].wins, wins + 1)
        }

        // From every side: pause and resume, pause and library, crash. Nothing is ever lost.
        function test_74_leaveEveryPage_data() {
            return [{ tag: "karte", way: [] }, { tag: "schwierigkeit", way: ["campaign"] }, { tag: "besprechung", way: ["card.open"] }, { tag: "panzerwahl", way: ["card.open", "own.change"] },
                { tag: "munition", way: ["card.open", "ammo.change"] }, { tag: "garage", way: ["top.area.garage"] }, { tag: "aussehen", way: ["top.area.garage", "tab.aussehen"] },
                { tag: "werkstatt", way: ["top.area.garage", "workshop"] }, { tag: "ausstattungen", way: ["top.area.garage", "workshop", "sheet.sets"] },
                { tag: "haendler", way: ["top.area.haendler"] }, { tag: "fertigkeiten", way: ["top.area.fertigkeiten"] }, { tag: "akte", way: ["top.area.akte", "tab.statistik"] }]
        }
        function test_74_leaveEveryPage(data) {
            put([Samples.midway()]); resume()
            const p = JSON.stringify(kept(0)), go = () => { for (const key of data.way) tap(key, page("page." + camp().page)) }
            go()
            const here = camp().page
            layout(data.tag)
            tapOnce("top.pause"); compare(topmost().objectName, "pauseMenu"); tapOnce("pause.continue")
            compare(camp().page, here)
            leaveFrom("top.pause"); resume(); page("page.karte")
            go(); reopen(); page("page.karte")
            compare(JSON.stringify(camp().profile), p)
        }
        // An opponent that is still computing when leaving afterwards acts exactly as it would have without interruption.
        function test_75_leaveWhileThinking() {
            put([fresh()]); resume(); enterMission("erste-spur")
            camp().secure()
            const text = store.payload
            const lineUp = () => { page("page.gefecht"); camp().pace = 0; yours(); tryVerify(() => camp().stage === 0, 5000); return JSON.stringify(camp().view) }
            endTurn()
            const straight = lineUp()
            for (const how of ["pause", "absturz", "duell"]) {
                store.save(text, "Test", Vault.SAVE_SCHEMA)
                reopen(); page("page.gefecht")
                camp().pace = 3000
                endTurn()
                compare(camp().thinking, true)
                if (how === "pause") { tap("pause"); tap("pause.leave"); settle(); compare(stage.game, null); resume() }
                else if (how === "absturz") reopen()
                else {
                    leave(); openHome()
                    tap("home.duel"); page("setup"); tap("setup.begin"); page("battle")
                    tap("pause"); tap("pause.leave"); settle()
                    openHome(); tap("home.profiles"); tap("profiles.play.0")
                }
                page("page.gefecht")
                if (camp().yours) endTurn()     // what is saved is the state at the start of the own turn
                compare(lineUp(), straight, how)
            }
        }
        // The shot counts as soon as it is fired, even if its trajectory is still being shown.
        function test_76_leaveWhileShooting() {
            put([fresh()]); resume(); enterMission("erste-spur")
            tap("fire"); press(see("fire.confirm"))
            compare(camp().stage, 1)
            const seen = JSON.stringify(camp().view)
            mouseClick(see("pause")); settle()
            tap("pause.leave"); settle(); resume(); page("page.gefecht")
            compare(JSON.stringify(camp().view), seen)
            compare(camp().view.tanks[0].past.length, 1)
        }
        function test_77_leaveDebrief() {
            put([fresh()]); resume(); enterMission("erste-spur")
            weaken(); fight(true)
            const p = JSON.stringify(kept(0))
            leaveFrom("top.pause"); resume(); page("page.karte")
            compare(JSON.stringify(kept(0)), p)
            compare(kept(0).settled, 1)
        }

        // --- Random input ---

        function test_60_random_data() { return [{ tag: "frisch", p: fresh(), s: 11 }, { tag: "mitte", p: Samples.midway(), s: 222 }] }
        function test_60_random(data) {
            let h = data.s
            const rnd = n => { h = Math.imul(h ^ h >>> 15, 2246822519) + 7 | 0; return (h >>> 8) % n }
            const never = ["home.leave", "leave", "pause", "top.pause", "guide.pause", "rules.pause", "action.bibliothek"]
            put([data.p]); resume()
            for (let i = 0; i < 90; i++) {
                if (stage.keyboard.visible) { tap(rnd(2) ? "keyboard.accept" : "key.a"); continue }
                if (camp()) { camp().pace = 0; tryVerify(() => camp().draft === null, 20000) }
                const taps = []
                eachVisible(topmost(), item => { if (item.objectName === "tap" && item.enabled && item.width > 0 && !never.includes(item.parent.objectName)) taps.push(item) })
                if (taps.length === 0) { wait(50); continue }
                mouseClick(taps[rnd(taps.length)])
                settle()
                if (i % 30 !== 29) continue
                game.conceal()
                const slots = vault().slots
                slots.forEach((slot, nr) => verify(slot === null || kept(nr) !== null, "Platz " + nr + " nach Schritt " + i))
                const fight = saved() ? saved().campaign : null
                if (fight !== null) verify(Battles.restoreBattle(fight.battle) !== null)
                boot(); if (store.exists) resume(); else openHome()
                if (find("action.bibliothek")) fail("Stand unlesbar nach Schritt " + i)
            }
        }
    }
}
