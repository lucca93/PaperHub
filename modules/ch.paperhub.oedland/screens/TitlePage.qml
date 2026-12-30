import QtQuick
import PaperHub 1.4
import "../parts"
import "../parts/look.mjs" as Look
import "../rules/ablage.mjs" as Shelf

// Main menu: picture, lettering, menu buttons on the right, the lives below the character. Resume leads to where the last life stands.
Item {
    id: page
    property var game: null
    property var args: ({})
    readonly property var view: game ? Shelf.shelfView(game.shelf) : null
    readonly property var mine: view && view.active >= 0 ? view.profiles[view.active] : null
    anchors.fill: parent
    objectName: "titel"

    Image { anchors.fill: parent; source: Look.art("titel.png") }
    // With a notice line the lettering becomes smaller so that the umlaut dots below stay clear
    Txt {
        x: 60; y: hint.visible ? 180 : 116; width: 1500; height: 330; size: hint.visible ? 220 : Look.sizeOf("logo"); horizontalAlignment: Text.AlignHCenter; verticalAlignment: Text.AlignVCenter
        role: "logo"; color: Look.C.ink; text: I18n.tr("WASTELAND"); wrapMode: Text.NoWrap; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 200
    }
    Txt { x: 60; y: 446; width: 1500; height: 84; horizontalAlignment: Text.AlignHCenter; role: "quote"; size: 66; text: I18n.tr("Chroniken der verlorenen Welt"); wrapMode: Text.NoWrap }
    Key { objectName: "titel.bibliothek"; anchors { right: parent.right; rightMargin: 44 } y: 12; width: 420; height: 96; text: "Zur Spielebibliothek"; size: 32; onClicked: page.game.exit() }

    // Notice line directly below the header. The save warning takes precedence over every other message
    Rectangle {
        id: hint
        readonly property string words: !page.game ? "" : !page.game.saveFailed ? page.game.notice : "Der Spielstand konnte nicht gesichert werden. Die Partie läuft weiter." + (page.game.notice !== "" ? " " + page.game.notice : "")
        readonly property bool grave: !!page.game && (page.game.saveFailed || page.game.grave)
        visible: words !== ""
        x: 48; y: 120; width: 1524; height: 88; color: grave ? "#F3D0C2" : "#F6DDB8"; border.width: 4; border.color: grave ? Look.C.bad : Look.C.ink
        Sign { x: 20; anchors.verticalCenter: parent.verticalCenter; size: 44; name: hint.grave ? "warnung" : "info" }
        Txt { objectName: "meldung"; x: 78; width: 1426; height: parent.height; verticalAlignment: Text.AlignVCenter; role: "strong"; size: 31; lineHeight: 0.9; text: I18n.tr(hint.words); maximumLineCount: 2; elide: Text.ElideRight; fontSizeMode: Text.VerticalFit; minimumPixelSize: 28 }
    }

    // The lives are below the character. A tap opens one, a new one begins via "New game"
    Grid {
        visible: page.mine !== null
        x: 48; y: 1884; columns: 2; spacing: 12
        Repeater {
            model: page.view ? page.view.profiles : []
            Rectangle {
                id: card
                required property var modelData
                required property int index
                readonly property bool used: modelData !== null
                objectName: "titel.leben." + index
                width: 372; height: 108; color: !used ? "transparent" : tap.pressed ? Look.C.dim : Look.C.card; border.width: used && modelData.active ? 8 : 4; border.color: used && modelData.active ? Look.C.ochre : Look.C.ink
                Portrait { visible: card.used; x: 14; y: 14; width: 80; height: 80; small: true; face: card.used ? card.modelData.face : "h_1" }
                Txt { objectName: "kurz"; visible: card.used; x: 108; y: 12; width: 250; height: 44; role: "strong"; size: 34; text: I18n.tr(card.used ? card.modelData.name : ""); wrapMode: Text.NoWrap; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; elide: Text.ElideRight }
                Txt { visible: card.used; x: 108; y: 56; width: 250; height: 40; size: 28; color: Look.C.soft; text: I18n.tr(card.used ? "Stufe " + card.modelData.level + (card.modelData.done ? " · am Ziel" : " · Kapitel " + card.modelData.chapter) : ""); wrapMode: Text.NoWrap; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; elide: Text.ElideRight }
                Txt { visible: !card.used; width: parent.width; height: parent.height; horizontalAlignment: Text.AlignHCenter; verticalAlignment: Text.AlignVCenter; size: 30; text: I18n.tr("Platz frei"); wrapMode: Text.NoWrap }
                MouseArea { id: tap; objectName: "tap"; anchors.fill: parent; enabled: card.used; onClicked: page.game.open(card.index) }
            }
        }
    }
    Column {
        x: 852; width: 720; spacing: 24
        anchors { bottom: parent.bottom; bottomMargin: 48 }
        Key { objectName: "titel.fortsetzen"; visible: page.mine !== null; width: 720; height: 150; kind: "main"; size: 46; text: "Fortsetzen"; sub: page.mine ? page.mine.name + ", Stufe " + page.mine.level + ", Tag " + page.mine.day + ". " + page.mine.place : ""; onClicked: page.game.open(page.view.active) }
        Key {
            objectName: "titel.neu"; width: 720; height: page.mine ? 116 : 150; kind: page.mine ? "plain" : "main"; size: page.mine ? 38 : 46; text: "Neue Partie"
            sub: page.mine ? "" : "Name, Herkunft, und schon brichst du auf"; enabled: page.view !== null && page.view.free >= 0; reason: "Alle vier Plätze sind belegt"
            onClicked: page.game.begin(page.view.free)
        }
        Key { objectName: "titel.staende"; width: 720; height: 116; size: 38; sign: "speichern"; text: "Spielstände"; onClicked: page.game.go("staende", {}) }
        Key { objectName: "titel.statistik"; width: 720; height: 116; size: 38; sign: "buch"; text: "Statistik"; onClicked: page.game.go("staende", { part: "zahlen" }) }
        Key { objectName: "titel.hilfe"; width: 720; height: 116; size: 38; sign: "hilfe"; text: "Spielregeln"; onClicked: page.game.go("hilfe", {}) }
    }
}
