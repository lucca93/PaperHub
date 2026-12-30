import QtQuick
import PaperHub 1.4
import PaperHub.Host 1.0
import "../../parts"
import "../../parts/campaign"
import "../../parts/campaign/style.mjs" as Style
import "../../rules/campaign/fleet.mjs" as Fleet
import "../../rules/campaign/missions.mjs" as Missions
import "../../rules/campaign/profile.mjs" as Profiles
import "../../rules/campaign/vehicles.mjs" as Vehicles

// The three slots for campaigns: continue playing, create, delete. Creating is a second sheet of this page.
// The page changes nothing itself, it reports chosen(), created() and dropped().
Item {
    id: page
    property var slots: []              // [{ status: "leer" | "ok" | "sicherung" | "defekt" | "neuer", brief, fighting, last }]
    property string message
    property string mood: "info"
    property var keyboard
    property var dialog
    signal chosen(int nr)
    signal created(int nr, var wish)    // wish = { name, emblem, tank, difficulty }
    signal dropped(int nr)
    signal back()
    signal pauseRequested()

    property int making: -1             // slot for which a campaign is just being created
    readonly property string scene: String(making)
    // One button leads: the most recently played campaign, otherwise the first free slot.
    readonly property int lead: {
        const last = slots.findIndex(slot => slot.last === true && slot.brief !== null)
        return last >= 0 ? last : slots.findIndex(slot => slot.status === "leer")
    }
    property string name
    property string emblem: "wolf"
    property string tank: "keiler"
    property string difficulty: Profiles.DIFFICULTIES[0].id     // the easiest one, it can be changed at any time

    width: 2160; height: 1620

    function drop(nr) {
        const brief = slots[nr].brief
        dialog.open({
            title: "Feldzug löschen?",
            text: (brief ? "Feldzug " + Theme.unbroken(brief.name) + " mit Rang " + brief.rank + " und " + (brief.won === 1 ? "einer gewonnenen Mission" : brief.won + " gewonnenen Missionen")
                : (slots[nr].status === "neuer" ? "Der Feldzug der neueren Version auf Platz " : "Der beschädigte Feldzug auf Platz ") + (nr + 1))
                + " geht endgültig verloren.",
            actions: [{ id: "nein", label: "Behalten" }, { id: "ja", label: "Löschen", kind: "danger" }]
        }, choice => { if (choice === "ja") page.dropped(nr) })
    }
    function make(nr) {
        name = ""
        emblem = "wolf"
        tank = "keiler"
        difficulty = Profiles.DIFFICULTIES[0].id
        making = nr
        Input.hold(500)
    }
    function editName() {
        keyboard.open({ title: "Name des Feldzugs", value: name, maximum: Profiles.NAME_LIMIT, placeholder: "Wacholder" },
                      text => { if (text !== null) page.name = Profiles.cleanName(text) })
    }

    Ground { }
    TopBar {
        title: page.making < 0 ? "Feldzüge" : "Neuer Feldzug"
        note: page.making < 0 ? "Drei Plätze, jeder mit eigenem Fortschritt" : "Platz " + (page.making + 1) + " von 3"
        onBack: {
            // Without a campaign there is nothing to see on the first sheet.
            if (page.making < 0 || page.slots.every(slot => slot.status === "leer")) { page.back(); return }
            page.making = -1
            Input.hold(500)
        }
        onPauseRequested: page.pauseRequested()
    }

    // --- Sheet 1: the three slots ---

    Item {
        visible: page.making < 0
        anchors.fill: parent
        Notice { objectName: "profiles.notice"; x: 40; y: 172; width: 2080; kind: page.mood === "gut" ? "gut" : page.mood === "warnung" ? "warnung" : "hinweis"; text: page.message }
        Repeater {
            model: page.slots
            Plate {
                id: slot
                required property var modelData
                required property int index
                readonly property var brief: modelData.brief
                readonly property bool newer: modelData.status === "neuer"
                readonly property bool broken: modelData.status === "defekt" || newer
                objectName: "profiles.slot." + index
                x: 40 + index * 700; y: page.message === "" ? 180 : 290
                width: 680; height: 1580 - y
                code: String(index + 1)
                title: brief ? "Feldzug" + (brief.ng > 0 ? "+ " + brief.ng : "") : newer ? "Neuere Version" : broken ? "Beschädigt" : "Frei"
                note: modelData.fighting ? "Gefecht läuft" : ""
                head: newer ? "stahl" : broken ? "rost" : brief ? "oliv" : "stahl"
                tone: brief || broken ? "sand" : "stahl"

                Item {
                    visible: slot.brief !== null
                    width: parent.width; height: parent.height
                    Rectangle {
                        width: parent.width; height: slot.height - 960
                        color: Style.C.sand
                        border.color: Style.C.ink
                        border.width: 3
                        Rectangle { x: 3; y: parent.height - 68; width: parent.width - 6; height: 65; color: Style.C.sandLine }
                        TankArt { anchors.horizontalCenter: parent.horizontalCenter; y: parent.height - 256; width: 340; height: 208; look: slot.brief ? slot.brief.look : null }
                    }
                    NameLabel { y: slot.height - 954; width: parent.width; size: 32; strength: 600; horizontalAlignment: Text.AlignHCenter; text: I18n.tr(slot.brief ? slot.brief.vehicle : "") }
                    Emblem { y: slot.height - 894; width: 96; emblem: slot.brief ? slot.brief.emblem : ""; tint: slot.brief ? slot.brief.look.tint : "blau" }
                    NameLabel { objectName: "profiles.name"; x: 116; y: slot.height - 900; width: parent.width - x; size: 46; text: I18n.tr(slot.brief ? slot.brief.name : "") }
                    Label {
                        x: 116; y: slot.height - 838; width: parent.width - x; height: 44
                        font.pixelSize: 32; font.variableAxes: ({ wght: 600, wdth: 80 }); fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28
                        text: I18n.tr(slot.brief ? "Rang " + slot.brief.rank + ", " + slot.brief.rankName : "")
                    }
                    Column {
                        y: slot.height - 770; width: parent.width
                        StatRow { width: parent.width; label: "Missionen"; labelWidth: 200; valueWidth: 170; share: slot.brief ? slot.brief.won / Math.max(1, slot.brief.total) : 0; value: slot.brief ? slot.brief.won + " von " + slot.brief.total : "" }
                        StatRow { width: parent.width; label: "Sterne"; value: slot.brief ? slot.brief.stars + " von " + 3 * slot.brief.total : "" }
                        StatRow { width: parent.width; label: "Kronen"; value: slot.brief ? Style.money(slot.brief.money) : "" }
                        StatRow { width: parent.width; label: "Fahrzeuge"; value: slot.brief ? String(slot.brief.vehicles) : "" }
                        StatRow { width: parent.width; label: "Schwierigkeit"; value: slot.brief ? slot.brief.difficulty : "" }
                        StatRow { visible: slot.brief !== null && slot.brief.cup !== ""; width: parent.width; label: "Turnier"; value: slot.brief ? slot.brief.cup : "" }
                    }
                    Key { objectName: "profiles.play." + slot.index; y: parent.height - 262; width: parent.width; height: 120; onDark: false; tone: page.lead === slot.index ? "gold" : "hell"; textSize: 46; text: "Fortsetzen"; onClicked: page.chosen(slot.index) }
                }
                Label {
                    visible: slot.broken
                    y: 20; width: parent.width; wrapMode: Text.WordWrap; lineHeight: 1.08
                    text: I18n.tr(slot.newer ? "Dieser Feldzug stammt von einer neueren Version von IRON WALL. Er bleibt erhalten, lässt sich hier aber nicht öffnen." : "Dieser Feldzug lässt sich nicht lesen, auch der Stand davor nicht. Er bleibt liegen, bis du ihn löschst. Vielleicht kann ihn eine spätere Version öffnen.")
                }
                Item {
                    visible: slot.brief === null && !slot.broken
                    width: parent.width; height: parent.height
                    Sign { anchors.horizontalCenter: parent.horizontalCenter; y: 190; width: 180; height: 180; name: "flag"; tint: Style.C.steelLight }
                    Label { y: 420; width: parent.width; horizontalAlignment: Text.AlignHCenter; wrapMode: Text.WordWrap; lineHeight: 1.08; color: slot.front; text: I18n.tr("Hier ist Platz für einen eigenen Feldzug mit Panzer, Rang und Garage.") }
                    Key { objectName: "profiles.new." + slot.index; y: parent.height - 262; width: parent.width; height: 120; tone: page.lead === slot.index ? "gold" : "hell"; textSize: 46; text: "Neuer Feldzug"; onClicked: page.make(slot.index) }
                }
                Key {
                    objectName: "profiles.delete." + slot.index
                    visible: slot.brief !== null || slot.broken
                    y: parent.height - height; width: 300; onDark: false; tone: "rot"; text: "Löschen"
                    onClicked: page.drop(slot.index)
                }
            }
        }
    }

    // --- Sheet 2: new campaign ---

    Loader {
        anchors.fill: parent
        active: page.making >= 0
        sourceComponent: Item {
            Plate {
                x: 40; y: 180; width: 1030; height: 1210
                title: "Kommando"
                Label { height: 40; font.pixelSize: 32; font.variableAxes: ({ wght: 650, wdth: 90 }); color: Style.C.muted; text: I18n.tr("Name") }
                Rectangle {
                    objectName: "profiles.name.edit"
                    y: 46; width: parent.width; height: 112
                    radius: 12
                    color: nameTouch.pressed ? Style.C.sand : Style.C.white
                    border.color: Style.C.ink
                    border.width: 4
                    NameLabel { objectName: "profiles.name.value"; x: 28; anchors.verticalCenter: parent.verticalCenter; width: parent.width - 300; size: 46; text: I18n.tr(page.name || "Wacholder") }
                    Label { x: parent.width - width - 28; height: parent.height; font.pixelSize: 32; font.variableAxes: ({ wght: 700, wdth: 85 }); color: Style.C.muted; text: I18n.tr("Ändern") }
                    MouseArea { id: nameTouch; objectName: "tap"; anchors.fill: parent; onClicked: page.editName() }
                }
                Label { y: 190; height: 40; font.pixelSize: 32; font.variableAxes: ({ wght: 650, wdth: 90 }); color: Style.C.muted; text: I18n.tr("Wappen") }
                CrestRow { objectName: "profiles.emblem"; y: 238; emblem: page.emblem; onPicked: id => page.emblem = id }
                Label { y: 468;height: 40; font.pixelSize: 32; font.variableAxes: ({ wght: 650, wdth: 90 }); color: Style.C.muted; text: I18n.tr("Schwierigkeit, später jederzeit änderbar") }
                Column {
                    y: 516; width: parent.width
                    spacing: 16
                    Repeater {
                        model: Profiles.DIFFICULTIES
                        Rectangle {
                            id: mode
                            required property var modelData
                            readonly property bool chosen: page.difficulty === modelData.id
                            objectName: "profiles.difficulty." + modelData.id
                            width: parent.width; height: 156
                            radius: 12
                            color: chosen ? Style.C.ink : modeTouch.pressed ? Style.C.sand : Style.C.white
                            border.color: Style.C.ink
                            border.width: 4
                            Glyph { visible: mode.chosen; x: 28; anchors.verticalCenter: parent.verticalCenter; name: "check"; tint: Style.C.yellow }
                            Label { x: 100; y: 8; height: 56; font.pixelSize: 46; font.variableAxes: ({ wght: 750, wdth: 82 }); color: mode.chosen ? Style.C.white : Style.C.ink; text: I18n.tr(mode.modelData.name) }
                            Label { x: 100; y: 64; width: parent.width - 120; height: 84; wrapMode: Text.WordWrap; font.pixelSize: 32; lineHeight: 0.88; font.variableAxes: ({ wght: 500, wdth: 82 }); color: mode.chosen ? Style.C.sandLight : Style.C.muted; text: I18n.tr(mode.modelData.note) }
                            MouseArea { id: modeTouch; objectName: "tap"; anchors.fill: parent; onClicked: page.difficulty = mode.modelData.id }
                        }
                    }
                }
            }
            Plate {
                x: 1090; y: 180; width: 1030; height: 1210
                title: "Erster Panzer"
                Column {
                    width: parent.width
                    spacing: 24
                    Repeater {
                        model: Profiles.START_TANKS
                        Rectangle {
                            id: card
                            required property string modelData
                            readonly property var vehicle: Vehicles.vehicleById(modelData)
                            readonly property var loadout: Fleet.startLoadout(vehicle)
                            readonly property var stats: Fleet.statsOf(vehicle, loadout, null, null)
                            readonly property bool chosen: page.tank === modelData
                            readonly property color front: chosen ? Style.C.white : Style.C.ink
                            objectName: "profiles.tank." + modelData
                            width: parent.width; height: 510
                            radius: 12
                            color: chosen ? Style.C.ink : cardTouch.pressed ? Style.C.sand : Style.C.white
                            border.color: Style.C.ink
                            border.width: 4
                            Rectangle { x: 24; y: 24; width: 400; height: 290; color: Style.C.sand; TankArt { x: 45; y: 74; width: 310; height: 190; look: ({ type: card.modelData, paint: "oliv", camo: "keine", tint: "blau", mounts: Missions.mountsOf(card.loadout) }) } }
                            Title { x: 456; y: 24; width: 440; size: 60; color: card.front; text: I18n.tr(card.vehicle.name) }
                            Label { x: 456; y: 106; width: 480; height: 44; font.pixelSize: 32; font.variableAxes: ({ wght: 600, wdth: 85 }); color: card.chosen ? Style.C.sandLight : Style.C.muted; text: I18n.tr(card.vehicle.role) }
                            StatRow { x: 456; y: 166; width: 490; labelWidth: 250; onDark: card.chosen; label: "Lebenspunkte"; value: String(card.stats.hp) }
                            StatRow { x: 456; y: 214; width: 490; labelWidth: 250; onDark: card.chosen; label: "Aktionspunkte"; value: String(card.stats.ap) }
                            StatRow { x: 456; y: 262; width: 490; labelWidth: 250; onDark: card.chosen; label: "Fahrweite je Punkt"; value: Math.round(card.stats.reach) + " m" }
                            Row { x: 24; y: 338; spacing: 16; Glyph { y: 4; width: 40; height: 40; name: "plus"; tint: card.front } Label { width: 860; height: 48; color: card.front; text: I18n.tr(card.vehicle.pro) } }
                            Row { x: 24; y: 398; spacing: 16; Glyph { y: 4; width: 40; height: 40; name: "minus"; tint: card.front } Label { width: 860; height: 48; color: card.front; text: I18n.tr(card.vehicle.contra) } }
                            Glyph { visible: card.chosen; x: parent.width - 76; y: 26; name: "check"; tint: Style.C.yellow }
                            MouseArea { id: cardTouch; objectName: "tap"; anchors.fill: parent; onClicked: page.tank = card.modelData }
                        }
                    }
                }
            }
            Key {
                objectName: "profiles.create"
                x: 40; y: 1430; width: 2080; height: 140; onDark: false; tone: "gold"; textSize: 46
                text: "Feldzug beginnen"
                onClicked: page.created(page.making, { name: page.name, emblem: page.emblem, tank: page.tank, difficulty: page.difficulty })
            }
        }
    }
}
