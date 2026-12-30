import QtQuick
import "../../rules/campaign/shells.mjs" as Shells
import "gefecht.mjs" as Words

// Choose a projectile or secondary weapon. Applies with one tap, the panel stays open for comparison.
// Only what is on board is listed. What has been used up stays with a lock, so that no slot moves.
MissionTray {
    id: sheet
    property var tank
    readonly property var gun: Words.gunOf(tank)
    readonly property var shell: gun.second ? null : Shells.shellById(gun.id)
    signal loaded(string id)

    title: "Geschoss wählen"
    slots: [[-1, 0], [0, 0], [-1, 1], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]]
    entries: {
        const list = Shells.SHELLS.filter(shell => tank.stock[shell.id] !== undefined).map(shell => ({
            id: shell.id, title: shell.name, note: shell.note, count: tank.stock[shell.id] < 0 ? "∞" : String(tank.stock[shell.id]),
            reason: tank.stock[shell.id] === 0 ? "In dieser Mission aufgebraucht" : "", picture: Qt.resolvedUrl("../../art/campaign/shell-" + shell.id + ".svg")
        }))
        const weapon = tank.weapon
        if (weapon !== null) list.splice(1, 0, {
            id: Words.SECOND, title: weapon.name, note: "Nebenwaffe, " + Words.apText(weapon.ap) + ". Schiesst zusätzlich zur Hauptwaffe.", count: String(weapon.left),
            reason: weapon.left === 0 ? "In dieser Mission aufgebraucht" : "", picture: Qt.resolvedUrl("../../art/campaign/slot-neben.svg")
        })
        return list
    }
    chosen: gun.id
    shown: ({
        picture: Qt.resolvedUrl("../../art/campaign/" + gun.picture + ".svg"), title: "Geladen:\n" + gun.name,
        text: Words.apText(gun.ap) + " je Schuss. " + (gun.second ? (gun.most < 100 ? "Stärke höchstens " + gun.most + ". " : "") + "Einmal je Zug, auch nach der Hauptwaffe."
            : shell.harmless ? "Kein Schaden. " + Shells.effectText(shell.effect)
            : "Volltreffer " + shell.direct + ", in der Nähe bis " + shell.blast + " Schaden" + (shell.fan ? " je Geschoss. " : shell.split ? " je Ladung. " : ". ") + Shells.effectText(shell.effect))
    })
    onPicked: id => { if (id !== gun.id) loaded(id) }
}
