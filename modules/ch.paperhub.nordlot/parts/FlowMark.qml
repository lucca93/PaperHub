import QtQuick

// Selection mark: ring, filled for the selected option.
Rectangle {
    id: mark
    property bool chosen: false
    property color tint
    width: 44; height: 44
    radius: 22
    color: "transparent"
    border.color: tint
    border.width: 5
    Rectangle {
        visible: mark.chosen
        anchors.centerIn: parent
        width: 22; height: 22
        radius: 11
        color: mark.tint
    }
}
