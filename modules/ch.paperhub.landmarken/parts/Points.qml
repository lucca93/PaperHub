import QtQuick
import PaperHub 1.4

// Victory points: number and laurel
Row {
    id: points
    property string text
    property int size: 44
    property color color: Theme.ink
    spacing: 6
    Script { anchors.verticalCenter: parent.verticalCenter; text: I18n.tr(points.text); size: points.size; strength: 750; color: points.color }
    Sign { anchors.verticalCenter: parent.verticalCenter; name: "punkte"; size: points.size * 0.9 }
}
