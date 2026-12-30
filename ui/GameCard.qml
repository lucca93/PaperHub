import QtQuick
import PaperHub 1.4
import PaperHub.Host 1.0

// Card of a game in the library. All games get the same card and the same banner.
// The dimensions are defined only here, a game module cannot influence them.
Rectangle {
    id: card
    property var game: ({})
    readonly property size banner: Qt.size(260, 182)
    readonly property bool usable: game.ok === true
    readonly property var storage: usable ? Modules.storage(game.id) : null
    readonly property bool resumable: !!storage && storage.exists
    readonly property string saved: resumable ? storage.summary : ""
    readonly property bool favorite: Array.from(Prefs.favorites).includes(game.id)
    signal launch(bool resume)
    signal begin(var storage)
    signal explain()

    function facts() {
        const kind = I18n.tr(game.subtitle || "")
        const people = game.players ? I18n.tr(game.players + (game.players === "1" ? " Person" : " Personen")) : ""
        return kind + (kind && people ? (/[?!.]$/.test(kind) ? " " : ", ") : "") + people
    }

    implicitHeight: banner.height + 2 * border.width
    color: Theme.white
    border.color: usable ? Theme.ink : Theme.line
    border.width: 4
    radius: Theme.radius

    Image {
        objectName: "card.banner"
        x: card.border.width; y: card.border.width
        width: card.banner.width; height: card.banner.height
        visible: card.usable
        source: card.usable ? card.game.preview : ""
        sourceSize: card.banner
        fillMode: Image.PreserveAspectCrop      // other aspect ratios are cropped around the centre
        clip: true
        asynchronous: false
    }
    Rectangle {     // Star for bookmarking: filled means favourite, recognisable even without colour
        objectName: "card.favorite"
        readonly property bool active: card.favorite
        visible: card.usable
        x: card.border.width + 6; y: card.border.width + 6
        width: 96; height: 96
        radius: Theme.radius
        color: Theme.white
        border.color: Theme.ink; border.width: card.favorite ? 4 : 2
        Image { anchors.centerIn: parent; source: card.favorite ? "art/stern-voll.svg" : "art/stern.svg"; sourceSize: Qt.size(60, 60) }
        MouseArea {
            anchors.fill: parent
            // The list reorders while doing so: a double tap would otherwise hit another card.
            onClicked: { const id = card.game.id; Input.hold(500); Prefs.toggleFavorite(id) }
        }
    }
    Column {
        x: card.usable ? 300 : 44
        y: Math.max(card.border.width, (card.height - height) / 2 - (info.lineCount + note.lineCount > 2 ? 6 : 0))
        width: card.width - x - (card.usable ? buttons.width + 56 : details.width + 72)
        spacing: 2
        // Title and category stay readable even next to two buttons: the title gets smaller first.
        // With an open game the number of players gives way, so that the save state keeps two lines.
        // Only when the category alone is too wide does it wrap.
        Label { id: probe; visible: false; role: "heading"; text: I18n.tr(title.text) }
        Label { id: title; objectName: "card.title"; width: parent.width; role: "heading"; font.pixelSize: probe.implicitWidth > width ? 38 : 46; text: I18n.tr(card.game.title || ""); elide: Text.ElideRight }
        Label { id: full; visible: false; role: "caption"; text: I18n.tr(card.facts()) }
        Label { id: info; objectName: "card.facts"; width: parent.width; role: "caption"; color: card.usable ? Theme.petrol : Theme.muted; text: I18n.tr(!card.usable ? I18n.tr("Nicht verfügbar") : card.saved !== "" && card.game.subtitle && full.implicitWidth > width ? I18n.tr(card.game.subtitle) : card.facts()); wrapMode: Text.WordWrap; maximumLineCount: 2; elide: Text.ElideRight }
        Label {     // saved state, otherwise the short description
            id: note
            objectName: "card.note"
            width: parent.width; wrapMode: Text.WordWrap
            visible: text !== ""
            maximumLineCount: info.lineCount > 1 ? 1 : 2; elide: Text.ElideRight
            role: "caption"
            // A saved state stands out with a bookmark and dark lettering.
            leftPadding: card.saved !== "" ? 40 : 0
            color: !card.usable ? Theme.red : card.saved !== "" ? Theme.ink : Theme.muted
            text: I18n.tr(card.usable ? card.saved || card.game.description || "" : card.game.problem || "")
            Image { objectName: "card.marker"; visible: card.saved !== ""; y: 3; source: "art/lesezeichen.svg" }
        }
    }
    ActionButton {
        id: details
        objectName: "card.details"
        visible: !card.usable
        anchors { right: parent.right; rightMargin: 28; verticalCenter: parent.verticalCenter }
        kind: "quiet"; text: "Details"
        onClicked: card.explain()
    }
    Row {
        id: buttons
        visible: card.usable
        anchors { right: parent.right; rightMargin: 28; verticalCenter: parent.verticalCenter }
        spacing: Theme.gap
        ActionButton { objectName: "card.new"; kind: card.resumable ? "secondary" : "primary"; text: "Neue Partie"; onClicked: card.begin(card.storage) }
        ActionButton { objectName: "card.resume"; visible: card.resumable; text: "Fortsetzen"; onClicked: card.launch(true) }
    }
}
