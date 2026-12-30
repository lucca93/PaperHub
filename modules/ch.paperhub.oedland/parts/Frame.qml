import QtQuick
import "../rules/kern.mjs" as Kern

// Page, already connected to the game: marks, day, chapter, tabs, messages, pause, back.
// tab: tab that the page belongs to, empty = no tabs. backText: button top left, empty = none.
Sheet {
    id: frame
    property var game: null
    property string backText
    readonly property var life: game ? game.life : null
    back: backText
    running: life !== null
    purse: life ? ({ money: Kern.thousands(life.trip ? life.trip.goods.money + life.goods.money : life.goods.money), day: "Tag " + life.day }) : null
    tone: life ? Math.max(0, Math.min(7, life.quests.main.done ? 7 : life.quests.main.chapter)) : 0
    tabs: tab !== "" && game ? game.tabs : null
    notice: !game ? "" : !game.saveFailed ? game.notice : "Der Spielstand konnte nicht gesichert werden. Die Partie läuft weiter." + (game.notice !== "" ? " " + game.notice : "")
    grave: !!game && (game.saveFailed || game.grave)
    onBackRequested: game.back()
    onHelpRequested: game.go("hilfe", {})
    onPauseRequested: game.pauseRequested()
    onTabRequested: id => game.go(id, {})
}
