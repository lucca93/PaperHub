import QtQuick
import PaperHub 1.5
import PaperHub.Host 1.0
import "../../parts"
import "../../parts/campaign"
import "../../parts/campaign/style.mjs" as Style
import "../../parts/campaign/einsatz.mjs" as Einsatz
import "../../parts/campaign/perkview.mjs" as View
import "../../rules/campaign/perks.mjs" as Perks
import "../../rules/campaign/profile.mjs" as Profile
import "../../rules/campaign/vehicles.mjs" as Vehicles
import "../../rules/campaign/fleet.mjs" as Fleet
import "../../rules/campaign/missions.mjs" as Missions

// Skills as a circuit diagram: the six circuits on the left, on the right the selected skill with its effect on the
// active tank. Learning takes two taps in different places: "Learning" below, then "Apply" at the top in the
// points box.
// Reports act({ type: "fertigkeit", id }), act({ type: "fertigkeitenZuruecksetzen" }) and go("werkstatt", { uid }).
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

    property string chosen              // Id of the chosen skill
    property bool armed: false          // "Learning" has been tapped, the confirmation is still missing
    property bool asking: false         // the confirmation question for resetting is open

    readonly property var points: profile ? Profile.pointsOf(profile) : ({ total: 0, spent: 0, free: 0 })
    readonly property var rank: profile ? Perks.rankProgress(profile.xp) : null
    readonly property var tank: profile ? Profile.vehicleOf(profile, profile.active) : null
    // compared as text, so that the drawing is not rebuilt after learning
    readonly property string lookText: tank ? JSON.stringify({ type: tank.type, paint: tank.paint, camo: tank.camo, tint: tank.tint, mounts: Missions.mountsOf(tank.loadout) }) : ""
    readonly property var look: lookText === "" ? null : JSON.parse(lookText)
    readonly property var perk: Perks.perkById(chosen)
    readonly property string status: profile && perk ? View.perkState(profile, perk) : "gesperrt"
    readonly property var change: profile && perk ? View.perkChange(profile, perk) : ({ title: "", alternatives: [], note: "", rows: [] })
    readonly property bool ready: status === "moeglich" && !locked
    // What else happened through learning, for instance an award
    readonly property string extra: gained && gained.news ? gained.news.map(entry => entry.text).join(" ") : ""

    // only calculated while being asked
    readonly property var trouble: asking && profile ? View.resetTrouble(profile) : ({ blocked: [], trimmed: [] })

    Component.onCompleted: if (chosen === "") chosen = firstChoice()

    /** The first skill that can be learned now, otherwise the last one learned. */
    function firstChoice() {
        if (!profile) return ""
        for (const entry of Perks.PERKS) if (View.perkState(profile, entry) === "moeglich") return entry.id
        return profile.perks.length > 0 ? profile.perks[profile.perks.length - 1] : Perks.PERKS[0].id
    }
    /** Names as an enumeration, at most three. */
    function listed(names) {
        const few = names.slice(0, 3).map(name => Theme.unbroken(name)).join(", ")
        return names.length > 3 ? few + " und " + (names.length - 3) + " weiteren" : few
    }
    function pick(id) {
        armed = false
        chosen = id
    }
    function arm() {
        if (!ready) return
        armed = true
        Input.hold(500)
    }
    function learn() {
        armed = false
        act({ type: "fertigkeit", id: chosen })
        Input.hold(600)
    }
    function reset() {
        asking = false
        act({ type: "fertigkeitenZuruecksetzen" })
        Input.hold(600)
    }

    Ground { }
    TopBar {
        title: "Fertigkeiten"
        note: "Gelten für alle deine Panzer"
        areas: page.profile ? Einsatz.areasOf(page.profile) : []
        current: "fertigkeiten"
        money: page.profile ? page.profile.money : -1
        rank: page.rank
        onBack: page.back()
        onPauseRequested: page.pauseRequested()
        onGo: target => page.go(target, {})
    }

    // --- Circuit diagram ---

    Rectangle {
        id: board
        x: 40; y: 180; width: 1400; height: 1420
        radius: 12
        color: Style.C.sandLight
        border.color: Style.C.ink
        border.width: 4

        Rectangle {
            width: parent.width; height: 52
            topLeftRadius: 12; topRightRadius: 12
            color: Style.C.steelDark
            Row {
                x: 28; height: parent.height
                spacing: 44
                Repeater {
                    model: ["erworben", "moeglich", "gesperrt", "ausgeschlossen"]
                    Row {
                        required property string modelData
                        height: parent.height
                        spacing: 12
                        Sign { anchors.verticalCenter: parent.verticalCenter; width: 28; height: 28; name: View.STATES[parent.modelData].sign; tint: parent.modelData === "moeglich" ? Style.C.yellow : Style.C.white }
                        Label { height: parent.height; font.pixelSize: 28; font.variableAxes: ({ wght: 600, wdth: 82 }); color: Style.C.sandLight; text: I18n.tr(View.STATES[parent.modelData].text) }
                    }
                }
            }
            Row {
                x: parent.width - width - 28; height: parent.height
                spacing: 12
                Label { height: parent.height; font.pixelSize: 28; font.variableAxes: ({ wght: 600, wdth: 82 }); color: Style.C.sandLight; text: I18n.tr("Punkt:") }
                Repeater {
                    model: ["offen", "bezahlt"]
                    Row {
                        required property string modelData
                        required property int index
                        height: parent.height
                        spacing: 8
                        Pips { objectName: "legend." + parent.modelData; anchors.verticalCenter: parent.verticalCenter; shape: "punkt"; size: 26; onDark: true; count: parent.index; total: 1 }
                        Label { height: parent.height; font.pixelSize: 28; font.variableAxes: ({ wght: 600, wdth: 82 }); color: Style.C.sandLight; text: I18n.tr(parent.modelData) }
                    }
                }
            }
        }
        // busbar: every circuit gets its power from here
        Rectangle { x: 48; y: 52 + 114; width: 16; height: 5 * 227.5; color: Style.C.ink; Rectangle { x: 5; width: 6; height: parent.height; color: Style.C.yellow } }
        Repeater {
            model: Perks.BRANCHES
            Item {
                required property var modelData
                required property int index
                y: 52 + index * 227.5; width: board.width; height: 227.5
                z: lane.chosen !== "" && page.perk && page.perk.branch === modelData.id ? 1 : 0
                Rectangle { visible: parent.index > 0; x: 14; y: -1; width: parent.width - 28; height: 3; color: Style.C.sandLine }
                PerkLane {
                    id: lane
                    objectName: "lane." + parent.modelData.id
                    y: 4; width: parent.width; height: 219      // 12 remain between the skills to the next branch
                    branch: parent.modelData
                    profile: page.profile
                    chosen: page.chosen
                    onPicked: id => page.pick(id)
                }
            }
        }
    }

    // --- Points and confirmation ---

    Rectangle {
        id: purse
        objectName: "purse"
        x: 1460; y: 180; width: 660; height: 196
        radius: 12
        color: page.armed ? Style.C.white : Style.C.steelDark
        border.color: Style.C.ink
        border.width: page.armed ? 8 : 4

        Item {
            visible: !page.armed
            anchors.fill: parent
            Rectangle {
                x: 28; y: 28; width: 124; height: 140
                topLeftRadius: 12; topRightRadius: 12; bottomLeftRadius: 44; bottomRightRadius: 44
                color: page.points.free > 0 ? Style.C.yellow : Style.C.steel
                border.color: Style.C.sandLight
                border.width: 5
                Title { objectName: "free"; anchors.centerIn: parent; anchors.verticalCenterOffset: -6; size: 76; color: page.points.free > 0 ? Style.C.ink : Style.C.white; text: I18n.tr(String(page.points.free)) }
            }
            Title { x: 180; y: 24; width: 450; size: 46; color: Style.C.white; text: I18n.tr(page.points.free === 1 ? "Punkt frei" : "Punkte frei") }
            Label {
                x: 180; y: 88; width: 450
                wrapMode: Text.WordWrap
                lineHeight: 0.96
                font.pixelSize: 32
                font.variableAxes: ({ wght: 550, wdth: 82 })
                color: Style.C.sand
                text: I18n.tr(page.points.spent + " von " + page.points.total + " vergeben.\n"
                    + (page.rank && page.rank.last ? "Höchster Rang erreicht." : page.rank ? "Den nächsten bringt Rang " + (page.rank.rank + 1) + "." : ""))
            }
        }
        Item {
            visible: page.armed
            anchors.fill: parent
            Label {
                x: 28; y: 14; width: parent.width - 56; height: 46
                font.pixelSize: 32
                font.variableAxes: ({ wght: 700, wdth: 82 })
                fontSizeMode: Text.HorizontalFit
                minimumPixelSize: 28
                text: I18n.tr(page.perk ? "«" + page.perk.name + "» für " + (page.perk.cost === 1 ? "einen Punkt" : page.perk.cost + " Punkte") + " lernen?" : "")
            }
            Key { objectName: "learn.no"; x: 16; y: 64; width: 300; onDark: false; text: "Abbrechen"; onClicked: { page.armed = false; Input.hold(500) } }
            Key { objectName: "learn.yes"; x: 332; y: 64; width: 312; onDark: false; tone: "gold"; text: "Übernehmen"; onClicked: page.learn() }
        }
    }

    // --- Details ---

    Notice {
        id: notice
        objectName: "notice"
        x: 1460; y: purse.y + purse.height + 16; width: 660
        kind: page.message === "" ? "hinweis" : page.mood === "gut" ? "gut" : page.mood === "warnung" ? "warnung" : "hinweis"
        text: page.message !== "" ? page.message + (page.extra === "" ? "" : " " + page.extra) : page.locked ? "Während eines Gefechts lassen sich Fertigkeiten nur ansehen." : ""
    }
    Plate {
        id: detail
        objectName: "detail"
        x: 1460; y: notice.visible ? notice.y + notice.height + 16 : notice.y
        width: 660; height: 1464 - y
        title: page.perk ? page.perk.name : ""
        rivets: false
        pad: 26

        Column {
            id: facts
            width: parent.width
            spacing: 16
            Item {
                width: parent.width; height: 48
                Badge { id: badge; objectName: "badge"; readonly property var kind: View.STATES[page.status]; sign: kind.sign; text: kind.text; tone: kind.tone }
                Row {
                    x: parent.width - width; height: parent.height
                    spacing: 14
                    Label { height: parent.height; font.pixelSize: 32; font.variableAxes: ({ wght: 650, wdth: 82 }); text: I18n.tr(!page.perk ? "" : page.perk.cost === 1 ? "1 Punkt" : page.perk.cost + " Punkte") }
                    Pips { anchors.verticalCenter: parent.verticalCenter; shape: "punkt"; size: 32; count: page.perk ? page.perk.cost : 0; total: page.perk ? page.perk.cost : 1 }
                }
            }
            Label {
                objectName: "note"
                width: parent.width
                wrapMode: Text.WordWrap
                font.pixelSize: 32
                lineHeight: 1.0
                font.variableAxes: ({ wght: 500, wdth: 88 })
                text: I18n.tr(page.perk ? page.perk.note : "")
            }
            // Exact effect in numbers. For abilities the sentence about it is in the comparison.
            Flow {
                width: parent.width
                spacing: 10
                Repeater {
                    model: page.perk ? View.perkTraits(page.perk) : []
                    Rectangle {
                        required property var modelData
                        width: Math.min(words.implicitWidth + 28, facts.width); height: 48
                        radius: 6
                        color: Style.C.sand
                        border.color: Style.C.ink
                        border.width: 2
                        Label { id: words; x: 14; width: parent.width - 28; height: parent.height; font.pixelSize: 32; font.variableAxes: ({ wght: 700, wdth: 80 }); text: I18n.tr(parent.modelData.key === "ability" ? parent.modelData.label : parent.modelData.label + " " + parent.modelData.text) }
                    }
                }
            }
            Label {
                objectName: "why"
                visible: text !== ""
                width: parent.width
                wrapMode: Text.WordWrap
                font.pixelSize: 32
                lineHeight: 0.98
                font.variableAxes: ({ wght: 700, wdth: 84 })
                color: Style.C.rust
                text: I18n.tr(!page.profile || !page.perk || page.status === "erworben" || page.status === "moeglich" ? "" : Perks.perkBlock(page.profile.perks, page.perk.id, page.points.free))
            }
            Rectangle { width: parent.width; height: 3; color: Style.C.ink }
            Item {
                width: parent.width; height: Math.max(44, mode.implicitHeight)
                NameLabel {
                    width: Math.min(implicitWidth, parent.width - mode.width - 20); height: parent.height
                    size: 32
                    text: I18n.tr(page.tank ? Theme.unbroken(page.tank.name) : "")
                }
                Label {
                    id: mode
                    x: parent.width - width; width: Math.min(implicitWidth, parent.width * 0.44); height: parent.height
                    font.pixelSize: 28
                    font.variableAxes: ({ wght: 550, wdth: 80 })
                    color: Style.C.muted
                    wrapMode: Text.WordWrap
                    horizontalAlignment: Text.AlignRight
                    text: I18n.format(page.change.title, [page.change.alternatives.map(name => I18n.format("«%1»", [I18n.tr(name)])).join(", ")])
                }
            }
            Repeater {
                model: page.change.rows
                DeltaRow {
                    required property var modelData
                    objectName: "delta." + modelData.key
                    width: facts.width
                    label: modelData.label; from: modelData.from; to: modelData.to; text: modelData.text
                    better: modelData.better; changed: modelData.changed; shareFrom: modelData.shareFrom; shareTo: modelData.shareTo
                }
            }
            Label {
                objectName: "idle"
                visible: page.change.note !== ""
                width: parent.width
                wrapMode: Text.WordWrap
                font.pixelSize: 32
                font.variableAxes: ({ wght: 500, wdth: 86 })
                text: I18n.tr(page.change.note)
            }
        }
        // The tank the comparison is about, where there is room below it
        TankArt {
            readonly property real room: parent.height - facts.height
            visible: room >= 290
            width: 400; height: Math.min(244, room - 80)
            anchors.horizontalCenter: parent.horizontalCenter
            y: parent.height - height - 6
            look: page.look
        }
        Rectangle { visible: parent.height - facts.height >= 290; y: parent.height - 6; width: parent.width; height: 6; color: Style.C.olive }
    }

    Rectangle { x: 1460; y: 1484; width: 660; height: 116; radius: 14; color: Style.C.sand }      // calm background behind locked buttons
    Key {
        objectName: "learn"
        x: 1460; y: 1484; width: 348
        onDark: false
        tone: "gold"
        enabled: page.ready && !page.armed
        glyph: page.armed ? "" : page.status === "erworben" ? "check" : "plus"     // when armed the sentence needs the width
        glyphSize: 40
        text: page.status === "erworben" ? "Gelernt" : page.armed ? "Oben übernehmen" : "Lernen"
        textSize: page.armed ? 32 : 38
        onClicked: page.arm()
    }
    Key {
        objectName: "reset"
        x: 1820; y: 1484; width: 300
        onDark: false
        enabled: !page.locked && page.points.spent > 0 && !page.armed
        textSize: 32
        text: "Zurücksetzen"
        // In a tournament the rules refuse and give the reason, so there is nothing to confirm
        onClicked: if (page.profile.cup === null) page.asking = true; else page.act({ type: "fertigkeitenZuruecksetzen" })
    }

    // --- Reset ---

    Loader {
        objectName: "sheet"
        anchors.fill: parent
        active: page.asking
        sourceComponent: page.trouble.blocked.length > 0 ? blockedSheet : resetSheet
    }
    Component {
        id: resetSheet
        ConfirmSheet {
            id: resetTop
            readonly property var bare: Fleet.statsOf(Vehicles.vehicleById(page.tank.type), page.tank.loadout, [], page.tank.shells)
            readonly property var skilled: Fleet.statsOf(Vehicles.vehicleById(page.tank.type), page.tank.loadout, page.profile.perks, page.tank.shells)
            title: "Fertigkeiten zurücksetzen"
            text: (page.profile.perks.length === 1 ? "Die gelernte Fertigkeit geht" : "Alle " + page.profile.perks.length + " gelernten Fertigkeiten gehen") + " verloren. Danach sind "
                + page.points.total + (page.points.total === 1 ? " Punkt" : " Punkte") + " frei."
                + (page.trouble.trimmed.length === 0 ? "" : " Das Munitionslager wird kleiner, die Beladung von " + page.listed(page.trouble.trimmed) + " wird gekürzt.")
            danger: true
            confirmText: "Zurücksetzen"
            cost: Profile.resetPrice(page.profile)
            money: page.profile.money
            side: "links"
            onConfirmed: page.reset()
            onCanceled: { page.asking = false; Input.hold(500) }
            DeltaRow {
                width: parent.width
                label: "Kampfwert " + Theme.unbroken(page.tank.name)
                from: String(Fleet.ratingOf(resetTop.skilled))
                to: String(Fleet.ratingOf(resetTop.bare))
                better: from === to ? 0 : -1
                changed: from !== to
            }
        }
    }
    Component {
        id: blockedSheet
        ConfirmSheet {
            title: "Zuerst umbauen"
            text: "Ohne Fertigkeiten " + (page.trouble.blocked.length === 1 ? "fährt dieser Panzer" : "fahren diese Panzer") + " nicht mehr. Baue zuerst sparsamere oder leichtere Teile ein."
            confirmText: "Zur Werkstatt"
            cancelText: "Zurück"
            side: "links"
            onConfirmed: { const uid = page.trouble.blocked[0].uid; page.asking = false; page.go("werkstatt", { uid: uid }); Input.hold(600) }
            onCanceled: { page.asking = false; Input.hold(500) }
            Repeater {
                model: page.trouble.blocked.slice(0, 3)
                Column {
                    required property var modelData
                    width: parent.width
                    NameLabel { width: parent.width; size: 32; text: I18n.tr(Theme.unbroken(parent.modelData.name)) }
                    Label { width: parent.width; wrapMode: Text.WordWrap; font.pixelSize: 32; font.variableAxes: ({ wght: 500, wdth: 86 }); text: I18n.tr(parent.modelData.reason) }
                }
            }
            Label {
                visible: page.trouble.blocked.length > 3
                font.pixelSize: 32
                font.variableAxes: ({ wght: 650, wdth: 86 })
                text: I18n.tr("Und " + (page.trouble.blocked.length - 3) + (page.trouble.blocked.length === 4 ? " weiterer." : " weitere."))
            }
        }
    }
}
