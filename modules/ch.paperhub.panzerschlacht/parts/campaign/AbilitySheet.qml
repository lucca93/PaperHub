import QtQuick
import "gefecht.mjs" as Words

// Using an ability: choose first, then confirm at the top, because it cannot be taken back.
MissionTray {
    id: sheet
    property var tank
    readonly property var ability: tank.abilities.filter(entry => entry.kind === chosen)[0] || null
    signal used(string kind)

    title: "Fähigkeit einsetzen"
    confirms: true
    hint: "Wähle eine Fähigkeit. Du hast noch " + Words.count(tank.ap, "Aktionspunkt", "Aktionspunkte") + ". Jede wirkt höchstens einmal je Zug."
    slots: [[0, 0], [1, 0], [0, 1], [1, 1]]
    wide: 617
    entries: tank.abilities.map(entry => ({
        id: entry.kind, title: entry.name, note: Words.apText(entry.ap) + ". " + entry.note, count: String(entry.left),
        reason: entry.ready ? "" : entry.left === 0 ? "In dieser Mission aufgebraucht" : entry.why, picture: Qt.resolvedUrl("../../art/campaign/ability-" + entry.kind + ".svg")
    }))
    shown: ability === null ? null : ({
        picture: Qt.resolvedUrl("../../art/campaign/ability-" + ability.kind + ".svg"), title: ability.name,
        text: "Kostet " + Words.apText(ability.ap) + "." + (ability.kind === "ueberladen" ? " " + ability.note
            : " Danach bleiben dir " + (tank.ap - ability.ap === 0 ? "keine" : tank.ap - ability.ap) + "." + (tank.shot.ready && tank.ap - ability.ap < 2 ? " Für die Hauptwaffe reicht das nicht mehr." : ""))
    })
    onPicked: id => chosen = id
    onConfirmed: { const kind = chosen; chosen = ""; used(kind) }
}
