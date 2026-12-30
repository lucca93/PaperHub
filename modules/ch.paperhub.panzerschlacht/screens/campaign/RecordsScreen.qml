import QtQuick
import PaperHub 1.5
import PaperHub.Host 1.0
import "../../parts"
import "../../parts/campaign"
import "../../parts/campaign/style.mjs" as Style
import "../../parts/campaign/einsatz.mjs" as Einsatz
import "../../parts/campaign/recordview.mjs" as View
import "../../rules/campaign/awards.mjs" as Awards
import "../../rules/campaign/perks.mjs" as Perks

// File of the company: awards, records, statistics, collection, ranks. Only shows, changes nothing.
// given.tab: "auszeichnungen" | "rekorde" | "statistik" | "sammlung" | "raenge"
// Reports go("garage", { uid }), go("haendler", { area, slot, id }) and go("werkstatt", { uid, slot }) from the collection.
Item {
    id: page
    property var profile
    property var given: ({})
    property string message
    property string mood: "info"
    property var gained: null
    property bool locked: false
    property var keyboard
    property var dialog
    signal act(var action)
    signal go(string page, var given)
    signal back()
    signal pauseRequested()

    width: 2160; height: 1620
    readonly property string scene: [view.kind, view.sheet].join()

    property string tab: "auszeichnungen"
    property var parts: ({ auszeichnungen: "alle", rekorde: "rekorde", statistik: "gesamt", sammlung: "fahrzeuge" })   // selected part per tab
    property var sheets: ({})           // sheet per tab and part
    // The view and its rows are created together, so that switching never puts rows of the new one into the old view
    readonly property var view: gather()
    readonly property string part: view.part
    readonly property int sheetNumber: view.sheet
    readonly property int sheetCount: view.sheets

    readonly property var tally: profile ? View.awardTally(profile) : ({ now: 0, total: 0 })
    readonly property var rank: profile ? Perks.rankProgress(profile.xp) : null

    // The file triggers nothing. A message here only concerns saving and takes the place of the heading.
    readonly property string heading: message !== "" ? message : tab === "auszeichnungen" ? tally.now + " von " + tally.total + " Auszeichnungen erreicht"
        : tab === "rekorde" ? "Deine besten Werte aus allen Gefechten"
        : tab === "statistik" ? (part === "fahrzeuge" ? "Verkaufte Panzer zählen nur noch in der Gesamtzahl" : "Alle Gefechte seit der Gründung der Kompanie")
        : view.note
    readonly property var choices: tab === "auszeichnungen" ? [{ value: "alle", text: "Alle" }].concat(Awards.GROUPS.map(group => ({ value: group.id, text: group.name })))
        : tab === "rekorde" ? [{ value: "rekorde", text: "Rekorde" }, { value: "missionen", text: "Beste Werte je Mission" }]
        : tab === "statistik" ? [{ value: "gesamt", text: "Gesamt" }, { value: "fahrzeuge", text: "Je Panzer" }, { value: "geschosse", text: "Je Geschoss" }]
        : [{ value: "fahrzeuge", text: "Fahrzeuge" }, { value: "teile", text: "Seltene Teile" }]

    onGivenChanged: openWish()
    Component.onCompleted: openWish()

    function gather() {
        const part = parts[tab] || "", kind = part === "" || tab === "auszeichnungen" ? tab : tab + "." + part
        let list = [], per = 12, note = ""
        if (!profile) list = []
        else if (kind === "auszeichnungen") list = View.awardList(profile, part)
        else if (kind === "rekorde.rekorde") { list = View.recordRows(profile); per = 10 }
        else if (kind === "rekorde.missionen") { list = View.missionRows(profile); per = 10 }
        else if (kind === "statistik.gesamt") list = View.statTiles(profile)
        else if (kind === "statistik.fahrzeuge") { list = View.vehicleRows(profile); per = 6 }
        else if (kind === "statistik.geschosse") { list = Awards.shellRows(profile); per = 16 }
        else if (tab === "sammlung") {
            const cars = View.vehicleCards(profile), rare = View.partCards(profile), owned = all => all.filter(entry => entry.owned).length + " von " + all.length
            list = part === "fahrzeuge" ? cars : rare
            note = owned(cars) + " Fahrzeugen und " + owned(rare) + " seltenen Teilen in deinem Besitz"
        } else { list = View.rankRows(profile); per = 20 }
        const sheet = Style.validPage(sheets[tab + "." + part] || 0, list.length, per)
        return { kind: kind, part: part, sheet: sheet, sheets: Style.pageCount(list.length, per), rows: Style.pageOf(list, sheet, per), empty: list.length === 0, note: note }
    }
    /** Rows for one view, empty for any other. */
    function rowsOf(kind) {
        return view.kind === kind ? view.rows : []
    }
    function openWish() {
        if (given && ["auszeichnungen", "rekorde", "statistik", "sammlung", "raenge"].indexOf(given.tab) >= 0) tab = given.tab
    }
    function pickPart(value) {
        const next = Object.assign({}, parts)
        next[tab] = value
        parts = next
    }
    function turn(number) {
        const next = Object.assign({}, sheets)
        next[tab + "." + part] = number
        sheets = next
    }
    /** Where an item of the collection leads, null = nowhere. */
    function wayOf(entry) {
        if (entry.sale) return { page: "haendler", given: entry.slot === undefined ? { area: "panzer", id: entry.id } : { area: View.shopArea(entry.slot), slot: entry.slot, id: entry.id } }
        if (entry.uid === 0) return null
        return entry.slot === undefined ? { page: "garage", given: { uid: entry.uid } } : { page: "werkstatt", given: { uid: entry.uid, slot: entry.slot, id: entry.id } }
    }

    Ground { }
    TopBar {
        title: "Akte"
        note: page.profile ? page.profile.name : ""
        areas: page.profile ? Einsatz.areasOf(page.profile) : []
        current: "akte"
        money: page.profile ? page.profile.money : -1
        rank: page.rank
        onBack: page.back()
        onPauseRequested: page.pauseRequested()
        onGo: target => page.go(target, {})
    }

    Rectangle { x: 40; y: 290; width: 2080; height: 1310; bottomLeftRadius: 12; bottomRightRadius: 12; color: Style.C.sandLight; border.color: Style.C.ink; border.width: 4 }
    Tabs {
        objectName: "tab"
        x: 40; y: 180; width: 2080
        value: page.tab
        options: [
            { value: "auszeichnungen", text: "Auszeichnungen", sign: "star" }, { value: "rekorde", text: "Rekorde", sign: "crown" },
            { value: "statistik", text: "Statistik", sign: "power" }, { value: "sammlung", text: "Sammlung", sign: "garage" }, { value: "raenge", text: "Rangleiter", sign: "shield" }
        ]
        onPicked: value => page.tab = value
    }
    Segment {
        objectName: "part"
        gap: 12
        visible: page.tab !== "raenge"
        x: 68; y: 304; width: 1360
        title: page.heading
        options: page.choices
        value: page.part
        onPicked: value => page.pickPart(value)
    }
    Pager {
        objectName: "pager"
        x: 1492; y: 346; width: 600
        page: page.sheetNumber
        pages: page.sheetCount
        onTurned: number => page.turn(number)
    }

    // --- Content ---

    Loader {
        id: stage
        objectName: "stage"
        x: 68; y: 476; width: 2024; height: 1096
        sourceComponent: !page.profile ? null : ({
            "auszeichnungen": awardGrid, "rekorde.rekorde": recordGrid, "rekorde.missionen": missionTable, "statistik.gesamt": totals,
            "statistik.fahrzeuge": vehicleTable, "statistik.geschosse": shellTable, "sammlung.fahrzeuge": carGrid, "sammlung.teile": partGrid, "raenge": ladder
        })[page.view.kind]
    }

    Component {
        id: awardGrid
        Grid {
            columns: 3; columnSpacing: 20; rowSpacing: 20
            Repeater {
                model: page.rowsOf("auszeichnungen")
                AwardCard {
                    required property var modelData
                    objectName: "award." + modelData.id
                    entry: modelData
                    icon: View.awardIcon(modelData.id, modelData.group)
                }
            }
        }
    }
    Component {
        id: recordGrid
        Grid {
            columns: 2; columnSpacing: 20; rowSpacing: 21
            Repeater {
                model: page.rowsOf("rekorde.rekorde")
                RecordTile {
                    required property var modelData
                    objectName: "record." + modelData.id
                    icon: modelData.icon; label: modelData.name; note: modelData.note; value: modelData.value; crowns: modelData.crowns; place: modelData.place
                }
            }
        }
    }

    // column header and cells of the tables
    component Head: Label { height: 60; font.pixelSize: 28; font.variableAxes: ({ wght: 700, wdth: 80 }); color: Style.C.sandLight; horizontalAlignment: Text.AlignRight }
    component Cell: Label { font.pixelSize: 32; font.variableAxes: ({ wght: 700, wdth: 80 }); horizontalAlignment: Text.AlignRight; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28 }
    component Empty: Column {
        property string text
        property string icon
        width: 1100; x: 462; y: 260
        spacing: 30
        Image { anchors.horizontalCenter: parent.horizontalCenter; width: 160; height: 160; opacity: 0.5; source: Qt.resolvedUrl("../../art/campaign/" + parent.icon + ".svg"); sourceSize: Qt.size(160, 160) }
        Label { width: parent.width; horizontalAlignment: Text.AlignHCenter; wrapMode: Text.WordWrap; font.pixelSize: 38; text: I18n.tr(parent.text) }
    }

    Component {
        id: missionTable
        Item {
            Empty { visible: page.view.empty; icon: "type-duell"; text: "Gewinne eine Mission. Danach stehen hier die wenigsten Züge, die beste Trefferquote und der kleinste Verlust an Lebenspunkten." }
            Rectangle {
                visible: !page.view.empty
                width: 2024; height: 60; radius: 8
                color: Style.C.steelDark
                Head { x: 24; width: 300; horizontalAlignment: Text.AlignLeft; text: I18n.tr("Mission") }
                Head { x: 880; width: 170; horizontalAlignment: Text.AlignLeft; text: I18n.tr("Sterne") }
                Head { x: 1040; width: 220; text: I18n.tr("Gewonnen") }
                Head { x: 1290; width: 210; text: I18n.tr("Wenigste Züge") }
                Head { x: 1530; width: 210; text: I18n.tr("Beste Quote") }
                Head { x: 1770; width: 230; text: I18n.tr("Kleinster Verlust") }
            }
            Repeater {
                model: page.rowsOf("rekorde.missionen")
                Rectangle {
                    required property var modelData
                    required property int index
                    objectName: "mission." + modelData.id
                    y: 66 + index * 103; width: 2024; height: 97; radius: 8
                    color: index % 2 ? Style.C.sandLight : Style.C.white
                    border.color: Style.C.sandLine
                    border.width: 2
                    NameLabel { x: 24; y: 6; width: 830; size: 38; text: I18n.tr(parent.modelData.name) }
                    Label { x: 24; y: 52; height: 38; font.pixelSize: 28; font.variableAxes: ({ wght: 500, wdth: 82 }); color: Style.C.muted; text: I18n.tr(parent.modelData.region) }
                    Pips { x: 880; anchors.verticalCenter: parent.verticalCenter; shape: "stern"; size: 44; total: 3; count: parent.modelData.stars }
                    Cell { x: 1040; width: 220; height: parent.height; text: I18n.format("%1 von %2", [parent.modelData.wins, parent.modelData.tries]) }
                    Cell { x: 1290; width: 210; height: parent.height; text: I18n.tr(parent.modelData.turns) }
                    Cell { x: 1530; width: 210; height: parent.height; text: I18n.tr(parent.modelData.hits) }
                    Cell { x: 1770; width: 230; height: parent.height; text: I18n.tr(parent.modelData.taken) }
                }
            }
        }
    }
    Component {
        id: totals
        Item {
            Row {
                spacing: 20
                Repeater {
                    model: View.headlines(page.profile)
                    Rectangle {
                        id: big
                        required property var modelData
                        objectName: "headline." + modelData.id
                        width: 491; height: 272; radius: 12
                        color: Style.C.steelDark
                        border.color: Style.C.ink
                        border.width: 4
                        Image { x: 24; y: 22; width: 64; height: 64; source: Qt.resolvedUrl("../../art/campaign/" + big.modelData.icon + ".svg"); sourceSize: Qt.size(64, 64) }
                        Title { x: 106; y: 26; width: parent.width - x - 20; size: 38; color: Style.C.sand; text: I18n.tr(big.modelData.label) }
                        Title { visible: big.modelData.crowns < 0; x: 24; y: 88; width: parent.width - 48; size: 84; color: Style.C.white; text: I18n.tr(big.modelData.value) }
                        Money { visible: big.modelData.crowns >= 0; x: 24; y: 98; onDark: true; size: 68; amount: Math.max(0, big.modelData.crowns) }
                        Label { x: 24; y: 192; width: parent.width - 48; height: 38; font.pixelSize: 32; font.variableAxes: ({ wght: 550, wdth: 80 }); fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; color: Style.C.sandLight; text: I18n.tr(big.modelData.note) }
                        Bar { visible: big.modelData.share >= 0; x: 24; y: 232; width: parent.width - 48; height: 22; tone: Style.C.yellow; share: Math.max(0, big.modelData.share) }
                    }
                }
            }
            Grid {
                y: 296
                columns: 3; columnSpacing: 20; rowSpacing: 20
                Repeater {
                    model: page.rowsOf("statistik.gesamt")
                    RecordTile {
                        required property var modelData
                        width: 661; height: 185
                        stacked: true
                        icon: modelData.icon; label: modelData.label; value: modelData.value
                    }
                }
            }
        }
    }
    Component {
        id: vehicleTable
        Item {
            Rectangle {
                width: 2024; height: 60; radius: 8
                color: Style.C.steelDark
                Head { x: 300; width: 400; horizontalAlignment: Text.AlignLeft; text: I18n.tr("Panzer") }
                Head { x: 800; width: 200; text: I18n.tr("Einsätze") }
                Head { x: 1030; width: 220; text: I18n.tr("Siege") }
                Head { x: 1280; width: 200; text: I18n.tr("Gegner") }
                Head { x: 1510; width: 230; text: I18n.tr("Schaden") }
                Head { x: 1770; width: 230; text: I18n.tr("Erlitten") }
            }
            Repeater {
                model: page.rowsOf("statistik.fahrzeuge")
                Rectangle {
                    id: line
                    required property var modelData
                    required property int index
                    readonly property bool current: page.profile.active === modelData.uid
                    objectName: "vehicle." + modelData.uid
                    y: 66 + index * 172; width: 2024; height: 166; radius: 8
                    color: index % 2 ? Style.C.sandLight : Style.C.white
                    border.color: current ? Style.C.ink : Style.C.sandLine
                    border.width: current ? 5 : 2
                    TankArt { x: 40; y: 40; width: 196; height: 116; look: line.modelData.look }
                    NameLabel { x: 300; y: 20; width: 490; size: 38; text: I18n.tr(Theme.unbroken(line.modelData.name)) }
                    Label { x: 300; y: 76; width: 490; height: 38; font.pixelSize: 28; font.variableAxes: ({ wght: 500, wdth: 82 }); color: Style.C.muted; text: I18n.tr(line.modelData.type + ", " + line.modelData.klass) }
                    Label { visible: line.current; x: 300; y: 114; height: 38; font.pixelSize: 28; font.variableAxes: ({ wght: 750, wdth: 82 }); text: I18n.tr("Im Einsatz") }
                    Cell { x: 800; width: 200; height: parent.height; font.pixelSize: 38; text: I18n.tr(Style.money(line.modelData.missions)) }
                    Cell { x: 1030; y: 20; width: 220; height: 60; font.pixelSize: 38; text: I18n.tr(Style.money(line.modelData.wins)) }
                    Bar { x: 1080; y: 100; width: 170; share: line.modelData.share }
                    Cell { x: 1280; width: 200; height: parent.height; font.pixelSize: 38; text: I18n.tr(Style.money(line.modelData.kills)) }
                    Cell { x: 1510; width: 230; height: parent.height; font.pixelSize: 38; text: Style.money(line.modelData.damage) + " " + I18n.tr("LP") }
                    Cell { x: 1770; width: 230; height: parent.height; font.pixelSize: 38; text: Style.money(line.modelData.taken) + " " + I18n.tr("LP") }
                }
            }
        }
    }
    Component {
        id: shellTable
        Grid {
            columns: 2; columnSpacing: 20; rowSpacing: 11
            flow: Grid.TopToBottom
            rows: 8
            Repeater {
                model: page.rowsOf("statistik.geschosse")
                Rectangle {
                    id: shot
                    required property var modelData
                    readonly property bool idle: modelData.shots === 0
                    objectName: "shell." + modelData.id
                    width: 1002; height: 127; radius: 10
                    color: idle ? Style.C.sandLight : Style.C.white
                    border.color: idle ? Style.C.line : Style.C.ink
                    border.width: 3
                    Image { x: 24; anchors.verticalCenter: parent.verticalCenter; width: 84; height: 84; opacity: shot.idle ? 0.4 : 1; source: Qt.resolvedUrl("../../art/campaign/shell-" + shot.modelData.id + ".svg"); sourceSize: Qt.size(84, 84) }
                    NameLabel { x: 132; y: 14; width: 560; size: 38; color: shot.idle ? Style.C.muted : Style.C.ink; text: I18n.tr(shot.modelData.name) }
                    Bar { visible: shot.modelData.quote >= 0; x: 132; y: 76; width: 560; share: Math.max(0, shot.modelData.quote) }
                    Label { visible: shot.modelData.quote < 0; x: 132; y: 68; height: 42; font.pixelSize: 32; font.variableAxes: ({ wght: 500, wdth: 82 }); color: Style.C.muted; text: I18n.tr(shot.idle ? "Noch nie verschossen" : "Richtet keinen Schaden an") }
                    Cell { visible: !shot.idle; x: 712; y: 12; width: 266; height: 56; font.pixelSize: 38; text: I18n.tr(shot.modelData.shots === 1 ? "1 Schuss" : Style.money(shot.modelData.shots) + " Schüsse") }
                    Cell { objectName: "quote"; visible: shot.modelData.quote >= 0; x: 712; y: 68; width: 266; height: 44; font.pixelSize: 32; text: I18n.format("%1 % Treffer", [Math.round(100 * shot.modelData.quote)]) }
                }
            }
        }
    }
    component Pieces: Grid {
        id: pieces
        property string kind
        columns: 4; columnSpacing: 20; rowSpacing: 21
        Repeater {
            model: page.rowsOf(pieces.kind)
            CollectCard {
                required property var modelData
                readonly property var way: page.wayOf(modelData)
                objectName: "piece." + modelData.id
                entry: modelData
                leads: way !== null
                onClicked: { page.go(way.page, way.given); Input.hold(500) }
            }
        }
    }
    Component { id: carGrid; Pieces { kind: "sammlung.fahrzeuge" } }
    Component { id: partGrid; Pieces { kind: "sammlung.teile" } }
    Component {
        id: ladder
        Item {
            y: -160
            Rectangle {
                y: 0; width: 2024; height: 132; radius: 12
                color: Style.C.steelDark
                border.color: Style.C.ink
                border.width: 4
                Title { x: 32; y: 14; width: 900; size: 46; color: Style.C.white; text: I18n.tr(page.rank.last ? "Höchster Rang erreicht" : "Noch " + Style.money(page.rank.to - page.rank.xp) + " Erfahrung bis " + Perks.RANKS[page.rank.rank].name) }
                Label { x: 32; y: 78; height: 40; font.pixelSize: 32; font.variableAxes: ({ wght: 550, wdth: 82 }); color: Style.C.sand; text: I18n.tr(page.message !== "" ? page.message : "Jeder Rang bringt einen Fertigkeitspunkt, viele auch neue Ware beim Händler.") }
                // Number and bar count the same: the way from the current to the next rank
                Label { objectName: "rank.way"; x: 1130; y: 16; width: 860; height: 44; horizontalAlignment: Text.AlignRight; font.pixelSize: 32; font.variableAxes: ({ wght: 700, wdth: 80 }); color: Style.C.white; text: I18n.tr(page.rank.last ? Style.money(page.rank.xp) + " Erfahrung" : Style.money(page.rank.xp - page.rank.from) + " von " + Style.money(page.rank.to - page.rank.from) + " bis zum nächsten Rang") }
                Bar { x: 1130; y: 72; width: 860; height: 36; tone: Style.C.yellow; share: page.rank.share }
            }
            Grid {
                y: 152
                columns: 2; columnSpacing: 20; rowSpacing: 10
                rows: 10
                flow: Grid.TopToBottom
                Repeater {
                    model: page.rowsOf("raenge")
                    RankStep {
                        required property var modelData
                        objectName: "rank." + modelData.rank
                        entry: modelData
                    }
                }
            }
        }
    }
}
