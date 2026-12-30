import QtQuick
import QtQuick.Window
import PaperHub.Host 1.0
import "../../ui"

// Photographs the pages outside the running game in the real shell. Called through ansichten-seiten.ps1.
//   Arguments: folder with saves, target folder, selection (parts of names or empty)
Window {
    id: win
    width: 1620; height: 2160; visible: true
    property var args: { const all = Qt.application.arguments; return all.slice(all.indexOf("--") + 1) }
    readonly property string name: "ch.paperhub.landmarken"
    property var views: []
    property int at: -1

    ShellStage { id: stage; anchors.fill: parent; area: Qt.size(1620, 2160); Component.onCompleted: cleaner.pace = 0 }

    function read(file) {
        const request = new XMLHttpRequest()
        request.open("GET", args[0] + "/" + file + ".json", false)
        request.send()
        return request.responseText
    }
    function part(objectName, from) {
        const seek = item => {
            if (item.objectName === objectName && item.visible) return item
            for (const child of Array.from(item.children)) { const found = seek(child); if (found) return found }
            return null
        }
        return seek(from || stage.game)
    }
    // Starts with a save at the map table from 28 December 2026, afterwards then continues.
    function show(file, then) {
        return () => {
            if (stage.game) stage.leaveGame()
            const store = Modules.storage(win.name)
            store.payload = read(file); store.schema = 1; store.exists = true
            stage.launch(win.name, false)
            const game = stage.game
            if (!game) { Qt.exit(4); return }
            game.pace = 3600000
            game.clock = () => new Date(2026, 11, 28, 9, 30)
            game.show("tisch")
            if (then) then(game)
        }
    }
    function sheet(name, then) { return game => { game.openSheet(name); if (then) then(part(name)) } }
    function own(page) { page.seated = true }
    Component.onCompleted: {
        Modules.list = [{ id: name, title: "LANDMARKEN", subtitle: "", description: "", version: "1.0.0", players: "1–4", landscape: false, slots: true, ok: true, problem: "", entry: Qt.resolvedUrl("../../modules/ch.paperhub.landmarken/Main.qml"), preview: "" }]
        const all = [
            ["01-tisch-leer", show("leer")],
            ["02-tisch-eine", show("eine")],
            ["03-tisch-voll", show("voll")],
            ["04-tisch-ohne", show("ohne")],
            ["05-tisch-fertig", show("fertig")],
            ["06-tisch-datum", show("eine", game => { game.clock = () => new Date(1970, 0, 1); game.show("tisch"); game.saveFailed = true })],
            ["10-neu", show("leer", game => game.show("neu"))],
            ["11-neu-vier", show("leer", game => { game.show("neu"); const page = part("neu"); page.openSeat(2); page.openSeat(3); page.seat = -1; for (const one of ["events", "works", "gifts"]) page.change(one, true); page.change("scenario", "zufall") })],
            ["12-platz-mensch", show("leer", game => { game.show("neu"); part("neu").openSeat(0) })],
            ["13-platz-mensch-gaben", show("leer", game => { game.show("neu"); part("neu").change("gifts", true); part("neu").openSeat(0) })],
            ["14-platz-computer", show("leer", game => { game.show("neu"); part("neu").openSeat(1) })],
            ["15-platz-computer-gaben", show("leer", game => { game.show("neu"); part("neu").change("gifts", true); part("neu").openSeat(1) })],
            ["20-chronik-1", show("leer", game => game.show("chronik"))],
            ["21-chronik-2", show("ohne", game => game.show("chronik"))],
            ["22-chronik-3", show("fertig", game => game.show("chronik"))],
            ["23-kapitel-1", show("leer", game => game.showChapter("feld"))],
            ["24-kapitel-gaben", show("ohne", game => game.showChapter("pass"))],
            ["25-kapitel-offen", show("kapitel-offen", game => game.showChapter("wetter"))],
            ["26-kapitel-krone", show("fertig", game => game.showChapter("krone"))],
            ["27-kapitel-person", show("leer", game => { game.showChapter("feld"); own(part("kapitel")) })],
            ["30-tag", show("ohne", game => game.showDay(""))],
            ["31-tag-gespielt", show("ohne", game => game.showDay("2026-12-20"))],
            ["32-tag-offen", show("tag-offen", game => game.showDay(""))],
            ["33-tag-monat", show("ohne", game => { game.clock = () => new Date(2027, 0, 9); game.showDay(""); part("tag").turn(-1) })],
            ["34-tag-figur", show("ohne", game => { game.showDay("2026-12-26"); own(part("tag")) })],
            ["35-tag-datum", show("ohne", game => { game.clock = () => new Date(1970, 0, 1); game.showDay("") })],
            ["40-statistik", show("ohne", sheet("statistik"))],
            ["41-bestwerte", show("viele", sheet("statistik", page => { page.tab = 1 }))],
            ["42-ehrenzeichen", show("ohne", sheet("statistik", page => { page.tab = 2 }))],
            ["43-ehrenzeichen-alle", show("fertig", sheet("statistik", page => { page.tab = 2; win.pager(page).page = 1 }))],
            ["44-beendete", show("viele", sheet("abschluesse"))],
            ["45-rueckblick-vier", show("ohne", game => game.openRecord(game.shelf.finished.find(record => record.players.length === 4)))],
            ["46-rueckblick-duell", show("ohne", game => game.openRecord(game.shelf.finished.find(record => record.players.length === 2)))],
            ["47-rueckblick-kapitel", show("ohne", game => game.openRecord(game.shelf.finished.find(record => record.chapter)))]
        ]
        for (let i = 0; i < 8; i++) all.push(["5" + i + "-regeln-" + (i + 1), show("leer", sheet("regeln", page => { win.pager(page).page = i }))])
        for (const name of ["duell", "drei", "vier", "tag", "kapitel", "kapitel-letztes", "kapitel-ohne"]) all.push(["6-sieg-" + name, show("sieg-" + name, win.finish)])
        all.push(["6-sieg-kapitel-abrechnung", show("sieg-kapitel", game => { win.finish(game); part("sieg").accountOpen = true })])
        all.push(["6-sieg-karte", show("sieg-vier", game => { win.finish(game); part("sieg").mapOpen = true })])
        views = all.filter(view => !args[2] || args[2].split(",").some(wish => view[0].indexOf(wish) >= 0))
        next.start()
    }
    function pager(page) { return part("page.next", page).parent }
    // The save contains the game shortly before the end, one last move finishes it.
    function finish(game) {
        game.open(game.shelf.games[0].id)
        game.cancelJob()
        game.answer = []
        game.commit()
    }

    Timer { id: next; interval: 10; onTriggered: { win.at++; if (win.at >= win.views.length) Qt.exit(0); else { win.views[win.at][1](); grab.start() } } }
    Timer {
        id: grab
        interval: 120
        onTriggered: stage.grabToImage(result => { if (!result.saveToFile(win.args[1] + "/" + win.views[win.at][0] + ".png")) Qt.exit(3); next.start() })
    }
}
