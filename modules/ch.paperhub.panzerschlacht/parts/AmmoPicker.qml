import QtQuick
import PaperHub 1.4
import "../rules/arsenal.mjs" as Arsenal

// Selection panel for ammunition or abilities. Lies exactly over the console, the field stays clear.
// Ammunition applies with one tap. An ability is chosen first and then used, because it cannot
// be taken back.
//
// As on the console, a second tap in the same place hits nothing else: the panel stays open after the choice,
// the details are above the buttons that open it, and "Use" and "Close" are above the console's text line.
Rectangle {
    id: tray
    property string mode: "munition"    // or "faehigkeit"
    property var tank
    property var wish
    property bool skillUsed: false
    property string picked              // chosen ability
    readonly property bool arms: mode === "munition"
    readonly property var entries: arms ? Arsenal.AMMO : Arsenal.SKILLS
    readonly property var shown: arms ? Arsenal.ammoById(tank.ammo) : picked === "" ? null : Arsenal.skillById(picked)
    // Cell per entry: [column, row], column -1 = left of the details
    readonly property var slots: arms ? [[-1, 0], [0, 0], [-1, 1], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]] : [[-1, 0], [0, 0], [1, 0], [0, 1], [1, 1]]
    readonly property int wide: arms ? 406 : 617
    signal loaded(string id)
    signal used(string id)
    signal closed()

    width: 2160; height: 410
    color: Theme.ink
    onModeChanged: picked = ""

    function reasonFor(entry) {
        if (arms) {
            if (tank.stock[entry.id] !== 0) return ""
            return entry.id === "standard" || wish.ammo.includes(entry.id) ? "In dieser Runde aufgebraucht" : "In dieser Partie nicht erlaubt"
        }
        if (skillUsed) return "Nur eine Fähigkeit je Zug"
        if (!tank.skills[entry.id]) return "In dieser Runde schon eingesetzt"
        if (entry.id === "reparatur" && tank.hp >= tank.maxHp) return "Der Panzer ist unbeschädigt"
        if (entry.id === "schild" && tank.shield) return "Der Schild steht schon"
        return ""
    }
    MouseArea { anchors.fill: parent }      // nothing underneath reachable

    // --- Header ---

    Label { x: 30; y: 8; width: 690; height: 100; role: "title"; font.pixelSize: 60; color: Theme.white; text: I18n.tr(tray.arms ? "Munition wählen" : "Fähigkeit einsetzen") }
    Key {
        objectName: "tray.use"
        visible: !tray.arms
        x: 744; y: 6; width: 550; height: 106
        tone: "gold"
        enabled: tray.picked !== ""
        glyph: "skill"
        textSize: 46
        text: "Einsetzen"
        onClicked: { const id = tray.picked; tray.picked = ""; tray.used(id) }
    }
    Key { objectName: "tray.close"; x: 1318; y: 6; width: 376; height: 106; glyph: tray.arms ? "check" : "cross"; glyphSize: 44; text: "Schliessen"; onClicked: tray.closed() }
    Rectangle { x: 30; y: 117; width: 2100; height: 2; color: Theme.muted }

    // --- Details of the choice ---

    Item {
        x: 420; y: 126; width: 436; height: 262
        Image {
            visible: tray.shown !== null
            width: 92; height: 92
            source: tray.shown === null ? "" : Qt.resolvedUrl("../art/" + (tray.arms ? "ammo-" : "skill-") + tray.shown.id + ".svg")
            sourceSize: Qt.size(92, 92)
        }
        Label {
            visible: tray.shown !== null
            x: 106; width: 330; height: 92
            wrapMode: Text.WordWrap
            font.pixelSize: 34
            lineHeight: 0.9
            font.variableAxes: ({ wght: 750, wdth: 75 })
            color: Theme.gold
            text: I18n.tr(tray.shown === null ? "" : (tray.arms ? "Geladen:\n" : "") + tray.shown.name)
        }
        Label {
            objectName: "tray.hint"
            y: tray.shown === null ? 0 : 100; width: 436; height: 262 - y
            verticalAlignment: Text.AlignTop
            wrapMode: Text.WordWrap
            font.pixelSize: 32
            font.variableAxes: ({ wght: 500, wdth: 85 })
            color: Theme.white
            text: I18n.tr(tray.arms ? (tray.shown.harmless ? "Macht keinen Schaden." : "Volltreffer " + tray.shown.direct + ", in der Nähe bis " + tray.shown.blast + " Schaden" + (tray.shown.fan ? ", je Geschoss." : tray.shown.split ? ", je Ladung." : "."))
                : tray.shown === null ? "Wähle eine Fähigkeit. Höchstens eine je Zug, jede einmal je Runde."
                : tray.shown.endsTurn ? "Danach ist der Zug vorbei, du schiesst also nicht mehr."
                : "Danach kannst du weiter fahren, zielen und schiessen.")
        }
    }

    Repeater {
        model: tray.entries
        TrayTile {
            required property var modelData
            required property int index
            objectName: (tray.arms ? "ammo." : "skill.") + modelData.id
            readonly property int rest: tray.arms ? tray.tank.stock[modelData.id] : tray.tank.skills[modelData.id]
            readonly property var slot: tray.slots[index]
            x: slot[0] < 0 ? 30 : 880 + slot[0] * (tray.wide + 16); y: 126 + slot[1] * 136
            width: slot[0] < 0 ? 366 : tray.wide
            title: modelData.name
            note: modelData.note
            count: rest < 0 ? "∞" : String(rest)
            reason: tray.reasonFor(modelData)
            picture: Qt.resolvedUrl("../art/" + (tray.arms ? "ammo-" : "skill-") + modelData.id + ".svg")
            chosen: tray.arms ? tray.tank.ammo === modelData.id : tray.picked === modelData.id
            // Tapping only selects. A second tap on the same card changes nothing.
            onClicked: { if (tray.arms) tray.loaded(modelData.id); else tray.picked = modelData.id }
        }
    }
}
