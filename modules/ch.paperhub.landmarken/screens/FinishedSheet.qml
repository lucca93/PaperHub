import QtQuick
import PaperHub 1.4
import "../parts/pages.mjs" as Pages
import "../parts/texts.mjs" as Texts
import "../parts"

// all kept finished games, newest first
SheetFrame {
    id: page
    property var finished: []
    readonly property int size: 8
    signal opened(var entry)

    title: "Beendete Partien"

    Column {
        spacing: 12
        Repeater {
            model: page.finished.slice(pager.page * page.size, (pager.page + 1) * page.size)
            Plate {
                id: row
                required property var modelData
                required property int index
                objectName: "record." + index
                width: 1500; height: 200
                down: hit.pressed
                Script { x: 34; y: 12; width: 900; height: 54; size: 46; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; text: I18n.tr(Pages.titleOf(row.modelData)) }
                Label { x: 950; y: 12; width: 516; height: 54; horizontalAlignment: Text.AlignRight; font.pixelSize: 32; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; text: I18n.tr(Pages.lengthName(row.modelData.length)) + ", " + Texts.dateText(row.modelData.at, I18n.isEnglish) }
                Label { objectName: "outcome"; x: 34; y: 62; width: 1432; height: 44; font.pixelSize: 32; font.variableAxes: ({ wght: 650, wdth: 95 }); fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; text: I18n.tr(Pages.outcomeText(row.modelData)) }
                Row {
                    x: 34; y: 106
                    Repeater {
                        model: row.modelData.ranking.reduce((all, seats) => all.concat(seats), [])
                        Item {
                            id: person
                            required property int modelData
                            readonly property var player: row.modelData.players[modelData]
                            width: 358; height: 84
                            Coat { y: 6; coat: person.player.coat; size: 70 }
                            NameTag { x: 76; y: 11; width: 200; height: 62; size: 38; text: I18n.tr(person.player.name) }
                            Script { x: 282; height: 84; size: 46; strength: 800; text: I18n.tr(person.player.points) }
                        }
                    }
                }
                MouseArea { id: hit; objectName: "tap"; anchors.fill: parent; onClicked: page.opened(row.modelData) }
            }
        }
    }
    Pager { id: pager; visible: count > 1; y: 1730; count: Math.max(1, Math.ceil(page.finished.length / page.size)); onPageChanged: page.turned() }
}
