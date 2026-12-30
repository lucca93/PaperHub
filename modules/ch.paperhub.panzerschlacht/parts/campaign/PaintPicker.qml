import QtQuick
import PaperHub 1.4
import ".."
import "style.mjs" as Style

// Paint shop: paint, camouflage pattern and marking colour of a vehicle, below it the chosen swatch with price.
// options comes from paintOptions(). What you own, applied() reports at once; the rest picked() first shows as a preview.
Item {
    id: picker
    property var options: null          // { paint: [...], camo: [...], tint: [...] }
    property string base: "oliv"
    property var trial: null            // pattern you do not own, in the preview: { kind, id } or null
    property bool frozen: false         // view only
    property string reason              // Reason if frozen
    signal applied(string kind, string id)
    signal picked(string kind, string id)
    signal buying()
    readonly property var detail: {
        if (!options || !trial) return null
        for (const entry of options[trial.kind]) if (entry.id === trial.id) return entry
        return null
    }
    readonly property int pitch: 108    // Grid of the swatches, 12 of each stay free
    width: 660; height: 900

    Repeater {
        model: [{ kind: "paint", text: "Lack", y: 0, wide: 168 }, { kind: "camo", text: "Tarnmuster", y: 260, wide: 224 }, { kind: "tint", text: "Kennfarbe und Feldzeichen", y: 520, wide: 112 }]
        Item {
            id: group
            required property var modelData
            readonly property var list: picker.options ? picker.options[modelData.kind] : []
            y: modelData.y
            width: picker.width
            Label { height: 40; font.pixelSize: 32; font.variableAxes: ({ wght: 750, wdth: 85 }); text: I18n.tr(group.modelData.text) }
            Repeater {
                model: group.list.length
                PaintChip {
                    required property int index
                    readonly property var entry: group.list[index]
                    readonly property int columns: Math.floor((picker.width + 12) / group.modelData.wide)
                    objectName: "paint." + entry.kind + "." + entry.id
                    x: index % columns * group.modelData.wide; y: 40 + Math.floor(index / columns) * picker.pitch
                    width: group.modelData.wide - 12; height: picker.pitch - 12
                    kind: entry.kind; value: entry.id; base: picker.base
                    title: entry.name
                    state2: entry.state
                    chosen: picker.trial ? picker.trial.kind === entry.kind && picker.trial.id === entry.id : false
                    onClicked: {
                        if (entry.state === "drauf") picker.picked("", "")
                        else if (entry.state !== "frei") picker.picked(entry.kind, entry.id)
                        else if (!picker.frozen) picker.applied(entry.kind, entry.id)
                    }
                }
            }
        }
    }
    Rectangle { y: 670; width: parent.width; height: 4; color: Style.C.ink }
    Label {
        objectName: "paint.note"
        y: 680; width: parent.width; height: 104
        verticalAlignment: Text.AlignTop
        wrapMode: Text.WordWrap
        font.pixelSize: 32
        lineHeight: 0.94
        font.variableAxes: ({ wght: 550, wdth: 80 })
        text: I18n.tr(picker.reason !== "" ? picker.reason
            : picker.detail ? picker.detail.name + ": " + picker.detail.note + (picker.detail.price > 0 && picker.detail.state === "kaufen" ? " Einmal bezahlt gilt es für alle Panzer." : "")
            : "Tippe auf ein Muster. Kennfarbe und Feldzeichen zeigen im Gefecht, wer du bist.")
    }
    Money { visible: picker.detail !== null && picker.detail.state === "kaufen"; y: 812; amount: picker.detail ? picker.detail.price : 0; enough: picker.detail ? picker.detail.enough : true }
    Key {
        objectName: "paint.buy"
        visible: picker.detail !== null && picker.detail.state === "kaufen"
        x: 230; y: 790; width: parent.width - x; height: 100
        onDark: false
        enabled: !picker.frozen && picker.detail !== null && picker.detail.enough
        textSize: 32
        text: "Kaufen und lackieren"
        onClicked: picker.buying()
    }
    Badge {
        visible: picker.detail !== null && picker.detail.state === "gesperrt"
        y: 812
        sign: "lock"
        text: picker.detail ? picker.detail.why.replace(/\.$/, "") : ""
    }
}
