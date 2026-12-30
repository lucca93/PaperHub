import QtQuick
import PaperHub 1.4
import "../rules/scenarios.mjs" as Scenarios
import "../rules/chronicle.mjs" as Chronicle
import "../rules/daily.mjs" as Daily
import "../parts/pages.mjs" as Pages
import "../parts"

// menu during the game
SheetFrame {
    id: page
    property var match
    readonly property var scenario: Scenarios.scenarioById(match.setup.scenario)
    readonly property string occasion: match.setup.chapter ? I18n.tr(Chronicle.chapterTitle(match.setup.chapter))
        : match.setup.day ? I18n.tr("Karte des Tages") + ", " + Daily.dayTitle(match.setup.day, I18n.isEnglish) : ""
    signal sheetRequested(string name)
    signal tableRequested()

    title: "Menü"

    Plate {
        width: 1500; height: 340
        Image { x: 30; y: 26; width: 460; height: 288; source: "../art/schmuck/szenario-" + page.scenario.id + ".png"; sourceSize: Qt.size(460, 288) }
        Script { x: 530; y: 30; width: 930; height: 70; size: 60; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 38; text: page.occasion || I18n.tr(page.scenario.name) }
        Label { x: 530; y: 102; width: 930; height: 48; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; text: (page.occasion ? I18n.tr(page.scenario.name) + ", " : "") + I18n.tr("Runde " + page.match.round + " von " + page.match.rounds + ", " + ({ kurz: "kurze", mittel: "mittlere", lang: "lange" })[page.match.setup.length] + " Partie") }
        Label { x: 530; y: 156; width: 930; height: 160; wrapMode: Text.WordWrap; verticalAlignment: Text.AlignTop; text: I18n.tr(Pages.tied(Pages.ruleText(page.match.setup) || page.scenario.text)) }
    }
    Flow {
        y: 390; width: 1500
        spacing: 16
        Repeater {
            model: [
                { id: "punkte", sign: "statistik", title: "Punkte", text: "Woher jeder Punkt kommt" },
                { id: "auftraege", sign: "auftrag", title: "Aufträge", text: "Ziele und Fortschritt" },
                { id: "verlauf", sign: "stapel", title: "Verlauf", text: "Die letzten Züge" },
                { id: "bauten", sign: "bauen", title: "Gebäude", text: "Kosten und Wirkung" },
                { id: "regeln", sign: "regeln", title: "Spielregeln", text: "Kurz und mit Bildern" },
                { id: "optionen", sign: "haken", title: "Einstellungen", text: "Hinweise und Ablauf" },
                { id: "tisch", sign: "ganze-karte", title: "Kartentisch", text: "Andere Partien. Diese bleibt gespeichert und offen" }
            ]
            Plate {
                id: entry
                required property var modelData
                objectName: "menu." + modelData.id
                width: modelData.id === "tisch" ? 1500 : 742; height: 210
                down: hit.pressed
                Sign { x: 44; anchors.verticalCenter: parent.verticalCenter; name: entry.modelData.sign; size: 100 }
                Script { x: 190; y: 44; height: 64; size: 46; text: I18n.tr(entry.modelData.title) }
                Label { x: 190; y: 112; width: parent.width - x - 22; height: 48; font.pixelSize: 32; color: Theme.muted; text: I18n.tr(entry.modelData.text) }
                MouseArea {
                    id: hit
                    objectName: "tap"
                    anchors.fill: parent
                    onClicked: {
                        if (entry.modelData.id === "tisch") page.tableRequested()
                        else page.sheetRequested(entry.modelData.id)
                    }
                }
            }
        }
    }
}
