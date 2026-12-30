import QtQuick
import PaperHub 1.4
import ".."
import "../../rules/campaign/missions.mjs" as Missions
import "einsatz.mjs" as Einsatz
import "style.mjs" as Style

// Panel for the chosen mission to the right of the map, 560 × 1148.
// Open: enemies, goal, reward and the way to the briefing. Locked: what opens it. Hidden: its hint.
Plate {
    id: card
    property var profile
    property string mission
    property bool battle: false         // A battle is running that has to be finished first
    signal opened()                     // to the briefing
    signal resumed()                    // back into the running battle
    signal wanted(string id)            // choose a different mission on the map
    signal cupLeft()                    // Give up the tournament

    readonly property var entry: Missions.missionById(mission)
    readonly property string status: Missions.stateOf(profile, mission)
    readonly property bool secret: status === "geheim"
    readonly property bool playable: status === "offen" || status === "gewonnen"
    readonly property var brief: secret ? null : Missions.briefing(profile, mission)
    readonly property var cup: profile.cup
    readonly property bool inCup: cup !== null && cup.mission === mission
    readonly property bool blocked: cup !== null && !inCup
    readonly property string kind: Einsatz.kindOf(entry)
    readonly property var needs: status === "gesperrt" ? Einsatz.needsOf(profile, mission) : { any: false, list: [] }

    width: 560; height: 1148
    code: secret || entry.repeat || entry.stages !== null ? "" : entry.number
    title: secret ? "Verborgen" : entry.name
    head: kind === "boss" && !secret ? "rost" : status === "gewonnen" ? "oliv" : "stahl"

    Row {
        spacing: 10
        Badge {
            objectName: "card.state"
            text: ({ offen: "Offen", gewonnen: "Gewonnen", gesperrt: "Gesperrt", geheim: "Noch nicht entdeckt" })[card.status]
            sign: ({ offen: "flag", gewonnen: "check", gesperrt: "lock", geheim: "info" })[card.status]
            tone: ({ offen: "gelb", gewonnen: "oliv", gesperrt: "stahl", geheim: "hell" })[card.status]
        }
        Badge { visible: !card.secret; tone: "hell"; text: Einsatz.kindName(card.kind) }
    }
    Scenery {       // takes the space the details leave over
        id: scene
        objectName: "card.scene"
        visible: card.brief !== null
        y: 60; width: parent.width
        height: Math.max(card.blocked || card.battle ? 80 : 150, Math.min(330, parent.height - y - column.height - foot.height - 36))
        backdrop: false
        weather: card.brief ? card.brief.weather.id : ""
        land: card.brief ? Missions.variantOf(card.profile, card.entry).land : ""
        figures: card.brief ? Einsatz.figuresOf(card.profile, card.brief, card.profile.active, false) : []
    }
    Column {
        id: column
        objectName: "card.facts"
        y: scene.visible ? scene.y + scene.height + 16 : 72
        width: parent.width
        spacing: 16
        Label {
            objectName: "card.brief"
            width: parent.width
            wrapMode: Text.WordWrap
            font.pixelSize: 36
            lineHeight: 0.92
            font.variableAxes: ({ wght: 700, wdth: 82 })
            // When the mission changes, entry and status briefly refer to different ones
            text: I18n.tr(card.brief !== null ? card.brief.brief : card.entry.hidden !== null ? card.entry.hidden.hint : "")
        }
        Rectangle { visible: !card.secret; width: parent.width; height: 3; color: Style.C.sandLine }
        Item {      // Danger and best performance
            visible: !card.secret
            width: parent.width; height: 44
            Label { height: parent.height; font.pixelSize: 32; font.variableAxes: ({ wght: 550, wdth: 82 }); text: I18n.tr("Gefahr") }
            Pips { x: 130; anchors.verticalCenter: parent.verticalCenter; shape: "gefahr"; size: 34; count: card.entry.threat }
            Pips { visible: card.status === "gewonnen"; x: parent.width - width; anchors.verticalCenter: parent.verticalCenter; shape: "stern"; total: 3; size: 42; count: card.brief ? card.brief.stars : 0 }
        }
        Row {       // Type and goal
            visible: card.playable
            width: parent.width
            spacing: 14
            Image { width: 56; height: 56; source: card.secret ? "" : Qt.resolvedUrl("../../art/campaign/type-" + card.entry.type + ".svg"); sourceSize: Qt.size(56, 56) }
            Label {
                width: parent.width - 70
                wrapMode: Text.WordWrap
                font.pixelSize: 32
                lineHeight: 0.92
                font.variableAxes: ({ wght: 550, wdth: 82 })
                text: I18n.tr(card.brief ? Einsatz.typeName(card.entry.type) + (card.entry.stages !== null ? ", Gefecht " + (card.inCup ? card.cup.stage + 1 : 1) + " von " + card.entry.stages.length
                    : card.entry.repeat ? ", Stufe " + (card.brief.wins + 1) : "") + ". " + card.brief.goal.text : "")
            }
        }
        Row {
            visible: card.playable
            width: parent.width
            spacing: 14
            Image { width: 56; height: 56; source: card.brief ? Qt.resolvedUrl("../../art/campaign/weather-" + card.brief.weather.id + ".svg") : ""; sourceSize: Qt.size(56, 56) }
            Label {
                width: parent.width - 70; height: 56
                font.pixelSize: 32
                fontSizeMode: Text.HorizontalFit
                minimumPixelSize: 28
                font.variableAxes: ({ wght: 550, wdth: 76 })
                text: I18n.tr(card.brief ? card.brief.land + " · " + card.brief.weather.name : "")
            }
        }
        Rectangle { visible: card.playable; width: parent.width; height: 3; color: Style.C.sandLine }
        RewardRow { visible: card.playable; width: parent.width; reward: card.playable ? Einsatz.rewardList(card.profile, card.mission) : null }

        Label {     // what the mission opens
            visible: card.needs.list.length > 0
            width: parent.width
            wrapMode: Text.WordWrap
            font.pixelSize: 32
            lineHeight: 0.92
            font.variableAxes: ({ wght: 550, wdth: 82 })
            text: I18n.tr(card.needs.any ? "Gewinne eine dieser Missionen:" : "Gewinne zuerst diese Mission:")
        }
        Repeater {
            model: card.needs.list
            Key {
                id: need
                required property var modelData
                objectName: "card.need." + modelData.id
                width: column.width; height: 104
                onDark: false
                textSize: 32
                glyph: modelData.won ? "check" : modelData.open ? "right" : "lock"
                glyphSize: 36
                text: modelData.name
                onClicked: card.wanted(modelData.id)
            }
        }
        Label {
            visible: card.status === "gesperrt"
            width: parent.width
            wrapMode: Text.WordWrap
            font.pixelSize: 28
            font.variableAxes: ({ wght: 500, wdth: 82 })
            color: Style.C.muted
            text: I18n.tr((card.needs.any ? "Tippe eine an" : "Tippe sie an") + ", um sie auf der Karte zu sehen.")
        }
        MapNode { visible: card.secret; anchors.horizontalCenter: parent.horizontalCenter; zoom: 3; spot: ({ kind: "fund", state: "geheim", near: true, stars: 0 }) }
        Label {
            visible: card.secret
            width: parent.width
            wrapMode: Text.WordWrap
            font.pixelSize: 32
            font.variableAxes: ({ wght: 500, wdth: 84 })
            text: I18n.tr("Hier liegt eine verborgene Mission. Erfüllst du ihren Hinweis, erscheint sie von selbst auf der Karte.")
        }
    }
    Column {
        id: foot
        objectName: "card.foot"
        y: parent.height - height
        width: parent.width
        spacing: 14
        Label {
            visible: text !== ""
            width: parent.width
            wrapMode: Text.WordWrap
            font.pixelSize: 32
            lineHeight: 0.92
            font.variableAxes: ({ wght: 650, wdth: 80 })
            text: I18n.tr(!card.playable ? "" : card.battle ? "Ein Gefecht läuft noch. Spiele es zuerst zu Ende."
                : card.blocked ? "Zuerst gehört der " + Missions.missionById(card.cup.mission).name + " zu Ende gespielt." : "")
        }
        Key {
            objectName: "card.leaveCup"
            visible: card.inCup && !card.battle
            width: parent.width; height: 100
            onDark: false
            tone: "rot"
            textSize: 32
            text: "Turnier aufgeben"
            onClicked: card.cupLeft()
        }
        Key {
            objectName: "card.open"
            visible: card.playable
            width: parent.width
            onDark: false
            tone: "gold"
            glyph: "right"
            glyphSize: 40
            text: card.battle ? "Zum Gefecht" : card.blocked ? "Turnier zeigen" : "Besprechung"
            onClicked: card.battle ? card.resumed() : card.blocked ? card.wanted(card.cup.mission) : card.opened()
        }
    }
}
