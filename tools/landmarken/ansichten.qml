import QtQuick
import QtQuick.Window
import PaperHub.Host 1.0
import "../../ui"
import "../../modules/ch.paperhub.landmarken/rules/ai.mjs" as Ai

// Photographs the LANDMARKS game and its sheets in the real shell. Called through ansichten.ps1.
//   Arguments: folder with saves, target folder, selection (part of the name or empty)
Window {
    id: win
    width: 1620; height: 2160; visible: true
    property var args: { const all = Qt.application.arguments; return all.slice(all.indexOf("--") + 1) }
    readonly property string name: "ch.paperhub.landmarken"
    readonly property url home: Qt.resolvedUrl("../../modules/ch.paperhub.landmarken/")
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
    function show(file, resume, then) {
        return () => {
            if (stage.game) stage.leaveGame()
            const store = Modules.storage(win.name)
            store.payload = read(file); store.schema = 1; store.exists = true
            stage.launch(win.name, resume)
            stage.game.pace = 3600000          // Computer opponents think arbitrarily long in the images
            stage.game.recap = false            // the saves age, the recap has its own image
            if (then) then(stage.game, part("partie"))
        }
    }
    function sheet(name, seat, then) { return game => { game.openSheet(name, seat); if (then) then(part(name)) } }
    // Picks a tile from the display and the draft with the most points
    function draft(page, slot, points) {
        page.choose(slot)
        if (!points) return
        let best = null, most = -1
        for (const spot of page.spots[slot]) for (const rot of spot.rots) {
            page.aim(spot, rot)
            if (page.preview.gains.points > most) { most = page.preview.gains.points; best = [spot, rot] }
        }
        page.aim(best[0], best[1])
        part("map").reveal([best[0]])
    }

    // Advice as from the compute thread, just without waiting
    function counsel(game) {
        const thinker = Ai.createThinker()
        thinker.begin({ state: game.match, seed: 1, advice: true })
        let answer = null
        do answer = thinker.step(50); while (!answer.done)
        game.counsel(answer.advice)
    }

    Component.onCompleted: {
        Modules.list = [{ id: name, title: "LANDMARKEN", subtitle: "", description: "", version: "1.0.0", players: "1–4", landscape: false, slots: true, ok: true, problem: "", entry: home + "Main.qml", preview: "" }]
        const all = [
            ["10-anfang", show("anfang", true)],
            ["11-anfang-wahl", show("anfang", true, (game, page) => draft(page, 0))],
            ["12-anfang-entwurf", show("anfang", true, (game, page) => draft(page, 1, true))],
            ["13-mitte", show("mitte", true)],
            ["14-mitte-wahl", show("mitte", true, (game, page) => draft(page, 2))],
            ["15-mitte-entwurf", show("mitte", true, (game, page) => draft(page, 0, true))],
            ["16-mitte-bauen", show("mitte-bau", true)],
            ["17-mitte-gebaeude", show("mitte-bau", true, (game, page) => page.chooseBuilding((page.options.find(one => one.affordable) || page.options[0]).building))],
            ["18-mitte-bank", show("mitte-bau", true, (game, page) => { page.bank = true })],
            ["19-mitte-auskunft", show("mitte", true, (game, page) => { const tile = page.match.tiles.find(one => one.building) || page.match.tiles[3]; page.touched(tile.x, tile.y) })],
            ["20-ereignis", show("mitte", true, (game, page) => { page.eventsOpen = true })],
            ["21-drei", show("drei", true)],
            ["22-vier", show("vier", true)],
            ["23-vier-bauen", show("vier-bau", true)],
            ["24-spaet", show("spaet", true)],
            ["25-spaet-entwurf", show("spaet", true, (game, page) => draft(page, 0, true))],
            ["26-spaet-bauen", show("spaet-bau", true)],
            ["27-spaet-ganz", show("spaet", true, () => part("map").whole())],
            ["28-spaet-nah", show("spaet", true, () => { part("map").zoom(1); part("map").zoom(1) })],
            ["28-spaet-lange-namen", show("lang-namen", true, (game, page) => draft(page, 0, true))],
            ["28-spaet-lange-namen-bau", show("lang-namen-bau", true)],
            ["29-gegner-rechnet", show("vier", true, (game, page) => { draft(page, 0, true); game.act(page.lay()); game.act({ type: "ende" }) })],
            ["30-gegner-fertig", show("vier", true, (game, page) => { game.setPref("wait", true); draft(page, 0, true); game.act(page.lay()); game.act({ type: "ende" }); game.answer = []; game.commit() })],
            ["31-besitz", show("vier", true, (game, page) => page.openOverview(true))],
            ["32-besitz-spaet", show("spaet", true, (game, page) => page.openOverview(true))],
            ["33-besitz-nah", show("mitte", true, (game, page) => { part("map").zoom(1); page.openOverview(true) })],
            ["34-rat", show("mitte", true, game => win.counsel(game))],
            ["35-rat-bauen", show("spaet-bau", true, game => win.counsel(game))],
            ["36-was-bisher", show("vier", true, (game, page) => { page.recap = true })],
            ["37-tauschen-und-bauen", show("tausch", true, (game, page) => page.chooseBuilding((page.options.find(one => !one.affordable && one.trade) || page.options[0]).building))],
            ["38-viele-bauten", show("viele", true)],
            ["39-meisterwerk", show("viele", true, (game, page) => page.chooseBuilding((page.options.find(one => one.work) || page.options[0]).building))],
            ["40-menue", show("vier", true, sheet("menue"))],
            ["41-punkte", show("spaet", true, sheet("punkte"))],
            ["42-auftraege", show("spaet", true, sheet("auftraege", 0))],
            ["43-verlauf", show("spaet", true, sheet("verlauf"))],
            ["44-optionen", show("vier", true, sheet("optionen"))],
            ["45-gebaeude", show("vier", true, sheet("bauten"))],
            ["45-meisterwerke", show("spaet", true, sheet("bauten", -1, page => { page.great = true }))],
            ["41-punkte-lang", show("lang-namen", true, sheet("punkte"))],
            ["42-auftraege-lang", show("lang-namen", true, sheet("auftraege", 0))],
            ["45-meisterwerke-lang", show("lang-namen", true, sheet("bauten", -1, page => { page.great = true }))],
            ["42-ziele", show("kapitel", true, sheet("auftraege"))]
        ]
        views = all.filter(view => !args[2] || args[2].split(",").some(wish => view[0].indexOf(wish) >= 0)).sort((a, b) => a[0] < b[0] ? -1 : 1)
        next.start()
    }

    function advance() {
        if (++at >= views.length) { Qt.exit(0); return }
        try { views[at][1]() } catch (error) { console.error(views[at][0] + ": " + error); Qt.exit(4); return }
        grab.start()
    }

    Timer { id: next; interval: 10; onTriggered: win.advance() }
    Timer {
        id: grab
        interval: 120
        onTriggered: stage.grabToImage(result => { if (!result.saveToFile(win.args[1] + "/" + win.views[win.at][0] + ".png")) Qt.exit(3); next.start() })
    }
}
