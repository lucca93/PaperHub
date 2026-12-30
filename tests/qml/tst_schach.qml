import QtQuick
import QtTest
import PaperHub 1.0
import PaperHub.Host 1.0
import "../../modules/ch.paperhub.schach/rules/opponents.mjs" as Zoo

// SUMMIT CHESS in the real shell, operated with the mouse only. The opponent computes in its own thread.
Item {
    width: 1620; height: 2160

    ShellCase {
        id: suite
        name: "Schach"
        readonly property string schach: "ch.paperhub.schach"
        readonly property url home: Qt.resolvedUrl("../../modules/ch.paperhub.schach/")
        readonly property var store: Modules.storage(schach)
        readonly property string saveText: "Der Spielstand konnte nicht gesichert werden. Die Partie läuft weiter."
        readonly property string backupText: "Der letzte Stand war beschädigt. Der vorherige wurde geladen."
        readonly property string mate: "e2e4 e7e5 f1c4 b8c6 d1h5 g8f6 h5f7"
        games: [Modules.module(nordlot), {
            id: schach, title: "GIPFELSCHACH", subtitle: "Schach gegen sechs Alpentiere", description: "", version: "1.1.0", players: "1",
            landscape: false, ok: true, problem: "", entry: home + "Main.qml", preview: home + "art/preview.svg"
        }]

        // As in ShellCase, but allows one message: Qt 6.10 prints it itself when starting every compute thread,
        // without consequences. When it arrives depends on the load of the PC.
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
        function field(code) { return "abcdefgh".indexOf(code[0]) + (Number(code[1]) - 1) * 8 }
        function touch(code) { settle(); mouseClick(see("field." + field(code))) }
        function go(code) { touch(code.slice(0, 2)); touch(code.slice(2, 4)) }
        function reply() { tryVerify(() => stage.game.view.yours || stage.game.view.over, 20000, "keine Antwort") }
        function openChoice() { tap("card.new", card(schach)); settle(); see("choice"); stage.game.pace = 0 }
        // "New game" in the library with an open game: first the library's confirmation question
        function replaceFromHub() { tap("card.new", card(schach)); tap("action.neu"); settle(); see("choice"); stage.game.pace = 0 }
        function open() { tap("card.resume", card(schach)); settle() }
        function begin(opponent, side) {
            openChoice()
            tap("opponent." + opponent)
            tap("side." + side)
            tap("choice.begin")
            settle()
            see("play")
        }
        function record(opponent, side, moves) {
            store.save(JSON.stringify({ opponent: opponent, side: side, moves: moves, helps: 0, resigned: false }), "Test", 1)
        }
        // sets the game to a position, as after continuing
        function resume(opponent, side, moves, status) {
            record(opponent, side, moves)
            if (status) store.status = status
            boot()
            open()
            stage.game.pace = 0
        }

        // --- Readability: nothing truncated, overlapping, too small, outside or too pale ---

        function paintedBox(text) {
            const spare = text.width - text.contentWidth
            const x = text.horizontalAlignment === Text.AlignRight ? spare : text.horizontalAlignment === Text.AlignHCenter ? spare / 2 : 0
            const y = text.verticalAlignment === Text.AlignVCenter ? (text.height - text.contentHeight) / 2 : 0
            return text.mapToItem(stage, x, y, text.contentWidth, text.contentHeight)
        }
        // first opaque area under the text
        function ground(item) {
            for (let at = item.parent; at; at = at.parent) if (at.radius !== undefined && at.color.a > 0) return at.color
            return Theme.paper
        }
        function look(where) {
            settle()
            const shown = texts(), problems = []
            for (const text of shown) {
                const quote = where + ": «" + text.text + "» "
                const box = paintedBox(text)
                if (text.truncated) problems.push(quote + "ist gekürzt")
                if (text.width > 0 && text.contentWidth > text.width + 1) problems.push(quote + "ist breiter als sein Platz")
                if (text.fontInfo.pixelSize < 28) problems.push(quote + "ist zu klein")
                if (box.x < 0 || box.y < 0 || box.x + box.width > stage.width || box.y + box.height > stage.height) problems.push(quote + "ragt über den Rand")
                if (text.objectName !== "speech" && /[ß!]/.test(text.text)) problems.push(quote + "hat ein verbotenes Zeichen")
                let enabled = true
                for (let at = text; at; at = at.parent) enabled = enabled && at.enabled
                const contrast = Theme.contrast(text.color, ground(text))
                if (enabled && contrast < 4.5) problems.push(quote + "hat nur Kontrast " + contrast.toFixed(1))
            }
            const boxes = shown.map(text => { const b = paintedBox(text); return [b.x + 1, b.y + b.height * 0.2, b.x + b.width - 1, b.y + b.height * 0.8] })
            for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
                const a = boxes[i], b = boxes[j]
                if (a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]) problems.push(where + ": «" + shown[i].text + "» überlappt «" + shown[j].text + "»")
            }
            eachVisible(topmost(), item => {
                if (item.containsPress === undefined) return
                const box = item.mapToItem(stage, 0, 0, item.width, item.height)
                if (item.width < 96 || item.height < 96) problems.push(where + ": Tippfläche " + item.parent.objectName + " ist zu klein")
                if (box.x < 0 || box.y < 0 || box.x + box.width > stage.width || box.y + box.height > stage.height) problems.push(where + ": Tippfläche " + item.parent.objectName + " ragt über den Rand")
            })
            compare(problems.join("\n"), "")
        }
        function corner(name) {
            const button = see(name), at = button.mapToItem(stage, 0, 0)
            compare(at.y, 48, name)
            verify(button.width >= 300 && button.height === 116, name)
            return at
        }

        function test_playAndReply() {
            begin("murmel", 0)
            compare(textOf("status"), "Du bist am Zug")
            touch("e2")
            compare(stage.game.targets.map(one => one.to).sort(), [field("e3"), field("e4")])
            touch("e5")                                 // no target: clear the selection
            compare(stage.game.selected, -1)
            compare(stage.game.view.count, 0)
            touch("e2"); touch("d2")                    // select another own piece
            compare(stage.game.selected, field("d2"))
            touch("d4")
            reply()
            compare(stage.game.view.count, 2)
            compare(stage.game.view.log[0], "d4")
            verify(textOf("record").startsWith("1. d4 "))
            compare(store.summary, "Zug 2, du bist am Zug, gegen Murmel")
        }
        function test_everyOpponentCanBeChosen() {
            openChoice()
            verify(says("GIPFELSCHACH"))
            for (const one of Zoo.OPPONENTS) {
                tap("opponent." + one.id)
                compare(textOf("grade"), one.grade)
                compare(textOf("choice.begin"), "Partie beginnen")
                verify(!see("about").truncated && see("about").lineCount <= 2, one.name)
                const name = see("name." + one.id)
                verify(name.contentWidth <= name.parent.width - 8, one.name)
                look("Wahl " + one.name)
            }
            tap("choice.leave")
            settle()
            compare(stage.game, null)
            compare(store.exists, false)                // selection alone saves nothing
        }
        function test_choiceHeaderAndMainButton() {
            openChoice()
            const at = corner("choice.leave")
            compare(at.x + see("choice.leave").width, 1560)
            compare(textOf("choice.leave"), "Zur Spielebibliothek")
            compare(see("choice.begin").height, 150)
            compare(see("choice.begin").kind, "primary")
            compare(find("choice.resume"), null)
            compare(find("notice"), null)
            verify(find("check", see("side.-1")))       // choice also without colour
            compare(find("check", see("side.0")), null)
            tap("side.0")
            verify(find("check", see("side.0")))
            compare(find("check", see("side.-1")), null)
        }
        function test_blackLetsTheOpponentBegin() {
            begin("flocke", 1)
            reply()
            compare(stage.game.view.count, 1)
            verify(see("field." + field("h1")).y < see("field." + field("h8")).y)      // board flipped
            go("e7e5")
            reply()
            compare(stage.game.view.count, 3)
            compare(store.values.opponent, "flocke")
            compare(store.values.side, 1)
            compare(store.values.schema, 1)
        }
        function test_oldSettingsAreStillRead() {
            store.storeSettings({ opponent: "rena", side: 1, wins: { zora: 2 } })     // like version 1.0.0
            openChoice()
            compare(textOf("grade"), "Anspruchsvoll")
            verify(find("flag.zora"))
            tap("choice.begin")
            settle()
            compare(store.values.schema, 1)
            compare(store.values.wins.zora, 2)
            compare(store.values.opponent, "rena")
        }
        function test_winIsCountedOnce() {
            resume("zora", 0, "e2e4 e7e5 f1c4 b8c6 d1h5 g8f6")
            go("h5f7")
            settle()
            compare(textOf("result"), "Gewonnen")
            compare(textOf("status"), "Schachmatt")
            compare(store.values.wins.zora, 1)
            compare(store.summary, "Gewonnen gegen Zora")
            boot()
            open()
            compare(textOf("result"), "Gewonnen")
            compare(store.values.wins.zora, 1)
            tap("other")
            settle()
            verify(find("flag.zora"))
            compare(find("flag.rena"), null)
            compare(find("choice.resume"), null)
            tap("opponent.zora")
            compare(textOf("wins"), "Deine Siege: 1")
        }
        function test_endPageHeader() {
            resume("murmel", 0, mate)
            compare(find("menu"), null)                 // no pause any more after the end
            const at = corner("leave")
            compare(at.x + see("leave").width, 1560)
            compare(textOf("leave"), "Zur Spielebibliothek")
            verify(at.x - (see("bubble").x + see("bubble").width) >= 12)
            compare(textOf("rematch"), "Revanche")
            compare(see("rematch").height, 150)
            compare(see("rematch").kind, "primary")
            compare(textOf("other"), "Neue Partie")
            compare(see("other").kind, "secondary")
            look("Schlussseite")
            tap("leave")
            settle()
            compare(stage.game, null)
            compare(store.exists, true)
        }
        function test_rematchSwapsColours() {
            resume("murmel", 0, mate)
            tap("rematch")
            reply()
            compare(stage.game.view.side, 1)
            compare(stage.game.view.count, 1)
        }
        function test_promotion() {
            resume("murmel", 0, "e2e4 d7d5 e4d5 c7c6 d5c6 e7e5 c6b7 e5e4")
            go("b7a8")
            see("promotion")
            compare(Input.holds[Input.holds.length - 1], 500)      // a double tap selects no piece
            look("Umwandlung")
            mouseClick(stage, 100, 1700)                // tapping beside it cancels
            compare(find("promotion"), null)
            compare(stage.game.view.count, 8)
            go("b7a8")
            tap("menu")                                 // "Pause" stays reachable next to the panel
            settle()
            compare(topmost().objectName, "pauseMenu")
            tap("pause.continue")
            settle()
            compare(textOf("promotion.close"), "Schliessen")
            tap("promotion.close")
            settle()
            compare(find("promotion"), null)
            compare(stage.game.selected, -1)
            compare(stage.game.view.count, 8)
            go("b7a8")
            mouseClick(see("promote.2"))
            reply()
            compare(stage.game.view.log[8], "bxa8S")
        }
        // point on the board: square plus distance from the centre in pixels
        function spot(code, dx, dy) {
            const cell = see("field." + field(code))
            return cell.mapToItem(stage, cell.width / 2 + (dx || 0), cell.height / 2 + (dy || 0))
        }
        // Stroke across several squares. At the end the pen stays down if stay is set.
        function stroke(points, stay) {
            settle()
            mousePress(stage, points[0].x, points[0].y)
            for (let i = 1; i < points.length; i++) for (let k = 1; k <= 8; k++)
                mouseMove(stage, points[i - 1].x + (points[i].x - points[i - 1].x) * k / 8, points[i - 1].y + (points[i].y - points[i - 1].y) * k / 8)
            const last = points[points.length - 1]
            if (!stay) mouseRelease(stage, last.x, last.y)
        }
        function dots() { let n = 0; eachVisible(stage, item => { if (item.objectName === "trail") n++ }); return n }

        function test_strokeWithMarker() {
            Input.device = "Marker"
            resume("murmel", 0, "e2e4 e7e5")
            stroke([spot("f1"), spot("d3"), spot("b5")], true)
            compare(stage.game.selected, field("f1"))       // targets appear as soon as it is touched
            verify(dots() > 10 && dots() < 40, dots() + " Punkte")
            tryCompare(see("board"), "shownAim", field("b5"))
            compare(stage.game.view.count, 2)               // the move is only made on release
            const end = spot("b5")
            mouseRelease(stage, end.x, end.y)
            compare(dots(), 0)
            compare(stage.game.view.log[2], "Lb5")
            reply()
            Input.device = "Finger"
        }
        function test_strokeWithFinger() {
            resume("murmel", 0, "e2e4 e7e5")
            stroke([spot("g1"), spot("g3"), spot("f3")], true)      // knight: the way is clear
            compare(dots(), 0)
            const end = spot("f3")
            mouseRelease(stage, end.x, end.y)
            compare(stage.game.view.log[2], "Sf3")
            reply()
        }
        function test_impreciseStrokes() {
            resume("murmel", 0, "e2e4 e7e5")
            const still = why => { compare(stage.game.view.count, 2, why); compare(dots(), 0, why); compare(see("board").shownAim, -1, why) }
            stroke([spot("f1"), spot("c4"), spot("f1")])
            still("zurück zur Figur")
            compare(stage.game.advice, "")
            compare(stage.game.selected, field("f1"))
            stroke([spot("f1"), spot("f5")])
            still("unerlaubtes Feld")
            compare(textOf("status"), "Dorthin geht diese Figur nicht")
            stroke([spot("f1"), Qt.point(800, 330)])
            still("neben das Brett")
            stroke([spot("e5"), spot("e4")])
            still("fremde Figur")
            stroke([spot("a1"), spot("a2")])
            still("Turm ohne Zug")
            compare(textOf("status"), "Diese Figur kann nicht ziehen")
            stroke([spot("f1"), spot("f1", 40, -30)])
            still("verrutschter Tipp")
            compare(stage.game.selected, field("f1"))
            stroke([spot("f1"), spot("c4", 0, -108)])       // 20 pixels above the top edge of c4
            compare(stage.game.view.log[2], "Lc4")
            reply()
        }
        function test_tapSelectsAndDrops() {
            resume("murmel", 0, "e2e4 e7e5")
            touch("d1")
            compare(stage.game.selected, field("d1"))
            touch("d1")
            compare(stage.game.selected, -1)
            compare(stage.game.targets.length, 0)
        }
        function test_strokePromotes() {
            resume("murmel", 0, "e2e4 d7d5 e4d5 c7c6 d5c6 e7e5 c6b7 e5e4")
            stroke([spot("b7"), spot("c8")])
            mouseClick(see("promote.5"))
            reply()
            verify(stage.game.view.log[8].startsWith("bxc8D"))
        }
        function test_undoHintResign() {
            resume("murmel", 0, "e2e4 e7e5")
            tap("hint")
            tryVerify(() => stage.game.task === "", 20000)
            const hint = stage.game.hint
            verify(stage.game.match.targets(hint[0]).some(one => one.to === hint[1]))
            const name = at => "abcdefgh"[at % 8] + (Math.floor(at / 8) + 1)
            compare(textOf("status"), "Tipp: " + name(hint[0]) + " nach " + name(hint[1]) + ", dick umrahmt")
            look("Tipp")
            tap("undo")
            compare(Input.holds[Input.holds.length - 1], 500)
            compare(stage.game.view.count, 0)
            compare(see("undo").enabled, false)
            compare(stage.game.view.helps, 2)
            compare(see("resign").kind, "danger")
            tap("resign")
            tap("action.nein")
            compare(stage.game.view.over, false)
            tap("resign")
            tap("action.ja")
            settle()
            compare(textOf("result"), "Murmel gewinnt")
            compare(store.values.wins, undefined)
        }
        // A thinking opponent must never hold up pause, return and sleep screen.
        function test_leaveWhileThinking() {
            resume("aquila", 0, "a2a3 e7e5")
            go("h2h3")
            wait(150)
            verify(stage.game.thinking)
            compare(textOf("status"), "Aquila denkt nach …")
            tap("menu")
            settle()
            compare(topmost().objectName, "pauseMenu")
            tryVerify(() => stage.game.owed, 3000)      // stops instead of computing on
            wait(600)
            compare(stage.game.view.count, 3)
            tap("pause.continue")
            settle()
            verify(!stage.game.owed && stage.game.thinking)
            const begun = Date.now()
            tap("menu"); tap("pause.leave"); settle()
            compare(stage.game, null)
            verify(Date.now() - begun < 2000)
            compare(store.summary, "Zug 2, Aquila am Zug")
        }
        // If the answer is already there, the computer does not move behind the pause menu.
        function test_answerWaitsBehindThePause() {
            resume("murmel", 0, "e2e4 e7e5")
            stage.game.pace = 60000
            go("g1f3")
            tryVerify(() => stage.game.answer !== "", 20000)
            tap("menu")
            settle()
            stage.game.pace = 0
            wait(200)
            compare(stage.game.view.count, 3)
            tap("pause.continue")
            tryVerify(() => stage.game.view.count === 4, 5000)
        }
        function test_resumeContinuesTheOpponent() {
            resume("murmel", 0, "e2e4")
            reply()
            compare(stage.game.view.count, 2)
        }
        function test_restart() {
            resume("rena", 0, "e2e4 e7e5")
            tap("menu"); tap("pause.restart"); tap("action.ja")
            settle()
            compare(stage.game.view.count, 0)
            compare(stage.game.view.opponent, "rena")
            compare(stage.game.halted, false)
        }
        // After "New game" in the library the open game stays reachable as long as none has been started.
        function test_openGameIsOfferedOnTheChoicePage() {
            record("rena", 0, "e2e4 e7e5")
            boot()
            replaceFromHub()
            compare(textOf("choice.resume"), "Fortsetzen")
            compare(see("choice.resume").kind, "primary")
            compare(see("choice.resume").height, 150)
            compare(see("choice.begin").kind, "secondary")
            verify(see("choice.resume").mapToItem(stage, 0, 0).y < see("choice.rules").mapToItem(stage, 0, 0).y)
            look("Wahl mit offener Partie")
            tap("choice.resume")
            settle()
            compare(stage.game.view.opponent, "rena")
            compare(stage.game.view.count, 2)
            see("play")
        }
        function test_backupIsAnnounced() {
            resume("murmel", 1, "", "sicherung")
            compare(textOf("notice"), backupText)
            reply()
            compare(textOf("notice"), backupText)       // the opponent's move does not take the hint away
            go("e7e5")
            compare(find("notice"), null)
            reply()
        }
        function test_backupIsAnnouncedOnTheChoicePage() {
            record("murmel", 0, "e2e4 e7e5")
            boot()
            store.status = "sicherung"
            replaceFromHub()
            compare(textOf("notice"), backupText)
            look("Wahl mit Sicherung und offener Partie")
        }
        function test_brokenAndNewerSaves() {
            store.save("unlesbar", "Test", 1)
            boot()
            open()
            verify(says("Spielstand nicht lesbar"))
            tap("action.neu"); settle()
            see("choice")
            compare(find("choice.resume"), null)
            store.save("{}", "Test", 99)
            boot()
            open()
            verify(says("neueren Version"))
            tap("action.bibliothek"); settle()
            compare(stage.game, null)
            compare(store.payload, "{}")                // is kept
            replaceFromHub()
            compare(find("choice.resume"), null)
            tap("choice.leave"); settle()
            compare(store.payload, "{}")
        }
        function test_saveFailureIsShownAndRetried() {
            resume("murmel", 0, "e2e4 e7e5")
            compare(find("notice"), null)
            store.failSave = true
            go("g1f3")
            reply()
            compare(textOf("notice"), saveText)
            verify(textOf("record").startsWith("1. e4 "))      // the notation stays
            verify(see("notice").y + see("notice").height <= 306)
            verify(see("bubble").y + see("bubble").height <= see("notice").y)
            look("Speicherfehler")
            tap("rules")                                // the hint is also on the game rules
            settle()
            compare(textOf("notice"), saveText)
            for (let leaf = 1; leaf <= 4; leaf++) {
                look("Spielregeln " + leaf + " mit Hinweis")
                if (leaf < 4) { tap("rules.next"); settle() }
            }
            tap("rules.back")
            settle()
            store.failSave = false
            Power.asleep = true                         // conceal() retries saving
            compare(stage.game.saveFailed, false)
            compare(JSON.parse(store.payload).moves.split(" ").length, 4)
            Power.asleep = false
        }
        function test_saveFailureAtTheEnd() {
            resume("zora", 0, "e2e4 e7e5 f1c4 b8c6 d1h5 g8f6")
            store.failSave = true
            go("h5f7")
            settle()
            compare(textOf("notice"), saveText)
            verify(textOf("record").endsWith("ohne Hilfe"))     // the settlement stays
            look("Schlussseite mit Speicherfehler")
            tap("leave")                                // still not possible: confirmation question of the shell
            verify(says("Der letzte Stand liess sich nicht sichern"))
            tap("action.nein")
            tap("other")
            settle()
            compare(textOf("notice"), saveText)         // also on the opponent selection
            look("Wahl mit Speicherfehler")
            store.failSave = false
            tap("choice.leave")                         // saving is tried once more before leaving
            settle()
            compare(stage.game, null)
            verify(JSON.parse(store.payload).moves.endsWith("h5f7"))
        }
        function test_hintOnUsageIsShownOnce() {
            begin("murmel", 0)
            compare(textOf("record"), "Figur antippen oder zum Zielfeld ziehen")
            go("e2e4")
            compare(store.values.taught, true)
            reply()
            tap("menu"); tap("pause.restart"); tap("action.ja")
            settle()
            compare(textOf("record"), "")
        }
        function test_longGamesAreRefreshed() {
            resume("murmel", 0, "a2a3 a7a6 h2h3 h7h6 b2b3 b7b6")
            settle()
            Display.calls = []
            go("g2g3"); reply(); settle()
            compare(stage.game.view.count, 8)
            compare(Display.calls.length, 1)
            go("b1c3"); reply(); settle()
            compare(stage.game.view.count, 10)
            compare(Display.calls.length, 1)
        }
        function languages() { return [{ tag: "Deutsch", language: "de" }, { tag: "English", language: "en" }] }
        function test_rulesFromTheChoicePage_data() { return languages() }
        function test_rulesFromTheChoicePage(data) {
            Prefs.language = data.language
            openChoice()
            tap("opponent.zora")
            compare(textOf("choice.rules"), "Spielregeln")
            tap("choice.rules")
            settle()
            see("rulesPage")
            compare(find("choice"), null)
            compare(find("rules.pause"), null)          // no game, no pause
            corner("rules.back")
            compare(see("rules.prev").enabled, false)
            const firstHeading = data.language === "en" ? "The pieces" : "Die Figuren"
            verify(texts().some(item => item.text === firstHeading))
            for (let leaf = 1; leaf <= 4; leaf++) {
                compare(textOf("rules.count"), leaf + " / 4")
                look("Spielregeln " + leaf)
                if (leaf < 4) {
                    Display.calls = []
                    tap("rules.next")
                    compare(Input.holds[Input.holds.length - 1], 500)
                    settle()
                    compare(Display.calls.length, 1)
                }
            }
            compare(see("rules.next").enabled, false)
            tap("rules.prev")
            settle()
            compare(textOf("rules.count"), "3 / 4")
            tap("rules.back")
            settle()
            see("choice")
            compare(textOf("grade"), data.language === "en" ? "Medium" : "Mittel") // the choice stays
            compare(store.exists, false)
        }
        function test_rulesDuringTheGame() {
            resume("murmel", 0, "e2e4 e7e5")
            touch("g1")
            tap("rules")
            settle()
            see("rulesPage")
            compare(find("play"), null)
            compare(corner("rules.pause").x, 1260)
            tap("rules.pause")
            settle()
            compare(topmost().objectName, "pauseMenu")
            tap("pause.continue")
            settle()
            see("rulesPage")
            tap("rules.back")
            settle()
            compare(stage.game.selected, field("g1"))   // the selection stays
            compare(corner("menu").x, 1260)
            look("Partieseite")
            tap("rules")
            tap("rules.pause"); tap("pause.restart"); tap("action.ja")
            settle()
            compare(find("rulesPage"), null)
            compare(stage.game.view.count, 0)
        }
        function test_opponentMovesBehindTheRules() {
            resume("murmel", 0, "e2e4")
            tap("rules")
            reply()
            see("rulesPage")
            tap("rules.back")
            settle()
            see("play")
            compare(stage.game.view.count, 2)
            compare(textOf("status"), "Du bist am Zug")
        }
        // Every saying fits into the speech bubble: during the game and at the end, with and without a notice line.
        function test_everyLineFits_data() { return languages() }
        function test_everyLineFits(data) {
            Prefs.language = data.language
            const fits = where => {
                for (const one of Zoo.OPPONENTS) {
                    for (const mood in one.lines) for (const text of [].concat(one.lines[mood])) {
                        stage.game.speech = text
                        verify(!see("speech").truncated, where + ": " + text)
                        verify(see("speech").parent.height <= see("bubble").height - 8, where + ", zu hoch: " + text + " " + see("speech").parent.height)
                    }
                }
            }
            resume("murmel", 0, "e2e4 e7e5")
            fits("Partie")
            resume("murmel", 0, "e2e4 e7e5", "sicherung")
            fits("Partie mit Hinweis")
            resume("aquila", 1, mate)
            fits("Schluss")
            look("verloren")
            resume("aquila", 0, mate, "sicherung")
            fits("Schluss mit Hinweis")
            look("Schluss mit Hinweis")
        }
        // text and buttons: large enough and within the screen
        function test_sizes_data() { return languages() }
        function test_sizes(data) {
            Prefs.language = data.language
            openChoice()
            look("Wahl")
            resume("aquila", 1, "e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 f3g5 d7d5 e4d5 f6d5 g5f7 e8f7 d1f3")
            look("Partie mit langem Verlauf")
            compare(corner("menu").x, 1260)
            verify(see("rules").mapToItem(stage, 0, 0).y - (see("menu").mapToItem(stage, 0, 0).y + see("menu").height) >= 12)
            for (const name of ["undo", "hint", "resign"]) compare(see(name).height, 116, name)
        }
    }
}
