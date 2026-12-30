import QtQuick
import PaperHub 1.5
import PaperHub.Host 1.0
import "../rules/scenarios.mjs" as Scenarios
import "../rules/characters.mjs" as Characters
import "../rules/balance.mjs" as Balance
import "../rules/honors.mjs" as Honors
import "../rules/save.mjs" as Save
import "../rules/words.mjs" as Words
import "../rules/works.mjs" as Works
import "../parts/setup.mjs" as Setup
import "../parts/pages.mjs" as Pages
import "../parts/texts.mjs" as Texts
import "../parts/look.mjs" as Look
import "../parts"

// Statistics on tabs: overview, best scores and the badges of honour, twelve per tab. There is no second level of paging below.
SheetFrame {
    id: page
    property var shelf
    property int tab: 0                 // 0 overview, 1 best scores, from 2 the badges of honour
    readonly property int perTab: 12
    readonly property var tabs: [{ text: "Überblick", sign: "statistik" }, { text: "Bestwerte", sign: "punkte" }].concat(Array.from({ length: Math.ceil(Honors.HONORS.length / perTab) }, (unused, at) => ({ text: "Ehrenzeichen " + (at + 1), sign: "" })))
    property bool great: true           // best scores from games with masterpieces
    readonly property var stats: shelf.stats

    title: "Statistik"

    function change(name, value) {
        Input.hold(500)
        if (page[name] === value) return
        page[name] = value
        turned()
    }

    Row {
        spacing: 12
        Repeater {
            model: page.tabs
            MapButton {
                required property var modelData
                required property int index
                objectName: "tab." + index
                width: (1500 - 12 * (page.tabs.length - 1)) / page.tabs.length; height: 116
                sign: page.tab === index ? "haken" : modelData.sign; text: modelData.text
                kind: page.tab === index ? "haupt" : "neben"
                onClicked: page.change("tab", index)
            }
        }
    }
    Loader { y: 140; width: 1500; height: 1716; sourceComponent: page.tab === 0 ? summary : page.tab === 1 ? records : medals }

    Component {
        id: summary
        Item {
            Plate {
                width: 742; height: 200
                Script { objectName: "stats.games"; y: 10; width: parent.width; height: 120; horizontalAlignment: Text.AlignHCenter; size: 104; strength: 800; text: I18n.tr(page.stats.games) }
                Label { y: 132; width: parent.width; height: 50; horizontalAlignment: Text.AlignHCenter; text: I18n.tr(page.stats.games === 1 ? "beendete Partie" : "beendete Partien") }
            }
            Plate {
                id: best
                readonly property var record: page.stats.record
                x: 758; width: 742; height: 200
                Points { anchors.horizontalCenter: parent.horizontalCenter; y: 4; text: best.record ? best.record.points : "0"; size: 84 }
                Label {
                    x: 20; y: 100; width: parent.width - 40; height: 88
                    horizontalAlignment: Text.AlignHCenter
                    wrapMode: Text.WordWrap
                    font.pixelSize: 32
                    text: I18n.tr(best.record ? "Rekord von " + best.record.name + "\n" + Scenarios.scenarioById(best.record.scenario).name + ", " + Pages.lengthName(best.record.length).toLowerCase() : "Noch kein Rekord")
                }
            }

            Script { y: 214; height: 58; size: 46; text: I18n.tr("Allein gegen Computer") }
            Row {
                y: 276
                spacing: 12
                Repeater {
                    model: Characters.LEVELS
                    Plate {
                        id: level
                        required property var modelData
                        readonly property var entry: page.stats.levels[modelData.id]
                        objectName: "stats." + modelData.id
                        width: (1500 - 12 * (Characters.LEVELS.length - 1)) / Characters.LEVELS.length; height: 204
                        Script { y: 12; width: parent.width; height: 56; horizontalAlignment: Text.AlignHCenter; size: 46; text: I18n.tr(level.modelData.name) }
                        Script { y: 66; width: parent.width; height: 84; horizontalAlignment: Text.AlignHCenter; size: 72; strength: 800; text: I18n.tr(level.entry.won + " : " + (level.entry.played - level.entry.won)) }
                        Label { y: 146; width: parent.width; height: 46; horizontalAlignment: Text.AlignHCenter; font.pixelSize: 32; text: I18n.tr(level.entry.played ? "Siege zu Niederlagen" : "Noch nicht gespielt") }
                    }
                }
            }

            Script { y: 494; height: 58; size: 46; text: I18n.tr("Mit diesen Figuren gespielt") }
            Row {
                y: 556
                spacing: 12
                Repeater {
                    model: Characters.CHARACTERS
                    Plate {
                        id: figure
                        required property var modelData
                        readonly property var entry: page.stats.characters[modelData.id]
                        objectName: "stats." + modelData.id
                        width: 240; height: 314
                        Face { x: 35; y: 12; size: 170; player: ({ character: figure.modelData.id }) }
                        Script { y: 184; width: parent.width; height: 48; horizontalAlignment: Text.AlignHCenter; size: 38; text: I18n.tr(Setup.figureName(figure.modelData.id)) }
                        Label { y: 230; width: parent.width; height: 76; horizontalAlignment: Text.AlignHCenter; font.pixelSize: 28; lineHeight: 0.95; text: I18n.tr(figure.entry.played ? figure.entry.played + (figure.entry.played === 1 ? " Partie\n" : " Partien\n") + figure.entry.won + (figure.entry.won === 1 ? " Sieg" : " Siege") : "Noch nie") }
                    }
                }
            }

            Script { y: 884; height: 58; size: 46; text: I18n.tr("Landschaften") }
            Grid {
                y: 946
                columns: 4
                columnSpacing: 12
                rowSpacing: 12
                Repeater {
                    model: Scenarios.SCENARIOS
                    Plate {
                        id: land
                        required property var modelData
                        readonly property int count: page.stats.scenarios[modelData.id]
                        width: 366; height: 362
                        Image { x: 15; y: 12; width: 336; height: 210; source: "../art/schmuck/szenario-" + land.modelData.id + ".png"; sourceSize: Qt.size(336, 210) }
                        Script { x: 10; y: 224; width: 346; height: 54; horizontalAlignment: Text.AlignHCenter; size: 38; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; text: I18n.tr(land.modelData.name) }
                        Script { y: 274; width: parent.width; height: 78; horizontalAlignment: Text.AlignHCenter; size: 64; strength: 800; color: land.count ? Theme.ink : Theme.muted; text: I18n.tr(land.count) }
                    }
                }
                Plate {
                    width: 366; height: 362
                    Sign { x: 88; y: 20; name: "werk"; size: 190 }
                    Script { x: 10; y: 224; width: 346; height: 54; horizontalAlignment: Text.AlignHCenter; size: 38; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; text: I18n.tr("Meisterwerke gebaut") }
                    Script { objectName: "stats.works"; y: 274; width: parent.width; height: 78; horizontalAlignment: Text.AlignHCenter; size: 64; strength: 800; text: I18n.tr(Works.WORKS.reduce((sum, work) => sum + page.stats.works[work.id], 0)) }
                }
            }
        }
    }

    Component {
        id: records
        Item {
            Row {
                spacing: 14
                Repeater {
                    model: ["Mit Meisterwerken", "Ohne Meisterwerke"]
                    Plate {
                        required property string modelData
                        required property int index
                        objectName: index ? "plain" : "great"
                        width: 743; height: 116
                        picked: page.great === (index === 0)
                        down: hit.pressed
                        Row {
                            id: caption
                            anchors.centerIn: parent
                            spacing: 14
                            Sign { visible: page.great === (caption.parent.index === 0); anchors.verticalCenter: parent.verticalCenter; name: "haken"; size: 48 }
                            Script { height: 60; size: 38; text: I18n.tr(caption.parent.modelData) }
                        }
                        MouseArea { id: hit; objectName: "tap"; anchors.fill: parent; onClicked: page.change("great", parent.index === 0) }
                    }
                }
            }
            Repeater {
                model: Balance.LENGTHS
                Column {
                    required property var modelData
                    required property int index
                    x: 600 + index * 300; y: 128; width: 300
                    Script { width: 300; height: 48; horizontalAlignment: Text.AlignHCenter; size: 46; text: I18n.tr(parent.modelData.name) }
                    Label { width: 300; height: 40; horizontalAlignment: Text.AlignHCenter; font.pixelSize: 32; text: I18n.tr(Balance.BALANCE.rounds[parent.modelData.id] + " Runden") }
                }
            }
            Column {
                y: 220
                spacing: 10
                Repeater {
                    model: Scenarios.SCENARIOS
                    Plate {
                        id: row
                        required property var modelData
                        width: 1500; height: 194
                        Image { x: 20; y: 17; width: 256; height: 160; source: "../art/schmuck/szenario-" + row.modelData.id + ".png"; sourceSize: Qt.size(256, 160) }
                        Script { x: 300; width: 296; height: 194; wrapMode: Text.WordWrap; size: 38; lineHeight: 0.9; text: I18n.tr(row.modelData.name) }
                        Repeater {
                            model: Balance.LENGTHS
                            Item {
                                id: cell
                                required property var modelData
                                required property int index
                                readonly property var best: Save.bestOf(page.shelf, { scenario: row.modelData.id, length: modelData.id, works: page.great })
                                objectName: "best." + row.modelData.id + "." + modelData.id
                                x: 600 + index * 300; width: 300; height: 194
                                Points { visible: cell.best !== null; anchors.horizontalCenter: parent.horizontalCenter; y: 30; text: cell.best ? cell.best.points : ""; size: 60 }
                                NameTag { visible: cell.best !== null; x: 12; y: 118; width: 276; height: 58; horizontalAlignment: Text.AlignHCenter; size: 38; text: I18n.tr(cell.best ? cell.best.name : "") }
                                Rectangle { visible: cell.best === null; anchors.centerIn: parent; width: 60; height: 4; color: Look.HAIR }
                            }
                        }
                    }
                }
            }
            Label { y: 1650; width: 1500; height: 56; font.pixelSize: 32; text: I18n.tr("Es zählen freie Partien und der erste Versuch jeder Karte des Tages, ohne Rat.") }
        }
    }

    Component {
        id: medals
        Item {
            readonly property var all: Honors.honorsFor(page.shelf)
            readonly property int at: Math.max(0, page.tab - 2)
            Script { objectName: "honors"; height: 60; size: 46; text: I18n.tr(all.filter(honor => honor.at !== null).length + " von " + all.length + " Ehrenzeichen") }
            Label { anchors.right: parent.right; height: 60; font.pixelSize: 32; text: I18n.tr("Sie gelten für alle an diesem Tablet.") }
            Label { objectName: "honors.rule"; y: 58; width: 1500; height: 46; font.pixelSize: 32; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; text: I18n.tr("Leistungen in einer Partie zählen in freien Partien und beim ersten Versuch der Karte des Tages, ohne Rat.") }
            Grid {
                y: 112
                columns: 2
                spacing: 12
                Repeater {
                    model: all.slice(at * page.perTab, (at + 1) * page.perTab)
                    Plate {
                        id: medal
                        required property var modelData
                        readonly property bool own: modelData.at !== null
                        objectName: "honor." + modelData.id
                        width: 744; height: 257
                        color: own ? Look.PLATE : "transparent"
                        Image { x: 20; y: 42; width: 172; height: 172; source: "../art/schmuck/medaille-" + (medal.own ? medal.modelData.medal : "leer") + ".svg"; sourceSize: Qt.size(172, 172) }
                        Script { x: 212; y: 12; width: 510; height: 54; size: 46; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; text: I18n.tr(medal.modelData.name) }
                        Label { x: 212; y: 66; width: 510; height: 136; wrapMode: Text.WordWrap; verticalAlignment: Text.AlignTop; font.pixelSize: 32; fontSizeMode: Text.Fit; minimumPixelSize: 28; text: I18n.tr(Pages.tied(medal.modelData.text)) }
                        Label {
                            objectName: "state"
                            x: 212; y: 204; width: 510; height: 40
                            font.pixelSize: 32
                            font.variableAxes: ({ wght: 700, wdth: 95 })
                            text: medal.own ? I18n.format("Erhalten am %1", [Texts.dateText(medal.modelData.at, I18n.isEnglish).split(",")[0]])
                                : medal.modelData.need > 1 ? I18n.format("%1 von %2", [medal.modelData.have, medal.modelData.need]) : I18n.tr("Noch offen")
                        }
                    }
                }
            }
        }
    }
}
