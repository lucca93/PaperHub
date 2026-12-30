import QtQuick
import QtTest
import PaperHub 1.4
import PaperHub.Host 1.0
import "../../modules/ch.paperhub.wattwache/rules/game.mjs" as Rules

Item {
    width:1620; height:2160
    ShellCase {
        name:"Wattwache"
        property string gid:"ch.paperhub.wattwache"
        property url base:Qt.resolvedUrl("../../modules/ch.paperhub.wattwache/")
        property var problems: []
        games:[{id:gid,title:"Wattwache",subtitle:"Logikspiel",description:"",version:"1.2.0",players:"1",
            landscape:false,ok:true,problem:"",entry:base+"Main.qml",preview:base+"art/watt.svg"}]
        function cleanup() { problems = [] }
        function pressLabel(label) {
            const item = texts(stage).find(t => plain(t.text) === I18n.tr(label) && t.visible)
            verify(!!item,label)
            mouseClick(item)
            settle()
        }
        function begin() {
            tap("card.new",card(gid)); settle()
            pressLabel("Neue Partie"); pressLabel("Partie beginnen")
        }
        // back to the library and open the game via "New game" on the card
        function reopenMenu() {
            tap("header.pause"); tap("pause.leave"); settle()
            tap("card.new",card(gid)); tap("action.neu"); settle()
        }
        // solved state: all safe squares have been explored
        function solved(level, name, seed) {
            let s = Rules.apply(Rules.fresh(level,name,seed),0,false)
            const hazards = Rules.shoals(s)
            for (let i = 0; i < hazards.length; i++) if (!hazards[i] && !s.cells[i]) s = Rules.apply(s,i,false)
            compare(s.outcome,"Sieg")
            return s
        }
        function test_playAndResume() {
            begin()
            tap("tile.0")
            verify(stage.game.match.moves === 1)
            if (stage.game.match.outcome) return
            tap("header.pause"); tap("pause.leave"); settle()
            tap("card.resume",card(gid)); settle()
            compare(stage.game.match.moves,1)
            pressLabel("Spielregeln"); verify(says("Lies das Kreuz"))
            tap("header.back")
            const hazards = Rules.shoals(stage.game.match)
            tap("tile." + hazards.indexOf(true)); settle()
            verify(says("Mine getroffen"))
            pressLabel("Nochmals spielen")
            compare(stage.game.match.moves,0)
        }
        function test_menuContinue() {
            tap("card.new",card(gid)); settle()
            verify(!find("menu.resume",stage.game))
            compare(see("menu.new",stage.game).kind,"primary")
            compare(see("menu.new",stage.game).height,150)
            pressLabel("Neue Partie"); pressLabel("Rinne"); tap("design.1"); pressLabel("Partie beginnen")
            tap("tile.0",stage.game)
            const played = JSON.stringify(stage.game.match)
            reopenMenu()
            const resume = see("menu.resume",stage.game), fresh = see("menu.new",stage.game)
            compare(resume.kind,"primary"); compare(resume.height,150); compare(resume.textSize,46)
            compare(fresh.kind,"secondary"); compare(fresh.height,116); compare(fresh.textSize,38)
            verify(resume.mapToItem(stage,0,0).y < fresh.mapToItem(stage,0,0).y)
            // A different choice in the setup does not change the open game.
            tap("menu.new"); pressLabel("Sandbank"); tap("design.2"); tap("header.back")
            tap("menu.resume"); settle()
            compare(JSON.stringify(stage.game.match),played)
            compare(stage.game.level,1); compare(stage.game.design,1); compare(stage.game.openMatch,null)
        }
        function test_restartFromPause() {
            tap("card.new",card(gid)); settle()
            pressLabel("Neue Partie"); pressLabel("Rinne"); tap("design.1"); pressLabel("Partie beginnen")
            tap("tile.0",stage.game)
            tap("header.pause"); tap("pause.restart"); tap("action.ja"); settle()
            compare(stage.game.match.moves,0); compare(stage.game.match.level,1)
            compare(stage.game.match.name,"Person 1"); compare(stage.game.design,1)
            see("tile.80",stage.game)
        }
        function test_finishedIsNotContinued() {
            const st = Modules.storage(gid), s = solved(0,"Ada",42)
            st.save(JSON.stringify(s),"Bucht",1)
            tap("card.new",card(gid)); tap("action.neu"); settle()
            verify(!find("menu.resume",stage.game))
            compare(see("menu.new",stage.game).kind,"primary")
        }
        function test_designs() {
            tap("card.new",card(gid)); settle()
            pressLabel("Neue Partie")
            for (const index of [1,0,2]) {
                tap("design." + index)
                compare(stage.game.design,index)
            }
            pressLabel("Partie beginnen")
            verify(see("tile.0").motif.toString().endsWith("kompass.svg"))
            tap("header.pause"); tap("pause.leave"); settle()
            boot(); tap("card.resume",card(gid)); settle()
            compare(stage.game.design,2)
        }
        function test_saveFailure() {
            begin()
            Modules.storage(gid).failSave = true
            tap("tile.0")
            verify(stage.game.saveFailed)
            compare(textOf("hint"),"Der Spielstand konnte nicht gesichert werden. Die Partie läuft weiter.")
            compare(see("hint",stage.game).border.width,4)
        }
        function test_scoreboard() {
            const s = Rules.fresh(2,"WWWWWWWWWWWWWW",47)
            Modules.storage(gid).save(JSON.stringify(s),"Sandbank",1)
            boot(); tap("card.resume",card(gid)); settle()
            tap("tile.0")
            const hazards = Rules.shoals(stage.game.match)
            for (let i = 0; i < hazards.length; i++)
                if (!hazards[i] && !stage.game.match.cells[i]) tap("tile." + i)
            verify(says("Watt erkundet"))
            const moves = stage.game.match.moves
            tap("header.library"); settle(); boot()
            tap("card.new",card(gid)); settle(); pressLabel("Statistik")
            pressLabel("Sandbank")
            verify(says("Partien: 1"))
            verify(says(s.name)); verify(says(moves + " Züge"))
        }
        function test_statisticsTabs() {
            tap("card.new",card(gid)); settle(); pressLabel("Statistik")
            const before = Display.calls.length
            pressLabel("Rinne")
            compare(Display.calls.length,before + 1)
            pressLabel("Rinne")
            compare(Display.calls.length,before + 1)
            // The level selection is at the very top below the header.
            const choice = texts().find(t => plain(t.text) === "Bucht")
            verify(choice.mapToItem(stage,0,0).y < 420)
        }
        function test_cleaningInLongGames() {
            begin()
            pressLabel("Boje setzen")
            const before = Display.calls.length
            for (let i = 1; i < stage.game.cleanEvery; i++) tap("tile.0")
            settle()
            compare(Display.calls.length,before)
            tap("tile.0"); settle()
            compare(stage.game.cleanEvery,12)
            compare(Display.calls.length,before + 1)
        }
        function test_singular() {
            begin()
            compare(textOf("board.buoys"),"0 Bojen")
            pressLabel("Boje setzen"); tap("tile.0")
            compare(textOf("board.buoys"),"1 Boje")
            const s = solved(0,"Ada",42)
            s.moves = 1
            Modules.storage(gid).save(JSON.stringify(s),"Bucht",1)
            boot(); tap("card.resume",card(gid)); settle()
            verify(says("Ada · Bucht · 1 Zug"))
            verify(!says("1 Züge"))
            tap("header.library"); settle()
            tap("card.new",card(gid)); settle(); pressLabel("Statistik")
            verify(says("1 Zug")); verify(!says("1 Züge"))
        }
        function test_newerStand() {
            const st = Modules.storage(gid)
            st.save(JSON.stringify(Rules.fresh(0,"Ada",42)),"Bucht",1)
            st.status = "neuer"
            boot(); tap("card.resume",card(gid)); settle()
            verify(says("Spielstand stammt von einer neueren Version"))
            tap("action.leave"); settle()
            verify(!stage.game); verify(st.exists)
        }
        function test_unreadableStand_data() {
            return [{tag:"defekt",status:"defekt",payload:""},{tag:"Inhalt",status:"",payload:"?"}]
        }
        function test_unreadableStand(data) {
            const st = Modules.storage(gid)
            st.save(data.payload || JSON.stringify(Rules.fresh(0,"Ada",42)),"Bucht",1)
            st.status = data.status
            const stored = st.payload
            boot(); tap("card.resume",card(gid)); settle()
            verify(says("Spielstand nicht lesbar"))
            compare(see("action.leave").kind,"primary"); compare(see("action.new").kind,"danger")
            tap("action.leave"); settle()
            verify(!stage.game); compare(st.payload,stored); verify(st.exists)
            st.status = data.status
            tap("card.new",card(gid)); tap("action.neu"); settle()
            verify(says("Spielstand nicht lesbar"))
            tap("action.new"); settle()
            verify(!st.exists); verify(!find("menu.resume",stage.game))
            see("menu.new",stage.game)
        }
        function test_backupNotice_data() {
            return [{tag:"Fortsetzen",resume:true},{tag:"Neue_Partie",resume:false}]
        }
        function test_backupNotice(data) {
            const st = Modules.storage(gid)
            st.save(JSON.stringify(Rules.fresh(0,"Ada",42)),"Bucht",1)
            st.status = "sicherung"
            boot()
            if (data.resume) tap("card.resume",card(gid))
            else { tap("card.new",card(gid)); tap("action.neu") }
            settle()
            compare(textOf("hint"),"Der letzte Stand war beschädigt. Der vorherige wurde geladen.")
            verify(says("Der vorherige wurde geladen"))
            if (!data.resume) { tap("menu.resume"); settle() }
            compare(stage.game.match.name,"Ada")
            see("tile.0",stage.game)
        }
        function test_menuColours() {
            tap("card.new",card(gid)); settle()
            const colors = stage.game.gameColors
            for (let i = 0; i < stage.game.designs.length; i++) {
                stage.game.design = i
                for (const name of ["ink","accent","second","danger"]) {
                    verify(Theme.contrast(colors[name],colors.paper) >= 4.5,name + " auf paper, Design " + i)
                    verify(Theme.contrast(colors[name],colors.face) >= 4.5,name + " auf face, Design " + i)
                }
                verify(Theme.contrast(Theme.textOn(colors.accent,colors),colors.accent) >= 4.5,"Haupttaste, Design " + i)
            }
        }

        // --- Layout, following the pattern of tst_landmarken.qml ---

        function paintedIn(text, target) {
            const across = text.effectiveHorizontalAlignment === Text.AlignRight ? 1 : text.effectiveHorizontalAlignment === Text.AlignHCenter ? 0.5 : 0
            const down = text.verticalAlignment === Text.AlignBottom ? 1 : text.verticalAlignment === Text.AlignVCenter ? 0.5 : 0
            return target.mapFromItem(text, across * (text.width - text.contentWidth), down * (text.height - text.contentHeight), text.contentWidth, text.contentHeight)
        }
        function look(where) {
            settle()
            const top = topmost(), shown = texts(top)
            const report = what => { if (!problems.some(known => known.endsWith(what))) problems.push(where + ": " + what) }
            for (const text of shown) {
                const quote = "«" + text.text + "» "
                if (text.contentWidth > text.width + 1) report(quote + "ist " + Math.round(text.contentWidth) + " breit, Platz ist für " + Math.round(text.width))
                else for (let area = text.parent; area; area = area === stage ? null : area.parent) {
                    if (area.width <= 0 || area.height <= 0) continue
                    const box = paintedIn(text, area)
                    const air = box.height / Math.max(1, text.lineCount) * (0.2 + Math.max(0, text.lineHeight - 1))
                    if (box.x < -1 || box.y < -air || box.x + box.width > area.width + 1 || box.y + box.height > area.height + air) {
                        report(quote + "ragt aus " + String(area).split(/_QML|\(/)[0] + " " + area.objectName)
                        break
                    }
                }
                if (text.truncated) report(quote + "ist gekürzt")
                if (text.fontInfo.pixelSize < 28) report(quote + "ist nur " + text.fontInfo.pixelSize + " hoch")
                if (/[ß!]/.test(text.text)) report(quote + "enthält ein verbotenes Zeichen")
            }
            const boxes = shown.map(text => { const b = paintedIn(text, stage); return [b.x + 1, b.y + b.height * 0.2, b.x + b.width - 1, b.y + b.height * 0.8] })
            for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
                const a = boxes[i], b = boxes[j]
                if (a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]) report("«" + shown[i].text + "» überlappt «" + shown[j].text + "»")
            }
            eachVisible(top, item => {
                if (item.containsPress === undefined || item.width >= stage.width && item.height >= stage.height) return
                const box = stage.mapFromItem(item, 0, 0, item.width, item.height)
                if (item.height < 96 || item.width < 96) report("Tippfläche " + item.parent.objectName + " misst " + Math.round(item.width) + "x" + Math.round(item.height))
                if (box.x < 0 || box.y < 0 || box.x + box.width > stage.width || box.y + box.height > stage.height) report("Tippfläche " + item.parent.objectName + " ragt über den Rand")
            })
        }
        function test_layout_data() { return [{tag:"de",language:"de"}, {tag:"en",language:"en"}] }
        function test_layout(data) {
            Prefs.language = data.language
            const broad = "WWWWWWWWWWWWWW", st = Modules.storage(gid)
            const ranks = [0,1,2].map(level => Array.from({length:10}, (_, i) => ({name:broad, moves:900000 + i})))
            st.storeSettings({schema:1, name:broad, level:0, rounds:[999999,999999,999999], wins:[999999,999999,999999], ranks:ranks, last:""})
            tap("card.new",card(gid)); settle()
            look("Hauptmenü")
            pressLabel("Spielregeln"); look("Spielregeln"); tap("header.back")
            pressLabel("Statistik")
            for (const level of Rules.levels) { pressLabel(level.name); look("Statistik " + level.name) }
            tap("header.back")
            pressLabel("Neue Partie"); pressLabel("Sandbank"); look("Einrichtung")
            pressLabel("Partie beginnen"); look("Partie")
            if (data.language === "en") {
                verify(says("The first square is safe"))
                pressLabel("Boje setzen"); tap("tile.1"); look("One buoy")
                compare(textOf("board.buoys"),"1 buoy")
                pressLabel("Erkunden")
            }
            pressLabel("Spielregeln"); look("Spielregeln aus der Partie"); tap("header.back")
            const s = solved(2,broad,47)
            s.moves = 999999
            st.save(JSON.stringify(s),"Sandbank",1)
            boot(); tap("card.resume",card(gid)); settle()
            look("Schlussseite Sieg")
            st.save(JSON.stringify(Rules.fresh(2,broad,47)),"Sandbank",1)
            st.status = "sicherung"
            boot(); tap("card.new",card(gid)); tap("action.neu"); settle()
            look("Hauptmenü mit Fortsetzen und Hinweis")
            tap("menu.resume"); look("Partie mit Hinweis")
            st.failSave = true
            tap("tile.0",stage.game); look("Speicherfehler")
            tap("tile." + Rules.shoals(stage.game.match).indexOf(true),stage.game); look("Schlussseite Niederlage")
            tap("header.library"); look("Verlassen bei Speicherfehler")
            tap("action.back")
            st.failSave = false
            st.status = "neuer"
            st.exists = true
            boot(); tap("card.resume",card(gid)); settle(); look("Neuerer Stand")
            tap("action.leave"); settle()
            st.status = "defekt"
            tap("card.resume",card(gid)); settle(); look("Unlesbarer Stand")
            compare(problems.join("\n"), "")
        }
    }
}
