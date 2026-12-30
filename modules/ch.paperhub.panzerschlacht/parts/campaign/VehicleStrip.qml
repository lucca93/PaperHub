import QtQuick
import PaperHub 1.4
import ".."
import "style.mjs" as Style

// Garage collection as a row with pages instead of scrolling. The sheet with the chosen entry is open first.
Rectangle {
    id: strip
    property var entries: []
    property string chosen              // key of the chosen entry
    property string title
    property string note
    property int turned: -1             // sheet chosen by yourself, -1 = the one with the selection
    signal picked(var entry)
    signal leafed()                     // paged: a new picture
    readonly property int per: 6
    readonly property int pages: Style.pageCount(entries.length, per)
    readonly property int page: {
        if (turned >= 0) return Style.validPage(turned, entries.length, per)
        for (let i = 0; i < entries.length; ++i) if (entries[i].key === chosen) return Math.floor(i / per)
        return 0
    }
    readonly property real cell: pages > 1 ? 305 : 348
    width: 2160; height: 420
    color: Style.C.steelDark
    Rectangle { width: parent.width; height: 6; color: Style.C.ink }
    Title { x: 36; y: 8; width: 800; height: 50; size: 32; color: Style.C.white; text: I18n.tr(strip.title) }
    Label {
        x: parent.width - width - 36; y: 8; height: 50
        font.pixelSize: 28
        font.variableAxes: ({ wght: 550, wdth: 82 })
        color: Style.C.sand
        text: I18n.tr(strip.note + (strip.pages > 1 ? "   " + (strip.page + 1) + " / " + strip.pages : ""))
    }
    Key { faint: Style.C.steelLight; objectName: "strip.back"; visible: strip.pages > 1; x: 24; y: 60; width: 134; height: 344; enabled: strip.page > 0; stacked: true; glyph: "left"; glyphSize: 60; textSize: 32; text: "Vorige\nSeite"; onClicked: { strip.turned = strip.page - 1; strip.leafed() } }
    Key { faint: Style.C.steelLight; objectName: "strip.next"; visible: strip.pages > 1; x: 2002; y: 60; width: 134; height: 344; enabled: strip.page < strip.pages - 1; stacked: true; glyph: "right"; glyphSize: 60; textSize: 32; text: "Nächste\nSeite"; onClicked: { strip.turned = strip.page + 1; strip.leafed() } }
    Repeater {
        model: Math.min(strip.per, strip.entries.length - strip.page * strip.per)
        VehicleCard {
            required property int index
            entry: strip.entries[strip.page * strip.per + index] || strip.entries[0]
            objectName: "card." + entry.key
            x: (strip.pages > 1 ? 170 : 36) + index * strip.cell; y: 60
            width: strip.cell; height: 344
            chosen: entry.key === strip.chosen
            onClicked: strip.picked(entry)
        }
    }
}
