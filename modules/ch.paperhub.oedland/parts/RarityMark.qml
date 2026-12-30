import QtQuick
import "look.mjs" as Look

// Rarity symbol. Unusual is a square: the green triangle means "better" everywhere else
Item {
    id: mark
    property int level: 0                   // 0 to 5, −1 = none
    property int size: 40
    width: size; height: size
    Image { visible: mark.level !== 1; width: mark.size; height: mark.size; sourceSize: Qt.size(mark.size, mark.size); source: mark.level < 0 || mark.level === 1 ? "" : Look.art("zeichen/selten-" + mark.level + ".svg") }
    Rectangle { visible: mark.level === 1; anchors.centerIn: parent; width: Math.round(mark.size * 0.7); height: width; color: Look.RARITY[1].colour; border.width: Math.max(3, Math.round(mark.size * 0.08)); border.color: Look.C.ink }
}
