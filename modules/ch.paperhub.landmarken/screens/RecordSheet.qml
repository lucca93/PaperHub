import QtQuick
import PaperHub 1.5
import "../rules/buildings.mjs" as Buildings
import "../rules/words.mjs" as Words
import "../parts/pages.mjs" as Pages
import "../parts/texts.mjs" as Texts
import "../parts"

// look back at a finished game
SheetFrame {
    id: page
    property var record
    readonly property var works: record.works.filter(work => work.owner !== null)
    readonly property bool wide: record.players.length > 2

    title: "Rückblick"

    Image { width: 480; height: 300; source: "../art/schmuck/szenario-" + page.record.scenario + ".png"; sourceSize: Qt.size(480, 300) }
    Script { x: 520; y: 8; width: 970; height: 76; size: 60; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 38; text: I18n.tr(Pages.titleOf(page.record)) }
    Label {
        x: 520; y: 88; width: 970; height: 46
        text: I18n.format(page.record.advised ? "%1 Runden, beendet am %2, mit Rat" : "%1 Runden, beendet am %2",
                          [page.record.rounds, Texts.dateText(page.record.at, I18n.isEnglish)])
        fontSizeMode: Text.HorizontalFit
        minimumPixelSize: 28
    }
    Label {
        objectName: "works"
        x: 520; y: 140; width: 970; height: 160
        wrapMode: Text.WordWrap
        verticalAlignment: Text.AlignTop
        lineHeight: 1.08
        text: I18n.tr(page.works.length ? "Meisterwerke: " + Words.listText(page.works.map(work => Buildings.kindOf(work.id).name + " von " + page.record.players[work.owner].name)) + "." : page.record.works.length ? "Niemand baute ein Meisterwerk." : page.record.news.seals.length ? "Neue Siegel: " + page.record.news.seals.length : "")
    }
    Ranking { id: ranking; y: 320; width: 1500; row: page.wide ? 126 : 180; record: page.record }
    NewsPlate { id: news; y: ranking.y + ranking.height + 16; record: page.record }
    AccountTable { y: ranking.y + ranking.height + (news.visible ? 160 : 24); row: Math.max(64, Math.min(96, Math.floor((1868 - y - 158) / 10))); players: page.record.players; best: page.record.winners }
}
