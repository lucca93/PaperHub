import QtQuick
import PaperHub 1.4
import PaperHub.Host 1.0

// Settings of the platform. They apply to the library and all games, are stored on the
// tablet and need no network. Every change applies immediately.
Rectangle {
    id: page
    signal back()
    color: Theme.paper

    PageHeader { title: "Einstellungen"; canGoBack: true; onBackRequested: page.back() }
    Column {
        x: Theme.margin; y: 48 + Theme.touch + Theme.gap + 8 + 36
        width: parent.width - 2 * Theme.margin
        spacing: 32

        Label { objectName: "settings.failed"; visible: Prefs.saveFailed; width: parent.width; color: Theme.red; wrapMode: Text.WordWrap; text: I18n.tr("Die Einstellung konnte nicht gespeichert werden. Sie gilt bis zum Beenden.") }

        Column {
            width: parent.width
            spacing: 12
            Label { objectName: "settings.language"; role: "heading"; text: I18n.tr("Sprache") }
            Choice {
                name: "language"; width: parent.width; value: Prefs.language
                options: [{ value: "de", label: "Deutsch" }, { value: "en", label: "English" }]
                onChosen: language => {
                    Prefs.language = language
                    Input.hold(500)
                }
            }
        }
        Column {
            width: parent.width
            spacing: 12
            Label { role: "heading"; text: I18n.tr("Displayreinigung") }
            Choice {
                name: "refresh"; width: parent.width; value: Prefs.refreshEvery
                options: [
                    { value: 1, label: "Jedes Mal" },
                    { value: 2, label: "Jede zweite" },
                    { value: 3, label: "Jede dritte" },
                    { value: 0, label: "Nur wichtige" }
                ]
                onChosen: interval => {
                    Prefs.refreshEvery = interval
                    Input.hold(500)
                }
            }
            Label { width: parent.width; role: "caption"; color: Theme.muted; wrapMode: Text.WordWrap; text: I18n.tr("Weniger Blinken kann Nachbilder hinterlassen. Spielwechsel, Ruhebild und verdeckte Inhalte werden immer gereinigt.") }
        }
        Column {
            width: parent.width
            spacing: 12
            Label { role: "heading"; text: I18n.tr("Ruhezeit") }
            Label { width: parent.width; role: "caption"; color: Theme.muted; wrapMode: Text.WordWrap; text: I18n.tr("PaperHub ruht nach dieser Zeit ohne Eingabe.") }
            Choice {
                name: "sleep"; width: parent.width; value: Prefs.sleepMinutes
                options: [5, 10, 15, 30].map(minutes => ({ value: minutes, label: minutes + " Minuten" }))
                onChosen: minutes => Prefs.sleepMinutes = minutes
            }
        }
        Column {
            width: parent.width
            spacing: 12
            Label { role: "heading"; text: I18n.tr("Reihenfolge der Bibliothek") }
            Choice {
                name: "sort"; width: parent.width; value: Prefs.sort
                options: [{ value: "favoriten", label: "Favoriten zuerst" }, { value: "name", label: "Name" }, { value: "zuletzt", label: "Zuletzt gespielt" }]
                onChosen: sort => Prefs.sort = sort
            }
            Label { width: parent.width; role: "caption"; color: Theme.muted; wrapMode: Text.WordWrap; text: I18n.tr("Favoriten markierst du mit dem Stern auf der Karte eines Spiels.") }
        }
        Brightness { width: parent.width }
        Label { visible: !Power.dimmable; width: parent.width; role: "caption"; color: Theme.muted; text: I18n.tr("Die Helligkeit lässt sich hier nicht ändern.") }
        Column {
            width: parent.width
            spacing: 12
            Label { role: "heading"; text: I18n.tr("Start per Geste") }
            Label { objectName: "settings.gesture"; width: parent.width; wrapMode: Text.WordWrap; text: I18n.tr(Host.gestureReady ? "Beim Start von PaperHub war die Geste eingeschaltet." : "Beim Start von PaperHub war die Geste ausgeschaltet.") }
            Label { width: parent.width; role: "caption"; color: Theme.muted; wrapMode: Text.WordWrap; lineHeight: 1.15; text: I18n.tr("In der reMarkable-Oberfläche das Dokument schliessen und fünf gespreizte Finger drei Sekunden ruhig auflegen. Eingeschaltet wird die Geste vom PC aus mit «ph bereit», sie gilt bis zum Neustart des Tablets.") }
        }
        Column {
            width: parent.width
            spacing: 12
            Label { role: "heading"; text: I18n.tr("System") }
            Battery { objectName: "settings.battery"; body: true; prefix: "Akku: " }
            Label { objectName: "settings.battery.unknown"; visible: Power.battery < 0; width: parent.width; text: I18n.tr("Akku: nicht lesbar") }
            Label { objectName: "settings.version"; width: parent.width; text: I18n.tr("PaperHub " + Host.version + ", Spielschnittstelle " + Host.api) }
            Label { objectName: "settings.firmware"; width: parent.width; text: I18n.tr("Firmware " + (Host.firmware || "unbekannt") + ", Qt " + Host.qtVersion) }
            Label { objectName: "settings.key"; width: parent.width; color: Power.keyWorks ? Theme.ink : Theme.red; text: I18n.tr(Power.keyWorks ? "Ein-/Aus-Taste: erkannt" : "Ein-/Aus-Taste: nicht erkannt") }
        }
    }
}
