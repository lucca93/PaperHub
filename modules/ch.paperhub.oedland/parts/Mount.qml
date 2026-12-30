import QtQuick
import PaperHub 1.4
import "look.mjs" as Look

// A module tried out on the own weapons: how it would look and what it would change. mounts: from detailView
Item {
    id: trial
    property var mounts: []
    property string fits
    property int at: 0
    readonly property var one: mounts[Math.min(at, mounts.length - 1)] || null
    // one button instead of three: three long weapon names side by side have no room here
    Key {
        id: guns
        objectName: "einbau.waffe"
        visible: trial.mounts.length > 1
        width: parent.width; height: visible ? 104 : 0; size: 32
        text: trial.one ? trial.one.name : ""
        sub: "Waffe " + (Math.min(trial.at, trial.mounts.length - 1) + 1) + " von " + trial.mounts.length + ". Antippen zeigt die nächste."
        onClicked: trial.at = (Math.min(trial.at, trial.mounts.length - 1) + 1) % trial.mounts.length
    }
    WeaponArt { id: gun; visible: trial.one !== null && trial.height > 560; y: guns.height + 8; width: parent.width; height: visible ? Math.min(width / 2.6923, trial.height - guns.height - 374) : 0; base: trial.one ? trial.one.base : ""; mods: trial.one ? trial.one.mods : ({}) }
    Txt { id: old; objectName: "einbau.statt"; visible: trial.one !== null; y: gun.y + gun.height + 4; width: parent.width; height: 40; role: "strong"; size: 28; text: I18n.tr(!trial.one ? "" : trial.one.old !== "" ? "Statt: " + trial.one.old : "Der Platz dafür ist frei"); wrapMode: Text.NoWrap; elide: Text.ElideRight }
    Compare { visible: trial.one !== null; y: old.y + old.height + 4; width: parent.width; line: 44; most: Math.max(1, Math.floor((trial.height - y - 48 - seats.height) / line)); rows: trial.one ? trial.one.rows : []; beforeName: "jetzt"; nowName: "danach" }
    Txt { id: seats; visible: trial.one !== null; anchors.bottom: parent.bottom; width: parent.width; size: 28; color: Look.C.soft; text: I18n.tr(trial.fits); maximumLineCount: 2; elide: Text.ElideRight; lineHeight: 0.94 }
    Column {
        visible: trial.one === null
        width: parent.width; spacing: 18
        Txt { width: parent.width; text: I18n.tr(trial.fits) }
        Txt { width: parent.width; role: "quote"; color: Look.C.soft; text: I18n.tr("Keine deiner Waffen nimmt es auf. Vielleicht die nächste.") }
    }
}
