import QtQuick
import PaperHub 1.4
import PaperHub.Host 1.0
import "../../parts"
import "../../parts/campaign"
import "../../parts/campaign/style.mjs" as Style
import "../../parts/campaign/einsatz.mjs" as Einsatz
import "../../parts/campaign/workbench.mjs" as Bench
import "../../rules/campaign/fleet.mjs" as Fleet
import "../../rules/campaign/perks.mjs" as Perks
import "../../rules/campaign/profile.mjs" as Profile
import "../../rules/campaign/shop.mjs" as Shop
import "../../rules/campaign/vehicles.mjs" as Vehicles

// Garage. In the hall stands the selected tank, on the right its stats, its look and its service record, below
// the whole collection with the collector's items still missing.
// given: { uid }. Reports waehlen, umbenennen, wappen, lackieren, reparieren, verkaufen and kaufen (paint) via act().
Item {
    id: page
    property var profile
    property var given: ({})
    property string message
    property string mood: "info"
    property string alarm               // save error, stays as long as it applies
    property var gained: null
    property bool locked: false
    property var keyboard
    property var dialog
    signal act(var action)
    signal go(string page, var given)
    signal back()
    signal pauseRequested()

    width: 2160; height: 1620

    property string picked              // key of the selected card, empty = from given or the active tank
    property string tab: "werte"        // "werte", "aussehen", "lebenslauf"
    property int leafed: 0      // pages of the collection below, for the cleaning
    readonly property string scene: [tab, leafed].join()
    property bool crested: false        // panel with the emblems open
    property var trial: null            // foreign pattern in the preview: { kind, id }
    property string asking              // "reparieren", "verkaufen", "lack"
    property bool heard: true

    readonly property var cards: profile ? Bench.garageCards(profile) : []
    readonly property string home: !profile ? "" : "own" + (given && given.uid && Profile.vehicleOf(profile, given.uid) ? given.uid : profile.active)
    readonly property var card: {
        let first = null
        for (const entry of cards) {
            if (entry.key === picked) return entry
            if (entry.key === home) first = entry
        }
        return first
    }
    readonly property bool missing: card !== null && card.kind === "missing"
    readonly property var own: card !== null && card.kind === "own" ? Profile.vehicleOf(profile, card.uid) : null
    readonly property var vehicle: card !== null ? card.vehicle : null
    readonly property var stats: !vehicle ? null : own ? Bench.statsNow(profile, own) : Fleet.statsOf(vehicle, Fleet.startLoadout(vehicle), profile.perks, null)
    readonly property bool active: own !== null && profile.active === own.uid
    readonly property string block: own ? Bench.blockOf(profile, own.uid, locked) : ""
    readonly property var repair: own ? Bench.repairOf(profile, own) : null
    readonly property var options: own ? Bench.paintOptions(profile, own) : null
    readonly property var swatch: {
        if (!options || !trial) return null
        for (const entry of options[trial.kind]) if (entry.id === trial.id) return entry
        return null
    }
    readonly property var look: {
        if (!card) return null
        if (!own || !trial || tab !== "aussehen") return card.look
        const next = Object.assign({}, card.look)
        next[trial.kind] = trial.id
        return next
    }
    readonly property string keep: own ? Shop.canSell(profile, "vehicle", own.uid) : ""

    function pick(entry) {
        if (entry.kind === "shop") return go("haendler", { area: "panzer" })
        picked = entry.key
        crested = false
        trial = null
        heard = false
    }
    function send(action) {
        act(action)
        heard = true
    }
    function show(name) {
        tab = name
        trial = null
        heard = false
        Input.hold(300)
    }
    function rename() {
        const uid = own.uid
        keyboard.open({ title: "Name des Panzers", value: own.name, placeholder: vehicle.name, maximum: Profile.NAME_LIMIT }, name => {
            if (name !== null) send({ type: "umbenennen", uid: uid, name: name })
            Input.hold(500)
        })
    }
    function confirm() {
        const job = asking, uid = own.uid
        asking = ""
        if (job === "reparieren") send(repair.share < 1 ? { type: "reparieren", uid: uid, to: repair.share } : { type: "reparieren", uid: uid })
        else if (job === "verkaufen") {
            send({ type: "verkaufen", kind: "vehicle", uid: uid })
            if (!Profile.vehicleOf(profile, uid)) { picked = "own" + profile.active; tab = "werte" }
        } else if (job === "lack") {
            const kind = trial.kind, id = trial.id, action = { type: "lackieren", uid: uid }
            action[kind] = id
            send({ type: "kaufen", kind: kind, id: id, count: 1 })
            // Only what really belongs to you now is painted
            if (profile.unlocked[kind === "paint" ? "paints" : "camos"].includes(id)) { send(action); trial = null }
        }
        Input.hold(600)
    }
    onMessageChanged: heard = true

    Rectangle { anchors.fill: parent; color: Style.C.stone }
    // The stage of the picture stands in the middle of the free space left of the panel.
    Image { y: 148; width: 1440; height: 1040; sourceClipRect: Qt.rect(360, 60, 1440, 1040); source: Qt.resolvedUrl("../../art/campaign/scene-garage.png") }
    TopBar {
        title: "Garage"
        note: "Wählen, pflegen, umbauen"
        areas: page.profile ? Einsatz.areasOf(page.profile) : []
        current: "garage"
        money: page.profile ? page.profile.money : -1
        rank: page.profile ? Perks.rankProgress(page.profile.xp) : null
        onBack: page.back()
        onPauseRequested: page.pauseRequested()
        onGo: target => page.go(target, {})
    }

    // --- Hall ---
    Rectangle { y: 1062; width: parent.width; height: 140; color: Style.C.steelDark }     // pedestal of the buttons
    Rectangle {
        visible: page.missing
        x: 190; y: 330; width: 1060; height: 658
        color: Style.C.plan
        border.color: Style.C.ink
        border.width: 8
        Rectangle { anchors.fill: parent; anchors.margins: 18; color: "transparent"; border.color: Style.C.planLine; border.width: 3 }
    }
    TankArt {
        objectName: "stage"
        x: 720 - width / 2; y: 988 - height - (page.missing ? 36 : 0)
        width: 288 * (page.missing ? 2.7 : 3.15); height: 176 * (page.missing ? 2.7 : 3.15)
        look: page.look
        style: page.missing ? "plan" : "farbe"
        paper: Style.C.plan
    }
    Rectangle {
        x: 20; y: 164; width: 1384; height: 132
        radius: 12
        color: Style.C.steelDark
        border.color: Style.C.ink
        border.width: 4
        Emblem { visible: page.own !== null; x: 16; y: 14; width: 104; emblem: page.profile ? page.profile.emblem : ""; tint: page.own ? page.own.tint : "grau" }
        Sign { visible: page.missing; x: 30; y: 28; width: 76; height: 76; name: "star"; tint: Style.C.yellow }
        NameLabel {
            objectName: "name"
            x: 140; y: 10; width: 560; height: 66
            size: 46
            strength: 800
            color: Style.C.white
            text: I18n.tr(page.card ? Theme.unbroken(page.card.name) : "")
        }
        Label {
            x: 140; y: 76; width: 570; height: 42
            font.pixelSize: 32
            font.variableAxes: ({ wght: 500, wdth: 78 })
            color: Style.C.sand
            text: I18n.tr(page.vehicle ? (page.own && page.own.name !== page.vehicle.name ? page.vehicle.name + " · " : "") + Vehicles.classById(page.vehicle.klass).name : "")
        }
        Column {
            x: 722; y: 14
            Label { height: 40; font.pixelSize: 28; font.variableAxes: ({ wght: 500, wdth: 78 }); color: Style.C.sand; text: I18n.tr("Kampfwert") }
            Label { objectName: "rating"; height: 60; font.pixelSize: 46; font.variableAxes: ({ wght: 800, wdth: 80 }); color: Style.C.white; text: I18n.tr(page.stats ? Fleet.ratingOf(page.stats) : "") }
        }
        Column {
            visible: page.own !== null
            x: 890; y: 14
            Label { height: 40; font.pixelSize: 28; font.variableAxes: ({ wght: 500, wdth: 78 }); color: Style.C.sand; text: I18n.tr("Zustand") }
            Row {
                spacing: 14
                Bar { anchors.verticalCenter: parent.verticalCenter; width: 104; height: 32; share: page.own ? page.own.hp : 0; tone: share < 0.5 ? Style.C.rust : Style.C.olive }
                Label { objectName: "health"; height: 60; font.pixelSize: 38; font.variableAxes: ({ wght: 750, wdth: 76 }); color: Style.C.white; text: I18n.tr(page.own ? Bench.healthText(page.own.hp) : "") }
            }
        }
            }
    // below the name plate, to the right of the notice line
    Key { objectName: "rename"; visible: page.own !== null; x: 792; y: 308; width: 300; onDark: false; enabled: !page.locked; text: "Name ändern"; onClicked: page.rename() }
    Key { objectName: "crest"; visible: page.own !== null; x: 1104; y: 308; width: 300; onDark: false; enabled: !page.locked; text: "Wappen ändern"; onClicked: { page.crested = true; page.heard = false; Input.hold(300) } }
    Notice {
        objectName: "answer"
        x: 20; y: 308; width: page.own !== null ? 748 : 1384
        text: page.heard && page.message !== "" ? page.message : page.alarm !== "" ? page.alarm : page.block
        kind: page.heard && page.message !== "" ? (page.mood === "gut" ? "gut" : page.mood === "warnung" ? "warnung" : "hinweis") : page.alarm !== "" ? "warnung" : "hinweis"
    }
    Plate {
        objectName: "crests"
        visible: page.crested && page.own !== null
        x: 150; y: 420; width: 1090; height: 500
        title: "Wappen der Kompanie"
        rivets: false
        CrestRow {
            objectName: "crest"
            x: (parent.width - width) / 2; y: 6
            emblem: page.profile ? page.profile.emblem : ""
            tint: page.own ? page.own.tint : "blau"
            onPicked: id => { page.crested = false; page.send({ type: "wappen", emblem: id }); Input.hold(500) }
        }
        Key { objectName: "crest.close"; y: parent.height - height; width: 300; onDark: false; text: "Schliessen"; onClicked: { page.crested = false; Input.hold(300) } }
    }
    Row {
        visible: page.own !== null
        x: 20; y: 1076
        spacing: 16
        Key {
            faint: Style.C.steelLight
            objectName: "repair"
            width: 400; height: 108
            enabled: page.own !== null && page.block === "" && page.repair !== null && page.repair.price > 0
            text: page.own && page.own.hp >= 1 ? "Unbeschädigt" : page.repair && page.repair.price === 0 ? "Geld reicht nicht" : "Reparieren"
            onClicked: page.asking = "reparieren"
        }
        Key {
            faint: Style.C.steelLight
            objectName: "activate"
            visible: !page.active
            width: 516; height: 108
            enabled: page.own !== null && !page.active && !page.locked
            text: "Als aktiven Panzer wählen"
            onClicked: { page.send({ type: "waehlen", uid: page.own.uid }); Input.hold(500) }
        }
        // No locked button: this is a piece of information.
        Item {
            objectName: "active"
            visible: page.active
            width: 516; height: 108
            Row {
                anchors.centerIn: parent
                spacing: 18
                Sign { anchors.verticalCenter: parent.verticalCenter; width: 48; height: 48; name: "check"; tint: Style.C.yellow }
                Label { height: 60; font.pixelSize: 38; font.variableAxes: ({ wght: 750, wdth: 82 }); color: Style.C.white; text: I18n.tr("Dein aktiver Panzer") }
            }
        }
        Key { objectName: "workshop"; width: 436; height: 108; tone: "gold"; textSize: 38; text: "Zur Werkstatt"; onClicked: page.go("werkstatt", { uid: page.own.uid }) }
    }
    Key {
        objectName: "mission"
        visible: page.missing && page.card.mission !== ""
        x: 370; y: 1076; width: 700; height: 108
        tone: "gold"
        text: "Mission auf der Karte zeigen"
        onClicked: page.go("karte", { mission: page.card.mission })
    }

    // --- Panel ---
    Tabs {
        id: tabs
        objectName: "tab"
        visible: page.own !== null
        x: 1424; y: 156; width: 708
        options: [{ value: "werte", text: "Werte" }, { value: "aussehen", text: "Aussehen" }, { value: "lebenslauf", text: "Lebenslauf" }]
        value: page.tab
        onPicked: value => page.show(value)
    }
    Rectangle {
        x: 1424; y: page.own ? 266 : 164; width: 708; height: 1184 - y
        bottomLeftRadius: 12; bottomRightRadius: 12
        color: Style.C.sandLight
        border.color: Style.C.ink
        border.width: 4
        Rectangle { visible: page.own !== null; x: 4; width: parent.width - 8; height: 6; color: Style.C.sandLight }

        // Only the open sheet is built. The paint shop alone paints twenty patterns.
        Column {
            objectName: "values"
            visible: page.own !== null && page.tab === "werte"
            x: 24; y: 14; width: 660
            Repeater {
                model: page.stats ? Fleet.describe(page.stats) : []
                StatRow { required property var modelData; width: 660; height: 43; labelWidth: 230; valueWidth: 200; label: modelData.label; value: modelData.text; share: modelData.share }
            }
            // With the stats a full bar is good, with the limits it is not. That is why they stand on their own.
            Item { width: 660; height: 18; Rectangle { y: 7; width: parent.width; height: 4; color: Style.C.ink } }
            Repeater {
                model: page.stats ? Fleet.budgetsOf(page.stats) : []
                BudgetRow { required property var modelData; objectName: "budget." + modelData.key; label: modelData.label; value: modelData.text; note: modelData.note; share: modelData.share; ok: modelData.ok }
            }
            Item { width: 1; height: 8 }
            Repeater {
                model: page.vehicle ? [{ sign: "up", text: page.vehicle.pro, tint: Style.C.green }, { sign: "down", text: page.vehicle.contra, tint: Style.C.red }] : []
                Item {
                    required property var modelData
                    width: 660; height: remark.height + 2
                    Sign { y: 4; width: 30; height: 30; name: parent.modelData.sign; tint: parent.modelData.tint }
                    Label { id: remark; x: 44; width: 616; wrapMode: Text.WordWrap; lineHeight: 0.9; font.pixelSize: 28; font.variableAxes: ({ wght: 600, wdth: 78 }); text: I18n.tr(parent.modelData.text) }
                }
            }
        }
        Loader {
            objectName: "painter"
            active: page.own !== null && page.tab === "aussehen"
            x: 24; y: 14; width: 660
            sourceComponent: PaintPicker {
                options: page.options
                base: page.look ? page.look.paint : "oliv"
                trial: page.trial
                frozen: page.locked
                reason: page.locked ? page.block : ""
                onApplied: (kind, id) => {
                    const action = { type: "lackieren", uid: page.own.uid }
                    action[kind] = id
                    page.trial = null
                    page.send(action)
                }
                onPicked: (kind, id) => { page.trial = kind === "" ? null : { kind: kind, id: id }; page.heard = false }
                onBuying: page.asking = "lack"
            }
        }
        Loader {
            objectName: "career"
            active: page.own !== null && page.tab === "lebenslauf"
            x: 24; y: 24; width: 660; height: 880
            sourceComponent: career
        }
        Loader {
            objectName: "unfound"
            active: page.missing
            x: 32; y: 28; width: 644; height: 960
            sourceComponent: unfound
        }
    }
    Component {
        id: career
        Item {
            Column {
                width: parent.width
                Repeater {
                    model: page.own ? Bench.careerOf(page.own) : []
                    StatRow { required property var modelData; width: 660; height: 62; labelWidth: 420; label: modelData.label; value: modelData.value }
                }
            }
            Rectangle { y: 392; width: parent.width; height: 4; color: Style.C.ink }
            Label {
                y: 412; width: parent.width; height: 190
                verticalAlignment: Text.AlignTop
                wrapMode: Text.WordWrap
                font.pixelSize: 32
                font.variableAxes: ({ wght: 500, wdth: 85 })
                text: I18n.tr(!page.vehicle ? "" : page.vehicle.role + ". " + page.vehicle.note + (page.own && page.own.log.missions === 0 ? " Mit dir war er noch in keinem Gefecht." : ""))
            }
            Rectangle {
                y: 624; width: parent.width; height: 88
                color: Style.C.sand; border.color: Style.C.ink; border.width: 3
                Label { x: 22; height: parent.height; font.pixelSize: 32; font.variableAxes: ({ wght: 600, wdth: 82 }); text: I18n.tr("Verkaufswert") }
                Money { x: parent.width - width - 22; anchors.verticalCenter: parent.verticalCenter; amount: page.own ? Shop.sellPrice(page.profile, "vehicle", page.own.uid) : 0 }
            }
            Label {
                objectName: "keep"
                visible: page.keep !== ""
                y: 730; width: parent.width; height: 120
                verticalAlignment: Text.AlignTop
                wrapMode: Text.WordWrap
                font.pixelSize: 32
                font.variableAxes: ({ wght: 600, wdth: 82 })
                text: I18n.tr(page.keep)
            }
            Key { objectName: "sell"; visible: page.keep === ""; y: 740; width: parent.width; height: 108; onDark: false; enabled: !page.locked; text: "Verkaufen"; onClicked: page.asking = "verkaufen" }
        }
    }
    // missing collector's item
    Component {
        id: unfound
        Item {
            Title { width: parent.width; height: 60; size: 46; text: I18n.tr("Noch nicht gefunden") }
            Label {
                objectName: "hint"
                y: 76; width: parent.width
                wrapMode: Text.WordWrap
                font.variableAxes: ({ wght: 600, wdth: 88 })
                text: I18n.tr(page.missing ? page.card.hint : "")
            }
            Rectangle { y: 330; width: parent.width; height: 4; color: Style.C.ink }
            Column {
                y: 352; width: parent.width
                spacing: 6
                Label { width: parent.width; wrapMode: Text.WordWrap; font.pixelSize: 32; font.variableAxes: ({ wght: 500, wdth: 84 }); text: I18n.tr(page.missing ? page.vehicle.role + ". " + page.vehicle.note : "") }
                Label { width: parent.width; wrapMode: Text.WordWrap; font.pixelSize: 32; font.variableAxes: ({ wght: 500, wdth: 84 }); text: I18n.tr(page.missing ? "Stärke: " + page.vehicle.pro : "") }
                Label { width: parent.width; wrapMode: Text.WordWrap; font.pixelSize: 32; font.variableAxes: ({ wght: 500, wdth: 84 }); text: I18n.tr(page.missing ? "Schwäche: " + page.vehicle.contra : "") }
            }
            Column {
                y: 690; width: parent.width
                Repeater {
                    model: page.missing ? Fleet.describe(page.stats).filter(row => ["hp", "armor", "force", "reach", "ap"].includes(row.key)) : []
                    StatRow { required property var modelData; width: 644; height: 51; labelWidth: 230; valueWidth: 190; label: modelData.label; value: modelData.text; share: modelData.share }
                }
            }
        }
    }

    VehicleStrip {
        id: strip
        objectName: "strip"
        y: 1200
        entries: page.cards
        chosen: page.card ? page.card.key : ""
        title: "Meine Sammlung"
        note: page.profile ? page.profile.vehicles.length + " von " + Profile.VEHICLE_LIMIT + " Plätzen belegt" : ""
        onPicked: entry => page.pick(entry)
        onLeafed: page.leafed += 1
    }

    Loader {
        anchors.fill: parent
        active: page.asking !== "" && page.own !== null
        sourceComponent: ConfirmSheet {
            title: ({ reparieren: "Reparieren", verkaufen: "Panzer verkaufen", lack: "Kaufen und lackieren" })[page.asking] || ""
            text: {
                const name = "«" + Theme.unbroken(page.own.name) + "»"
                if (page.asking === "verkaufen") return name + " verlässt die Garage für immer. Ausrüstung, die du zusätzlich eingebaut hast, kommt ins Lager."
                if (page.asking === "lack") return page.swatch.name + " gehört dir danach für alle Panzer. " + name + " wird sofort lackiert."
                if (page.asking !== "reparieren") return ""
                return page.repair.share < 1 ? "Für alles fehlt das Geld. Deine Kasse reicht, um " + name + " auf " + Bench.healthText(page.repair.share) + " zu bringen."
                    : name + " ist danach wieder ganz."
            }
            confirmText: ({ reparieren: "Reparieren", verkaufen: "Verkaufen", lack: "Kaufen und lackieren" })[page.asking] || ""
            danger: page.asking === "verkaufen"
            cost: page.asking === "verkaufen" ? -Shop.sellPrice(page.profile, "vehicle", page.own.uid) : page.asking === "lack" ? page.swatch.price : page.repair.price
            money: page.profile.money
            side: page.asking === "reparieren" ? "rechts" : "links"
            DeltaRow {
                visible: page.asking === "reparieren"
                width: 920
                label: "Zustand"; from: Bench.healthText(page.own.hp); to: Bench.healthText(page.repair.share); better: 1
            }
            onConfirmed: page.confirm()
            onCanceled: { page.asking = ""; Input.hold(500) }
        }
    }
}
