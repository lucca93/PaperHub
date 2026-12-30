import QtQuick
import QtTest
import PaperHub 1.0
import PaperHub.Host 1.0
import "../../modules/ch.paperhub.landmarken/rules/ai.mjs" as Ai
import "../../modules/ch.paperhub.landmarken/rules/balance.mjs" as Balance
import "../../modules/ch.paperhub.landmarken/rules/buildings.mjs" as Buildings
import "../../modules/ch.paperhub.landmarken/rules/characters.mjs" as Characters
import "../../modules/ch.paperhub.landmarken/rules/chronicle.mjs" as Chronicle
import "../../modules/ch.paperhub.landmarken/rules/daily.mjs" as Daily
import "../../modules/ch.paperhub.landmarken/rules/engine.mjs" as Engine
import "../../modules/ch.paperhub.landmarken/rules/honors.mjs" as Honors
import "../../modules/ch.paperhub.landmarken/rules/save.mjs" as Save
import "../../modules/ch.paperhub.landmarken/rules/scenarios.mjs" as Scenarios
import "../../modules/ch.paperhub.landmarken/rules/tiles.mjs" as Tiles
import "../../modules/ch.paperhub.landmarken/rules/works.mjs" as Works
import "../../modules/ch.paperhub.landmarken/parts/look.mjs" as Look
import "../../modules/ch.paperhub.landmarken/parts/pages.mjs" as Pages
import "../../modules/ch.paperhub.landmarken/parts/setup.mjs" as Setup

