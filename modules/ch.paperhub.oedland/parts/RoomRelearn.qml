import QtQuick
import PaperHub 1.4
import "../rules/held.mjs" as Held
import "../rules/kern.mjs" as Kern
import "look.mjs" as Look

// relearning: all talent points back
Item {
    id: box
    property var game: null
    readonly property var view: game && game.life ? Held.respecView(game.life) : null
    Panel {
        width: parent.width; height: 460; title: "Umlernen"
        Column {
            width: parent.width; spacing: 20
            Txt { width: parent.width; role: "quote"; text: I18n.tr("Ilke mischt etwas zusammen und stellt einen Eimer daneben. «Morgen kannst du wieder von vorn anfangen», sagt sie. «Den Eimer brauchst du vorher.»") }
            Txt { width: parent.width; text: I18n.tr(box.view ? box.view.text : "") }
            Txt { width: parent.width; role: "strong"; text: I18n.tr(box.view ? "Zurück kommen " + Kern.plural(box.view.points, "Talentpunkt", "Talentpunkte") + (box.view.mastery > 0 ? " und " + Kern.plural(box.view.mastery, "Punkt", "Punkte") + " der Meisterschaft" : "") + "." : "") }
        }
    }
    Key {
        objectName: "raum.umlernen"; x: 772; y: 484; width: 752; height: 124; kind: "main"; text: "Umlernen"; sub: box.view ? Kern.thousands(box.view.cost) + " Marken" : ""; enabled: box.view !== null && box.view.can; reason: box.view ? box.view.reason : ""
        onClicked: box.game.confirm({ title: "Alles neu lernen?", text: "Kostet " + Kern.thousands(box.view.cost) + " Marken. Deine Talente sind danach frei wählbar, die Marken sind weg.", yes: "Umlernen", no: "Lieber nicht" }, () => { if (box.game.act({ type: "held.umlernen" })) box.game.go("talente", {}) })
    }
}
