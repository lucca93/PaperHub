import QtQuick
import PaperHub 1.4
import PaperHub.Host 1.0

// Game library. Every game gets the same card, see GameCard.qml.
Item {
    id: hub
    signal launch(string id, bool resume)
    signal ask(var spec, var done)
    signal turned()                     // another page, the shell refreshes the display
    property int page: 0                // is kept during the session
    property bool settings: false       // Settings page open
    readonly property var games: sorted(Modules.list, Prefs.sort, Prefs.favorites, Prefs.recent)
    readonly property int perPage: 7
    readonly property int pages: Math.max(1, Math.ceil(games.length / perPage))
    onPagesChanged: page = Math.min(page, pages - 1)    // never an empty page

    // By the visible title. Before that, depending on the choice, the favourites or the recently played.
    function sorted(list, sort, favorites, recent) {
        const liked = Array.from(favorites), played = Array.from(recent)
        const name = game => String(I18n.tr(game.title || game.id)).toLocaleLowerCase()
        // An unusable game shows no star and therefore does not move up either.
        const rank = game => sort === "favoriten" ? (game.ok === true && liked.includes(game.id) ? 0 : 1)
            : sort === "zuletzt" ? (played.includes(game.id) ? played.indexOf(game.id) : played.length) : 0
        return Array.from(list).sort((a, b) => rank(a) - rank(b) || name(a).localeCompare(name(b)))
    }
    // A double tap does not hit the new view.
    function show(change) {
        change()
        Input.hold(500)
        turned()
    }
    function begin(game, storage) {
        // A game with several save states does not displace any game when starting.
        if (!storage.exists || game.slots === true) { launch(game.id, false); return }
        ask({
            title: "Gespeicherte Partie ersetzen?",
            text: (storage.summary !== "" ? "Gespeichert ist: " + Theme.unbroken(storage.summary) + ". " : "")
                  + "Dieser Stand geht verloren, sobald die neue Partie beginnt.",
            actions: [{ id: "weiter", label: "Fortsetzen" }, { id: "neu", label: "Neue Partie", kind: "danger" }, { id: "nein", label: "Abbrechen", kind: "quiet" }]
        }, choice => {
            if (choice === "weiter") hub.launch(game.id, true)
            else if (choice === "neu") hub.launch(game.id, false)
        })
    }

    // As long as the settings are open, the library is completely hidden.
    Item {
        anchors.fill: parent
        visible: !hub.settings

        Item {
            x: Theme.margin; y: 56
            width: parent.width - 2 * Theme.margin; height: 170
            Label { role: "display"; text: I18n.tr("PaperHub Games"); anchors.bottom: rule.top; anchors.bottomMargin: 10 }
            // To the right of the title: battery level, below it the number of games
            Column {
                anchors { right: options.left; rightMargin: Theme.gap; bottom: rule.top; bottomMargin: 30 }
                spacing: 8
                Battery { objectName: "hub.battery"; anchors.right: parent.right }
                Label {
                    objectName: "hub.count"
                    anchors.right: parent.right
                    role: "caption"; color: Theme.muted
                    text: I18n.tr(hub.pages > 1 ? "Spiele " + (hub.page * hub.perPage + 1) + "–" + Math.min(hub.games.length, (hub.page + 1) * hub.perPage) + " von " + hub.games.length
                        : hub.games.length === 1 ? "1 Spiel" : hub.games.length + " Spiele")
                }
            }
            ActionButton {
                id: options
                objectName: "hub.settings"
                kind: "secondary"; text: "Einstellungen"
                anchors { right: parent.right; bottom: rule.top; bottomMargin: 14 }
                onClicked: hub.show(() => hub.settings = true)
            }
            Rectangle { id: rule; width: parent.width; height: 8; color: Theme.ink; anchors.bottom: parent.bottom }
        }

        Column {
            x: Theme.margin; y: 270
            width: parent.width - 2 * Theme.margin
            spacing: Theme.gap
            Repeater {
                model: hub.games.slice(hub.page * hub.perPage, (hub.page + 1) * hub.perPage)
                GameCard {
                    required property var modelData
                    required property int index
                    objectName: "card." + (hub.page * hub.perPage + index)
                    game: modelData
                    width: parent.width
                    onLaunch: resume => hub.launch(game.id, resume)
                    onBegin: storage => hub.begin(game, storage)
                    onExplain: hub.ask({ title: game.title, text: game.problem, actions: [{ id: "ok", label: "Schliessen" }] }, null)
                }
            }
        }
        Column {
            visible: hub.games.length === 0
            x: Theme.margin
            anchors.verticalCenter: parent.verticalCenter
            width: parent.width - 2 * Theme.margin
            spacing: 30
            Label { width: parent.width; role: "title"; text: I18n.tr("Noch kein Spiel installiert") }
            // Installation only happens while PaperHub is not running. So quit first.
            Label { objectName: "hub.howto"; width: parent.width; wrapMode: Text.WordWrap; text: I18n.tr("Beende zuerst PaperHub mit «Zurück zu reMarkable». Kopiere dann ein Spielmodul auf das Tablet und führe dort diesen Befehl aus. DATEI steht für den Pfad des Moduls.") }
            Label { objectName: "hub.command"; width: parent.width; role: "mono"; text: "/home/root/paperhub/games-platform/ph modul-installieren " + I18n.tr("DATEI") }
            Label { width: parent.width; wrapMode: Text.WordWrap; text: I18n.tr("Beim nächsten Start von PaperHub erscheint das Spiel hier.") }
        }

        Brightness {
            objectName: "hub.light"
            x: Theme.margin; y: parent.height - 212 - 24 - Theme.gap - height
            width: parent.width - 2 * Theme.margin
        }

        Item {
            x: Theme.margin; y: parent.height - 212
            width: parent.width - 2 * Theme.margin; height: 180
            Rectangle { width: parent.width; height: 2; y: -24; color: Theme.ink }
            ActionButton { objectName: "hub.exit"; kind: "secondary"; text: "Zurück zu reMarkable"; onClicked: Host.exitToRemarkable() }
            Row {
                visible: hub.pages > 1
                anchors.right: parent.right
                spacing: Theme.gap
                ActionButton { objectName: "hub.previous"; kind: "secondary"; text: "Vorige Seite"; enabled: hub.page > 0; onClicked: hub.show(() => hub.page--) }
                Label { height: Theme.touch; text: I18n.tr((hub.page + 1) + " / " + hub.pages) }
                ActionButton { objectName: "hub.next"; kind: "secondary"; text: "Nächste Seite"; enabled: hub.page < hub.pages - 1; onClicked: hub.show(() => hub.page++) }
            }
            // Only mention the way out via the button if it exists
            Label { objectName: "hub.escape"; y: Theme.touch + 18; role: "caption"; color: Power.keyWorks ? Theme.muted : Theme.red; text: I18n.tr(Power.keyWorks ? "Ein-/Aus-Taste drei Sekunden halten: zurück zu reMarkable" : "Die Ein-/Aus-Taste wird nicht erkannt.") }
            Label { y: Theme.touch + 18; anchors.right: parent.right; role: "caption"; color: Theme.muted; text: I18n.tr("Version " + Host.version) }
        }
    }

    SettingsPage {
        objectName: "hub.options"
        anchors.fill: parent
        visible: hub.settings
        onBack: hub.show(() => hub.settings = false)
    }
}
