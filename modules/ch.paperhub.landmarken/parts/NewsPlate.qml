import QtQuick
import PaperHub 1.4
import "../rules/honors.mjs" as Honors
import "../rules/scenarios.mjs" as Scenarios
import "../rules/words.mjs" as Words
import "pages.mjs" as Pages

// What a game brought that is new: badges of honour and best score. Invisible without news.
Plate {
    id: plate
    property var record
    readonly property var honors: record.news.honors.map(id => Honors.honorById(id)).filter(honor => honor !== null)
    readonly property int most: record.players.reduce((most, player) => player.kind === "mensch" ? Math.max(most, player.points) : most, 0)
    readonly property string best: record.news.best ? "Neuer Bestwert für «" + Scenarios.scenarioById(record.scenario).name + "», " + Pages.lengthName(record.length).toLowerCase() + ", " + (record.works.length ? "mit" : "ohne") + " Meisterwerke" + (record.works.length ? "n" : "") + ": " + Words.pointsText(most) + "." : ""
    visible: honors.length > 0 || best !== ""
    width: 1500; height: 130
    Row {
        id: medals
        x: 22; height: parent.height
        spacing: 4
        Repeater {
            model: plate.honors.slice(0, plate.best === "" ? 6 : 4)        // the text names all of them and needs room
            Image { required property var modelData; anchors.verticalCenter: parent.verticalCenter; width: 108; height: 108; source: "../art/schmuck/medaille-" + modelData.medal + ".svg"; sourceSize: Qt.size(108, 108) }
        }
        Sign { visible: plate.honors.length === 0; anchors.verticalCenter: parent.verticalCenter; name: "ehrung"; size: 100 }
    }
    Label {
        objectName: "news"
        x: medals.x + medals.width + 20; y: 12; width: plate.width - x - 24; height: parent.height - 24
        wrapMode: Text.WordWrap
        font.pixelSize: 38
        font.variableAxes: ({ wght: 650, wdth: 95 })
        fontSizeMode: Text.Fit
        minimumPixelSize: 28
        text: I18n.tr(Pages.tied((plate.honors.length ? (plate.honors.length === 1 ? "Neues Ehrenzeichen: " : "Neue Ehrenzeichen: ") + Words.listText(plate.honors.map(honor => "«" + honor.name + "»")) + ". " : "") + plate.best))
    }
}
