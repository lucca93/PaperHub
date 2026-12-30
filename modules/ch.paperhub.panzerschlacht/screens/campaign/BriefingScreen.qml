import QtQuick
import PaperHub 1.4
import PaperHub.Host 1.0
import "../../parts"
import "../../parts/campaign"
import "../../parts/campaign/style.mjs" as Style
import "../../parts/campaign/einsatz.mjs" as Einsatz
import "../../rules/campaign/missions.mjs" as Missions
import "../../rules/campaign/vehicles.mjs" as Vehicles
import "../../rules/campaign/fleet.mjs" as Fleet
import "../../rules/campaign/rewards.mjs" as Rewards

// Briefing of a mission: situation map, task, own tank and ammunition. Everything is preset so that
// "Start battle" is possible immediately. Reports begin({ uid, shells }) for buildSetup(),
// act() for "waehlen", "reparieren" and "beladen", go("haendler" | "garage" | "gefecht").
Item {
    id: page
    property var profile
    property var given: ({})            // { mission, sheet, own }: sheet "munition" opens the sheet, own = ammunition loaded there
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
    signal begin(var choice)
    signal remembered(var more)         // adds given for returning to this page

    width: 2160; height: 1620

    readonly property string mission: given && given.mission ? given.mission : ""
    readonly property bool ready: profile !== undefined && profile !== null && Missions.missionById(mission) !== null
    readonly property var entry: Missions.missionById(mission)
    readonly property var brief: ready ? Missions.briefing(profile, mission) : null
    readonly property var tank: ready ? Missions.vehicleFor(profile, entry, profile.active) : null
    readonly property int uid: tank ? tank.uid : 0
    readonly property bool fixed: ready && Einsatz.fixedLoad(profile, mission)
    readonly property bool editable: ready && !fixed && !locked
    readonly property bool loadable: editable && Missions.variantOf(profile, entry).rules.ammoCap !== 0
    property var own: null              // ammunition loaded here { uid, load }, null = as usual
    readonly property var pack: !ready ? ({}) : own !== null && own.uid === uid && !fixed ? Missions.packFor(profile, entry, uid, own.load) : Einsatz.usualLoad(profile, mission, uid)
    readonly property var fit: ready ? Einsatz.fitOf(profile, mission, uid, pack) : null
    readonly property var missing: ready ? Einsatz.missingOf(profile, mission, uid) : []
    readonly property var built: ready ? Missions.buildSetup(profile, mission, { uid: uid, shells: pack }) : { ok: false, reason: "" }
    readonly property string reason: !ready || built.ok || locked ? "" : built.reason      // why it cannot start
    readonly property var figures: ready ? Einsatz.figuresOf(profile, brief, uid, true) : []
    readonly property var rows: ready ? Einsatz.loadRows(profile, mission, uid, pack) : []
    readonly property var repair: ready && !tank.loan ? Einsatz.affordableRepair(profile, tank) : null
    property int chosen: -1             // number in figures
    property string sheet               // "", "panzer", "munition", "reparatur"
    property int leafed: 0              // pages in the panels, for the cleaning
    readonly property string scene: [sheet, leafed].join()

    // A boss has a weak spot that you need to know before loading: it is selected from the start.
    Component.onCompleted: {
        chosen = figures.findIndex(figure => figure.foe >= 0 && brief.foes[figure.foe].boss)
        if (!given || given.sheet !== "munition") return        // back from the trader, loading continues
        own = given.own || null
        if (loadable) sheet = "munition"
    }
    onSheetChanged: if (sheet === "" && given && given.sheet) remembered({ sheet: "", own: null })

    function close() {
        sheet = ""
        Input.hold(500)
    }
    function order(action) {
        sheet = ""
        act(action)
        Input.hold(600)
    }
    function load(next, touched) {
        sheet = ""
        Input.hold(600)
        if (Object.keys(touched).length === 0) return
        own = { uid: uid, load: next }
        // Where the mission limits the number, the choice only applies to this battle
        if (Missions.variantOf(profile, entry).rules.ammoCap === null) act({ type: "beladen", uid: uid, shells: Einsatz.mergedWish(profile, mission, uid, touched) })
    }
    function start() {
        if (!built.ok) return
        Input.hold(600)
        begin({ uid: uid, shells: pack })
    }
    /** Leaves the ammunition sheet without losing the draft. shopping = on to the trader, then back into the sheet */
    function leaveAmmo(shopping) {
        const draft = ammo.item
        load(draft.load, draft.touched)
        if (!shopping) return
        remembered({ sheet: "munition", own: own })
        go("haendler", { area: "munition", fit: true })
    }

    Ground { tone: "sand" }
    TopBar {
        title: page.ready ? page.entry.name : ""
        note: !page.ready ? "" : (page.entry.repeat || page.entry.stages !== null ? "" : "Mission " + page.entry.number + ", ") + page.brief.region + ", " + Einsatz.typeName(page.entry.type)
        areas: page.sheet !== "" ? [] : [{ id: "garage", text: "Garage", sign: "garage" }, { id: "haendler", text: "Händler", sign: "shop" }]
        money: page.profile ? page.profile.money : -1
        onBack: { if (page.sheet === "munition") page.leaveAmmo(false); else if (page.sheet !== "") page.close(); else page.back() }
        onPauseRequested: page.pauseRequested()
        onGo: area => page.go(area, ({}))
    }

    // --- Left: situation and task ---

    Scenery {
        objectName: "scenery"
        x: 40; y: 180; width: 1240; height: 480
        captions: true
        weather: page.ready ? page.brief.weather.id : ""
        land: page.ready ? Missions.variantOf(page.profile, page.entry).land : ""
        figures: page.figures
        chosen: page.chosen
        onPicked: index => page.chosen = index === page.chosen ? -1 : index
    }
    Rectangle {
        visible: page.ready && !notice.visible
        x: 64; y: 204; width: weatherName.width + 104; height: 72
        radius: 8
        color: Style.C.white
        border.color: Style.C.ink
        border.width: 4
        Image { x: 16; y: 8; width: 56; height: 56; source: page.ready ? Qt.resolvedUrl("../../art/campaign/weather-" + page.brief.weather.id + ".svg") : ""; sourceSize: Qt.size(56, 56) }
        Label { id: weatherName; x: 86; height: parent.height; font.pixelSize: 32; font.variableAxes: ({ wght: 700, wdth: 80 }); text: I18n.tr(page.ready ? page.brief.weather.name : "") }
    }
    Notice {
        id: notice
        objectName: "notice"
        x: 60; y: 200; width: 1200
        kind: page.message === "" || page.reason !== "" ? "warnung" : page.mood === "info" ? "hinweis" : page.mood
        text: page.message === "" || page.message === page.reason ? page.reason : page.message + (page.reason === "" ? "" : " " + page.reason)
    }
    Loader {
        x: 40; y: 680; width: 610; height: 920
        active: page.ready
        sourceComponent: FigurePlate { objectName: "figurePlate"; brief: page.brief; figure: page.chosen >= 0 ? page.figures[page.chosen] : null }
    }
    Loader {
        x: 670; y: 680; width: 610; height: 920
        active: page.ready
        sourceComponent: OrderPlate { objectName: "orderPlate"; profile: page.profile; brief: page.brief }
    }

    // --- Right: own tank ---

    Plate {
        id: mine
        objectName: "ownPlate"
        x: 1300; y: 180; width: 820; height: 690
        rivets: false
        head: "oliv"
        title: page.tank ? Theme.unbroken(page.tank.name) : ""
        note: !page.tank ? "" : page.tank.loan ? "Gestellt" : page.tank.name === Vehicles.vehicleById(page.tank.type).name ? "Dein Panzer" : Vehicles.vehicleById(page.tank.type).name

        Rectangle {
            width: 340; height: 224
            color: Style.C.white
            border.color: Style.C.ink
            border.width: 3
            TankArt {
                x: 38; y: 52; width: 264; height: 161
                look: page.tank ? ({ type: page.tank.type, paint: page.tank.paint, camo: page.tank.camo, tint: page.tank.tint, emblem: page.profile.emblem, mounts: Missions.mountsOf(page.tank.loadout) }) : null
            }
        }
        Column {
            x: 364; width: parent.width - x
            spacing: 8
            Label { height: 40; font.pixelSize: 32; font.variableAxes: ({ wght: 550, wdth: 82 }); text: I18n.tr("Für diese Mission") }
            Rectangle {
                objectName: "fit"
                width: parent.width; height: 76
                radius: 8
                color: page.fit && page.fit.grade > 1 ? Style.C.yellow : Style.C.oliveDark
                border.color: Style.C.ink
                border.width: 4
                readonly property color front: page.fit && page.fit.grade > 1 ? Style.C.ink : Style.C.white
                Sign { x: 18; anchors.verticalCenter: parent.verticalCenter; width: 42; height: 42; name: page.fit ? page.fit.mark : ""; tint: parent.front }
                Title { x: 74; width: parent.width - x - 14; height: parent.height; size: 38; color: parent.front; text: I18n.tr(page.fit ? page.fit.word : "") }
            }
            Label { height: 40; font.pixelSize: 32; font.variableAxes: ({ wght: 550, wdth: 82 }); text: I18n.tr(page.tank ? "Zustand " + Math.round(page.tank.hp * 100) + " %" : "") }
            Bar { objectName: "health"; width: parent.width; height: 34; share: page.tank ? page.tank.hp : 0; tone: page.tank && page.tank.hp < 0.5 ? Style.C.red : Style.C.olive }
        }
        Column {
            objectName: "own.reasons"
            y: 240; width: parent.width
            spacing: 6
            Repeater {
                model: page.fit ? page.fit.reasons : []
                GoalRow { required property var modelData; width: parent.width; size: 32; sign: modelData.good ? "check" : "warn"; tint: modelData.good ? Style.C.oliveDark : Style.C.rust; text: modelData.text }
            }
        }
        Label {
            objectName: "own.fixed"
            visible: page.fixed || page.locked
            y: parent.height - height; width: parent.width; height: 100
            wrapMode: Text.WordWrap
            font.pixelSize: 32
            font.variableAxes: ({ wght: 650, wdth: 82 })
            text: I18n.tr(page.locked ? "Ein Gefecht läuft noch. Panzer und Munition lassen sich erst danach ändern." : page.tank && page.tank.loan ? "Dieser Panzer gehört der Kompanie. Schaden kostet dich nichts." : "Im laufenden Turnier bleiben Panzer und Munition dieselben.")
        }
        Key {
            objectName: "own.change"
            visible: page.editable
            y: parent.height - height; width: page.tank && page.tank.hp < 1 ? 372 : parent.width
            onDark: false
            text: "Panzer wechseln"
            onClicked: page.sheet = "panzer"
        }
        Key {
            objectName: "own.repair"
            visible: page.editable && page.tank.hp < 1
            x: 392; y: parent.height - height; width: 372
            onDark: false
            glyph: "plus"
            glyphSize: 38
            text: "Reparieren"
            onClicked: page.sheet = "reparatur"
        }
    }

    // --- Right: ammunition ---

    Plate {
        objectName: "ammoPlate"
        x: 1300; y: 890; width: 820; height: 574
        rivets: false
        title: "Munition"
        note: page.loadable ? "Lager " + Fleet.cargoOf(page.pack) + " von " + page.tank.stats.cargo : ""

        ShellRack { objectName: "ammo.rows"; width: parent.width; rows: page.rows; most: page.missing.length > 0 ? 6 : 8 }
        Notice {
            objectName: "ammo.missing"
            y: 312 - height; width: parent.width
            kind: "warnung"
            text: !page.editable ? "" : page.missing.length > 0 ? "Nicht im Lager: " + page.missing.slice(0, 2).map(row => row.count + " × " + row.name).join(" und ") + (page.missing.length > 2 ? " und weitere" : "") + "."
                : page.rows.length === 1 && page.loadable ? "Nur Standardgeschosse geladen. Sondergeschosse helfen gegen starke Gegner." : ""
        }
        Key {
            objectName: "ammo.change"
            visible: page.loadable
            y: parent.height - height; width: 372
            onDark: false
            text: "Munition ändern"
            onClicked: page.sheet = "munition"
        }
        Key {
            objectName: "ammo.buy"
            visible: page.loadable
            x: 392; y: parent.height - height; width: 372
            onDark: false
            text: "Nachkaufen"
            onClicked: page.go("haendler", page.missing.length > 0 ? { area: "munition", id: page.missing[0].id, fit: true } : { area: "munition", fit: true })
        }
    }

    Key {
        objectName: "begin"
        x: 1300; y: 1484; width: 820
        onDark: false
        tone: "gold"
        glyph: "aim"
        textSize: 46
        enabled: page.locked || page.built.ok
        text: page.locked ? "Zum laufenden Gefecht" : page.fixed && page.profile.cup !== null ? "Nächstes Gefecht beginnen" : "Gefecht beginnen"
        onClicked: { if (page.locked) page.go("gefecht", ({})); else page.start() }
    }

    // --- Panels, "Back" in the header bar closes them ---

    Loader {
        id: ammo
        objectName: "sheet"
        anchors.fill: parent
        active: page.sheet !== ""
        sourceComponent: page.sheet === "panzer" ? tankSheet : page.sheet === "munition" ? ammoSheet : repairSheet
    }
    Component {
        id: tankSheet
        TankSheet {
            profile: page.profile
            mission: page.mission
            uid: page.uid
            onShopWanted: { page.sheet = ""; page.go("haendler", { area: "panzer" }) }
            onPicked: uid => page.order({ type: "waehlen", uid: uid })
            onClosed: page.close()
            onLeafed: page.leafed += 1
        }
    }
    Component {
        id: ammoSheet
        AmmoSheet {
            profile: page.profile
            mission: page.mission
            uid: page.uid
            load: page.pack
            onAccepted: (load, touched) => page.load(load, touched)
            onShopWanted: page.leaveAmmo(true)
            onLeafed: page.leafed += 1
        }
    }
    Component {
        id: repairSheet
        ConfirmSheet {
            readonly property var plan: page.repair !== null ? page.repair : ({ to: 1, price: Rewards.repairPrice(page.profile, page.tank, 1 - page.tank.hp) })
            side: "links"
            title: "Reparieren"
            text: page.repair === null ? "Dein Geld reicht noch nicht. Mit einer leichteren Mission verdienst du etwas dazu."
                : plan.to < 1 ? "Für die ganze Reparatur reicht dein Geld nicht, für einen Teil schon." : "Danach ist dein Panzer wieder wie neu."
            confirmText: "Reparieren"
            cost: plan.price
            money: page.profile.money
            onConfirmed: page.order({ type: "reparieren", uid: page.uid, to: plan.to })
            onCanceled: page.close()
            DeltaRow {
                width: parent.width
                label: "Zustand"
                from: Math.round(page.tank.hp * 100) + " %"; to: Math.round(plan.to * 100) + " %"
                text: "+" + Math.round((plan.to - page.tank.hp) * 100) + " %"
                better: 1
                shareFrom: page.tank.hp; shareTo: plan.to
            }
        }
    }
}
