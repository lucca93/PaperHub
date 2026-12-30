import QtQuick
import PaperHub 1.4
import "../parts"
import "../parts/campaign"
import "../parts/ui.mjs" as Ui

// Award ceremony and statistics of the whole match.
Rectangle {
    id: screen
    property var view
    property string notice
    signal rematch()
    signal newGame()
    signal leaveRequested()

    // Whoever has more rounds wins the match. result describes only the last round.
    readonly property int winner: view.score[0] === view.score[1] ? (view.result ? view.result.winner : -1) : view.score[0] > view.score[1] ? 0 : 1
    readonly property var stats: view.stats
    color: Theme.paper

    WinnerStage {
        tanks: screen.view.tanks
        winner: screen.winner
        grand: true
        verdict: screen.winner < 0 ? "Niemand gewinnt" : "gewinnt die Partie"
    }
    Label {
        objectName: "final.score"
        x: 50; y: 1250; width: 800; height: 150
        role: "display"
        font.pixelSize: 130
        horizontalAlignment: Text.AlignHCenter
        color: Theme.white
        text: I18n.tr(Math.max(screen.view.score[0], screen.view.score[1]) + " : " + Math.min(screen.view.score[0], screen.view.score[1]))
    }
    Label {
        objectName: "cause"
        x: 70; y: 1404; width: 760; height: 180
        verticalAlignment: Text.AlignTop
        horizontalAlignment: Text.AlignHCenter
        wrapMode: Text.WordWrap
        color: Theme.mist
        font.pixelSize: 32
        text: I18n.tr(screen.view.result && screen.view.result.reason === "punkte" ? "Entschieden nach Lebenspunkten, die Züge waren aufgebraucht."
            : screen.view.last ? screen.view.last.text : "")
    }

    // The buttons are placed so that a second tap hits nothing on the next page: "Rematch" above the
    // playing field, "New game" to the left of "Start game" of the setup, both not above "For the award ceremony".
    Label { x: 970; y: 40; width: 626; height: Theme.touch; role: "chart"; font.pixelSize: 46; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 38; color: Theme.petrol; text: I18n.tr("Die ganze Partie im Vergleich") }
    // top right as in the main menu
    Key { objectName: "leave"; x: parent.width - width - Theme.margin; y: 40; width: 480; onDark: false; text: "Zur Spielebibliothek"; onClicked: screen.leaveRequested() }
    Notice { id: warning; objectName: "notice"; x: 970; y: 172; width: 1130; kind: "warnung"; text: screen.notice }
    VersusTable {
        x: 970; y: warning.visible ? warning.y + warning.height + 12 : 172
        width: 1130
        rowHeight: Math.min(107, Math.floor((864 - y) / rows.length))
        tanks: screen.view.tanks
        winner: screen.winner
        rows: [
            { id: "rounds", label: "Rundensiege", values: screen.view.score, texts: screen.view.score.map(String) },
            { id: "shots", label: "Schüsse", values: screen.stats.map(s => s.shots), texts: screen.stats.map(s => String(s.shots)) },
            { id: "hits", label: "Treffer", values: screen.stats.map(s => s.hits), texts: screen.stats.map(s => String(s.hits)) },
            { id: "accuracy", label: "Trefferquote", most: 100, values: screen.stats.map(s => Ui.percent(s.hits, s.shots)), texts: screen.stats.map(s => Ui.percent(s.hits, s.shots) + " %") },
            { id: "damage", label: "Schaden", values: screen.stats.map(s => s.damage), texts: screen.stats.map(s => String(Ui.whole(s.damage))) },
            { id: "best", label: "Bester Treffer", values: screen.stats.map(s => s.best), texts: screen.stats.map(s => String(Ui.whole(s.best))) },
            { id: "hp", label: screen.view.rounds === 1 ? "Rest-Lebenspunkte" : "Rest-Leben am Ende", most: Math.max(screen.view.tanks[0].maxHp, screen.view.tanks[1].maxHp),
              values: screen.view.roundStats.map(s => s.hp), texts: screen.view.roundStats.map(s => String(Math.ceil(s.hp))) }
        ]
    }

    Key { objectName: "rematch"; x: 970; y: 1026; width: 1130; height: 166; onDark: false; tone: "gold"; textSize: 60; text: "Revanche"; onClicked: screen.rematch() }
    Label { x: 970; y: 1204; width: 1130; height: 44; horizontalAlignment: Text.AlignHCenter; font.pixelSize: 32; color: Theme.muted; text: I18n.tr("Gleiche Panzer und Regeln, die andere Person beginnt") }
    // ends before "Start game" of the setup: a second tap does not start the next match straight away
    Key { objectName: "newGame"; x: 970; y: 1440; width: 400; height: 130; onDark: false; text: "Neue Partie"; onClicked: screen.newGame() }
}
