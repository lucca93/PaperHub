import QtQuick
import PaperHub 1.4
import "../rules/match.mjs" as Rules
import "../parts"
import "../parts/campaign"
import "../parts/ui.mjs" as Ui

// Result of a round: who has won, how things stand, what both have achieved.
Rectangle {
    id: screen
    property var view
    property string notice
    signal proceeded()
    signal pauseRequested()

    readonly property int winner: view.result ? view.result.winner : -1
    readonly property var stats: view.roundStats
    readonly property string cause: !view.result ? ""
        : view.result.reason === "punkte" ? "Die Züge sind aufgebraucht. Es zählt, wer mehr Lebenspunkte behielt."
        : winner < 0 ? "Beide Panzer sind zerstört. Die Runde zählt für niemanden und wird wiederholt."
        : view.last ? view.last.text : ""
    color: Theme.paper
    // A notice sits directly below the header, the table moves closer together for it. The buttons stay put.
    readonly property int drop: warning.visible ? warning.height + 20 : 0

    WinnerStage {
        id: poster
        tanks: screen.view.tanks
        winner: screen.winner
        verdict: screen.winner < 0 ? "Beide zerstört" : "gewinnt Runde " + screen.view.round
    }
    Label {
        objectName: "cause"
        x: 70; y: 1262; width: 760; height: 250
        verticalAlignment: Text.AlignTop
        horizontalAlignment: Text.AlignHCenter
        wrapMode: Text.WordWrap
        color: Theme.mist
        text: I18n.tr(screen.cause)
    }

    // "Next round" is higher than the desk of the battle and not above "Regarding the round result":
    // whoever taps twice then only hits the playing field.
    Label { x: 970; y: 40; width: 700; height: 60; role: "chart"; color: Theme.petrol; text: I18n.tr("Runde " + screen.view.round + " von höchstens " + screen.view.rounds) }
    Key { objectName: "pause"; x: 1800; y: 16; width: 300; onDark: false; glyph: "pause"; glyphSize: 40; text: "Pause"; onClicked: screen.pauseRequested() }

    // score
    Label { x: 970; y: 118 + screen.drop; width: 1130; height: 50; horizontalAlignment: Text.AlignHCenter; font.pixelSize: 32; color: Theme.muted; text: I18n.tr("Rundensiege") }
    Label { objectName: "score"; x: 970; y: 154 + screen.drop; width: 1130; height: 150; horizontalAlignment: Text.AlignHCenter; role: "display"; font.pixelSize: 130; text: I18n.tr(screen.view.score[0] + " : " + screen.view.score[1]) }
    Repeater {      // one box per round victory needed
        model: 2 * screen.view.needed
        Rectangle {
            required property int index
            readonly property int side: index < screen.view.needed ? 0 : 1
            readonly property int slot: index % screen.view.needed
            readonly property bool won: slot < screen.view.score[side]
            x: side === 0 ? 970 + slot * 82 : 2100 - 66 - slot * 82
            y: 196 + screen.drop
            width: 66; height: 66; radius: 33
            color: won ? Ui.colorOf(screen.view.tanks[side].color) : Theme.white
            border.color: Theme.ink
            border.width: won ? 6 : 3
            Glyph { visible: parent.won; anchors.centerIn: parent; width: 42; height: 42; name: "star" }
        }
    }

    VersusTable {
        x: 970; y: 312 + screen.drop
        width: 1130
        rowHeight: Math.min(108, Math.floor((852 - y) / rows.length))
        tanks: screen.view.tanks
        winner: screen.winner
        rows: [
            { id: "shots", label: "Schüsse", values: screen.stats.map(s => s.shots), texts: screen.stats.map(s => String(s.shots)) },
            { id: "hits", label: "Treffer", values: screen.stats.map(s => s.hits), texts: screen.stats.map(s => String(s.hits)) },
            { id: "accuracy", label: "Trefferquote", most: 100, values: screen.stats.map(s => Ui.percent(s.hits, s.shots)), texts: screen.stats.map(s => Ui.percent(s.hits, s.shots) + " %") },
            { id: "damage", label: "Schaden", values: screen.stats.map(s => s.damage), texts: screen.stats.map(s => String(Ui.whole(s.damage))) },
            { id: "hp", label: "Rest-Lebenspunkte", most: Math.max(screen.view.tanks[0].maxHp, screen.view.tanks[1].maxHp), values: screen.stats.map(s => s.hp), texts: screen.stats.map(s => String(Math.ceil(s.hp))) }
        ]
    }

    Notice { id: warning; objectName: "notice"; x: 970; y: 144; width: 1130; kind: "warnung"; text: screen.notice }
    Label {
        objectName: "upcoming"
        x: 970; y: 1226; width: 1130; height: 150
        verticalAlignment: Text.AlignTop
        wrapMode: Text.WordWrap
        font.pixelSize: 32
        color: Theme.muted
        text: I18n.tr("Die nächste Runde beginnt " + Theme.unbroken(screen.view.tanks[1 - (screen.winner < 0 ? screen.view.opener : screen.winner)].name)
            + ", mit " + Rules.STARTER_HANDICAP + " Lebenspunkten weniger. Alle Vorräte sind wieder voll.")
    }
    Key {
        objectName: "next"
        x: 970; y: 1026; width: 1130; height: 166
        onDark: false
        tone: "gold"
        glyph: "right"; glyphSize: 64
        textSize: 60
        text: screen.winner < 0 ? "Runde wiederholen" : "Nächste Runde"
        onClicked: screen.proceeded()
    }
}
