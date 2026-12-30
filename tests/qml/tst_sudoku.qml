
import QtQuick
import QtTest
import PaperHub 1.4
import PaperHub.Host 1.0
import "../../modules/ch.paperhub.sudoku/rules/game.mjs" as Rules

Item {
    width: 1620
    height: 2160

    ShellCase {
        name: "Sudoku"
        readonly property string gid: "ch.paperhub.sudoku"
        readonly property url base: Qt.resolvedUrl("../../modules/ch.paperhub.sudoku/")
        games: [{
            id: gid, title: "Sudoku", subtitle: "Number puzzle", description: "", version: "1.0.0",
            players: "1", landscape: false, ok: true, problem: "",
            entry: base + "Main.qml", preview: base + "art/preview.svg"
        }]

        function openMenu() {
            tap("card.new", card(gid))
            if (part("dialog").visible) tap("action.neu")
            page("menu")
        }

        function setup() {
            openMenu()
            tap("menu.new")
            page("setup")
        }

        function begin(level) {
            setup()
            if (level) tap("level." + level)
            tap("setup.begin")
            page("board")
        }

        function saved() { return Modules.storage(gid) }
        function cell() { return stage.game.clues.indexOf(0) }

        function point(index, x, y) {
            const size = see("grid").cellSize
            return Qt.point(Rules.col(index) * size + x, Rules.row(index) * size + y)
        }

        function select(index) {
            settle()
            const at = point(index, 77, 77)
            mouseClick(see("grid.ink"), at.x, at.y)
        }

        function stroke(index, points) {
            settle()
            const area = see("grid.ink")
            const first = point(index, points[0][0], points[0][1])
            mousePress(area, first.x, first.y)
            for (let i = 1; i < points.length; ++i) {
                const at = point(index, points[i][0], points[i][1])
                mouseMove(area, at.x, at.y)
            }
            const last = points[points.length - 1]
            const end = point(index, last[0], last[1])
            mouseRelease(area, end.x, end.y)
        }

        function test_tapComplete() {
            begin(0)
            // Easy is deliberately solvable with unambiguous single candidates alone.
            let placed = 0
            while (stage.game.page === "board") {
                const cells = stage.game.match.cells
                let changed = false
                for (let i = 0; i < Rules.CELL_COUNT; i++) {
                    if (cells[i]) continue
                    const options = []
                    for (let n = 1; n <= Rules.SIZE; n++) {
                        if (!cells.some((digit, j) => digit === n &&
                                (Rules.row(i) === Rules.row(j) || Rules.col(i) === Rules.col(j) || Rules.box(i) === Rules.box(j))))
                            options.push(n)
                    }
                    if (options.length !== 1) continue
                    select(i)
                    tap("digit." + options[0])
                    changed = true
                    placed++
                    break
                }
                verify(changed, "kein eindeutiges Feld übrig")
                verify(placed <= Rules.CELL_COUNT)
            }
            page("result")
            compare(saved().exists, false)
            compare(saved().values.wins[0], 1)
            compare(saved().values.best[0], placed)
            tap("result.again")
            page("board")
            compare(stage.game.match.moves, 0)
            compare(saved().values.wins[0], 1)
        }

        function test_tapsSaveUndoAndResume() {
            begin(1)
            const index = cell()
            select(index)
            tap("digit.8")
            compare(Rules.parse(saved().payload).cells[index], 8)
            tap("board.erase")
            compare(Rules.parse(saved().payload).cells[index], 0)
            tap("board.undo")
            compare(Rules.parse(saved().payload).cells[index], 8)
            const state = saved().payload
            tap("board.rules")
            page("rules")
            tap("header.pause")
            see("pauseMenu", stage)
            tap("pause.continue")
            page("rules")
            tap("header.back")
            page("board")
            tap("header.pause")
            tap("pause.leave")
            tap("card.resume", card(gid))
            page("board")
            compare(JSON.stringify(stage.game.match), state)
            compare(stage.game.match.level, 1)
            boot()
            tap("card.resume", card(gid))
            page("board")
            compare(JSON.stringify(stage.game.match), state)
        }

        function test_restartSamePuzzleAndRememberLevel() {
            begin(2)
            const seed = stage.game.match.seed
            const initial = stage.game.clues.join("")
            select(cell())
            tap("digit.4")
            tap("header.pause")
            tap("pause.restart")
            tap("action.ja")
            page("board")
            compare(stage.game.match.seed, seed)
            compare(stage.game.match.moves, 0)
            compare(stage.game.match.cells.join(""), initial)
            tap("header.pause")
            tap("pause.leave")
            openMenu()
            see("menu.resume")
            tap("menu.new")
            page("setup")
            verify(see("level.2").chosen)
        }

        function test_recognitionAndUnknown() {
            begin(0)
            Input.device = "Marker"
            const index = cell()
            const second = stage.game.clues.indexOf(0, index + 1)
            stroke(index, [[46, 49], [72, 29], [73, 59], [72, 95], [71, 126]])
            tryCompare(stage.game, "selected", index)
            compare(Rules.parse(saved().payload).cells[index], 1)

            // The two strokes belong to the same 4.
            stroke(second, [[87, 24], [68, 50], [47, 85], [112, 86]])
            stroke(second, [[94, 46], [93, 87], [92, 125]])
            tryCompare(stage.game, "selected", second)
            compare(Rules.parse(saved().payload).cells[second], 4)

            const moves = stage.game.match.moves
            stroke(second, [[32, 40], [105, 40], [104, 108], [34, 107], [32, 40]])
            tryCompare(stage.game, "feedback", "unread")
            compare(stage.game.match.moves, moves)
            compare(stage.game.match.cells[second], 4)
        }

        function test_pendingInkIsDiscardedWhenPaused() {
            begin(0)
            const index = cell()
            stroke(index, [[70, 25], [71, 70], [70, 120]])
            tap("header.pause")
            wait(700)
            compare(stage.game.match.moves, 0)
            tap("pause.continue")
            page("board")
            compare(stage.game.match.cells[index], 0)
        }

        function test_fastSecondTapIsBlocked() {
            begin(0)
            const index = cell()
            select(index)
            tap("digit.2")
            tap("digit.7")
            Input.locking = true
            settle()
            const undo = see("board.undo")
            mouseClick(undo)
            verify(Input.held())
            mouseClick(undo)
            compare(stage.game.match.cells[index], 2)
            compare(stage.game.match.moves, 3)
        }

        function test_saveFailureRecovery() {
            begin(0)
            const index = cell()
            saved().failSave = true
            select(index)
            tap("digit.6")
            verify(stage.game.saveFailed)
            verify(says("Der Spielstand konnte nicht gesichert werden."))
            compare(Rules.parse(saved().payload).cells[index], 0)
            saved().failSave = false
            tap("header.pause")
            verify(!stage.game.saveFailed)
            compare(Rules.parse(saved().payload).cells[index], 6)
            tap("pause.continue")
            page("board")
        }

        function test_newerStatisticsArePreserved() {
            const newer = {schema: 2, level: 2, unknown: [3]}
            saved().storeSettings(newer)
            begin(1)
            verify(says("Die Statistik stammt von einer neueren Version"))
            compare(JSON.stringify(saved().values), JSON.stringify(newer))
        }

        function test_backupOnBothPaths() {
            for (const resume of [false, true]) {
                const state = Rules.fresh(1, 42, "sicherung")
                saved().save(JSON.stringify(state), "0 / 50", 1)
                saved().status = "sicherung"
                stage.launch(gid, resume)
                page(resume ? "board" : "menu")
                verify(says("Der letzte Stand war beschädigt."))
                stage.leaveGame()
                settle()
            }
        }

        function test_invalid_data() {
            return [
                {tag: "newerEnvelope", status: "neuer", schema: 1, payload: "{}"},
                {tag: "newerGame", status: "ok", schema: 2, payload: "{}"},
                {tag: "brokenEnvelope", status: "defekt", schema: 1, payload: "{}"},
                {tag: "brokenPayload", status: "ok", schema: 1, payload: "[]"}
            ]
        }

        function test_invalid(data) {
            saved().save(data.payload, "0 / 50", data.schema)
            saved().status = data.status
            stage.launch(gid, true)
            settle()
            verify(says(data.tag.startsWith("newer") ? "Spielstand stammt von einer neueren Version" : "Spielstand nicht lesbar"))
            tap("action.leave")
            compare(saved().payload, data.payload)
            stage.launch(gid, false)
            tap("action.new")
            page("setup")
            compare(saved().payload, data.payload)
            tap("setup.begin")
            page("board")
            verify(Rules.parse(saved().payload) !== null)
        }

        function test_languageAndLayout_data() {
            return [{tag: "de", language: "de"}, {tag: "en", language: "en"}]
        }

        function inspectPage(where) {
            settle()
            const problems = []
            eachVisible(stage.game, item => {
                if (!item.text || item.contentWidth === undefined || item.width <= 0 || item.height <= 0) return
                const top = item.mapToItem(stage.game, 0, 0)
                if (top.x < -1 || top.y < -1 || top.x + item.contentWidth > 1621 || top.y + item.contentHeight > 2161)
                    problems.push(where + ": " + item.text)
                if (item.truncated) problems.push(where + " gekürzt: " + item.text)
            })
            compare(problems.join("\n"), "")
        }

        function test_languageAndLayout(data) {
            Prefs.language = data.language
            openMenu()
            inspectPage("menu")
            tap("menu.stats")
            page("stats")
            inspectPage("stats")
            tap("header.back")
            tap("menu.rules")
            page("rules")
            inspectPage("rules")
            tap("header.back")
            tap("menu.new")
            tap("level.2")
            inspectPage("setup")
            tap("setup.begin")
            page("board")
            verify(says(data.language === "en" ? "Write a digit" : "Schreib ins Feld"))
            inspectPage("board")
            const colors = stage.game.gameColors
            for (const ink of [colors.ink, colors.second, colors.danger])
                for (const background of [colors.paper, colors.face])
                    verify(Theme.contrast(ink, background) >= 4.5)
        }
    }
}
