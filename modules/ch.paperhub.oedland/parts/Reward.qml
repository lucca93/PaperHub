import QtQuick
import PaperHub 1.4
import "look.mjs" as Look

// rewards with symbols: lines from payLines or giftLines [{ id, text }]
Flow {
    id: reward
    property var lines: []
    property int size: 30
    spacing: 14
    function picture(id) {
        const at = id.indexOf("_"), kind = at < 0 ? id : id.slice(0, at), rest = id.slice(at + 1)
        if (kind === "ruf") return Look.sign("fraktion-" + rest)
        if (kind === "mittel") return Look.art("dinge/" + rest + ".png")
        if (kind === "munition") return Look.art("dinge/ammo_" + rest + ".png")
        if (kind === "rohstoff") return Look.art("dinge/mat_" + rest + ".png")
        return Look.sign(kind === "gegenstand" ? "geschenk" : kind)
    }
    Repeater {
        model: reward.lines
        Row {
            required property var modelData
            spacing: 8
            height: Math.max(50, words.implicitHeight)
            Image { width: 46; height: 46; anchors.verticalCenter: parent.verticalCenter; source: reward.picture(modelData.id); fillMode: Image.PreserveAspectFit; smooth: true; sourceSize: Qt.size(width, height) }
            Txt { id: words; width: Math.min(implicitWidth, reward.width - 54); height: parent.height; role: "strong"; size: reward.size; text: I18n.tr(modelData.text); lineHeight: 0.9 }
        }
    }
}
