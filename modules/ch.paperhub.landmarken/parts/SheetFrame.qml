import QtQuick
import PaperHub 1.4
import "look.mjs" as Look

// Full sheet with the title in the cartouche and "Back" top left, during a game also "Pause" top right. The content begins at y = 0 below the title.
Paper {
    id: frame
    property string title
    default property alias content: body.data
    property string notice              // message, for instance about a state that could not be saved
    property bool pausable: false       // during a game: "Pause" on the sheet as well
    signal closed()
    signal pauseRequested()
    signal turned()                     // another page of the same sheet

    Image { x: 410; y: 22; width: 800; height: 208; source: "../art/schmuck/kartusche.svg"; sourceSize: Qt.size(800, 208) }
    Script {
        objectName: "title"
        x: 510; y: 50; width: 600; height: 110
        horizontalAlignment: Text.AlignHCenter
        text: I18n.tr(frame.title)
        size: 68
        strength: 700
        fontSizeMode: Text.HorizontalFit
        minimumPixelSize: 44
    }
    MapButton { objectName: "pause"; visible: frame.pausable; x: 1260; y: 60; width: 300; height: 116; text: "Pause"; onClicked: frame.pauseRequested() }
    MapButton { objectName: "close"; x: 60; y: 60; width: 300; height: 116; sign: "zurueck"; text: "Zurück"; onClicked: frame.closed() }
    Notice { objectName: "notice"; anchors.horizontalCenter: parent.horizontalCenter; y: 184; text: frame.notice }
    Item { id: body; x: 60; y: 244; width: 1500; height: 1876 }
}
