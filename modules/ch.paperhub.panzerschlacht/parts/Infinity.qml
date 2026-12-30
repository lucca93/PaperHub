import QtQuick
import PaperHub 1.0

// Lying figure eight for unlimited supply: two rings, because not every font knows the character.
Item {
    property color tint: Theme.ink
    width: 36; height: 20
    Rectangle { width: 20; height: 20; radius: 10; color: "transparent"; border.color: parent.tint; border.width: 4 }
    Rectangle { x: 16; width: 20; height: 20; radius: 10; color: "transparent"; border.color: parent.tint; border.width: 4 }
}
