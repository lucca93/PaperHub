import QtQuick
import PaperHub 1.4
import PaperHub.Host 1.0

// Paging between pages
Item {
    id: pager
    property int page: 0
    property int count: 1
    width: 1500; height: 116
    function go(to) { page = to; Input.hold(500) }
    MapButton { objectName: "page.back"; width: 360; height: 116; sign: "zurueck"; text: "Vorige Seite"; enabled: pager.page > 0; onClicked: pager.go(pager.page - 1) }
    Script { objectName: "page.now"; anchors.centerIn: parent; size: 38; text: I18n.tr((pager.page + 1) + " / " + pager.count) }
    MapButton { objectName: "page.next"; anchors.right: parent.right; width: 360; height: 116; sign: "weiter"; text: "Nächste Seite"; enabled: pager.page < pager.count - 1; onClicked: pager.go(pager.page + 1) }
}
