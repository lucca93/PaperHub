import QtQuick
import PaperHub 1.4
import "look.mjs" as Look

// Paging: back, page x of y, next. The buttons stay in the same place.
Row {
    id: pager
    property int page: 0
    property int pages: 1
    signal turned(int to)
    spacing: 16
    visible: pages > 1
    Key { objectName: "pager.back"; width: 150; height: Look.M.small; sign: "zurueck"; enabled: pager.page > 0; onClicked: { pager.turned(pager.page - 1); Look.leaf() } }
    Txt { width: 190; height: Look.M.small; horizontalAlignment: Text.AlignHCenter; role: "num"; text: I18n.tr((pager.page + 1) + " / " + pager.pages) }
    Key { objectName: "pager.next"; width: 150; height: Look.M.small; sign: "weiter"; enabled: pager.page < pager.pages - 1; onClicked: { pager.turned(pager.page + 1); Look.leaf() } }
}
