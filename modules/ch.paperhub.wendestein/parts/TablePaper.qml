import QtQuick

// The narrow margin stays outside all tap areas and only changes when the design changes.
Rectangle {
    id: paper
    required property var look
    color: look.paper
    Repeater {
        model: 2
        Item {
            required property int index
            width: 60; height: 1740; y: 218
            x: index ? paper.width-width : 0
            rotation: index ? 180 : 0
            Repeater {
                model: 2
                Item {
                    required property int index
                    y: index ? parent.height-height : 0
                    width: 60; height: 702; rotation: index ? 180 : 0
                    Rectangle { x:29; y:22; width:3; height:662; color:paper.look.rail }
                    Rectangle { x:23; y:4; width:15; height:15; rotation:45; color:paper.look.rail }
                    Rectangle { x:25; y:684; width:11; height:11; rotation:45; color:paper.look.panel }
                }
            }
            Image {
                anchors.centerIn:parent; width:46; height:230
                source:"../art/"+paper.look.ornament+".svg"
                sourceSize:Qt.size(width,height)
            }
        }
    }
}
