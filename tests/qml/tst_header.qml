import QtQuick
import QtTest
import PaperHub 1.2
import PaperHub.Host 1.0

// Shared header of the game pages: places, words, signals and long titles in both formats.
Item {
    id: root
    width: 2160; height: 2160

    Component {
        id: sheet
        Rectangle {
            property alias header: header
            color: Theme.paper
            PageHeader { id: header }
        }
    }
    SignalSpy { id: backs; signalName: "backRequested" }
    SignalSpy { id: pauses; signalName: "pauseRequested" }
    SignalSpy { id: exits; signalName: "exitRequested" }

    TestCase {
        name: "Kopf"
        when: windowShown
        readonly property var formats: [{ tag: "hoch", wide: 1620, high: 2160 }, { tag: "quer", wide: 2160, high: 1620 }]
        property var header: null

        function init() {
            failOnWarning(/.?/)
            Input.holds = []
        }
        function open(format, values) {
            const page = createTemporaryObject(sheet, root, { width: format.wide, height: format.high })
            verify(page, "Kopf lädt nicht")
            header = page.header
            for (const name in values) header[name] = values[name]
            for (const spy of [backs, pauses, exits]) { spy.target = header; spy.clear() }
            waitForRendering(page)
            return page
        }
        function part(name) { return Array.from(header.children).find(item => item.objectName === "header." + name && item.visible) || null }
        function box(name, page) {
            const item = part(name)
            verify(item, "nicht sichtbar: " + name)
            return page.mapFromItem(item, 0, 0, item.width, item.height)
        }
        function counts() { return [backs.count, pauses.count, exits.count] }

        function test_corners_data() { return formats }
        function test_corners(data) {
            const page = open(data, { title: "Spielregeln", canGoBack: true, corner: "pause" })
            const back = box("back", page), title = box("title", page), pause = box("pause", page), rule = box("rule", page)
            compare(back.x, Theme.margin)
            compare(pause.x + pause.width, data.wide - Theme.margin)
            compare(back.y, pause.y)
            verify(back.y >= 40 && back.y <= 60)
            for (const one of [back, pause]) verify(one.width >= 300 && one.height === Theme.touch)
            verify(title.x >= back.x + back.width + Theme.gap)
            verify(title.x + title.width <= pause.x - Theme.gap)
            verify(rule.y >= back.y + back.height)
            compare([rule.x, rule.width], [Theme.margin, data.wide - 2 * Theme.margin])
            compare(header.y + header.height, rule.y + rule.height)     // the content begins below it
            // "Back to library" ends at the same margin
            header.corner = "library"
            const library = box("library", page)
            compare([library.x + library.width, library.y], [pause.x + pause.width, pause.y])
        }
        function test_words() {
            open(formats[0], { canGoBack: true, corner: "pause" })
            compare(part("back").text, "Zurück")
            compare(part("pause").text, "Pause")
            header.corner = "library"
            compare(part("library").text, "Zur Spielebibliothek")
            compare(part("pause"), null)
        }
        function test_onlyWhatIsAskedFor_data() {
            return [{ tag: "leer", corner: "" }, { tag: "unbekannt", corner: "remarkable" }]
        }
        function test_onlyWhatIsAskedFor(data) {
            const page = open(formats[0], { title: "NORDLOT", corner: data.corner, ruled: false })
            compare(["back", "pause", "library", "rule"].filter(name => part(name)), [])
            compare(Array.from(header.children).filter(item => item.visible).length, 1)     // only the title
            compare(box("title", page).x, Theme.margin)     // without "Back" it is at the margin
            compare(header.height, Theme.touch)
        }
        function test_signals() {
            open(formats[0], { canGoBack: true, corner: "pause" })
            mouseClick(part("back"))
            compare(counts(), [1, 0, 0])
            mouseClick(part("pause"))
            compare(counts(), [1, 1, 0])
            header.corner = "library"
            mouseClick(part("library"))
            compare(counts(), [1, 1, 1])
        }
        // The block only begins after the page change, otherwise the computing time shortens it
        function test_backHoldsAfterwards() {
            open(formats[0], { canGoBack: true })
            let before = -1
            const watch = () => { before = Input.holds.length }
            header.backRequested.connect(watch)
            mouseClick(part("back"))
            compare(before, 0)
            compare(Input.holds, [500])
        }
        function test_titles_data() {
            const list = []
            for (const format of formats) for (const title of ["NORDLOT", "Grosse Mühle für Winter.", "WWWWWWWWWWWWWWWWWWWWWWWW"])
                list.push({ tag: format.tag + ", " + title, wide: format.wide, high: format.high, title: title })
            return list
        }
        function test_titles(data) {
            open(data, { title: data.title, canGoBack: true, corner: "library" })
            const label = part("title")
            verify(label.contentWidth <= label.width + 1, label.contentWidth + " in " + label.width)
            verify(label.font.pixelSize >= 46)
            if (data.title === "NORDLOT") compare(label.font.pixelSize, 68)
            if (data.title[0] !== "W") verify(!label.truncated, "gekürzt")
            // If a button drops out, the title uses the space
            const width = label.width
            header.corner = ""
            verify(label.width > width)
        }
    }
}