// LANDMARKS outside the running game: table, new game, chronicle, daily map, end, statistics, rules and storage.
// The moves themselves are checked by tst_landmarken.qml. Here game.act plays them, the opponents compute as usual
// in their own thread.
Item {
    width: 1620; height: 2160

    ShellCase {
        id: suite
        name: "LandmarkenSeiten"
        readonly property string landmarken: "ch.paperhub.landmarken"
        readonly property url home: Qt.resolvedUrl("../../modules/ch.paperhub.landmarken/")
        readonly property var store: Modules.storage(landmarken)
        readonly property var game: stage ? stage.game : null
        games: [Modules.module(nordlot), {
            id: landmarken, title: "LANDMARKEN", subtitle: "Eine Welt aus kleinen Karten", description: "", version: "1.0.0", players: "1–4",
            landscape: false, slots: true, ok: true, problem: "", entry: home + "Main.qml", preview: home + "art/preview.png"
        }]

        readonly property var anna: ({ name: "Anna", coat: "hirsch", kind: "mensch", character: "vreni" })
        readonly property var beat: ({ name: "Beat", coat: "eule", kind: "mensch", character: "wendel" })
        readonly property var broad: ({ name: "WWWWWWWWWWWWWW", coat: "sonne", kind: "mensch", character: "konrad" })
        readonly property var broader: ({ name: "Maximiliane Wy", coat: "eule", kind: "mensch", character: "vreni" })
        readonly property var jakob: ({ name: "Jakob", coat: "fisch", kind: "computer", character: "jakob", level: "geselle" })
        readonly property var kunigunde: ({ name: "Kunigunde", coat: "turm", kind: "computer", character: "kunigunde", level: "geselle" })
        readonly property var noon: new Date(2026, 11, 28, 12, 0)       // a Monday

        // As in ShellCase, but allows one message: Qt 6.10 prints it itself when starting every compute thread.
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
            Input.device = "Finger"
            Prefs.language = "de"
            match = null
            boot()
        }
        // bug in Qt 6.10.3, see tst_landmarken.qml
        function cleanupTestCase() { gc(); wait(50) }

        // --- Saves without the UI ---

        function fresh(players, wish) { return Engine.newGame(Object.assign({ scenario: "koenigreich", length: "kurz", players: players }, wish || {}), wish && wish.seed || 7) }
        function begun(plan) { return Engine.newGame(Object.assign({}, plan.setup, { players: plan.players }), plan.seed) }
        // a sensible, quick move for every seat
        function step(state) {
            if (state.phase === "legen") return Engine.apply(state, Ai.plainTurn(state)[0]).state
            const option = Engine.buildOptions(state).find(one => one.affordable && !one.reason)
            return Engine.apply(state, option ? { type: "bauen", building: option.building, x: option.x, y: option.y } : { type: "ende" }).state
        }
        function until(state, done) {
            for (let guard = 0; !done(state); guard++) { verify(guard < 500 && state.phase !== "ende", "Stand nicht erreicht"); state = step(state) }
            return state
        }
        function over(state) { return until(state, one => one.phase === "ende") }
        function human(state) { return state.phase === "legen" && state.players[state.current].kind === "mensch" }
        function late(state) { return until(state, one => one.round === one.rounds && human(one)) }        // the last round begins
        function chapter(id, person) { return begun(Chronicle.chapterGame(id, person || anna)) }
        // chronicle with a seal in every chapter before this one, with all seals if not specified
        function told(before) {
            const all = {}
            for (const one of Chronicle.CHAPTERS) {
                if (one.id === before) break
                all[one.id] = { seals: [true, !before, !before], alone: [true, !before, !before], points: 40 + one.number }
            }
            return all
        }
        function shelfOf(parts, states) {
            let shelf = Object.assign(Save.emptyShelf(), { prefs: { hints: false } }, parts)
            for (const state of states || []) {
                shelf = Save.putGame(shelf, null, state, Date.now())
                if (state.phase === "ende") shelf = Save.finishGame(shelf, shelf.active, Date.now())
            }
            return shelf
        }
        function keep(shelf) { store.save(JSON.stringify(shelf), "Test", Save.SCHEMA) }
        function saved() {
            const read = Save.parseShelf(store.payload)
            verify(read && !read.repaired, "Spielstand ist nicht einwandfrei")
            return read.shelf
        }

        // --- Operating ---

        function enter(how) {
            tap(how || "card.resume", card(landmarken))
            settle()
            game.pace = 0
        }
        // Table with this storage. The clock stands still.
        function table(shelf, date) {
            if (shelf) { keep(shelf); boot() }
            enter("card.new")
            game.clock = () => date || noon
            game.show("tisch")
            page("tisch")
        }
        function resume(states, parts) { keep(shelfOf(parts || {}, states)); boot(); enter() }
        function toTable() { tap("menu"); tap("menu.tisch"); page("tisch") }
        // Without a message there is no notice label.
        function noticeText() { settle(); const item = find("notice"); return item ? plain(item.text) : "" }
        function awaitTurn() {
            tryVerify(() => game.match.phase === "ende" || !game.thinking && !game.waiting && human(game.match), 120000, "Der Gegner wird nicht fertig")
        }
        // Plays the humans like journeymen until the game ends.
        function playOut() {
            const thinker = Ai.createThinker()
            for (let guard = 0; ; guard++) {
                verify(guard < 100)
                awaitTurn()
                if (game.match.phase === "ende") break
                thinker.begin({ state: game.match, seed: game.match.turn, profile: Ai.profileOf({ character: game.match.players[game.match.current].character, level: "geselle" }) })
                for (const action of thinker.step(1000000).actions) game.act(action)
            }
            page("sieg")
        }
        function skipAhead() { awaitTurn(); game.match = late(game.match); playOut() }       // skips the middle of the game
        function planOf(state) { return { setup: state.setup, seed: state.seed, people: state.players.map(player => [player.kind, player.character, player.coat, player.level]) } }

        // --- First start ---

        function test_firstStart_data() { return [{ tag: "neue Partie", resume: false }, { tag: "fortsetzen", resume: true }] }
        function test_firstStart(data) {
            enter("card.new")
            if (data.resume) { game.page = ""; game.start(true) }
            page("tisch")
            compare(textOf("continue"), "Neu hier? Beginne mit Kapitel 1")
            compare(see("continue").kind, "haupt")
            compare(find("notice"), null)
            compare(store.exists, false)
            tap("continue")
            page("kapitel")                                 // first the story and the three goals
            compare(textOf("title"), "Kapitel 1")
            Chronicle.CHAPTERS[0].goals.forEach((goal, at) => verify(says(Pages.tied(goal.text), see("goal." + at)), at))
            compare(textOf("advice"), "Der Rat achtet auf Punkte, nicht auf die Ziele des Kapitels.")
            compare(store.exists, false)
            tap("chapter.begin")
            page("partie")
            compare(game.match.setup.chapter, "feld")
            compare(saved().games.length, 1)
            toTable()
            compare(textOf("continue"), "Fortsetzen")       // from now on the ordinary table
        }
        function test_firstStartOtherWays() {
            enter("card.new")
            tap("scenario.inseln")
            compare(see("scenario.inseln", page("neu")).picked, true)
            tap("close"); tap("chronicle"); compare(textOf("book"), "Buch 1: Lehrjahre")
            tap("close"); tap("rules"); tap("close"); tap("options"); tap("close"); tap("stats"); compare(textOf("stats.games"), "0"); tap("tab.1"); tap("tab.2"); tap("tab.3"); tap("close")
            compare(see("all").enabled, false)
            tap("leave")
            tryVerify(() => stage.game === null)
            compare(store.exists, false)
        }

        // --- Shared guidelines: main menu, ways back, hints, colours ---

        // "New game" from the library leads to the table even with an open game. There "Continue" is the primary button.
        function test_newFromTheLibraryWithAnOpenGame() {
            keep(shelfOf({}, [fresh([anna, beat])]))
            boot(); enter("card.new")
            page("tisch")
            compare(textOf("continue"), "Fortsetzen")
            compare(see("continue").kind, "haupt")
            compare(see("drop.latest").kind, "gefahr")
            compare(textOf("drop.latest"), "Löschen")
        }
        // A sheet closes to where you came from.
        function test_sheetsLeadBack() {
            resume([fresh([anna, beat])])
            for (const name of ["punkte", "auftraege", "verlauf", "bauten", "regeln", "optionen"]) {
                tap("menu"); tap("menu." + name)
                tap("close")
                see("menue", game)
                tap("close")
                settle()
                compare(find("menue", game), null, name)
                see("partie", game)
            }
            resume([over(fresh([anna, beat]))])
            page("tisch")
            tap("all"); tap("tap", see("record.0"))
            see("abschluss", game)
            tap("close")
            see("record.0", game)
            tap("close")
            page("tisch")
        }
        // Messages are shown with a symbol and a red frame, not only in red text.
        function test_noticeHasSignAndFrame() {
            table(shelfOf({}, [fresh([anna, beat])]))
            compare(find("notice"), null)
            game.notice = "Der letzte Stand war beschädigt. Der vorherige wurde geladen."
            for (const go of ["tisch", "neu", "chronik"]) {
                game.show(go); settle()
                const notice = see("notice", game)
                let signs = 0
                eachVisible(notice, item => { if (item.name === "hinweis") signs++ })
                compare([signs, notice.border.width >= 4, Qt.colorEqual(notice.border.color, Look.RED)], [1, true, true], go)
            }
        }
        // text on the areas of the menus: at least 4.5 to 1
        function test_menuColours() {
            const colour = value => Qt.darker(value, 1), ratio = (one, other) => Theme.contrast(colour(one), colour(other))
            for (const fill of [Look.PLATE, Look.SAND, Look.GOLD, Look.PRESSED]) verify(ratio(Theme.ink, fill) >= 4.5, "Schrift auf " + fill + ": " + ratio(Theme.ink, fill))
            verify(ratio(Look.PLATE, Theme.ink) >= 4.5)
            verify(ratio(Look.RED, Look.PLATE) >= 4.5, "Gefahr: " + ratio(Look.RED, Look.PLATE))
            verify(ratio(Theme.muted, Look.PLATE) >= 4.5, "blasse Schrift: " + ratio(Theme.muted, Look.PLATE))
        }

        // Settings at the table apply immediately and are saved, even before a game has begun.
        function test_optionsBeforeTheFirstGame() {
            enter("card.new")
            tap("options"); compare(game.givesHints, true)
            tap("on", see("option.hints")); compare(game.givesHints, true)     // the selected half changes nothing
            tap("off", see("option.hints")); compare(game.givesHints, false)
            tap("close"); page("tisch")
            compare(saved().prefs.hints, false)
            compare(saved().games.length, 0)
        }

        // --- Chapter ---

        function test_everyChapterOpens_data() { return Chronicle.BOOKS.map(book => ({ tag: book.name, book: book.id })) }
        function test_everyChapterOpens(data) {
            const all = Chronicle.CHAPTERS.filter(one => one.book === data.book)
            table(shelfOf({ chronicle: told() }))
            compare(textOf("chronicle.goal"), "Alle Siegel sind erreicht. Jedes Kapitel lässt sich nochmals spielen.")
            for (const one of all) {
                tap("chronicle")
                while (Number(textOf("book").split(" ")[1].replace(":", "")) > data.book) tap("book.back")
                compare(textOf("state", see("chapter." + one.id)), "Dein bestes Ergebnis: " + (40 + one.number) + " Punkte")
                tap("tap", see("chapter." + one.id))
                page("kapitel")
                compare(textOf("title"), "Kapitel " + one.number)
                compare(textOf("chapter.name"), one.name)
                compare(textOf("story"), "«" + one.story + "»")
                one.goals.forEach((goal, at) => verify(says(Pages.tied(goal.text), see("goal." + at)), one.id + " " + at))
                compare(find("advice") !== null, data.book === 1)       // only there does the advice come without a confirmation question
                tap("chapter.begin")
                page("partie")
                const plan = Chronicle.chapterGame(one.id, { name: "Person 1", coat: "hirsch", character: "wendel" })
                compare(game.match, begun(plan))
                compare(saved().games.length, all.indexOf(one) + 1)
                toTable()
            }
        }
        function test_lockedChapters() {
            table(shelfOf({ chronicle: told("wald") }))
            verify(textOf("chronicle.goal").length > 0)
            compare(textOf("continue"), "Nächstes Kapitel")
            tap("chronicle")
            compare(textOf("state", see("chapter.wald")), "Hier geht es weiter.")
            compare(textOf("state", see("chapter.stadtrecht")), "Öffnet sich mit dem ersten Siegel aus Kapitel 3.")
            compare(see("tap", see("chapter.stadtrecht")).enabled, false)
            compare(textOf("seals"), "2 von 54 Siegeln")
            tap("book.next"); tap("book.next")
            compare(see("book.next").enabled, false)
            for (const one of Chronicle.CHAPTERS.filter(chapter => chapter.book === 3)) compare(see("tap", see("chapter." + one.id)).enabled, false)
        }
        // Every chapter ends at the surface. The rounds before are played quickly.
        function test_everyChapterEnds_data() { return Chronicle.CHAPTERS.map(one => ({ tag: one.id, number: one.number })) }
        function test_everyChapterEnds(data) {
            const last = late(chapter(data.tag)), one = Chronicle.chapterById(data.tag)
            resume([last], { chronicle: told(data.tag) })
            playOut()
            const record = saved().finished[0], seals = saved().chronicle[data.tag].seals, some = seals.includes(true), following = Chronicle.CHAPTERS[data.number]
            compare(record.chapter, data.tag)
            compare(record.news.seals, [0, 1, 2].filter(at => seals[at]))
            Chronicle.goalsOf(game.match).forEach((goal, at) => {
                compare(goal.done, seals[at])
                compare(textOf("state", see("goal." + at)), goal.done ? "Neues Siegel" : goal.need > 1 ? goal.have + " von " + goal.need : "Nicht erreicht")
            })
            compare(textOf("closing"), "«" + Chronicle.closing(data.tag, seals) + "»")
            tap("account"); compare(textOf("total.0", see("account.page")), String(record.players[0].points)); tap("close")
            tap("map.small"); tap("map.close")
            if (!some) { compare(textOf("rematch"), "Nochmals spielen"); tap("rematch"); page("partie"); compare(planOf(game.match), planOf(last)); return }
            if (!following) { tap("chronicle"); compare(textOf("book"), "Buch 3: Fürstenjahre"); return }
            compare(textOf("next.chapter"), "Nächstes Kapitel")
            // Without news there is room, below it says which chapter follows.
            compare(says(Chronicle.chapterTitle(following.id)), find("news") === null)
            tap("next.chapter")
            page("kapitel")
            compare(textOf("chapter.name"), following.name)
            tap("chapter.begin")
            compare(game.match.setup.chapter, following.id)
        }
        // From the first button to the last seal without a shortcut, then once more: seals remain.
        function test_firstChapterPlayedOut() {
            enter("card.new")
            game.shelf = Object.assign({}, game.shelf, { prefs: { hints: false } })
            tap("continue"); tap("chapter.begin")
            playOut()
            const first = saved(), seals = first.chronicle.feld.seals
            verify(first.finished[0].news.seals.length > 0, "kein Siegel im ersten Kapitel")
            tap("rematch")
            compare(planOf(game.match), planOf(chapter("feld", Object.assign({}, anna, { character: "wendel" }))))
            skipAhead()
            const again = saved()
            compare(again.stats.games, 2)
            seals.forEach((seal, at) => { if (seal) { compare(again.chronicle.feld.seals[at], true); compare(again.finished[0].news.seals.includes(at), false) } })
        }

        // --- Daily map ---

        function test_day() {
            table(shelfOf({ prefs: { hints: false, person: { name: "Anna", coat: "eule", character: "konrad" } } }, [over(fresh([anna, beat]))]))
            compare(textOf("day.result"), "Noch nicht gespielt")
            tap("day")
            compare(textOf("day.title"), "Montag, 28. Dezember 2026")
            compare(textOf("day.rule"), Pages.tied("Sonderregel: Routen ab 4 Plättchen bringen 2 Punkte mehr."))        // Salt Road
            verify(textOf("day.result").startsWith("Noch nicht gespielt."))
            compare(textOf("day.begin"), "Partie beginnen")
            tap("day.begin")
            const plan = Daily.dayGame("2026-12-28", { name: "Anna", coat: "eule", character: "konrad" }), start = begun(plan)
            compare(game.match, start)
            compare(saved().games[0].state.setup.day, "2026-12-28")
            toTable()
            compare(textOf("day.result"), "Noch nicht beendet")
            tap("day")
            verify(textOf("day.begin").startsWith("Fortsetzen in Runde "))
            compare(textOf("day.result"), "Dein erster Versuch läuft. Er zählt auch für Bestwerte und Ehrenzeichen.")
            game.shelf = Object.assign({}, game.shelf, { games: game.shelf.games.map(entry => Object.assign({}, entry, { state: Object.assign({}, entry.state, { advised: true }) })) })
            compare(textOf("day.result"), "Dein erster Versuch läuft, mit Rat.")
            game.shelf = saved()
            tap("day.begin")
            skipAhead()
            const first = saved().days["2026-12-28"]
            compare(first.plays, 1)
            compare(textOf("compare"), "Erster Versuch: " + Pages.tryText(first.first))
            compare(find("new"), null)
            tap("rematch")
            compare(planOf(game.match), planOf(start))      // the same map in the same order
            compare(game.match.tiles, start.tiles)
            skipAhead()
            const second = saved().days["2026-12-28"]
            compare([second.plays, second.first], [2, first.first])
            verify(second.best.points >= second.first.points)
            const all = find("month"), edge = all.mapToItem(null, all.width, 0).x
            tap("month")
            const next = find("day.begin")
            verify(next.mapToItem(null, 0, 0).x >= edge + 12, "ein zweiter Tipp nach «Alle Tage» darf nichts beginnen")
            compare(textOf("day.result"), "Erster Versuch: " + Pages.tryText(second.first) + "\nBester von 2 Versuchen: " + Pages.tryText(second.best))
            compare(textOf("day.begin"), "Nochmals spielen")
        }
        function test_monthChange() {
            const days = {}
            days["2026-12-24"] = { first: { points: 41, won: false, advised: false }, best: { points: 66, won: true, advised: false }, plays: 3 }
            days["2026-11-30"] = { first: { points: 50, won: true, advised: true }, best: { points: 50, won: true, advised: true }, plays: 1 }
            table(shelfOf({ days: days }), new Date(2027, 0, 1, 8, 0))
            tap("day")
            compare(textOf("month"), "Januar 2027")
            compare(see("month.next").enabled, false)
            compare([see("tap", see("day.1")).enabled, see("tap", see("day.2")).enabled], [true, false])
            tap("month.back")
            compare(textOf("month"), "Dezember 2026")
            compare(textOf("day.title"), "Freitag, 1. Januar 2027")       // only a tap on a day switches it
            verify(says("66", see("day.24")))
            tap("tap", see("day.24"))
            compare(textOf("day.title"), "Donnerstag, 24. Dezember 2026")
            compare(textOf("day.result"), "Erster Versuch: 41 Punkte, verloren\nBester von 3 Versuchen: 66 Punkte, gewonnen")
            compare(textOf("month"), "Dezember 2026")
            tap("month.back"); tap("tap", see("day.30"))
            verify(textOf("day.result").startsWith("Erster Versuch: 50 Punkte, gewonnen, mit Rat."))
            tap("month.next"); tap("month.next"); compare(see("month.next").enabled, false)
            tap("month.back"); tap("month.back"); tap("tap", see("day.2"))
            compare(textOf("day.begin"), "Partie beginnen")
            tap("day.begin")
            compare(game.match.setup.day, "2026-11-02")
            toTable(); tap("day")
            compare(textOf("day.title"), "Freitag, 1. Januar 2027")
        }
        // The start of the calendar is reachable and remains a limit.
        function test_firstMonth() {
            table(shelfOf({ chronicle: told("markt") }), new Date(2026, 2, 3))
            tap("day")
            let count = 0
            while (see("month.back").enabled) { verify(count++ < 40); tap("month.back") }
            tap("tap", see("day.1"))
            tap("day.begin")
            compare(Daily.isDay(game.match.setup.day), true)
            compare(Daily.monthBeside(game.match.setup.day, -1), null)
        }
        function test_wrongClock() {
            table(shelfOf({}, [over(fresh([anna, beat]))]), new Date(1970, 0, 1))
            verify(textOf("day.result").startsWith("Das Datum des Tablets stimmt nicht."))
            tap("day")
            see("undated", page("tag"))
            compare(find("day.begin"), null)
            compare(find("month"), null)
            tap("close")
            page("tisch")
            game.clock = () => noon
            tap("day")
            compare(textOf("day.title"), "Montag, 28. Dezember 2026")     // the clock is right again, without a restart
        }
        function test_midnight() {
            let now = new Date(2026, 11, 28, 23, 59)
            table(shelfOf({}, [over(fresh([anna, beat]))]))
            game.clock = () => now
            tap("day")
            now = new Date(2026, 11, 29, 0, 1)
            tap("day.begin")
            compare(game.match.setup.day, "2026-12-28")                   // what was there is what gets played
            toTable()
            tap("day")
            compare(textOf("day.title"), "Dienstag, 29. Dezember 2026")
        }
        // With gifts the day prescribes the figure. The own one stays remembered.
        function test_personOfTheDay() {
            const key = Daily.monthOf("2026-12-01").map(day => day.key).find(one => Daily.dayGame(one, anna).setup.gifts && one < "2026-12-28")
            table(shelfOf({ prefs: { hints: false, person: { name: "Anna", coat: "hirsch", character: "vreni" } } }, [over(fresh([anna, beat]))]))
            tap("day"); tap("tap", see("day." + Number(key.slice(8))))
            const given = Daily.dayGame(key, anna).players[0].character
            tap("person")
            const sheet = see("seat")
            see("fixed", sheet)
            compare(find("character.jakob", sheet), null)
            const coat = ["turm", "sonne", "distel", "eule"].find(id => see("tap", see("coat." + id, sheet)).enabled)    // the others are carried by opponents
            tap("tap", see("coat." + coat, sheet)); tap("rename", sheet); type(" B."); tap("keyboard.accept")        // the name is already there
            tap("seat.done", see("seat"))
            const kept = saved().prefs.person
            compare([kept.name, kept.coat, kept.character], ["Anna B.", coat, "vreni"])
            tap("day.begin")
            compare([game.match.players[0].name, game.match.players[0].coat, game.match.players[0].character], ["Anna B.", coat, given])
        }

        // --- Own player and new game ---

        function test_personIsRemembered() {
            table(shelfOf({ chronicle: told("markt") }))
            tap("continue"); tap("person")
            const sheet = see("seat", page("kapitel"))
            compare(find("kind.computer", sheet), null)
            tap("tap", see("character.kunigunde", sheet)); tap("tap", see("coat.distel", sheet))
            tap("rename", sheet); type("Mia"); tap("keyboard.accept"); tap("seat.done", see("seat"))
            compare(textOf("person.name"), "Mia")
            compare(saved().prefs.person, { name: "Mia", coat: "distel", character: "kunigunde" })
            tap("chapter.begin")
            compare([game.match.players[0].name, game.match.players[0].character], ["Mia", "kunigunde"])
            verify(game.match.players[1].coat !== "distel", "zweimal dasselbe Wappen")
            boot(); table(); tap("chronicle"); tap("tap", see("chapter.markt"))
            compare(textOf("person.name"), "Mia")
        }
        function test_setupDefaults() {
            enter("card.new"); tap("new")
            const setup = page("neu").setup
            compare([setup.scenario, setup.length, setup.events, setup.works, setup.gifts], ["koenigreich", "kurz", false, false, false])
            compare(setup.seats.map(seat => seat && [seat.kind, seat.level]), [["mensch", null], ["computer", "lehrling"], null, null])
            tap("begin")
            compare([game.match.setup.length, game.match.players.length, game.match.setup.works, game.match.setup.gifts], ["kurz", 2, false, false])
            compare(game.match.players[1].level, "lehrling")
        }
        // Four levels, the easiest first. Further computers play like the first, and the choice stays remembered.
        function test_levels() {
            compare(Characters.LEVELS.map(level => level.id), ["lehrling", "geselle", "meister", "fuerst"])
            enter("card.new"); tap("new"); tap("seat.1")
            compare(Characters.LEVELS.map(level => see("level." + level.id, see("seat")).picked), [true, false, false, false])
            tap("tap", see("level.meister", see("seat"))); tap("seat.done", see("seat"))
            tap("seat.2"); compare(see("level.meister", see("seat")).picked, true); tap("seat.done", see("seat"))
            tap("begin"); toTable(); tap("new")
            compare(page("neu").setup.seats.map(seat => seat && seat.level), [null, "meister", "meister", null])
            tap("close"); tap("stats")
            for (const level of Characters.LEVELS) verify(says(level.name, see("stats." + level.id)) && says("Noch nicht gespielt", see("stats." + level.id)), level.id)
        }
        function test_setupIsRemembered() {
            enter("card.new"); tap("new")
            tap("scenario.forst"); tap("length.mittel"); tap("events.on"); tap("works.on"); tap("gifts.on")
            tap("seat.2")
            const sheet = see("seat")
            tap("tap", see("character.adelheid", sheet)); tap("tap", see("level.fuerst", sheet)); tap("seat.done", see("seat"))
            tap("begin")
            const setup = game.match.setup
            compare([setup.scenario, setup.length, setup.events, setup.works, setup.gifts], ["forst", "mittel", true, true, true])
            compare(game.match.players.map(player => [player.kind, player.character]), [["mensch", "wendel"], ["computer", "jakob"], ["computer", "adelheid"]])
            compare(game.match.players[2].level, "fuerst")
            verify(game.match.works.length > 0)
            boot(); enter("card.new"); tap("new")
            compare([page("neu").setup.scenario, page("neu").setup.length, page("neu").setup.works], ["forst", "mittel", true])
            see("events.off"); see("gifts.off")
        }
        function test_randomLandscape() {
            enter("card.new"); tap("scenario.zufall")
            verify(textOf("about").includes(Scenarios.SCENARIOS.length + " Landschaften"))
            tap("begin")
            page("partie")
            const setup = Object.assign({}, saved().prefs.setup), seen = {}
            compare(setup.scenario, "zufall")
            verify(Scenarios.SCENARIOS.some(one => one.id === game.match.setup.scenario))
            for (let seed = 0; seed < 60; seed++) seen[Setup.planOf(setup, seed).setup.scenario] = true
            compare(Object.keys(seen).length, Scenarios.SCENARIOS.length)
        }

        // --- Storage ---

        // every state from SPIELE-REGELN section 9 on both ways
        function test_status_data() {
            const rows = []
            for (const how of ["card.resume", "card.new"]) for (const state of ["ok", "sicherung", "defekt", "neuer", "unlesbar", "schema", "teilweise"]) rows.push({ tag: state + " " + how.slice(5), how: how, state: state })
            return rows
        }
        function test_status(data) {
            const one = late(fresh([anna, beat])), shelf = shelfOf({}, [over(fresh([anna, beat])), one])
            keep(shelf)
            if (data.state === "unlesbar") store.payload = "{kaputt"
            if (data.state === "schema") store.schema = Save.SCHEMA + 1
            if (data.state === "teilweise") store.payload = JSON.stringify(Object.assign({}, shelf, { finished: ["Unsinn"] }))
            if (["sicherung", "defekt", "neuer"].includes(data.state)) store.status = data.state
            const before = store.payload, saves = store.saves
            boot(); enter(data.how)
            if (["defekt", "neuer", "unlesbar", "schema"].includes(data.state)) {
                compare(topmost().objectName, "dialog")
                tap("action.neu")
                page("neu")
                compare([store.payload, store.saves], [before, saves])         // nothing overwritten yet
                tap("begin")
                compare(saved().games.length, 1)
                return
            }
            const notice = { ok: "", sicherung: "Der letzte Stand war beschädigt. Der vorherige wurde geladen.", teilweise: "Ein Teil des Spielstands war beschädigt und fehlt jetzt" }[data.state]
            if (data.how === "card.resume") { page("partie"); compare(game.report, notice); return }
            page("tisch")                                   // "New game" leads to the table like the main menu
            compare(noticeText(), notice)
            tap("new"); page("neu"); compare(noticeText(), notice)
            tap("close"); compare(noticeText(), notice)
            tap("chronicle"); compare(noticeText(), notice)
        }
        function test_refusedAndLeft_data() { return [{ tag: "card.resume" }, { tag: "card.new" }] }
        function test_refusedAndLeft(data) {
            keep(shelfOf({}, [fresh([anna, beat])]))
            store.status = "defekt"
            const before = store.payload
            boot(); enter(data.tag); tap("action.bibliothek")
            tryVerify(() => stage.game === null)
            compare(store.payload, before)
        }
        // Library, table and summary name the same current game.
        function test_currentGame() {
            resume([fresh([anna, beat], { scenario: "fluss" }), fresh([anna, beat], { scenario: "alpen" }), fresh([anna, beat], { scenario: "forst" })])
            compare(game.match.setup.scenario, "forst")
            toTable()
            tap("tap", see("game.1"))
            compare(game.match.setup.scenario, "fluss")
            game.act(Ai.plainTurn(game.match)[0])
            toTable()
            compare(see("tisch").latest.id, 1)
            compare(store.summary, Save.summaryOf(game.shelf))
            boot(); enter()
            compare(game.match.setup.scenario, "fluss")
            toTable()
            tap("drop.latest"); tap("action.ja")
            compare(see("tisch").latest.id, Save.currentGame(saved()).id)
            boot(); enter()
            compare(game.matchId, Save.currentGame(saved()).id)
        }
        function test_twin() {
            table(shelfOf({ chronicle: told("wald") }, [until(chapter("markt"), state => state.round === 3 && human(state)), fresh([anna, beat])]))
            tap("chronicle"); tap("tap", see("chapter.markt"))
            compare(textOf("chapter.begin"), "Fortsetzen in Runde 3")
            tap("chapter.again")
            verify(says("ist noch offen"))
            tap("action.nein"); page("kapitel")
            tap("chapter.again"); tap("action.fort")
            compare([game.match.round, game.match.setup.chapter], [3, "markt"])
            toTable(); tap("chronicle"); tap("tap", see("chapter.markt")); tap("chapter.again"); tap("action.ja")
            compare([game.match.round, game.match.setup.chapter], [1, "markt"])
            compare(saved().games.length, 2)
            compare(saved().games.filter(entry => entry.state.setup.chapter === "markt").length, 1)
        }
        function test_fullShelf() {
            const states = Scenarios.SCENARIOS.slice(0, Save.MAX_GAMES).map(one => fresh([anna, beat], { scenario: one.id }))
            table(shelfOf({ chronicle: told("wald") }, states))
            game.shelf = Object.assign({}, game.shelf, { games: game.shelf.games.map((entry, at) => Object.assign({}, entry, { savedAt: entry.savedAt - 1000 * (10 - at) })) })
            compare(texts().filter(text => text.objectName === "" && text.text.includes(" am Zug")).length, 5)
            tap("chronicle"); tap("tap", see("chapter.wald")); tap("chapter.begin")
            verify(says("Alle " + Save.MAX_GAMES + " Plätze sind belegt"))
            verify(says(Scenarios.SCENARIOS[0].name + " mit Anna und Beat"))
            tap("action.nein"); page("kapitel")
            tap("chapter.begin"); tap("action.ja")
            compare(game.match.setup.chapter, "wald")
            compare(saved().games.length, Save.MAX_GAMES)
            compare(saved().games.some(entry => entry.state.setup.scenario === Scenarios.SCENARIOS[0].id && !entry.state.setup.chapter), false)
            toTable(); tap("day"); tap("day.begin"); tap("action.nein"); page("tag"); tap("close")
            tap("new"); tap("begin"); tap("action.nein"); page("neu"); tap("begin"); tap("action.ja"); page("partie")
            compare(saved().games.length, Save.MAX_GAMES)
        }
        function restart() {
            game.pauseRequested()
            tap("pause.restart")
            if (stage.dialog.visible) tap("action." + (find("action.ja") ? "ja" : "neu"))
            settle()
        }
        function test_restart() {
            resume([until(chapter("markt"), state => state.round === 2 && human(state))], { chronicle: told("markt") })
            const id = game.matchId
            restart()
            page("partie")
            compare(planOf(game.match), planOf(chapter("markt")))
            compare([game.match.round, game.matchId, saved().games.length], [1, id, 1])
            skipAhead()
            restart()                                   // on the victory page
            page("partie")
            compare(planOf(game.match), planOf(chapter("markt")))
            toTable(); restart(); page("neu")           // without a game
            tap("close"); tap("chronicle"); restart(); page("neu")
            tap("close"); tap("day"); restart(); page("neu")
            compare(saved().games.length, 1)
        }
        // A free game starts over with a new map, the same players sit in the same seats.
        function test_restartFree() {
            const state = until(fresh([anna, beat], { works: true, gifts: true }), one => one.round === 2 && human(one))
            resume([state])
            restart()
            compare(planOf(game.match).setup, planOf(state).setup)
            compare(planOf(game.match).people, planOf(state).people)
            verify(game.match.seed !== state.seed)
        }
        function test_rematch() {
            resume([late(fresh([anna, beat], { works: true, scenario: "salz" }))])
            playOut()
            compare(textOf("rematch"), "Revanche")
            tap("rematch")
            compare(game.match.players.map(player => player.name), ["Beat", "Anna"])
            compare([game.match.setup.scenario, game.match.setup.works, game.match.round], ["salz", true, 1])
            compare(saved().games.length, 1)
        }
        function test_leaveWithFailedSave() {
            table(shelfOf({}, [fresh([anna, beat])]))
            store.failSave = true
            tap("continue")
            game.act(Ai.plainTurn(game.match)[0])
            tryVerify(() => says("Der Spielstand konnte nicht gesichert werden. Die Partie läuft weiter."))
            toTable()
            compare(textOf("notice"), "Der Spielstand konnte nicht gesichert werden. Die Partie läuft weiter.")
            tap("chronicle"); compare(textOf("notice"), "Der Spielstand konnte nicht gesichert werden. Die Partie läuft weiter."); tap("close")
            tap("leave"); tap("action.nein"); page("tisch")
            store.failSave = false
            tap("chronicle"); tap("close")
            tap("leave")                                // if it works the second time, nobody is asked
            tryVerify(() => stage.game === null)
            compare(saved().games[0].state.phase, "bauen")
        }
        function test_leaveAnyway() {
            resume([late(fresh([anna, beat]))])
            store.failSave = true
            playOut()
            compare(textOf("notice"), "Der Spielstand konnte nicht gesichert werden. Die Partie läuft weiter.")
            tap("leave"); tap("action.ja")
            tryVerify(() => stage.game === null)
        }
        function test_recap() {
            const state = until(fresh([anna, jakob]), one => one.round === 3 && human(one)), week = 7 * 24 * 3600 * 1000
            table(shelfOf({}, [state]))
            const at = game.shelf.games[0].savedAt
            for (const wait of [1000, week - 1000, week + 1000]) {
                game.clock = () => new Date(at + wait)
                tap("continue")
                compare(see("partie").recap, wait > week)
                compare(find("recap.close") !== null, wait > week)
                if (wait > week) tap("recap.close")
                compare(find("recap.close"), null)
                toTable()
            }
            restart()
            tap("begin")
            compare(see("partie").recap, false)         // a new game has nothing to report
        }

        // --- End, statistics, review ---

        // Table, victory page, finished games and library name a result with the same words.
        // An unreadable or newer save stays until a game really begins.
        function test_refusedStaysUntilTheGameBegins() {
            for (const status of ["defekt", "neuer"]) {
                store.status = "ok"
                keep(shelfOf({}, [fresh([anna, beat])]))
                store.status = status
                const before = store.payload, saves = store.saves
                boot(); enter("card.new"); tap("action.neu")
                game.setPref("hints", false); game.setPref("person", anna); game.show("tisch"); game.show("statistik"); game.show("tisch")
                compare([store.payload, store.saves, game.saveFailed], [before, saves, false], status)
                game.begin({ setup: { scenario: "koenigreich", length: "kurz", events: false, works: false, gifts: false, chapter: null, day: null }, players: [anna, beat], seed: 5 }, null)
                store.status = "ok"
                compare([saved().games.length, saved().prefs.hints], [1, false], status)
                compare(game.match.turn, 0)
            }
        }
        function test_edge() {
            const say = (rows, winners) => Pages.edgeText({ players: rows.map(row => ({ points: row[0], buildings: row[1] })), winners: winners })
            compare(say([[23, 4], [21, 6]], [0]), "")
            compare(say([[23, 4], [23, 4]], [0, 1]), "")
            compare(say([[23, 3], [23, 4]], [1]), "Gleich viele Punkte, aber mehr Gebäude")
            compare(say([[23, 4], [23, 4], [9, 9]], [1]), "Gleich viele Punkte, aber mehr übrige Rohstoffe")
            compare(say([[23, 4], [23, 4], [23, 2]], [0]), "Gleich viele Punkte, aber mehr Gebäude oder Rohstoffe")
            resume([late(fresh([anna, beat]))])
            playOut()
            const record = game.record
            compare(textOf("summary").includes(" Runden"), true)
            game.record = Object.assign({}, record, { advised: true, winners: [0], players: record.players.map(player => Object.assign({}, player, { points: 23, buildings: 4 })) })
            compare(textOf("summary"), "Gleich viele Punkte, aber mehr übrige Rohstoffe, mit Rat gespielt")
        }
        function test_outcome() {
            const say = (count, winners) => Pages.outcomeText({ players: ["Anna", "Beat", "Jakob", "Vreni"].slice(0, count).map(name => ({ name: name })), winners: winners })
            compare(say(2, [1]), "Beat gewinnt")
            compare(say(2, [0, 1]), "Unentschieden")
            compare(say(3, [0, 2]), "Anna und Jakob gewinnen")
            compare(say(4, [0, 1, 3]), "Anna, Beat und Vreni gewinnen")
            compare(say(4, [0, 1, 2, 3]), "Unentschieden")
            resume([late(fresh([anna, beat, jakob]))])
            playOut()
            const record = game.record, all = [record, Object.assign({}, record, { winners: [0, 1] }), Object.assign({}, record, { winners: [0, 1, 2] })]
            for (const one of all) { game.record = one; compare(textOf("winner"), Pages.outcomeText(one)) }
            verify(store.summary.startsWith("Letzte Partie: " + Pages.outcomeText(record) + " mit "), store.summary)
            tap("table")
            for (const one of all) {
                const text = Pages.outcomeText(one)
                game.shelf = Object.assign({}, game.shelf, { finished: [one] })
                compare(textOf("outcome"), text)
                compare([0, 1, 2].map(seat => textOf("points." + seat)), record.players.map(player => String(player.points)))
                tap("all"); compare(textOf("outcome", see("record.0")), text); tap("close")
            }
        }
        // A best value only counts as new once it beats an earlier one.
        function test_bestValue_data() { return [{ tag: "erster", points: 0 }, { tag: "besser", points: 1 }, { tag: "darunter", points: 250 }] }
        function test_bestValue(data) {
            const honors = {}, best = {}
            Honors.HONORS.forEach(honor => { honors[honor.id] = 1735300000000 })
            if (data.points) best["koenigreich/kurz/0"] = { points: data.points, name: "Mia", at: 1735300000000 }
            resume([late(fresh([anna, beat]))], { honors: honors, best: best })
            playOut()
            const record = saved().finished[0], most = record.players[record.winners[0]].points
            compare(record.news.best, data.tag === "besser")
            compare(find("news") ? textOf("news") : "", data.tag === "besser" ? Pages.tied("Neuer Bestwert für «Mittelalterliches Königreich», kurz, ohne Meisterwerke: " + most + " Punkte.") : "")
            compare(textOf("compare"), data.tag === "darunter" ? "Bestwert für diese Landschaft und Länge: 250 Punkte von Mia" : "")
        }
        function test_newsAndRecords() {
            resume([late(fresh([anna, beat], { works: true }))], { best: { "koenigreich/kurz/1": { points: 1, name: "Mia", at: 1735300000000 } } })
            playOut()
            const record = saved().finished[0]
            compare(record.news.best, true)
            verify(textOf("news").includes(Pages.tied("Neuer Bestwert für «Mittelalterliches Königreich», kurz, mit Meisterwerken: " + record.players[record.winners[0]].points + " Punkte.")))
            record.news.honors.forEach(id => verify(textOf("news").includes("«" + Honors.honorById(id).name + "»"), id))
            const best = saved().best["koenigreich/kurz/1"]
            compare([best.name, best.points], [record.players[record.winners[0]].name, record.players[record.winners[0]].points])
            tap("table"); tap("stats")
            compare(textOf("stats.games"), "1")
            compare(textOf("stats.works"), String(record.works.filter(work => work.owner !== null).length))
            tap("tab.1")
            verify(says(String(best.points), see("best.koenigreich.kurz")))
            tap("tap", see("plain")); compare(says(String(best.points), see("best.koenigreich.kurz")), false)
            let shown = 0
            for (const tab of ["tab.2", "tab.3"]) {
                tap(tab)
                compare(textOf("honors"), record.news.honors.length + " von " + Honors.HONORS.length + " Ehrenzeichen")
                for (const id of record.news.honors) if (find("honor." + id)) { verify(textOf("state", see("honor." + id)).startsWith("Erhalten am ")); shown++ }
            }
            compare(shown, record.news.honors.length)
            tap("close"); tap("all"); tap("tap", see("record.0"))
            verify(textOf("works").length > 0)
            for (const at of [0, 1]) compare(textOf("total." + at), String(record.players[at].points))
        }
        // "of which at the end" is the difference between the state before and after final scoring without the last turn's points.
        function test_closingPoints() {
            for (const scenario of ["koenigreich", "forst", "inseln"]) for (const seed of [1, 2, 3]) {
                const before = until(fresh([anna, beat, jakob], { scenario: scenario, seed: seed, length: "mittel", works: true }), one => one.round === one.rounds && one.current === 2 && one.phase === "bauen")
                const done = Engine.apply(before, { type: "ende" }).state, late = Pages.lateOf(done)
                compare(late.length, 3)
                before.players.forEach((player, seat) => {
                    const orders = done.players[seat].tally.auftraege - player.tally.auftraege
                    compare(done.players[seat].points - player.points - orders, late[seat], scenario + " " + seed + " " + seat)
                })
            }
            compare(Pages.lateOf(fresh([anna, beat])), [])
        }

        // --- A second tap ---

        // After a button nothing that advances lies at the same spot. The block after the action is only the second safeguard.
        function boxOf(item) { return stage.mapFromItem(item, 0, 0, item.width, item.height) }
        function keysUnder(box) {
            const found = []
            settle()
            eachVisible(topmost(), item => {
                if (item.containsPress === undefined || !item.enabled || item.width >= stage.width && item.height >= stage.height || !crosses(boxOf(item), box)) return
                found.push(item.objectName === "tap" ? item.parent.objectName : item.objectName)
            })
            return found
        }
        function test_secondTapAfterTheGame_data() { return [{ tag: "frei" }, { tag: "tag", day: "2026-12-28" }, { tag: "feld", chapter: true }, { tag: "krone", chapter: true }] }
        function test_secondTapAfterTheGame(data) {
            const plan = data.day ? Daily.dayGame(data.day, anna) : null
            resume([late(data.chapter ? chapter(data.tag) : plan ? begun(plan) : fresh([anna, beat]))], { chronicle: told(data.chapter ? data.tag : "markt") })
            game.act(Ai.plainTurn(game.match)[0]); settle()
            const last = [boxOf(see("end")), boxOf(see("build"))]          // both can end the game
            tap("end")
            playOut()
            const record = game.record, shelf = game.shelf
            for (const seals of data.chapter ? [[], [0], [0, 1, 2]] : [[]]) for (const honors of [[], ["burgen", "muehlen"]]) for (const best of [false, true]) {
                const chronicle = Object.assign({}, shelf.chronicle)
                if (data.chapter) chronicle[data.tag] = { seals: [0, 1, 2].map(at => seals.includes(at)), alone: [false, false, false], points: 30 }
                game.shelf = Object.assign({}, shelf, { chronicle: chronicle })
                game.record = Object.assign({}, record, { news: { honors: honors, seals: seals, best: best } })
                for (const box of last) compare(keysUnder(box), [], JSON.stringify(game.record.news))
            }
            tap("map.small"); const map = boxOf(see("map.close")); tap("map.close"); compare(keysUnder(map), [])
            if (data.chapter) { tap("account"); const account = boxOf(see("close")); tap("close"); compare(keysUnder(account), []) }
        }
        function test_secondTapAfterTheSeat() {
            const shut = () => { const box = boxOf(see("seat.done", see("seat"))); tap("seat.done", see("seat")); return keysUnder(box) }
            const starts = name => { const box = boxOf(see(name)); tap(name); page("partie"); return keysUnder(box) }
            table(shelfOf({ chronicle: told("wald") }))
            tap("new"); tap("seat.0"); compare(shut(), []); tap("seat.1"); compare(shut(), [])
            compare(starts("begin"), [])
            toTable(); tap("chronicle"); tap("tap", see("chapter.feld")); tap("person"); compare(shut(), [])
            compare(starts("chapter.begin"), [])
            toTable(); tap("chronicle"); tap("tap", see("chapter.feld")); see("chapter.again"); tap("person"); compare(shut(), [])
            tap("close"); tap("close"); tap("day"); tap("person"); compare(shut(), [])
            // August 2026 has six rows: that is how far down the calendar reaches.
            while (textOf("month") !== "August 2026") tap("month.back")
            tap("person"); compare(shut(), [])
        }

        // --- Rule booklet ---

        function test_tied() {
            const all = {
                "Die Bank tauscht 2 gegen 1.": "Die Bank tauscht 2_gegen_1.", "Einmal je Zug 1 gegen 1.": "Einmal je Zug 1_gegen_1.",
                "3 gleiche Rohstoffe gegen 1 anderen": "3 gleiche Rohstoffe gegen_1 anderen", "2 Punkte je Plättchen, höchstens 16.": "2_Punkte je Plättchen, höchstens_16.",
                "Runde 3 von 10": "Runde_3 von_10", "Er kostet 2 Nahrung und 3 Gold.": "Er kostet 2_Nahrung und 3_Gold."
            }
            for (const text of Object.keys(all)) { compare(Pages.tied(text).replace(/\u00a0/g, "_"), all[text]); compare(Pages.tied(Pages.tied(text)), Pages.tied(text)) }
        }
        // The sentences about influence, advice and counting match balance.mjs and the storage.
        function test_rulesAreTrue() {
            const b = Balance.BALANCE.buildings, plain = Buildings.BUILDINGS.map(one => one.id).filter(id => id !== "stadt" && id !== "burg"), grand = Works.WORKS.map(one => one.id).filter(id => id !== "bergfeste")
            for (const id of plain) compare(b[id].influence, 1, id)
            for (const id of grand) compare(b[id].influence, b.dom.influence, id)
            for (const id of plain.concat(grand, ["stadt", "burg", "bergfeste"])) compare(Boolean(Buildings.kindOf(id).reach), id === "burg" || id === "bergfeste", id)
            const missing = [
                "Eine kurze Partie dauert " + Balance.BALANCE.rounds.kurz + " Runden, eine mittlere " + Balance.BALANCE.rounds.mittel + " und eine lange " + Balance.BALANCE.rounds.lang + ". Ausser dem Königreich hat jede Landschaft eine Sonderregel. Sie steht im Menü.",
                "Jedes Gebäude hat Einfluss 1, eine Stadt " + b.stadt.influence + ", eine Burg " + b.burg.influence + ". Meisterwerke haben Einfluss " + b.dom.influence + ", die Bergfeste " + b.bergfeste.influence + ". Burg und Bergfeste wirken auch auf die acht Felder um sie herum.",
                "Der Rat achtet auf Punkte, nicht auf die Ziele des Kapitels.",
                "Leistungen in einer Partie zählen in freien Partien und beim ersten Versuch der Karte des Tages, ohne Rat.",
                "Siege nach Stufe, Figur und Länge zählen in Kapiteln und bei der Karte des Tages beim ersten Versuch, später nur, wenn dir ein solcher Sieg noch fehlt."
            ].map(text => Pages.tied(text))
            enter("card.new"); tap("rules")
            for (;;) {
                settle()
                for (let at = missing.length - 1; at >= 0; at--) if (says(missing[at])) missing.splice(at, 1)
                if (!see("page.next").enabled) break
                tap("page.next")
            }
            compare(missing, [])
            tap("close"); tap("stats"); tap("tab.2")
            compare(Scenarios.SCENARIOS.filter(one => !one.rule.text).map(one => one.id), ["koenigreich"])
            compare(textOf("honors.rule"), "Leistungen in einer Partie zählen in freien Partien und beim ersten Versuch der Karte des Tages, ohne Rat.")
        }
        // The same brilliant game counts by type: free, daily first and again, chapter first and again, each with and without advice.
        // Repeated, a victory only counts where there is none yet. Achievements never count there.
        function test_whatCounts() {
            const one = over(fresh([anna, Object.assign({}, jakob, { level: "meister" })]))
            const rich = Object.assign({}, one, { players: one.players.map((player, at) => at ? player : Object.assign({}, player, { tally: Object.assign({}, player.tally, { muehlen: 90 }) })) })
            const counted = (wish, parts) => {
                const done = Object.assign({}, rich, { advised: wish.advised === true, setup: Object.assign({}, rich.setup, wish.setup || {}) })
                const shelf = Save.finishGame(Save.putGame(Object.assign(Save.emptyShelf(), parts || {}), null, done, 5000), 1, 6000)
                return [shelf.finished[0].news.honors.includes("muehlen"), shelf.stats.levels.meister.played, shelf.stats.characters.vreni.played, shelf.stats.lengths.kurz.played]
            }
            const day = { setup: { day: "2026-12-28" } }, story = { setup: { chapter: "feld" } }, tries = { "2026-12-28": { first: { points: 9, won: false, advised: false }, best: { points: 9, won: false, advised: false }, plays: 1 } }
            compare(counted({}), [true, 1, 1, 1])
            compare(counted({ advised: true }), [false, 0, 0, 0])
            compare(counted(day), [true, 1, 1, 1])
            const stats = Save.finishGame(Save.putGame(Save.emptyShelf(), null, rich, 5000), 1, 6000).stats
            compare(counted(day, { days: tries }), [false, 1, 1, 1])
            compare(counted(day, { days: tries, stats: stats }), [false, 1, 1, 1])
            compare(counted({ advised: true, setup: day.setup }, { days: tries }), [false, 0, 0, 0])
            compare(counted(story), [false, 1, 1, 1])
            const tried = { feld: { seals: [false, false, false], alone: [false, false, false], points: 9 } }
            compare(counted(story, { chronicle: tried }), [false, 1, 1, 1])
            compare(counted(story, { chronicle: tried, stats: stats }), [false, 1, 1, 1])
        }

        // Every example map keeps to the rules: sides match, buildings are placed correctly, only "falsch" shows an error.
        function test_examplesFollowTheRules() {
            enter("card.new"); tap("rules")
            let good = 0, wrong = 0
            for (let at = 1; ; at++) {
                settle()
                eachVisible(topmost(), item => {
                    if (!Array.isArray(item.tiles) || item.unit === undefined || !item.tiles.length || !item.tiles[0].id) return
                    let clashes = 0
                    for (const one of item.tiles) {
                        const tile = Tiles.tileById(one.id)
                        verify(tile, "Plättchen " + one.id)
                        verify((one.kind === undefined) === (one.coat === undefined), one.id)
                        if (one.kind) verify(Buildings.kindOf(one.kind).fits(tile.edges), "Seite " + at + ": " + one.kind + " auf " + one.id)
                        Tiles.DIRECTIONS.forEach((step, side) => {
                            const next = item.tiles.find(other => other.x === one.x + step[0] && other.y === one.y + step[1])
                            if (next && Tiles.edgeAt(tile, one.rot, side) !== Tiles.edgeAt(Tiles.tileById(next.id), next.rot, (side + 2) % 4)) clashes++
                        })
                    }
                    compare(clashes, item.objectName === "falsch" ? 2 : 0, "Seite " + at)
                    if (item.objectName === "falsch") wrong++; else good++
                })
                if (!see("page.next").enabled) { compare(at, 8); break }
                tap("page.next")
            }
            compare([good, wrong], [4, 1])
        }

        // --- Design: texts fit, buttons are large enough ---

        property var problems: []
        function cleanup() { problems = [] }
        function paintedIn(text, target) {
            const across = text.effectiveHorizontalAlignment === Text.AlignRight ? 1 : text.effectiveHorizontalAlignment === Text.AlignHCenter ? 0.5 : 0
            const down = text.verticalAlignment === Text.AlignBottom ? 1 : text.verticalAlignment === Text.AlignVCenter ? 0.5 : 0
            return target.mapFromItem(text, across * (text.width - text.contentWidth), down * (text.height - text.contentHeight), text.contentWidth, text.contentHeight)
        }
        // As in tst_landmarken.qml, plus every text keeps its distance from the ornamental line of its label.
        function look(where, from) {
            settle()
            const top = from || topmost(), shown = texts(top)
            const report = what => { if (!problems.some(known => known.endsWith(what))) problems.push(where + ": " + what) }
            for (const text of shown) {
                const quote = "«" + text.text + "» "
                if (text.contentWidth > text.width + 1) report(quote + "ist " + Math.round(text.contentWidth) + " breit, Platz ist für " + Math.round(text.width))
                else for (let area = text.parent; area; area = area === stage ? null : area.parent) {
                    if (area.width <= 0 || area.height <= 0) continue
                    const box = paintedIn(text, area), rim = area.picked !== undefined ? 9 : 0
                    const air = box.height * 0.2                 // line spacing above and below the text
                    const lines = Math.max(1, text.lineCount || 1), gap = box.height / lines * 0.2
                    if (box.x < -1 || box.y < -air || box.x + box.width > area.width + 1 || box.y + box.height > area.height + air) {
                        report(quote + "ragt aus " + String(area).split(/_QML|\(/)[0] + " " + area.objectName)
                        break
                    }
                    if (rim && (box.x < rim || box.x + box.width > area.width - rim || box.y + gap < rim || box.y + box.height - gap > area.height - rim)) {
                        report(quote + "stösst an die Zierlinie von " + area.objectName)
                        break
                    }
                }
                if (text.truncated) report(quote + "ist gekürzt")
                if (text.fontInfo.pixelSize < 28) report(quote + "ist nur " + text.fontInfo.pixelSize + " hoch")
                if (/[ß!]/.test(text.text)) report(quote + "enthält ein verbotenes Zeichen")
                if (text.lineCount > text.text.split("\n").length && /\d (gegen \d|[A-ZÄÖÜ])/.test(text.text)) report(quote + "trennt eine Zahl von ihrem Wort")
            }
            const boxes = shown.map(text => { const b = paintedIn(text, stage); return [b.x + 1, b.y + b.height * 0.2, b.x + b.width - 1, b.y + b.height * 0.8] })
            for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
                const a = boxes[i], b = boxes[j]
                if (a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]) report("«" + shown[i].text + "» überlappt «" + shown[j].text + "»")
            }
            const keys = []
            eachVisible(top, item => {
                if (item.containsPress === undefined || item.width >= stage.width && item.height >= stage.height) return
                const box = stage.mapFromItem(item, 0, 0, item.width, item.height), name = item.objectName === "tap" ? item.parent.objectName : item.objectName || item.parent.objectName
                if (item.height < 96 || item.width < 96) report("Tippfläche " + name + " misst " + Math.round(item.width) + "x" + Math.round(item.height))
                if (box.x < 0 || box.y < 0 || box.x + box.width > stage.width || box.y + box.height > stage.height) report("Tippfläche " + name + " ragt über den Rand")
                keys.push([name, box, item])
            })
            // No button covers another one or a text that does not belong to it.
            for (const key of keys) {
                for (const other of keys) if (key !== other && !within(key[2], other[2].parent) && !within(other[2], key[2].parent) && crosses(key[1], other[1])) report("Taste " + key[0] + " deckt " + other[0])
                shown.forEach((text, at) => {
                    const b = boxes[at]
                    if (!within(text, key[2].parent) && !within(key[2], text) && crosses(key[1], Qt.rect(b[0], b[1], b[2] - b[0], b[3] - b[1]))) report("Taste " + key[0] + " deckt «" + text.text + "»")
                })
            }
        }
        function crosses(a, b) { return a.x < b.x + b.width - 1 && b.x < a.x + a.width - 1 && a.y < b.y + b.height - 1 && b.y < a.y + a.height - 1 }
        function noProblems() { compare(problems.join("\n"), "") }

        readonly property var widest: ({ name: "WWWWWWWWWWWWWW", coat: "eule", character: "konrad" })
        function wide(length, seed) { return fresh([broad, broader, jakob, kunigunde], { length: length, seed: seed, works: true, gifts: true, events: true }) }

        function test_layoutTable() {
            enter("card.new"); look("leerer Tisch")
            const done = over(wide("kurz", 2)), alone = over(fresh([anna, jakob]))
            table(shelfOf({}, [done])); look("nur eine beendete")
            table(shelfOf({ chronicle: told() }, [done, alone, alone, alone, alone, alone])); look("Alle Siegel")
            for (const count of [1, 2, 4, Save.MAX_GAMES]) {
                const states = []
                for (let at = 0; at < count; at++) states.push(at === 1 ? until(chapter("wetter", broad), state => state.turn >= 6 && human(state)) : until(wide("lang", at + 1), state => state.turn >= 14 + at && human(state)))
                const days = {}
                days["2026-12-28"] = { first: { points: 104, won: false, advised: true }, best: { points: 131, won: true, advised: true }, plays: 12 }
                table(shelfOf({ days: days, chronicle: told("meisterstueck") }, [done, alone, done].concat(states)))
                game.notice = "Ein Teil des Spielstands war beschädigt und fehlt jetzt"
                look("Tisch mit " + count)
            }
            tap("drop.latest"); look("Löschen"); tap("action.nein")
            game.clock = () => new Date(1970, 0, 1)
            tap("day"); look("falsches Datum"); tap("close"); look("Tisch mit falschem Datum")
            // Four wide names: everyone's points are shown, however long the result is.
            const crowd = Object.assign({}, game.shelf.finished[0], { players: game.shelf.finished[0].players.map((player, at) => Object.assign({}, player, { name: "WMWMWMWMWMWMW" + at, points: 188 + at })) })
            for (const winners of [[0], [0, 1], [0, 1, 2], [0, 1, 2, 3]]) for (const count of [1, 5]) {
                game.shelf = Object.assign({}, Save.emptyShelf(), { finished: [crowd, crowd, crowd, crowd, crowd].slice(0, count).map((record, at) => Object.assign({}, record, { id: at + 1, winners: winners })) })
                look("vier breite Namen, " + winners.length + " gewinnen, " + count + " beendet")
                if (count === 1) compare([0, 1, 2, 3].map(seat => textOf("points." + seat)), ["188", "189", "190", "191"])
                tap("all"); look("Beendete, " + winners.length + " gewinnen"); tap("close")
            }
            noProblems()
        }
        function test_layoutSetup() {
            enter("card.new"); tap("new"); look("Neue Partie")
            tap("seat.0"); look("Mensch", see("seat")); tap("rename", see("seat")); type("WWWWWWWWWWWWWW"); tap("keyboard.accept"); look("Name", see("seat")); tap("seat.done", see("seat"))
            for (const one of Scenarios.SCENARIOS) { tap("scenario." + one.id); look("Landschaft " + one.id) }
            tap("scenario.zufall"); look("Zufall")
            for (const at of [1, 2, 3]) { tap("seat." + at); look("Computer", see("seat")); tap("seat.done", see("seat")) }
            tap("gifts.on"); look("Vier mit Gaben")
            for (const at of [0, 1]) { tap("seat." + at); look("Gaben auf Platz " + at, see("seat")); tap("seat.done", see("seat")) }
            noProblems()
        }
        function test_layoutChronicle_data() { return [{ tag: "Deutsch", language: "de" }, { tag: "English", language: "en" }] }
        function test_layoutChronicle(data) {
            Prefs.language = data.language
            table(shelfOf({ prefs: { hints: false, person: widest }, chronicle: told("leuchtturm") }))
            tap("chronicle"); game.notice = "Der letzte Stand war beschädigt. Der vorherige wurde geladen."
            look("Buch 2"); tap("book.back"); look("Buch 1"); tap("book.next"); tap("book.next"); look("Buch 3"); tap("close")
            game.shelf = Object.assign({}, game.shelf, { chronicle: told() })
            for (const one of Chronicle.CHAPTERS) {
                game.showChapter(one.id)
                look("Kapitel " + one.number)
                if (data.language === "en") {
                    const story = textOf("story")
                    verify(story.startsWith("“") && !story.includes(one.story), story)
                }
            }
            tap("person"); look("Eigene Figur", see("seat")); tap("seat.done", see("seat"))
            game.showChapter("feld"); tap("person"); look("Eigene Figur ohne Gaben", see("seat")); tap("seat.done", see("seat"))
            tap("chapter.begin"); toTable(); tap("chronicle"); while (see("book.back").enabled) tap("book.back")
            tap("tap", see("chapter.feld")); look("offenes Kapitel")
            tap("chapter.again"); look("Zwilling")
            noProblems()
        }
        function test_layoutDay_data() { return [{ tag: "Deutsch", language: "de" }, { tag: "English", language: "en" }] }
        function test_layoutDay(data) {
            Prefs.language = data.language
            const days = {}
            Daily.monthOf("2026-08-01").forEach(day => { days[day.key] = { first: { points: 104, won: false, advised: true }, best: { points: 131, won: true, advised: true }, plays: 12 } })
            table(shelfOf({ prefs: { hints: false, person: widest }, days: days }))
            tap("day"); game.notice = "Der letzte Stand war beschädigt. Der vorherige wurde geladen."
            look("Heute")
            // August 2026 begins on a Saturday and needs six rows.
            while (textOf("month") !== "August 2026") tap("month.back")
            look("August")
            for (const day of [1, 2, 3, 4, 5, 6, 7]) { tap("tap", see("day." + day)); look("Tag " + day) }
            compare(textOf("day.title"), data.language === "en" ? "Friday, 7 August 2026" : "Freitag, 7. August 2026")
            const gifted = Daily.monthOf("2026-08-01").find(day => Daily.dayGame(day.key, anna).setup.gifts)
            tap("tap", see("day." + gifted.day)); tap("person"); look("Figur des Tages", see("seat")); tap("seat.done", see("seat"))
            tap("day.begin"); toTable()
            game.showDay(gifted.key); look("offener Tag")
            noProblems()
        }
        function test_layoutVictory_data() { return [{ tag: "zwei", players: [broad, broader] }, { tag: "drei", players: [broad, broader, jakob] }, { tag: "vier", players: [broad, broader, jakob, kunigunde] }, { tag: "gleichstand", players: [broad, broader], winners: [0, 1] }, { tag: "gleich viele Punkte", players: [broad, broader, jakob], even: true }, { tag: "zwei von drei", players: [broad, broader, jakob], winners: [0, 1] }, { tag: "drei von vier", players: [broad, broader, jakob, kunigunde], winners: [0, 1, 3] }] }
        function test_layoutVictory(data) {
            const state = late(fresh(data.players, { length: "mittel", works: true, gifts: true }))
            resume([state])
            playOut()
            look("Sieg")
            const record = game.record, fake = Object.assign({}, record, { advised: true, winners: data.winners || [0], news: { honors: Honors.HONORS.slice(0, 5).map(honor => honor.id), seals: [], best: true } })
            if (data.even) { fake.players = record.players.map((player, at) => Object.assign({}, player, { points: 188, buildings: at === 2 ? 3 : 4 })); verify(Pages.edgeText(fake).endsWith("Gebäude oder Rohstoffe")) }
            game.record = fake; game.notice = "Ein Teil des Spielstands war beschädigt und fehlt jetzt"; look("Sieg mit Neuem")
            game.record = Object.assign({}, fake, { news: { honors: [], seals: [], best: false } }); look("Sieg ohne Neues")
            const days = {}
            days["2026-12-27"] = { first: { points: 104, won: false, advised: true }, best: { points: 131, won: true, advised: true }, plays: 12 }
            game.shelf = Object.assign({}, game.shelf, { days: days })
            game.record = Object.assign({}, fake, { day: "2026-12-27" }); look("Sieg am Tag")
            tap("map.small"); look("Karte", see("map.page")); tap("map.close")
            game.openRecord(fake); look("Rückblick"); tap("close")
            noProblems()
        }
        function test_layoutChapterEnd_data() { return [{ tag: "feld" }, { tag: "wetter" }, { tag: "rat" }, { tag: "krone" }] }
        function test_layoutChapterEnd(data) {
            resume([late(chapter(data.tag, broad))], { chronicle: told(data.tag) })
            playOut()
            look("Kapitelende")
            tap("account"); look("Abrechnung", see("account.page")); tap("close")
            const record = game.record, shelf = game.shelf
            for (const seals of [[], [0], [0, 1, 2]]) for (const honors of [[], Honors.HONORS.slice(0, 5).map(honor => honor.id)]) {
                const chronicle = Object.assign({}, shelf.chronicle)
                chronicle[data.tag] = { seals: [0, 1, 2].map(at => seals.includes(at)), alone: [false, false, false], points: 30 }
                game.shelf = Object.assign({}, shelf, { chronicle: chronicle })
                game.record = Object.assign({}, record, { news: { honors: honors, seals: seals, best: false } })
                game.notice = "Ein Teil des Spielstands war beschädigt und fehlt jetzt"
                look("Kapitelende mit " + seals.length + " Siegeln")
            }
            noProblems()
        }
        function test_layoutSheets() {
            const done = over(wide("lang", 3)), best = {}
            for (const one of Scenarios.SCENARIOS) for (const length of Balance.LENGTHS) for (const works of [0, 1]) best[one.id + "/" + length.id + "/" + works] = { points: 188, name: works ? "WWWWWWWWWWWWWW" : "Maximiliane Wy", at: 1700000000000 }
            const honors = {}
            Honors.HONORS.forEach((honor, at) => { if (at % 2) honors[honor.id] = 1735300000000 })
            const list = []
            for (let at = 0; at < 11; at++) list.push(done)
            table(Object.assign(shelfOf({}, list), { best: best, honors: honors }))
            tap("stats"); look("Überblick"); tap("tab.1"); look("Bestwerte"); tap("tap", see("plain")); look("Bestwerte ohne"); tap("tab.2"); look("Ehrenzeichen 1"); tap("tab.3"); look("Ehrenzeichen 2"); tap("close")
            tap("all"); look("Beendete 1"); tap("page.next"); look("Beendete 2"); tap("tap", see("record.0")); look("Rückblick"); tap("close")
            noProblems()
        }
        function test_layoutRules() {
            enter("card.new"); tap("rules")
            for (let at = 1; ; at++) { look("Regeln " + at); if (!see("page.next").enabled) break; tap("page.next") }
            noProblems()
        }
        // Every switch of a whole page cleans exactly once.
        function test_cleaning() {
            table(shelfOf({ chronicle: told("wald") }, [over(fresh([anna, beat]))]))
            const cleaned = action => { settle(); Display.calls = []; action(); settle(); compare(Display.calls.filter(mode => mode === "BlinkNow").length, 1) }
            cleaned(() => tap("chronicle")); cleaned(() => tap("book.next")); cleaned(() => tap("book.back"))
            cleaned(() => tap("tap", see("chapter.wald"))); cleaned(() => tap("person")); cleaned(() => tap("seat.done", see("seat"))); cleaned(() => tap("close")); cleaned(() => tap("close"))
            cleaned(() => tap("day")); cleaned(() => tap("month.back")); cleaned(() => tap("close"))
            cleaned(() => tap("stats")); cleaned(() => tap("tab.2")); cleaned(() => tap("tab.3")); cleaned(() => tap("close"))
            cleaned(() => tap("new")); cleaned(() => tap("seat.0")); cleaned(() => tap("seat.done", see("seat")))
        }
    }
}
