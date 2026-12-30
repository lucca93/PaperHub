import QtQuick
import QtTest
import PaperHub 1.0
import PaperHub.Host 1.0
import "../../modules/ch.paperhub.wendestein/rules/game.mjs" as G
import "../../modules/ch.paperhub.wendestein/parts/palette.mjs" as P
import "../../modules/ch.paperhub.wendestein/parts/texts.mjs" as T

Item {
    width:1620; height:2160
    ShellCase {
        id:suite
        name:"Wendestein"
        readonly property string key:"ch.paperhub.wendestein"
        readonly property url home:Qt.resolvedUrl("../../modules/ch.paperhub.wendestein/")
        readonly property var store:Modules.storage(key)
        readonly property var game:stage ? stage.game : null
        games:[Modules.module(nordlot),{id:key,title:"Wendestein",subtitle:"Strategisches Duell · Reversi",description:"Schliesst gegnerische Steine ein und dreht sie um. Spielt zu zweit auf vier Brettgrössen, einzeln oder im Turnier.",
            version:"1.2.0",players:"2",landscape:false,slots:false,ok:true,problem:"",entry:home+"Main.qml",preview:home+"art/preview.svg"}]
        function launch() { tap("card.new",card(key)); settle() }
        function resume() { boot(); tap("card.resume",card(key)); settle() }
        function begin() { launch(); tap("new"); tap("begin"); settle() }
        function firstMove() { return Number(Object.keys(game.match.targets)[0]) }
        function move() {
            tapCell("board",firstMove())
            if (game.draft>=0) tap("confirm")
            settle()
        }
        function test_play() {
            begin()
            compare(game.match.turn,0)
            tapCell("board",27)
            verify(says("bereits"))
            move()
            compare(game.match.count,[4,1])
            tap("guide"); tap("pause"); tap("pause.continue"); tap("back")
            tap("undo"); tap("action.yes"); tap("action.keep")
            compare(game.match.moves.length,1)
            tap("undo"); tap("action.yes"); tap("action.yes")
            compare(game.match.moves.length,0)
            move()
            tap("pause"); tap("pause.leave")
            resume()
            compare(game.match.count,[4,1])
            tap("pause"); tap("pause.restart"); tap("action.ja")
            compare(game.match.moves.length,0)
        }
        property var problems:[]
        function paintedIn(text, target) {
            const across = text.effectiveHorizontalAlignment === Text.AlignRight ? 1 : text.effectiveHorizontalAlignment === Text.AlignHCenter ? 0.5 : 0
            const down = text.verticalAlignment === Text.AlignBottom ? 1 : text.verticalAlignment === Text.AlignVCenter ? 0.5 : 0
            return target.mapFromItem(text, across * (text.width - text.contentWidth), down * (text.height - text.contentHeight), text.contentWidth, text.contentHeight)
        }
        function look(where, from) {
            settle()
            const top = from || topmost(), shown = texts(top)
            const report = what => { if (!problems.some(known => known.endsWith(what))) problems.push(where + ": " + what) }
            for (const text of shown) {
                const quote = "«" + text.text + "» "
                if (text.contentWidth > text.width + 1) report(quote + "ist " + Math.round(text.contentWidth) + " breit, Platz ist für " + Math.round(text.width))
                else for (let area = text.parent; area; area = area === stage ? null : area.parent) {
                    if (area.width <= 0 || area.height <= 0) continue
                    const box = paintedIn(text, area)
                    const air = box.height / Math.max(1, text.lineCount) * (0.2 + Math.max(0, text.lineHeight - 1))      // empty space above and below the text, more with wide line spacing
                    if (box.x < -1 || box.y < -air || box.x + box.width > area.width + 1 || box.y + box.height > area.height + air) {
                        report(quote + "ragt aus " + String(area).split(/_QML|\(/)[0] + " " + area.objectName)
                        break
                    }
                }
                if (text.truncated) report(quote + "ist gekürzt")
                if (text.fontInfo.pixelSize < 28) report(quote + "ist nur " + text.fontInfo.pixelSize + " hoch")
                if (/[ß!]/.test(text.text)) report(quote + "enthält ein verbotenes Zeichen")
                if (text.lineCount > 1 && /\d (Punkt|Gold|Holz|Stein|Nahrung|gegen \d)/.test(text.text)) report(quote + "kann eine Zahl von ihrem Wort trennen")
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
        function noProblems() { compare(problems.join("\n"), "") }


        function test_layout_data() { return [{tag:"de",language:"de"}, {tag:"en",language:"en"}] }
        function test_layout(data) {
            Prefs.language=data.language
            launch(); look("home")
            tap("rules"); look("guide"); tap("back")
            tap("new"); look("setup")
            tap("variants")
            for(let i=0;i<5;i++) { tap("skin."+i); tap("size."+(i%4)); look("skin"+i) }
            tap("walls.0"); tap("layout.1"); tap("back")
            tap("series"); tap("format.1"); tap("time.0"); compare(game.options.minutes,5); look("series")
            if (data.language==="en") verify(says("5 min"))
            tap("more"); compare(game.options.rounds,4)
            tap("back")
            tap("options"); tap("handoff.0"); tap("rotate.0"); look("options")
            tap("back")
            game.choose({names:["WWWWWWWWWWWWWW","WWWWWWWWWWWWWM"]})
            look("long")
            tap("begin"); look("ready"); tap("ready"); look("play")
            tapCell("board",firstMove()); look("draft")
            if (data.language==="en") {
                verify(says("Game 1 / 4"))
                verify(says("Preview"))
                verify(says("1 flipped"))
            }
            tap("confirm")
            tap("ready"); game.expire(); look("result")
            tap("advance"); tap("ready"); game.expire()
            tap("advance"); tap("ready"); game.expire()
            tap("advance"); tap("ready"); game.expire(); look("final")
            tap("replay"); look("review"); tap("back")
            tap("new"); tap("back"); tap("stats"); look("stats")
            tap("name.0"); look("profiles"); tap("person.0")
            compare(game.options.names[0],"WWWWWWWWWWWWWM")
            tap("history"); look("history")
            tap("review.3"); tap("step.2"); look("end"); tap("step.1")
            noProblems()
        }
        function test_complete() {
            launch(); tap("new"); tap("variants"); tap("size.0"); tap("back")
            tap("options"); tap("confirm.1"); tap("back"); tap("begin")
            for(let i=0;i<33 && game.page==="play";i++){
                Input.device=i%2?"Marker":"Finger"
                move()
            }
            compare(game.page,"result")
            verify(!store.exists)
            compare(store.values.people[0].games,1)
            const count=game.match.count
            tap("replay"); tap("step.3")
            compare(game.frames[game.frames.length-1].count,count)
            tap("step.0"); tap("back"); tap("advance")
            compare(game.match.turn,1)
            compare(game.match.o.n,6)
        }
        function test_classic() {
            begin()
            for(let i=0;i<20;i++)move()
            look("classic")
            const saved=JSON.stringify(game.match.cells)
            tap("pause"); tap("pause.leave"); settle(); launch()
            tap("action.neu"); settle()
            tap("continue")
            compare(JSON.stringify(game.match.cells),saved)
            noProblems()
        }
        function test_designs() {
            launch()
            tap("new")
            tap("variants")
            for(let i=0;i<5;i++) {
                tap("skin."+i)
                tap("size."+[1,0,2,3,1][i])
                const o=game.options
                let s=G.begin(o,42)
                for(let j=0;j<10;j++) {
                    const legal=Object.keys(s.targets)
                    s=G.apply(s,Number(legal[(j*7)%legal.length])).state
                }
                game.begin(s)
                look("board"+i)
                const before=game.match.moves.length
                tapCell("board",firstMove())
                compare(game.match.moves.length,before)
                tap("confirm")
                compare(game.match.moves.length,before+1)
                game.show("variants",["home","setup"])
            }
            noProblems()
        }
        function test_saved_data() { return ["ok","defekt","neuer","invalid","schema","sicherung"].map(tag=>({tag:tag,status:tag})) }
        function test_saved(row) {
            const raw=G.encode(G.begin(G.defaults(),42))
            store.save(row.status==="invalid"?"{":raw,"Test",row.status==="schema"?2:1)
            if(["defekt","neuer","sicherung"].includes(row.status)) store.status=row.status
            resume()
            if(["ok","sicherung"].includes(row.status)){
                compare(game.page,"play")
                compare(!!game.notice,row.status==="sicherung")
            } else {
                verify(stage.dialog.visible)
                tap("action.library"); settle()
                compare(store.saves,1)
                resume(); tap("action.new"); settle()
                compare(game.page,"setup")
                verify(!store.exists)
            }
        }
        function test_input() {
            begin()
            const grid=see("grid",game), a=middle(grid,19,8), b=middle(grid,26,8)
            mousePress(grid,a.x,a.y); mouseMove(grid,b.x,b.y); mouseRelease(grid,b.x,b.y)
            compare(game.draft,-1)
            Input.holds=[]
            tapCell("board",19); tapCell("board",19)
            compare(game.match.moves.length,0)
            compare(Input.holds,[500,500])
            tap("cancel")
            store.failSave=true
            move()
            verify(game.saveFailed)
            tap("pause")
            verify(!stage.dialog.visible)
            verify(stage.paused)
            store.failSave=false
            Power.asleep=true; settle(); Power.asleep=false; settle()
            tap("pause.continue")
            verify(!game.saveFailed)
            resume(); compare(game.match.moves,[19])
        }
        function test_pauseUnsaved() {
            begin()
            store.failSave=true
            move()
            tap("pause")
            verify(!stage.dialog.visible)
            verify(says("nicht gesichert"))
            tap("pause.leave")
            verify(says("Der letzte Stand liess sich nicht sichern"))
            tap("action.nein")
            verify(stage.paused)
            tap("pause.restart"); tap("action.ja"); settle()
            compare(game.page,"play")
            compare(game.match.moves.length,0)
            verify(game.saveFailed)
            store.failSave=false
            tap("pause")
            verify(!game.saveFailed)
            tap("pause.continue")
            store.failSave=true
            move()
            tap("pause"); tap("pause.continue")
            verify(game.saveFailed)
            compare(game.page,"play")
        }
        // At the interim standing the tournament is still running: the review from there has "Pause" too.
        function test_reviewPause() {
            launch(); game.choose({rounds:3,minutes:5}); tap("new"); tap("begin")
            game.expire(); compare(game.page,"result"); settle()
            const corner=box("pause")
            tap("replay"); compare(game.page,"review")
            compare(box("pause"),corner)
            look("reviewPause"); noProblems()
            verify(says("Voriger Zug") && says("Nächster Zug"))
            tap("pause"); verify(stage.paused)
            tap("pause.continue")
            compare(game.page,"review")
            tap("back"); compare(game.page,"result")
            tap("replay"); tap("pause"); tap("pause.restart"); tap("action.ja"); settle()
            compare(game.page,"play")
            compare(game.match.results.length,1)
            game.expire(); tap("advance"); game.expire()
            verify(game.finalRound)
            tap("replay"); compare(game.page,"review")
            verify(!find("pause",game))
        }
        // Pure display aids apply immediately to the open game, the others only to a new one.
        function test_aids() {
            begin(); move()
            tap("pause"); tap("pause.leave"); settle(); launch()
            tap("action.neu"); settle()
            tap("options"); look("aids")
            for(const key of ["hints","counts","last","changed","undo","confirm"]) tap(key+".1")
            tap("rotate.0"); tap("handoff.0")
            const o=game.match.o
            compare([o.hints,o.counts,o.last,o.changed,o.rotate],[false,false,false,false,true])
            compare([o.undo,o.confirm,o.handoff],[true,true,false])
            compare(JSON.parse(store.payload).o.hints,false)
            compare(JSON.parse(store.payload).o.confirm,true)
            compare(game.match.moves.length,1)
            resume()
            compare(game.match.o.rotate,true)
            compare(game.match.o.hints,false)
            noProblems()
        }
        // A save from 1.1.0 can carry different display aids than the settings.
        function test_aidsOfOldSave() {
            const o=Object.assign(G.defaults(),{hints:false,confirm:false})
            store.storeSettings({schema:1,options:o,people:[],pairs:[],archive:[]})
            store.save(G.encode(G.begin(G.defaults(),42)),"Test",1)
            resume()
            compare(game.page,"play")
            compare(game.match.o.hints,false)
            compare(game.match.o.confirm,true)
        }
        function box(name) {
            settle()
            const item=see(name,stage.game)
            return stage.mapFromItem(item,0,0,item.width,item.height)
        }
        function apart(a,b) { return a.x+a.width<=b.x || b.x+b.width<=a.x || a.y+a.height<=b.y || b.y+b.height<=a.y }
        // A late second tap hits no button on the next page that advances.
        function test_places() {
            launch(); game.choose({handoff:true,rounds:3,minutes:5}); tap("new")
            const start=box("begin")
            tap("begin")
            const ready=box("ready"), corner=box("pause")
            verify(apart(ready,start))
            tap("ready")
            compare(box("pause"),corner)
            tapCell("board",firstMove())
            const accept=box("confirm")
            tap("confirm")
            verify(apart(box("ready"),accept))
            tap("ready"); game.expire()
            compare(box("pause"),corner)
            const advance=box("advance"), replay=box("replay")
            verify(apart(advance,accept) && apart(replay,accept))
            verify(apart(advance,ready))
            tap("advance")
            verify(apart(box("ready"),advance))
            tap("ready"); game.expire()
            tap("advance"); tap("ready"); game.expire()
            verify(game.finalRound)
            verify(!find("pause",game))
            const again=box("advance"), fresh=box("new")
            verify(apart(again,accept) && apart(fresh,accept) && apart(box("replay"),accept))
            verify(apart(fresh,start))
            verify(apart(again,ready))
            compare(fresh.y-again.y-again.height,Theme.gap)
        }
        function test_singular() {
            compare([T.scored(1),T.scored(0.5),T.scored(2)],["1 Punkt","0,5 Punkte","2 Punkte"])
            compare([T.held(1),T.held(0),T.held(2)],["1 Stein","0 Steine","2 Steine"])
        }
        function test_cleaning() {
            begin()
            compare(game.cleanEvery,6)
            const before=Display.calls.length
            for(let i=1;i<game.cleanEvery;i++) move()
            compare(Display.calls.length,before)
            move()
            compare(Display.calls.length,before+1)
        }
        function test_contrast() {
            const weak=[]
            const check=(what,text,ground)=>{
                const value=Theme.contrast(Qt.color(text),Qt.color(ground))
                if(!(value>=4.5)) weak.push(what+" "+value.toFixed(2))
            }
            const ink=String(Theme.ink), white=String(Theme.white), muted=String(Theme.muted), petrol=String(Theme.petrol)
            for(let i=0;i<P.tables.length;i++) {
                const t=P.tables[i]
                check(i+" Titel auf Grund",t.panel,t.paper)
                check(i+" Titel auf Tafel",t.panel,t.tint)
                check(i+" Text auf Grund",ink,t.paper)
                check(i+" Text auf Tafel",ink,t.tint)
                check(i+" Am Zug",ink,t.trim)
                check(i+" Weiss auf Fassung",white,t.panel)
                check(i+" Nebentext auf Grund",muted,t.paper)
                check(i+" Nebentaste auf Grund",petrol,t.paper)
                check(i+" Nebentaste auf Tafel",petrol,t.tint)
                check(i+" Überschrift auf Grund",P.felt,t.paper)
                // count on the valid square, text colour as in Board.qml
                check(i+" Anzahl auf Marke",i===0||i===3?ink:white,P.skins[i][2])
            }
            check("Text auf Einlage",ink,P.ivory)
            check("Nebentext auf Einlage",muted,P.ivory)
            check("Nebentaste auf Einlage",petrol,P.ivory)
            compare(weak.join("\n"),"")
        }
        function test_nameAndClock() {
            launch(); tap("new"); tap("name.0")
            verify(says("Person 1"))
            type("Änne"); tap("keyboard.accept")
            compare(game.options.names[0],"Änne")
            tap("series"); tap("time.0"); tap("back"); tap("begin")
            tap("pause"); settle()
            compare(game.since,0)
            tap("pause.continue"); settle()
            verify(game.since>0)
            game.since-=300001
            tapCell("board",19)
            compare(game.page,"result")
            verify(game.match.timeout)
            compare(game.match.moves.length,0)
        }
    }
}
