import QtQuick
import PaperHub 1.4
import PaperHub.Host 1.0
import "rules/game.mjs" as Rules
import "parts/palette.mjs" as Look
import "screens"

GameModule {
    id: game
    readonly property var designs: [
        {name:"Brandung", color:Look.surf, art:"brandung.svg"},
        {name:"Muschel", color:Look.shell, art:"muschel.svg"},
        {name:"Kompass", color:Look.compass, art:"kompass.svg"}
    ]
    property int design: 0
    gameColors: GameColors {
        ink: Look.ink; paper: Look.paper; face: Look.face
        accent: game.designs[game.design].color
        second: accent
    }
    property string page: "menu"
    property string origin: "menu"
    property string notice: ""
    property string feedback: ""
    property var match: null
    property var openMatch: null            // open save that the main menu offers with "Continue"
    property bool parked: false             // it was put aside through the pause menu: replacing it needs a confirmation
    readonly property int cleanEvery: 12    // clean every this many moves
    property var book:({schema: 1, name: "Person 1", level: 0, rounds: [0,0,0], wins: [0,0,0], ranks: [[],[],[]], last: ""})
    property int level: 0
    property string person: "Person 1"
    property bool marking: false
    property bool lockedBook: false
    property bool dirtyBook: false
    function go(next) {
        page = next
        if (cleaner) cleaner.clean("page")
        Input.hold(500)
    }
    function start(resume) {
        const b = storage.settings()
        if (b && Object.keys(b).length) {
            if (b.schema === 1 && typeof b.name === "string" && b.name.length <= 14 &&
                Number.isInteger(b.level) && Rules.levels[b.level] &&
                [b.rounds,b.wins].every(a => Array.isArray(a) && a.length === 3 && a.every(n => Number.isSafeInteger(n) && n >= 0)) &&
                Array.isArray(b.ranks) && b.ranks.length === 3 && b.ranks.every(a => Array.isArray(a) && a.length <= 10 && a.every(r => r && typeof r.name === "string" && Number.isSafeInteger(r.moves)))) book = b
            else { lockedBook = true; notice = "Die Rangliste ist nicht lesbar. Sie bleibt erhalten." }
        }
        person = book.name
        design = bookDesign()
        level = book.level
        const saved = storage.load()
        if (saved.status === "neuer" || saved.schema > 1) {
            askReplace("Spielstand stammt von einer neueren Version", "Eine neue Partie ersetzt diesen Stand.")
            return
        }
        if (saved.status === "leer") return
        const loaded = Rules.parse(saved.payload)
        if (!loaded || saved.status === "defekt") {
            askReplace("Spielstand nicht lesbar", "Mit «Neue Partie» ersetzt du diesen Stand.")
            return
        }
        if (saved.status === "sicherung") notice = "Der letzte Stand war beschädigt. Der vorherige wurde geladen."
        if (resume) resumeMatch(loaded)
        else if (!loaded.outcome) openMatch = loaded
    }
    function bookDesign() { return Number.isInteger(book.design) && designs[book.design] ? book.design : 0 }
    // A save that the game cannot continue is only replaced after confirmation.
    function askReplace(title, text) {
        dialog.open({title:title, text:text, actions:[
            {id:"leave", label:"Zur Spielebibliothek"}, {id:"new", label:"Neue Partie", kind:"danger"}]}, answer => {
            if (answer === "new") { storage.clear(); go("menu") } else exitRequested()
        })
    }
    // Name, level and map design belong to the open game, even after a look at the setup.
    function resumeMatch(loaded) {
        match = loaded
        person = loaded.name
        level = loaded.level
        design = bookDesign()
        marking = false
        feedback = ""
        if (match.outcome) { keep(); go("result") } else go("board")
        openMatch = null
        parked = false
    }
    // Way back from the pause menu: the main menu offers the game as "Continue"
    readonly property bool canOpenMainMenu: page !== "menu"
    function openMainMenu() {
        if (match && !match.outcome) {
            openMatch = match
            parked = true
        }
        marking = false
        feedback = ""
        go("menu")
    }
    function newGame() {
        if (!parked || !openMatch) { restart(); return }
        dialog.open({title:"Angefangene Partie ersetzen?", text:"Die angefangene Partie geht verloren.", actions:[
            {id:"back", label:"Zurück"}, {id:"new", label:"Neue Partie", kind:"danger"}]}, answer => {
            Input.hold(500)
            if (answer === "new") restart()
        })
    }
    function storeBook() {
        if (!lockedBook) dirtyBook = !storage.storeSettings(book)
    }
    function restart() {
        match = Rules.fresh(level, person, Math.floor(Math.random() * 4294967296))
        openMatch = null
        parked = false
        marking = false
        feedback = "Das erste Feld ist sicher."
        book = Object.assign({}, book, {name:person, level:level, design:design})
        storeBook()
        keep()
        go("board")
    }
    function keep() {
        if (!match) return
        saveFailed = !storage.save(JSON.stringify(match), "Zug " + match.moves + ", " + person + " am Zug", 1)
        if (saveFailed || !match.outcome) return
        const key = JSON.stringify([match.seed, match.name, match.level, match.moves, match.first])
        if (book.last !== key && !lockedBook) {
            const b = JSON.parse(JSON.stringify(book))
            b.rounds[level]++
            if (match.outcome === "Sieg") {
                b.wins[level]++
                const list = b.ranks[level]
                let pos = list.findIndex(r => r.moves > match.moves)
                list.splice(pos < 0 ? list.length : pos, 0, {name:person,moves:match.moves})
                b.ranks[level] = list.slice(0,10)
            }
            b.last = key
            book = b
            storeBook()
        }
        if (!dirtyBook) storage.clear()
    }
    function conceal() {
        if (dirtyBook) storeBook()
        if (saveFailed || (match && match.outcome)) keep()
    }
    function leave() {
        conceal()
        if (!saveFailed && !dirtyBook) { exitRequested(); return }
        dialog.open({title:"Der letzte Stand liess sich nicht sichern", text:"Beim Verlassen kann dein letzter Zug verloren gehen.",
            actions:[{id:"back",label:"Zurück"},{id:"leave",label:"Trotzdem verlassen",kind:"danger"}]}, a => { if (a === "leave") exitRequested() })
    }
    function play(i) {
        const next = Rules.apply(match,i,marking)
        if (next.error) feedback = next.error
        else {
            match = next
            feedback = marking ? (next.cells[i] === 2 ? "Boje gesetzt." : "Boje entfernt.") : "Feld erkundet."
            keep()
            if (next.outcome) go("result")
            else if (next.moves % cleanEvery === 0) cleaner.clean("page")
        }
        Input.hold(500)
    }
    function rulesFrom(source) { origin = source; go("rules") }
    function movesText(n) { return n + (n === 1 ? " Zug" : " Züge") }
    Rectangle { anchors.fill: parent; color: game.gameColors.paper }
    Image { anchors.fill: parent; source: "art/kueste.svg"; sourceSize: Qt.size(1620,2160) }
    PageHeader {
        title: ({menu:"Tidal Watch", setup:"Neue Partie", board:"Tidal Watch", rules:"Spielregeln", stats:"Statistik", result:"Partie beendet"})[game.page]
        canGoBack: ["setup","stats","rules"].includes(game.page)
        corner: ["menu","result"].includes(game.page) ? "library" : game.page === "board" || (game.page === "rules" && game.origin === "board") ? "pause" : ""
        onExitRequested: game.leave()
        onPauseRequested: game.pauseRequested()
        onBackRequested: game.go(game.page === "rules" ? game.origin : "menu")
    }
    Rectangle {     // notice line directly below the header, with a frame so that it does not stand out by colour alone
        objectName:"hint"
        readonly property string text: game.saveFailed ? "Der Spielstand konnte nicht gesichert werden. Die Partie läuft weiter." : game.dirtyBook ? "Die Rangliste konnte nicht gesichert werden." : game.notice
        visible: text !== ""
        x:60; y:208; width:hintText.implicitWidth + 48; height:60; radius:Theme.radius
        color:game.gameColors.face; border.width:4; border.color:game.gameColors.ink
        Label { id:hintText; anchors.centerIn:parent; role:"caption"; color:game.gameColors.ink; text:I18n.tr(parent.text) }
    }
    Loader {
        x:60; y:280; width:parent.width-120; height:parent.height-y-60
        sourceComponent: ({menu:menu,setup:setup,board:board,rules:rules,stats:stats,result:result})[game.page]
    }
    component Button: ActionButton { width: parent.width; kind:"secondary" }
    component Hero: Image { clip:true; width: parent.width; height: 760; source:"art/watt.svg"; sourceSize:Qt.size(1500,900); fillMode:Image.PreserveAspectCrop }
    Component { id:menu
        Column { spacing:24
            Hero { height:900 }
            Button { objectName:"menu.resume"; visible:game.openMatch !== null; text:"Fortsetzen"; kind:"primary"; height:150; textSize:46; onClicked:game.resumeMatch(game.openMatch) }
            Button {
                objectName:"menu.new"; text:"Neue Partie"; onClicked:game.go("setup")
                kind:game.openMatch ? "secondary" : "primary"
                height:game.openMatch ? Theme.touch : 150
                textSize:game.openMatch ? 38 : 46
            }
            Button { text:"Statistik"; onClicked:game.go("stats") }
            Button { text:"Spielregeln"; onClicked:game.rulesFrom("menu") }
        }
    }
    Component { id:setup
        Item {
            Column { width:parent.width; spacing:48      // between the groups
                Hero { height:390; verticalAlignment: Image.AlignBottom }
                Item {
                    width:parent.width; height:140
                    Label { role:"caption"; text:I18n.tr("Name") }
                    Label { y:48; role:"heading"; text:Theme.unbroken(I18n.playerName(game.person)) }
                    ActionButton {
                        anchors.right:parent.right
                        kind:"secondary"; text:"Ändern"
                        onClicked:game.keyboard.open({title:"Name für Person 1", maximum:14,
                            value:game.person === "Person 1" ? "" : game.person, placeholder:"Person 1"}, v => {
                            if (v === null) return
                            game.person = v.trim().slice(0,14) || "Person 1"
                            Input.hold(500)
                        })
                    }
                }
                Column { width:parent.width; spacing:12
                    Label { role:"heading"; text:I18n.tr("Schwierigkeit") }
                    Choices { selected: game.level; onChoose: i => { game.level = i; Input.hold(500) } }
                    Label { text:I18n.tr(Rules.levels[game.level].size + " × " + Rules.levels[game.level].size + " Felder mit " + Rules.levels[game.level].mines + " Minen.") }
                }
                Column { width:parent.width; spacing:24
                    Label { role:"heading"; text:I18n.tr("Spielfeldthema") }
                    Row {
                        spacing:24
                        Repeater {
                            model:game.designs
                            Rectangle {
                                id: sample
                                required property int index
                                required property var modelData
                                readonly property bool chosen:game.design === index
                                width:484; height:392; radius:Theme.radius
                                color: sample.chosen !== pick.pressed ? modelData.color : game.gameColors.face
                                border.color: modelData.color
                                border.width: chosen ? 8 : 4
                                Image {
                                    anchors.horizontalCenter:parent.horizontalCenter
                                    y:24; width:260; height:260
                                    source:"art/" + sample.modelData.art
                                    sourceSize:Qt.size(260,260)
                                    Rectangle { anchors.fill:parent; color:"transparent"; border.color:game.gameColors.face; border.width:4 }
                                }
                                Label {
                                    anchors.horizontalCenter:parent.horizontalCenter
                                    y:302; role:"heading"; anchors.horizontalCenterOffset:sample.chosen ? 34 : 0
                                    Image {
                                        visible:sample.chosen && !pick.pressed
                                        anchors.right:parent.left; anchors.rightMargin:12; anchors.verticalCenter:parent.verticalCenter
                                        width:52; height:52; sourceSize:Qt.size(52,52); source:Qt.resolvedUrl("art/haken.svg")
                                    }
                                    text:I18n.tr(sample.modelData.name)
                                    color:sample.chosen !== pick.pressed ? game.gameColors.face : sample.modelData.color
                                }
                                MouseArea {
                                    id:pick
                                    objectName:"design." + sample.index
                                    anchors.fill:parent
                                    onClicked: { game.design = sample.index; Input.hold(500) }
                                    onCanceled: {}
                                }
                            }
                        }
                    }
                }
            }
            Button { anchors.bottom:parent.bottom; height:150; textSize:46; text:"Partie beginnen"; kind:"primary"; onClicked:game.newGame() }
        }
    }
    component Choices: Row {
        property int selected
        signal choose(int i)
        width:parent.width; spacing:24
        Repeater { model:Rules.levels.length
            ActionButton { required property int index
                width:(parent.width-48)/3; text:Rules.levels[index].name
                iconSource:parent.selected === index ? Qt.resolvedUrl("art/haken.svg") : ""
                kind:parent.selected === index ? "primary" : "secondary"; onClicked:parent.choose(index)
            }
        }
    }
    Component { id:board
        Board { state: game.match; marking:game.marking; feedback:game.feedback
            motif: Qt.resolvedUrl("art/" + game.designs[game.design].art)
            onPlay: i => game.play(i)
            onMode: flag => { game.marking = flag; game.feedback = ""; Input.hold(500) }
            onHelp: game.rulesFrom("board")
        }
    }
    Component { id:rules
        Column { spacing:48
            Hero {}
            Label { role:"heading"; text:I18n.tr("Lies das Kreuz um jede Zahl.") }
            Label { width:Math.min(parent.width, 1100); wrapMode:Text.WordWrap; lineHeight:1.15; text:I18n.tr("Die Zahl zählt Minen direkt oben, unten, links und rechts. Ein leeres Feld hat keine angrenzende Mine. Von dort öffnet sich das Watt von selbst.") }
            Label { width:Math.min(parent.width, 1100); wrapMode:Text.WordWrap; lineHeight:1.15; text:I18n.tr("Wähle «Boje setzen» und tippe auf ein verdächtiges Feld. Ein zweiter Tipp entfernt die Boje. Mit «Erkunden» legst du Felder frei. Erkunde alle sicheren Felder, um zu gewinnen. Jeder Tipp, der das Feld verändert, zählt als Zug.") }
        }
    }
    Component { id:stats
        Column { property int tab:game.level; spacing:24
            Choices {
                selected:parent.tab
                onChoose:i => {
                    if (i !== parent.tab) { parent.tab = i; game.cleaner.clean("page") }
                    Input.hold(500)
                }
            }
            Hero { height:265; verticalAlignment: Image.AlignBottom }
            Label { role:"heading"; text:I18n.tr("Siege: " + game.book.wins[parent.tab] + "   ·   Partien: " + game.book.rounds[parent.tab]) }
            Label { role:"caption"; text:I18n.tr("Rangliste · Siege mit den wenigsten Zügen") }
            Label { visible:game.book.ranks[parent.tab].length === 0; text:I18n.tr("Noch kein Sieg auf dieser Stufe.") }
            Repeater { model:game.book.ranks[parent.tab]
                Rectangle { required property int index; required property var modelData; width:parent.width; height:84
                    color:index === 0 ? Look.best : game.gameColors.face
                    Label { x:28; anchors.verticalCenter:parent.verticalCenter; text:(parent.index+1) + ".   " + Theme.unbroken(I18n.playerName(parent.modelData.name)) }
                    Label { anchors.right:parent.right; anchors.rightMargin:28; anchors.verticalCenter:parent.verticalCenter; text:I18n.tr(game.movesText(parent.modelData.moves)) }
                    Rectangle { anchors.bottom:parent.bottom; width:parent.width; height:2; color:game.gameColors.second }
                }
            }
        }
    }
    Component { id:result
        Column { spacing:24
            Hero {}
            Label { role:"display"; text:I18n.tr(game.match.outcome === "Sieg" ? "Watt erkundet" : "Mine getroffen") }
            Label { text:[Theme.unbroken(I18n.playerName(game.person)), I18n.tr(Rules.levels[game.level].name), I18n.tr(game.movesText(game.match.moves))].join(" · ") }
            Label { text:I18n.tr(game.match.cells.filter(c => c === 1).length + " von " + (game.match.cells.length-Rules.levels[game.level].mines) + " sicheren Feldern erkundet.") }
            Button { text:"Nochmals spielen"; kind:"primary"; height:150; textSize:46; onClicked:game.restart() }
            Button { text:"Neue Partie"; onClicked:game.go("menu") }
        }
    }
}
