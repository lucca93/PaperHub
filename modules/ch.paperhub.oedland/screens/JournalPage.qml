import QtQuick
import PaperHub 1.4
import "../parts"
import "../parts/look.mjs" as Look
import "../rules/missionen.mjs" as Quests

// Journal: main story, ongoing contracts, board, factions
Frame {
    id: page
    property var args: ({})
    property string part: args.part || "geschichte"      // geschichte | auftraege | brett | leute
    property string picked: args.picked || ""            // chosen offer on the board: number or «reihe_<fraktion>»
    property int leaf: args.leaf === undefined ? -1 : args.leaf      // Review, −1: last page
    readonly property var view: life ? Quests.journalView(life) : null
    readonly property var board: life && part === "brett" ? Quests.boardView(life) : null
    readonly property var story: view ? view.story : null
    // Only the topmost card that can be completed carries the main button
    readonly property int due: view ? view.active.findIndex(one => one.done && one.turnInReason === "") : -1
    // Everything that hangs on the board: offers, including the fixed series of the four factions
    readonly property var pins: !board ? [] : board.offers.map(one => ({ key: String(one.id), title: one.title, sub: one.kindName + " · " + one.where, colour: one.faction.colour, sign: "fraktion-" + one.faction.id, card: one, row: null, open: true }))
        .concat(board.series.map(one => ({ key: "reihe_" + one.faction, title: one.name, sub: one.over ? "abgeschlossen" : (one.at + 1) + " von " + one.of + ": " + one.next, colour: Look.FACTIONS[one.faction], sign: "fraktion-" + one.faction, card: one.card, row: one, open: one.card !== null })))
    readonly property var pin: pins.filter(one => one.key === picked)[0] || (picked === "" ? pins[0] : null) || null
    // After that no slip is selected: none moves up under "Accept"
    // As a function of the page: the row with the button no longer exists after completion, its call would break off there
    function turnIn(action) { if (game.act(action)) game.go("szene", { paid: true }) }
    function accept() { const mine = pin.key; if (game.act(pin.card.accept)) point(mine) }
    readonly property int per: 10
    readonly property int leaves: view ? Math.max(1, Math.ceil(view.past.length / per)) : 1
    readonly property int at: leaf < 0 || leaf >= leaves ? leaves - 1 : leaf
    title: "Journal"
    tab: "journal"
    objectName: "journal"

    function keep() { game.remember({ part: part, picked: picked, leaf: leaf }) }
    function point(id) { picked = id; keep() }
    function quit(one) { game.confirm({ title: "«" + one.title + "» aufgeben?", text: one.quitText, yes: "Aufgeben", no: "Dranbleiben", danger: true }, () => game.act(one.quit)) }

    Choice {
        width: parent.width; current: page.part; size: 31; leafs: true
        options: [{ id: "geschichte", name: "Geschichte" }, { id: "auftraege", name: "Aufträge", count: page.view ? page.view.active.length : 0 }, { id: "brett", name: "Brett" }, { id: "leute", name: "Fraktionen" }]
        onPicked: id => { page.part = id; page.picked = ""; page.keep() }
    }

    // ---- Story: the current step, below it everything so far
    Item {
        visible: page.part === "geschichte" && page.story !== null
        y: 120; width: parent.width; height: parent.height - y
        Rectangle { width: parent.width; height: 812; color: Look.C.card; border.width: 4; border.color: Look.C.ink }
        Rectangle { width: parent.width; height: 60; color: Look.C.steel; Txt { x: 24; width: parent.width - 48; height: 60; verticalAlignment: Text.AlignVCenter; role: "label"; size: 32; color: Look.C.card; text: I18n.tr(page.story && page.story.chapter ? page.story.chapter.title : "Nach dem Ende"); wrapMode: Text.NoWrap; elide: Text.ElideRight } }
        Portrait { visible: page.story !== null && !!page.story.who; x: 28; y: 92; width: 300; height: 372; face: page.story && page.story.who ? page.story.who.id : "" }
        Txt { visible: page.story !== null && !!page.story.who; x: 28; y: 472; width: 300; horizontalAlignment: Text.AlignHCenter; role: "strong"; size: 31; text: I18n.tr(page.story && page.story.who ? page.story.who.name : ""); wrapMode: Text.NoWrap; elide: Text.ElideRight }
        Txt { x: 360; y: 88; width: 1136; role: "head"; size: 48; text: I18n.tr(page.story ? page.story.title : ""); wrapMode: Text.NoWrap; elide: Text.ElideRight }
        Txt { objectName: "kurz"; x: 360; y: 158; width: 1136; height: 350; role: "quote"; size: 38; text: page.story ? Look.excerpt(page.story.text.map(text => I18n.tr(text)).join(" "), 400) : ""; elide: Text.ElideRight; maximumLineCount: 7 }
        Goals { x: 28; y: 536; width: 1468; goals: page.story ? page.story.goals : []; most: 2 }
        Txt {
            x: 28; y: 652; width: 860; height: 130; verticalAlignment: Text.AlignVCenter; size: 30; color: Look.C.soft
            text: {
                const story = page.story
                if (!story || story.over) return ""
                if (story.ready) return I18n.tr(story.reason || "Alles erledigt. Hol dir den Abschluss.")
                const hint = I18n.tr(story.hint)
                return story.where === "" ? hint : hint + " " + I18n.tr(story.where) + ", " + I18n.tr(story.level) + "."
            }
            maximumLineCount: 3; elide: Text.ElideRight
        }
        Key {
            objectName: "journal.lesen"; visible: page.story !== null && !page.story.over; x: 916; y: 658; width: 580; height: 124; kind: page.story && page.story.ready && page.story.can ? "main" : "plain"
            text: !page.story ? "" : !page.story.ready ? "Szene lesen" : page.story.choice ? "Entscheiden" : "Abschliessen"
            onClicked: { page.keep(); page.game.go("szene", {}) }
        }
        Txt { y: 848; width: 700; height: 60; verticalAlignment: Text.AlignVCenter; role: "head"; text: I18n.tr("Bisher") }
        Txt { visible: page.view !== null && page.view.past.length === 0; y: 920; width: parent.width; role: "quote"; color: Look.C.soft; text: I18n.tr("Die ersten Seiten sind noch leer. Nur ganz unten steht in fremder Schrift: «15.50 Uhr. Wieder nichts.»") }
        Grid {
            y: 918; columns: 2; columnSpacing: 20; rowSpacing: 12
            Repeater {
                model: page.view ? page.view.past.slice(page.at * page.per, (page.at + 1) * page.per) : []
                Rectangle {
                    id: past
                    required property var modelData
                    objectName: "journal.frueher." + modelData.id
                    width: 752; height: 112; color: press.pressed ? Look.C.dim : Look.C.card; border.width: 3; border.color: Look.C.line
                    Txt { x: 20; width: 80; height: parent.height; verticalAlignment: Text.AlignVCenter; role: "head"; size: 52; color: Look.C.line; text: I18n.tr(past.modelData.chapter) }
                    Txt { x: 100; width: 630; height: parent.height; verticalAlignment: Text.AlignVCenter; role: "strong"; text: I18n.tr(past.modelData.title); maximumLineCount: 2; elide: Text.ElideRight }
                    MouseArea { id: press; anchors.fill: parent; onClicked: { page.keep(); page.game.go("szene", { past: past.modelData.id }) } }
                }
            }
        }
        Pager { visible: page.leaves > 1; y: 1560; page: page.at; pages: page.leaves; onTurned: to => { page.leaf = to; page.keep() } }
        Key { objectName: "journal.ende"; visible: page.view !== null && page.view.ending !== null; anchors.right: parent.right; y: 1560; width: 620; height: 116; sign: "buch"; text: "Das Ende noch einmal lesen"; size: 32; onClicked: { page.keep(); page.game.go("ende", { again: true }) } }
    }

    // ---- Ongoing contracts
    Column {
        visible: page.part === "auftraege"
        y: 120; width: parent.width; spacing: 16
        Repeater {
            model: page.view && page.part === "auftraege" ? page.view.active : []
            Rectangle {
                id: card
                required property var modelData
                required property int index
                width: 1524; height: 412; color: Look.C.card; border.width: 4; border.color: card.modelData.done ? Look.C.good : Look.C.ink
                Rectangle { x: 4; y: 4; width: 20; height: parent.height - 8; color: card.modelData.faction.colour }
                Sign { x: 44; y: 22; size: 76; name: "auftrag-" + card.modelData.kind }
                Txt { x: 136; y: 18; width: 860; role: "head"; text: I18n.tr(card.modelData.title); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                Txt { x: 136; y: 72; width: 860; size: 29; color: Look.C.soft; text: I18n.tr(card.modelData.where + " · " + card.modelData.level + " · " + card.modelData.danger.text + (card.modelData.series !== "" ? " · " + card.modelData.series : "")); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                Goals { x: 44; y: 128; width: 960; goals: card.modelData.goals; most: 2; size: 31 }
                Txt { x: 44; y: 238; width: 960; size: 28; color: card.modelData.turnInReason !== "" ? Look.C.bad : Look.C.soft; text: I18n.tr(card.modelData.turnInReason !== "" ? card.modelData.turnInReason : card.modelData.hint !== "" ? card.modelData.hint : "Erledigt. Hol dir den Lohn."); maximumLineCount: 2; elide: Text.ElideRight }
                Txt { visible: card.modelData.extra !== null; x: 44; y: 324; width: 960; size: 28; color: card.modelData.extra && card.modelData.extra.state === "verfehlt" ? Look.C.bad : card.modelData.extra && card.modelData.extra.state === "erfuellt" ? Look.C.good : Look.C.tone; text: I18n.tr(card.modelData.extra ? "Zusatz: " + card.modelData.extra.text + (card.modelData.extra.state === "offen" ? " (" + card.modelData.extra.bonus + ")" : card.modelData.extra.state === "erfuellt" ? " · erfüllt" : " · verfehlt") : ""); maximumLineCount: 2; elide: Text.ElideRight }
                Rectangle { x: 1024; y: 20; width: 3; height: parent.height - 40; color: Look.C.dim }
                Reward { x: 1048; y: 22; width: 456; size: 28; lines: card.modelData.reward.slice(0, 5) }
                Key { objectName: "journal.abgeben." + card.index; visible: card.modelData.done; x: 1048; y: 286; width: 456; height: 106; kind: card.index === page.due ? "main" : "plain"; text: "Abschliessen"; enabled: card.modelData.turnInReason === ""; onClicked: page.turnIn(card.modelData.turnIn) }
                Key { objectName: "journal.aufgeben." + card.index; visible: !card.modelData.done; x: 1048; y: 296; width: 456; height: 96; size: 30; kind: "danger"; sign: "kreuz"; text: "Aufgeben"; onClicked: page.quit(card.modelData) }
            }
        }
        Txt { visible: page.view !== null && page.view.empty !== ""; width: parent.width; role: "quote"; color: Look.C.soft; text: I18n.tr(page.view ? page.view.empty : "") }
    }

    // ---- Board
    Item {
        visible: page.part === "brett" && page.board !== null
        y: 120; width: parent.width; height: parent.height - y
        Column {
            width: 620; spacing: 12
            Txt { visible: page.board !== null && page.board.empty !== ""; width: parent.width; height: 230; role: "quote"; color: Look.C.soft; text: I18n.tr(page.board ? page.board.empty : "") }
            Repeater {
                model: page.pins
                Rectangle {
                    id: slip
                    required property var modelData
                    readonly property bool on: page.pin !== null && page.pin.key === modelData.key
                    objectName: "journal.zettel." + modelData.key
                    width: 620; height: 130; color: on ? Look.C.steel : tap.pressed ? Look.C.dim : Look.C.card; border.width: on ? 6 : 3; border.color: on ? Look.C.ochre : Look.C.ink
                    Rectangle { x: slip.border.width; y: slip.border.width; width: 14; height: parent.height - 2 * slip.border.width; color: slip.modelData.colour }
                    Sign { x: 34; anchors.verticalCenter: parent.verticalCenter; size: 72; name: slip.modelData.open ? slip.modelData.sign : "schloss"; light: slip.on }
                    Txt { x: 122; y: 20; width: 480; role: "strong"; text: I18n.tr(slip.modelData.title); color: slip.on ? Look.C.card : Look.C.ink; wrapMode: Text.NoWrap; elide: Text.ElideRight }
                    Txt { x: 122; y: 72; width: 480; size: 28; text: I18n.tr(slip.modelData.sub); color: slip.on ? Look.C.card : Look.C.soft; wrapMode: Text.NoWrap; elide: Text.ElideRight }
                    MouseArea { id: tap; anchors.fill: parent; onClicked: page.point(slip.modelData.key) }
                }
            }
        }
        Txt { visible: page.pin === null && page.pins.length > 0; x: 680; y: 40; width: 800; color: Look.C.soft; text: I18n.tr("Tippe links auf einen Zettel.") }
        Item {
            visible: page.pin !== null
            x: 640; width: 884; height: 1590
            readonly property var card: page.pin ? page.pin.card : null
            readonly property var row: page.pin ? page.pin.row : null
            id: sheet
            Rectangle { anchors.fill: parent; color: Look.C.card; border.width: 4; border.color: Look.C.ink }
            Rectangle { x: 4; y: 4; width: parent.width - 8; height: 20; color: page.pin ? page.pin.colour : "transparent" }
            Sign { x: 28; y: 44; size: 96; name: page.pin ? page.pin.sign : "" }
            Txt { x: 148; y: 44; width: 710; role: "head"; text: I18n.tr(sheet.card ? sheet.card.title : sheet.row ? sheet.row.name : ""); maximumLineCount: 1; elide: Text.ElideRight }
            Txt { x: 148; y: 98; width: 710; size: 29; color: Look.C.soft; text: I18n.tr(sheet.card ? sheet.card.faction.name + (sheet.card.left !== "" ? " · " + sheet.card.left : "") + (sheet.card.series !== "" ? " · " + sheet.card.series : "") : sheet.row ? sheet.row.at + " von " + sheet.row.of + " erledigt" : ""); wrapMode: Text.NoWrap; elide: Text.ElideRight }
            // Offer
            Column {
                visible: sheet.card !== null
                x: 28; y: 170; width: 828; spacing: 22
                Row {
                    spacing: 24
                    Portrait { visible: sheet.card !== null && !!sheet.card.who; width: 268; height: 332; face: sheet.card && sheet.card.who ? sheet.card.who.id : "" }
                    Txt { width: sheet.card && sheet.card.who ? 536 : 828; height: Math.max(332, implicitHeight); role: "quote"; size: 36; text: I18n.tr(sheet.card ? sheet.card.text : "") }
                }
                Row {
                    spacing: 16
                    Sign { size: 60; name: sheet.card ? "auftrag-" + sheet.card.kind : "" }
                    Txt { width: 750; height: Math.max(60, implicitHeight); verticalAlignment: Text.AlignVCenter; role: "strong"; text: I18n.tr(sheet.card ? sheet.card.where + " · " + sheet.card.level + " · " + sheet.card.danger.text : "") }
                }
                Goals { width: parent.width; goals: sheet.card ? sheet.card.goals : [] }
                Txt { visible: text !== ""; width: parent.width; size: 29; color: Look.C.soft; text: I18n.tr(sheet.card ? sheet.card.hint : "") }
                Txt { visible: text !== ""; width: parent.width; size: 30; color: Look.C.tone; text: I18n.tr(sheet.card && sheet.card.extra ? "Zusatz: " + sheet.card.extra.text + " (" + sheet.card.extra.bonus + ")" : "") }
                Txt { visible: text !== ""; width: parent.width; size: 29; color: Look.C.rust; text: I18n.tr(sheet.card ? sheet.card.amends : "") }
                Rectangle { width: parent.width; height: 3; color: Look.C.dim }
                Txt { width: parent.width; role: "label"; text: I18n.tr("Lohn") }
                Reward { width: parent.width; lines: sheet.card ? sheet.card.reward : [] }
                Txt { visible: sheet.row !== null; width: parent.width; size: 29; color: Look.C.soft; text: I18n.tr(sheet.row ? sheet.row.prizeText : "") }
            }
            // Series that is not yet open or already over
            Column {
                visible: sheet.card === null && sheet.row !== null
                x: 28; y: 180; width: 828; spacing: 24
                Txt { width: parent.width; role: "quote"; text: I18n.tr(sheet.row ? sheet.row.text : "") }
                Txt { visible: text !== ""; width: parent.width; text: I18n.tr(sheet.row && !sheet.row.over ? "Als Nächstes: «" + sheet.row.next + "»" : "") }
                Txt { visible: text !== ""; width: parent.width; role: "strong"; color: Look.C.rust; text: I18n.tr(sheet.row ? sheet.row.reason : "") }
                Txt { width: parent.width; color: Look.C.soft; text: I18n.tr(sheet.row ? sheet.row.prizeText : "") }
            }
            Key {
                objectName: "journal.annehmen"; visible: sheet.card !== null; x: 28; anchors.bottom: parent.bottom; anchors.bottomMargin: 28; width: 828; height: 120; kind: "main"; text: "Annehmen"; sub: page.board ? page.board.running + " von " + page.board.most + " Aufträgen laufen" : ""
                enabled: page.board !== null && page.board.can; reason: page.board ? page.board.reason : ""
                onClicked: page.accept()
            }
        }
        Txt { y: 1608; width: parent.width; height: 100; verticalAlignment: Text.AlignVCenter; size: 28; color: Look.C.soft; text: I18n.tr(page.board ? page.board.note : "") }
    }

    // ---- Factions
    Column {
        visible: page.part === "leute"
        y: 120; width: parent.width; spacing: 16
        Repeater {
            model: page.view && page.part === "leute" ? page.view.factions : []
            Rectangle {
                id: folk
                required property var modelData
                width: 1524; height: 412; color: Look.C.card; border.width: 4; border.color: Look.C.ink
                Rectangle { x: 4; y: 4; width: 172; height: parent.height - 8; color: folk.modelData.colour }
                Sign { x: 30; y: 24; size: 120; name: "fraktion-" + folk.modelData.id; light: true }
                Txt { x: 4; y: 168; width: 172; horizontalAlignment: Text.AlignHCenter; role: "strong"; size: 30; color: Look.C.card; text: I18n.tr(folk.modelData.rankName); wrapMode: Text.NoWrap }
                Txt { x: 4; y: 214; width: 172; horizontalAlignment: Text.AlignHCenter; role: "num"; size: 32; color: Look.C.card; text: I18n.tr(folk.modelData.repText); wrapMode: Text.NoWrap }
                Txt { x: 204; y: 16; width: 860; role: "head"; text: I18n.tr(folk.modelData.name); wrapMode: Text.NoWrap }
                Txt { x: 204; y: 72; width: 880; height: 130; role: "quote"; size: 34; text: I18n.tr(folk.modelData.line); maximumLineCount: 3; elide: Text.ElideRight }
                Meter { x: 204; y: 214; width: 420; height: 36; value: folk.modelData.share; tone: folk.modelData.colour }
                Txt { x: 644; y: 206; width: 440; height: 52; verticalAlignment: Text.AlignVCenter; size: 28; text: I18n.tr(folk.modelData.next ? folk.modelData.next.text : "Höher geht es nicht"); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                Txt { x: 204; y: 268; width: 880; size: 29; text: I18n.tr(folk.modelData.effects.join(" · ")); maximumLineCount: 2; elide: Text.ElideRight; color: folk.modelData.hostile ? Look.C.bad : Look.C.ink }
                Txt { x: 204; y: 350; width: 880; size: 28; color: Look.C.soft; text: I18n.tr(folk.modelData.rival.text); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                Row {
                    x: 1108; y: 22; spacing: 16
                    Repeater {
                        model: folk.modelData.people
                        Column {
                            required property var modelData
                            width: 190; spacing: 6
                            Portrait { width: 190; height: 236; face: parent.modelData.id }
                            Txt { width: 190; horizontalAlignment: Text.AlignHCenter; role: "strong"; size: 28; text: I18n.tr(parent.modelData.name); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                        }
                    }
                }
                Txt { x: 1108; y: 326; width: 396; height: 70; horizontalAlignment: Text.AlignHCenter; verticalAlignment: Text.AlignVCenter; size: 28; color: Look.C.soft; text: I18n.tr(Look.tie("Geschichte «" + folk.modelData.series.name + "»: " + folk.modelData.series.at + " von " + folk.modelData.series.of + " Aufträgen")) }
            }
        }
    }
}
