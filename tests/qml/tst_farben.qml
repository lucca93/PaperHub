import QtQuick
import QtTest
import PaperHub 1.3
import PaperHub.Host 1.0

// Colours per game: buttons and header take over GameColors, without it everything stays as on the platform.
Item {
    id: root
    width: 1620; height: 2160

    Component {
        id: sheet
        Rectangle {
            id: page
            property var gameColors: null
            property alias button: button
            property alias header: header
            width: 1620; height: 1200
            color: gameColors ? gameColors.paper : Theme.paper
            PageHeader { id: header; title: "Titel"; canGoBack: true; corner: "library" }
            Column { x: 60; y: 400; Item { width: 800; height: 200; ActionButton { id: button; text: "Taste" } } }
        }
    }
    GameColors { id: plain }
    GameColors { id: map; ink: "#33241B"; paper: "#FCF5E0"; accent: "#7A3B12"; second: "#5B4A1E"; face: "#FFFFFF"; danger: "#A3281E"; faint: "#8C7B62" }
    GameColors { id: gold; accent: "#FFC21A" }
    GameColors { id: desk; ink: "#FFFFFF"; paper: "#0B2436"; accent: "#FFC21A"; second: "#FFFFFF"; danger: "#FF9A8F" }

    TestCase {
        name: "Farben"
        when: windowShown
        readonly property var kinds: ["primary", "secondary", "danger", "quiet"]
        readonly property string none: "#00000000"

        function init() { failOnWarning(/.?/); Input.holds = [] }
        function open(colors) {
            const page = createTemporaryObject(sheet, root, { gameColors: colors })
            verify(page)
            waitForRendering(page)
            return page
        }
        function hex(color) { return color.a === 0 ? none : String(color).toUpperCase() }
        function label(item) {
            for (const child of item.children) for (const one of child.children) if (one.text !== undefined && one.role !== undefined) return one
            return null
        }
        // area, frame, frame width, text
        function look(button) { return [hex(button.color), hex(button.border.color), button.border.width, hex(label(button).color)].join(" ") }
        function looks(button) {
            const all = {}
            for (const kind of kinds) {
                button.kind = kind
                button.enabled = true
                all[kind] = look(button)
                mousePress(button)
                all[kind + " gedrückt"] = look(button)
                mouseRelease(button)
                button.enabled = false
                all[kind + " gesperrt"] = look(button)
            }
            return all
        }

        // Exactly the look of interface 1.0. These values must never change.
        function test_platformLook_data() { return [{ tag: "ohne Angabe", colors: null }, { tag: "leere GameColors", colors: plain }] }
        function test_platformLook(data) {
            const ink = "#0B2436", petrol = "#00696B", red = "#C8201A", white = "#FFFFFF", line = "#7F9299", off = [none, line, 2, line].join(" ")
            const page = open(data.colors), all = looks(page.button)
            const wanted = {
                "primary": [ink, ink, 4, white], "primary gedrückt": [none, ink, 4, ink],
                "secondary": [none, petrol, 4, petrol], "secondary gedrückt": [petrol, petrol, 4, white],
                "danger": [none, red, 4, red], "danger gedrückt": [red, red, 4, white],
                "quiet": [none, ink, 2, ink], "quiet gedrückt": [ink, ink, 4, white]
            }
            for (const key in wanted) compare(all[key], wanted[key].join(" "), key)
            for (const kind of kinds) compare(all[kind + " gesperrt"], off, kind)
            const parts = Array.from(page.header.children)
            compare(hex(parts.find(item => item.objectName === "header.title").color), ink)
            compare(hex(parts.find(item => item.objectName === "header.rule").color), ink)
            compare(look(parts.find(item => item.objectName === "header.back")), wanted.secondary.join(" "))
        }
        function test_ownLook() {
            const page = open(map), all = looks(page.button)
            compare(all["primary"], "#7A3B12 #33241B 4 #FFFFFF")
            compare(all["primary gedrückt"], none + " #33241B 4 #33241B")
            compare(all["secondary"], "#FFFFFF #5B4A1E 4 #5B4A1E")
            compare(all["secondary gedrückt"], "#5B4A1E #5B4A1E 4 #FFFFFF")
            compare(all["danger"], "#FFFFFF #A3281E 4 #A3281E")
            compare(all["quiet"], "#FFFFFF #33241B 2 #33241B")
            compare(all["quiet gesperrt"], none + " #8C7B62 2 #8C7B62")
            const parts = Array.from(page.header.children), of = name => parts.find(item => item.objectName === "header." + name)
            compare([hex(of("title").color), hex(of("rule").color)], ["#33241B", "#33241B"])
            for (const name of ["back", "library"]) compare(look(of(name)), all["secondary"], name)
        }
        // Text stays readable in every state, also on gold and on a dark console.
        function test_readable_data() {
            return [{ tag: "Plattform", colors: plain }, { tag: "Karte", colors: map }, { tag: "Gold", colors: gold }, { tag: "Konsole", colors: desk }]
        }
        function test_readable(data) {
            const page = open(data.colors), button = page.button
            const check = what => {
                const ground = button.color.a === 0 ? page.color : button.color
                const ratio = Theme.contrast(label(button).color, ground)
                verify(ratio >= 4.5, what + ": " + ratio.toFixed(2))
            }
            for (const kind of kinds) {
                button.kind = kind
                check(kind)
                mousePress(button)
                check(kind + " gedrückt")
                mouseRelease(button)
            }
        }
        function test_contrast() {
            compare(Theme.contrast(Theme.white, Theme.white), 1)
            fuzzyCompare(Theme.contrast(Qt.color("black"), Theme.white), 21, 0.001)
            compare(Theme.contrast(Theme.ink, Theme.paper), Theme.contrast(Theme.paper, Theme.ink))
            compare(hex(Theme.textOn(Theme.gold, plain)), "#0B2436")    // dark ink
            compare(hex(Theme.textOn(Theme.gold, desk)), "#0B2436")     // dark background
            compare(hex(Theme.textOn(Theme.ink, map)), "#FFFFFF")
        }
        function test_sizesStay() {
            const one = open(null), two = open(map)
            for (const page of [one, two]) page.button.text = "Eine längere Beschriftung"
            compare([two.button.width, two.button.height, two.button.radius], [one.button.width, one.button.height, one.button.radius])
            compare([two.header.y, two.header.width, two.header.height], [one.header.y, one.header.width, one.header.height])
        }
        function test_changesAtOnce() {
            const page = open(null)
            page.gameColors = map
            compare(hex(page.button.color), "#7A3B12")
            page.gameColors = null
            compare(hex(page.button.color), "#0B2436")
            page.button.colors = gold       // a single button
            compare(look(page.button), "#FFC21A #0B2436 4 #0B2436")
        }
    }

    // In the shell: the game wears its colours, pause, confirmation questions, keyboard and library those of the platform.
    ShellCase {
        name: "FarbenShell"
        games: [Modules.module(nordlot), {
            id: "test.farben", title: "FARBEN", subtitle: "Testmodul", description: "", version: "1.0.0", players: "1", landscape: false,
            ok: true, problem: "", entry: Qt.resolvedUrl("data/test.farben/Main.qml"), preview: example + "preview.svg"
        }]
        function hex(item) { return String(item.color).toUpperCase() }

        function test_onlyTheGame() {
            tap("card.new", card("test.farben"))
            settle()
            compare(hex(see("light", stage.game)), "#7A3B12")
            compare(hex(see("header.title", stage.game)), "#33241B")
            compare(String(see("header.pause", stage.game).border.color).toUpperCase(), "#5B4A1E")
            compare(hex(see("dark", stage.game)), "#FFC21A")        // the console overrides the game

            stage.dialog.open({ title: "Frage", text: "", actions: [{ id: "a", label: "Behalten" }, { id: "b", label: "Löschen", kind: "danger" }] })
            settle()
            compare(hex(see("action.a")), "#0B2436")
            compare(String(see("action.b").border.color).toUpperCase(), "#C8201A")
            stage.dialog.close()
            stage.keyboard.open({ title: "Name", value: "" }, () => {})
            settle()
            compare(hex(see("keyboard.accept")), "#0B2436")
            stage.keyboard.close()
            settle()
            press(see("header.pause", stage.game))
            settle()
            compare(hex(see("pause.continue")), "#0B2436")
            tap("pause.leave")
            settle()
            compare(hex(see("card.resume", card("test.farben"))), "#0B2436")
        }
    }
}
