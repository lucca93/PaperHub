import QtQuick
import PaperHub 1.0
import "palette.mjs" as P

Rectangle {
    id: disc
    property int skin: 0
    property int side: 0
    readonly property var colors: P.skins[skin]
    readonly property int rim: Math.max(2,Math.round(width*0.026))
    height: width
    radius: width/2
    color: colors[5+2*side]
    border.width: rim
    border.color: skin===3 && !side ? P.ivory : P.edge
    Rectangle {
        x: disc.rim; y: disc.rim
        width: parent.width-2*x; height: parent.height-4*y
        radius: width/2
        color: disc.colors[4+2*disc.side]
        Rectangle {
            anchors.fill: parent; anchors.margins: Math.round(parent.width*0.084)
            radius: width/2; color: "transparent"
            border.width: Math.max(2,disc.rim-1)
            border.color: disc.colors[5+2*disc.side]
        }
        Image {
            anchors.centerIn:parent; width:parent.width; height:parent.height
            sourceSize:Qt.size(width,height)
            source:width>74 ? "../art/glint.svg" : ""
        }
        Image {
            anchors.centerIn: parent; width: parent.width*0.64; height: width
            sourceSize: Qt.size(width,width)
            source: disc.skin!==4 ? "" : disc.side ? "../art/cross.svg" : "../art/fort.svg"
        }
    }
}
