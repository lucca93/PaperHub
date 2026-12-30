import QtQuick
import PaperHub 1.4
import "look.mjs" as Look
import "pages.mjs" as Pages

// Ranking of a finished game, with portrait, coat of arms, buildings and points
Column {
    id: list
    property var record
    property int row: 132
    // Smaller in very low rows: only one line fits there, so the widest name needs the width.
    readonly property int face: Math.min(width < 900 ? 132 : 150, row - (row < 120 ? 32 : 22))
    readonly property var places: {
        const found = []
        record.ranking.forEach((seats, at) => { for (const seat of seats) found.push({ seat: seat, rank: record.ranking.slice(0, at).reduce((sum, group) => sum + group.length, 1) }) })
        return found
    }
    spacing: 12
    Repeater {
        model: list.places
        Plate {
            id: place
            required property var modelData
            required property int index
            readonly property var player: list.record.players[modelData.seat]
            objectName: "rank." + index
            width: list.width; height: list.row
            color: modelData.rank === 1 ? "#F7DF9C" : Look.PLATE
            border.width: modelData.rank === 1 ? 6 : 4
            Script { x: 16; width: 60; height: parent.height; horizontalAlignment: Text.AlignHCenter; size: 64; strength: 800; text: I18n.tr(place.modelData.rank) }
            Face { x: 82; anchors.verticalCenter: parent.verticalCenter; size: list.face; player: place.player }
            Coat { x: 88 + list.face; anchors.verticalCenter: parent.verticalCenter; size: list.face - 22; coat: place.player.coat }
            NameTag {
                x: 2 * list.face + 78; y: Math.max(12, place.height / 2 - 58); width: list.width - x - 200; height: place.height / 2 + 8 - y    // also inside the ornamental line with two lines in low rows
                size: Math.min(56, place.height * 0.33)
                text: I18n.tr(place.player.name)
            }
            Label {
                x: 2 * list.face + 78; y: place.height / 2 + 8; width: list.width - x - 200; height: 40
                role: "caption"
                font.pixelSize: 32
                color: Theme.muted
                text: I18n.tr(Pages.levelName(place.player) + ", " + place.player.buildings + " Gebäude")
                fontSizeMode: Text.HorizontalFit
                minimumPixelSize: 28
            }
            Points { anchors { right: parent.right; rightMargin: 24; verticalCenter: parent.verticalCenter } text: place.player.points; size: 60 }
        }
    }
}
