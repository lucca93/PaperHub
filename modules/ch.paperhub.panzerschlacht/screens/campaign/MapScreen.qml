import QtQuick
import PaperHub 1.4
import PaperHub.Host 1.0
import "../../parts"
import "../../parts/campaign"
import "../../parts/campaign/style.mjs" as Style
import "../../parts/campaign/einsatz.mjs" as Einsatz
import "../../rules/campaign/missions.mjs" as Missions
import "../../rules/campaign/perks.mjs" as Perks
import "../../rules/campaign/profile.mjs" as Profile

// Campaign map: Varland with all missions on the left, the selected mission and the progress on the right.
// A tap on a point selects it, "Meeting" opens go("besprechung", { mission }).
// Reports act() for "turnierAufgeben", "schwierigkeit" and "weiterfuehren", go("gefecht") with a running battle.
Item {
    id: page
    property var profile
    property var given: ({})            // { mission? }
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

    property string chosen
    property string sheet               // open panel: "" or "feldzug"
    readonly property string scene: sheet
    readonly property var campaign: profile ? Einsatz.campaignOf(profile) : ({ won: 0, total: 1, stars: 0, most: 0 })
    readonly property bool over: profile ? Einsatz.finished(profile) : false
    readonly property var level: profile ? Profile.DIFFICULTIES.filter(entry => entry.id === profile.difficulty)[0] : null

    Component.onCompleted: if (profile) chosen = Einsatz.firstChoice(profile, given && given.mission ? given.mission : "")

    function close() {
        sheet = ""
        Input.hold(500)
    }
    function askAgain() {
        dialog.open({
            title: "Neuen Feldzug+ beginnen?",
            text: "Alle Missionen und Sterne werden zurückgesetzt, die Karte beginnt wieder in Grenzmark. Panzer, Teile, Geld, Rang und Fertigkeiten bleiben dir.",
            actions: [{ id: "nein", label: "Zurück" }, { id: "ja", label: "Neu beginnen", kind: "danger" }]
        }, choice => { if (choice === "ja") page.order({ type: "weiterfuehren" }) })
    }
    function askCup() {
        dialog.open({
            title: "Turnier aufgeben?",
            text: "Die bisherigen Gefechte des Turniers zählen dann nicht mehr. Lohn und Schaden daraus bleiben. Du kannst das Turnier später von vorn beginnen.",
            actions: [{ id: "nein", label: "Weiterspielen" }, { id: "ja", label: "Aufgeben", kind: "danger" }]
        }, choice => { if (choice === "ja") page.order({ type: "turnierAufgeben" }) })
    }
    function order(action) {
        sheet = ""
        act(action)
        if (action.type === "weiterfuehren") chosen = Einsatz.firstChoice(profile, "")
        Input.hold(600)
    }

    Ground { tone: "sand" }
    TopBar {
        title: page.profile ? page.profile.name : ""
        note: "Feldzug Eisenwall" + (page.profile && page.profile.ng > 0 ? ", Feldzug+ " + page.profile.ng : "")
        areas: page.profile ? Einsatz.areasOf(page.profile) : []
        money: page.profile ? page.profile.money : -1
        rank: page.profile ? Perks.rankProgress(page.profile.xp) : null
        onBack: if (page.sheet !== "") page.close(); else page.back()
        onPauseRequested: page.pauseRequested()
        onGo: area => page.go(area, ({}))
    }

    MapChart {
        id: chart
        objectName: "chart"
        y: 148
        profile: page.profile
        chosen: page.chosen
        onPicked: id => page.chosen = id
    }

    // --- Legend, covered by a message if needed ---

    Rectangle {
        visible: page.message === ""
        y: 1548; width: 1560; height: 72
        color: Style.C.sandLight
        Rectangle { width: parent.width; height: 4; color: Style.C.ink }
        Row {
            x: 24; y: 4; height: 68
            spacing: page.over ? 20 : 30
            Repeater {
                model: [
                    { text: "Offen", kind: "haupt", state: "offen" }, { text: "Gewonnen", kind: "haupt", state: "gewonnen" },
                    { text: "Gesperrt", kind: "haupt", state: "gesperrt" }, { text: "Nebenmission", kind: "neben", state: "offen" },
                    { text: "Boss", kind: "boss", state: "offen" }, { text: "Turnier", kind: "turnier", state: "offen" }, { text: "Verborgen", kind: "fund", state: "geheim" }
                ].concat(page.over ? [{ text: "Endspiel", kind: "stufe", state: "offen" }] : [])
                Row {
                    required property var modelData
                    height: parent.height
                    spacing: 6
                    MapNode {
                        anchors.verticalCenter: parent.verticalCenter
                        zoom: 0.54
                        spot: ({ kind: parent.modelData.kind, state: parent.modelData.state, near: true, stars: 2 })
                    }
                    Label { height: parent.height; font.pixelSize: 32; font.variableAxes: ({ wght: 600, wdth: page.over ? 72 : 78 }); text: I18n.tr(parent.modelData.text) }
                }
            }
        }
    }
    Notice {
        objectName: "notice"
        y: 1620 - height; width: 1560
        kind: page.mood === "info" ? "hinweis" : page.mood
        text: page.message
    }
    Rectangle { x: 1560; y: 148; width: 4; height: parent.height - y; color: Style.C.ink }

    // --- Selected mission and campaign ---

    Loader {
        x: 1582; y: 168; width: 560; height: 1148
        active: page.profile && page.chosen !== ""
        sourceComponent: MissionCard {
            objectName: "card"
            profile: page.profile
            mission: page.chosen
            battle: page.locked
            onOpened: page.go("besprechung", { mission: page.chosen })
            onResumed: page.go("gefecht", ({}))
            onWanted: id => { page.chosen = id; Input.hold(300) }
            onCupLeft: page.askCup()
        }
    }
    Plate {
        x: 1582; y: 1336; width: 560; height: 264
        rivets: false
        pad: 20
        title: "Fortschritt"
        note: page.campaign.won + " von " + page.campaign.total
        Bar { y: 6; width: 200; height: 32; share: page.campaign.won / page.campaign.total }
        Row {
            y: 62
            spacing: 8
            Pips { anchors.verticalCenter: parent.verticalCenter; shape: "stern"; size: 44; total: 1; count: 1 }
            Label { objectName: "stars"; font.pixelSize: 32; font.variableAxes: ({ wght: 700, wdth: 78 }); text: I18n.tr(page.campaign.stars + " von " + page.campaign.most) }
        }
        Key {
            objectName: "campaign"
            x: parent.width - width; width: 300
            onDark: false
            textSize: 32
            text: page.over ? "Stufe und\nFeldzug+" : "Schwierigkeit\n" + (page.level ? page.level.name : "")
            onClicked: page.sheet = "feldzug"
        }
    }

    // --- Panel for difficulty and campaign+ ---

    Loader {
        objectName: "sheet"
        anchors.fill: parent
        active: page.sheet !== ""
        sourceComponent: Item {
            Component.onCompleted: Input.hold(500)
            MouseArea { y: 148; width: parent.width; height: parent.height - y }     // Back and Pause stay free
            Rectangle { x: 184; y: 220; width: 1192; height: board.height + 32; radius: 20; color: Style.C.white; border.color: Style.C.ink; border.width: 6 }
            Plate {
                id: board
                x: 200; y: 236; width: 1160; height: chrome + body.height
                pad: 40
                title: page.over ? "Feldzug" : "Schwierigkeit"
                Column {
                    id: body
                    width: parent.width
                    spacing: 20
                    Repeater {
                        model: Profile.DIFFICULTIES
                        Rectangle {
                            id: option
                            required property var modelData
                            readonly property bool current: page.profile.difficulty === modelData.id
                            objectName: "level." + modelData.id
                            width: body.width; height: 150
                            radius: 12
                            color: current ? Style.C.yellow : Style.C.white
                            border.color: Style.C.ink
                            border.width: optionTouch.pressed ? 12 : current ? 8 : 4
                            Sign { visible: option.current; x: 28; anchors.verticalCenter: parent.verticalCenter; width: 48; height: 48; name: "check"; tint: Style.C.ink }
                            Title { x: 104; y: 8; width: parent.width - 130; size: 38; text: I18n.tr(option.modelData.name) }
                            Label { x: 104; y: 62; width: parent.width - 130; height: 78; wrapMode: Text.WordWrap; font.pixelSize: 32; lineHeight: 0.88; font.variableAxes: ({ wght: 500, wdth: 82 }); text: I18n.tr(option.modelData.note) }
                            MouseArea { id: optionTouch; objectName: "tap"; anchors.fill: parent; enabled: !option.current && !page.locked; onClicked: page.order({ type: "schwierigkeit", value: option.modelData.id }) }
                        }
                    }
                    Label {
                        width: parent.width
                        wrapMode: Text.WordWrap
                        font.pixelSize: 32
                        text: I18n.tr(page.locked ? "Während eines Gefechts lässt sich die Schwierigkeit nicht ändern." : "Die Schwierigkeit lässt sich jederzeit ändern. Gewonnenes bleibt gewonnen.")
                    }
                    Column {
                        visible: page.over
                        width: parent.width
                        spacing: 16
                        Rectangle { width: parent.width; height: 4; color: Style.C.ink }
                        Title { width: parent.width; size: 38; text: I18n.tr("Neuer Feldzug+") }
                        Label {
                            width: parent.width
                            wrapMode: Text.WordWrap
                            font.pixelSize: 32
                            text: I18n.tr("Alles beginnt von vorn, mit stärkeren Gegnern und mehr Lohn. Panzer, Teile, Geld, Rang und Fertigkeiten bleiben dir. Dazu kommt ein Fertigkeitspunkt."
                                + (page.profile.cup !== null ? " Beende zuerst das laufende Turnier." : ""))
                        }
                    }
                    // The panel is closed with "Back" at the top left.
                    Key { objectName: "campaign.again"; visible: page.over; enabled: !page.locked && page.profile.cup === null; width: parent.width; onDark: false; tone: "rot"; text: "Neuer Feldzug+"; onClicked: page.askAgain() }
                }
            }
        }
    }
}
