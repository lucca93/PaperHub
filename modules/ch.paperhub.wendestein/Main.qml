import QtQuick
import PaperHub 1.5
import PaperHub.Host 1.0
import "rules/game.mjs" as G
import "rules/book.mjs" as B
import "parts/texts.mjs" as T
import "parts/palette.mjs" as P
import "parts"
import "screens"

GameModule {
    id: game
    property var book: B.empty()
    readonly property var options: book.options
    property var match: null
    property var frames: []
    property int archivePage: 0
    property int seat: 0
    property int draft: -1
    property string page: "home"
    property var trail: []
    property string notice
    property string feedback
    property bool dirty: false
    property bool pending: false
    property bool locked: false
    property bool paused: false
    property double since: 0
    // Pure display aids apply immediately, the other gameplay aids belong to the game that has begun.
    readonly property var viewAids: ["hints","counts","last","changed","rotate"]
    readonly property int cleanEvery: 6     // turn changes until the next cleaning at the board
    readonly property bool finalRound: !!match && G.totals(match).finished
    // Looking back from an interim standing also belongs to the running tournament.
    readonly property bool live: page==="play" || page==="ready" || trail.includes("play") || trail.includes("ready")
        || (page==="review" && trail.includes("result") && !finalRound)
    readonly property bool library: page==="home" || (page==="result" && finalRound)
    readonly property string message: saveFailed ? (pending ? T.saveError : T.bookError) : notice
    saveFailed: dirty || pending

    function start(resume) {
        const raw=JSON.parse(JSON.stringify(storage.settings())), loaded=B.read(raw)
        if (!loaded) {
            locked=true
            dialog.open({title:raw.schema>1 ? T.newBook : T.badBook,text:T.noWrite,
                actions:[{id:"library",label:T.exit}]},()=>exitRequested())
            return
        }
        book=loaded
        const save=storage.load()
        if (save.status==="leer") return
        let newer=save.status==="neuer" || save.schema>G.SCHEMA
        try { newer=newer || JSON.parse(save.payload).schema>G.SCHEMA }
        catch (err) { /* parse checks the complete content */ }
        const restored=!newer && (save.status==="ok" || save.status==="sicherung") ? G.parse(save.payload) : null
        if (!restored) {
            locked=true
            dialog.open({title:newer ? T.newer : T.broken,text:T.protect,actions:[
                {id:"library",label:T.exit},{id:"new",label:T.startOver,kind:"danger"}]}, choice=>{
                if (choice!=="new") { exitRequested(); return }
                locked=false
                pending=!storage.clear()
                go("setup")
            })
            return
        }
        if (save.status==="sicherung") notice=T.recovered
        match=restored
        if (!finalRound) match=withAids(match,options)
        if (match.over) finish()
        else if (resume) show("play",[])
    }
    function persist() {
        if (locked) return
        dirty=!storage.storeSettings(book)
    }
    function keep() {
        if (locked) return
        if (!match || (finalRound && !dirty)) pending=!storage.clear()
        else pending=!storage.save(G.encode(match),T.summary(match),G.SCHEMA)
    }
    function retry() {
        if (dirty) persist()
        if (pending || (match && match.over && !dirty)) keep()
    }
    function leave() {
        retry()
        if (!saveFailed) { exitRequested(); return }
        dialog.open({title:T.failed,text:T.loss,actions:[{id:"back",label:T.back},
            {id:"force",label:T.force,kind:"danger"}]},c=>{ if (c==="force") exitRequested() })
    }
    // Pause always opens the pause menu. It reports an unsaved state itself.
    function pause() {
        if (!freeze()) return
        retry()
        pauseRequested()
    }
    function conceal() {
        paused=true
        freeze()
        if (match && !match.over && match.o.minutes) keep()
        retry()
    }
    function reveal() { paused=false; retry(); arm(); Input.hold(500) }
    // Way back from the pause menu: the home page offers the game as "Continue"
    readonly property bool canOpenMainMenu: !locked && page!=="home"
    function openMainMenu() {
        paused=false
        retry()
        draft=-1
        show("home",[])
    }
    function restart() {
        paused=false
        if (locked) return
        if (match && !match.over) begin(G.begin(match.o,match.seed,match.starter,match.results))
        else if (match && !finalRound) advance()
        else show("home",[])
    }

    // The clock only runs at the open board, without recurring screen updates.
    Timer { id: limit; repeat: false; onTriggered: game.expire() }
    function arm() {
        if (!paused && page==="play" && match && !match.over && match.o.minutes && !since && !dialog.visible) {
            since=Date.now()
            limit.interval=match.ms
            limit.start()
        }
    }
    function expire() {
        since=0
        if (page==="play" && match && !match.over) {
            match=G.elapsed(match,match.ms)
            finish()
        }
    }
    function freeze() {
        if (!since) return true
        limit.stop()
        const delta=Date.now()-since
        since=0
        match=G.elapsed(match,delta)
        if (match.over) { finish(); return false }
        return true
    }
    function refresh() { cleaner.clean("page"); Input.hold(500) }
    function show(target,stack) {
        feedback=""
        trail=stack
        page=target
        arm()
        refresh()
    }
    function go(target) {
        if (!freeze()) return
        if (page==="play" && match.o.minutes) keep()
        show(target,trail.concat(page))
    }
    function back() {
        const dest=trail[trail.length-1] || "home"
        show(dest,trail.slice(0,-1))
    }
    function choose(change) {
        const o=Object.assign({},options,change)
        if (!G.valid(o)) { notice=T.same; Input.hold(500); return }
        if (notice===T.same) notice=""
        book=Object.assign({},book,{options:o})
        persist()
        if (match && !finalRound && viewAids.some(key=>match.o[key]!==o[key])) {
            match=withAids(match,o)
            keep()
        }
        Input.hold(500)
    }
    function withAids(s,o) {
        const view=Object.assign({},s.o)
        for (const key of viewAids) view[key]=o[key]
        return Object.assign({},s,{o:view})
    }
    function nameAt(i) {
        if (book.people.length) { seat=i; go("profiles"); return }
        editName(i)
    }
    function editName(i) {
        const name=options.names[i]
        const defaultName=name===T.select(0) || name===T.select(1)
        keyboard.open({title:T.rename+(i+1),maximum:14,value:defaultName?"":name,placeholder:defaultName?name:T.select(i)},value=>{
            if (value===null) return
            selectName(i,value.trim() || (defaultName?name:T.select(i)))
        })
    }
    function selectName(i,value) {
        const names=options.names.slice()
        if (names[1-i]===value) names[1-i]=names[i]
        names[i]=value
        choose({names})
        if (page==="profiles") back()
    }
    function seed() { return Date.now()*1000+Math.floor(Math.random()*1000) }
    function startMatch() {
        if (!match || finalRound) { begin(G.begin(options,seed())); return }
        dialog.open({title:T.replace,text:T.replaceText,actions:[{id:"keep",label:T.keep},
            {id:"new",label:T.startOver,kind:"danger"}]},choice=>{ if (choice==="new") begin(G.begin(options,seed())) })
    }
    function begin(s) {
        draft=-1
        match=s
        keep()
        show(s.o.handoff ? "ready" : "play",[])
    }
    function advance() {
        retry()
        if (dirty) { Input.hold(500); return }
        begin(finalRound ? G.begin(match.o,seed(),1-match.lead) : G.next(match))
    }
    function finish() {
        draft=-1
        archivePage=0
        // The last move stays recoverable until it has been permanently booked.
        pending=!storage.save(G.encode(match),T.summary(match),G.SCHEMA)
        book=B.record(book,match)
        persist()
        if (!dirty && finalRound) keep()
        show("result",[])
    }
    function pick(i,confirmed) {
        if (page!=="play" || paused || !freeze()) return
        const action=G.apply(match,i)
        if (action.error) { feedback=T.errors[action.error]; draft=-1 }
        else if (!confirmed && match.o.confirm) { draft=i; feedback="" }
        else {
            draft=-1
            feedback=""
            const other=match.turn!==action.state.turn
            match=action.state
            if (match.over) { finish(); return }
            keep()
            if (other && match.o.handoff) { show("ready",[]); return }
            if (match.moves.length%cleanEvery===0) refresh()
        }
        arm()
        Input.hold(500)
    }
    function cancel() { draft=-1; feedback=""; Input.hold(500) }
    function askUndo(step) {
        if (!step && !freeze()) return
        const next=G.undo(match)
        if (!next) { feedback=T.noUndo; arm(); Input.hold(500); return }
        dialog.open({title:Theme.unbroken(match.o.names[step])+" · "+T.consent,text:T.undoText,actions:[
            {id:"keep",label:T.keep},{id:"yes",label:T.agree,kind:"danger"}]},answer=>{
                if (answer==="yes" && !step) { askUndo(1); return }
                if (answer==="yes") { match=next; keep(); cancel() }
                arm()
                refresh()
            })
    }
    function review(entry) {
        const sequence=B.timeline(entry)
        if (!sequence) { notice=T.invalidReplay; Input.hold(500); return }
        frames=sequence
        go("review")
    }

    readonly property int skin: page==="review" && frames.length ? frames[0].o.skin
        : (live || page==="result") && match ? match.o.skin : options.skin
    readonly property var table: P.tables[skin]
    TablePaper { anchors.fill: parent; look:game.table }
    Item {
        id: header
        x: Theme.margin; y: Theme.margin; width: parent.width-2*x; height: Theme.touch
        ActionButton {
            objectName: "back"; visible: game.trail.length>0
            text: T.back; kind: "quiet"; onClicked: game.back()
        }
        Label {
            anchors.verticalCenter: parent.verticalCenter
            x: game.library || game.page==="result" ? 0 : (parent.width-width)/2
            text: I18n.tr(game.page==="result" && game.finalRound && game.match.o.rounds>1 ? T.seriesEnd : T.pages[game.page])
            role: game.page==="home" ? "display" : "title"
            color:game.table.panel
        }
        ActionButton {
            objectName: "exit"; visible: game.library; anchors.right: parent.right
            text: T.exit; kind: "quiet"; onClicked: game.leave()
        }
        ActionButton {
            objectName: "pause"; visible: game.live || (game.page==="result" && !game.finalRound)
            anchors.right: parent.right; text: T.pause; kind: "secondary"; onClicked: game.pause()
        }
        Row {
            visible: game.page==="play" || game.page==="ready"; spacing: Theme.gap
            ActionButton { objectName:"guide"; text:T.pages.rules; kind:"quiet"; onClicked:game.go("rules") }
            ActionButton {
                objectName:"undo"; visible:game.page==="play" && !!game.match && game.match.o.undo
                text:T.undo; kind:"secondary"; enabled:!!game.match && game.match.moves.length>0 && game.draft<0
                onClicked:game.askUndo(0)
            }
        }
        Rectangle { y:137; height:5; width:parent.width; color:game.table.panel }
        Rectangle { y:146; height:3; width:parent.width; color:game.table.trim }
    }
    Loader {
        id: content
        anchors.fill: parent
        sourceComponent: ({
            home:home,setup:setup,options:optionsPage,variants:variants,series:series,rules:rules,
            play:play,ready:ready,result:result,stats:stats,history:history,review:reviewPage,profiles:profiles
        })[game.page]
    }
    Component { id:home; Home { app:game } }
    Component { id:setup; Setup { app:game } }
    Component { id:optionsPage; Options { app:game } }
    Component { id:variants; Variants { app:game } }
    Component { id:series; Series { app:game } }
    Component { id:rules; Guide { app:game } }
    Component { id:play; Play { app:game } }
    Component { id:ready; Ready { app:game } }
    Component { id:result; Result { app:game } }
    Component { id:stats; Stats { app:game } }
    Component { id:profiles; Profiles { app:game } }
    Component { id:history; History { app:game } }
    Component { id:reviewPage; Review { app:game } }
    Rectangle {
        x:60; y:210; width:1500; height:58; radius:Theme.radius
        visible:game.message!==""; color:Theme.white; border.color:Theme.red; border.width:3
        Label { anchors.centerIn:parent; role:"caption"; text:I18n.tr(game.message) }
    }
}
