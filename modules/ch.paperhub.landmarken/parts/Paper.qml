import QtQuick
import PaperHub 1.0

// Parchment as page background. Catches taps so that nothing below reacts.
Rectangle {
    color: Theme.paper
    Image { anchors.fill: parent; source: "../art/schmuck/pergament.png"; fillMode: Image.Tile }
    MouseArea { anchors.fill: parent }
}
