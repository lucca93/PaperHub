import QtQuick
import PaperHub 1.4
import PaperHub.Host 1.0
import ".."
import "../../rules/campaign/shells.mjs" as Shells
import "../../rules/campaign/fleet.mjs" as Fleet
import "../../rules/campaign/missions.mjs" as Missions
import "einsatz.mjs" as Einsatz
import "style.mjs" as Style

// Loading ammunition: less and more per type, above it the tank's storage.
// Changes only the draft load. "Apply" reports it with accepted(load, touched). "Back" and "To the trader"
// take it over too: the briefing reads load and touched for this.
Item {
    id: sheet
    property var profile
    property string mission
    property int uid
    property var load: ({})             // Draft { type: count }
    property var touched: ({})          // only changed types
    property int leaf: 0                // opened page
    signal accepted(var load, var touched)
    signal shopWanted()
    signal leafed()                 // paged: a new picture

    readonly property var vehicle: Missions.vehicleFor(profile, Missions.missionById(mission), uid)
    readonly property var cap: Missions.variantOf(profile, Missions.missionById(mission)).rules.ammoCap
    readonly property var kinds: Einsatz.loadable(profile, mission, uid)
    readonly property string lent: Einsatz.lentText(profile, mission, uid)      // is already in the tank and does not count towards storage
    readonly property int used: Fleet.cargoOf(load)
    readonly property int count: Object.keys(load).reduce((sum, id) => sum + load[id], 0)

    anchors.fill: parent
    z: 400
    Component.onCompleted: Input.hold(500)

    function take(next) {
        const changed = Object.assign({}, touched)
        for (const id of Object.keys(Object.assign({}, load, next))) if ((next[id] || 0) !== (load[id] || 0)) changed[id] = next[id] || 0
        touched = changed
        load = next
    }
    function step(id, by) {
        const next = Object.assign({}, load)
        next[id] = (next[id] || 0) + by
        if (next[id] <= 0) delete next[id]
        take(next)
    }

    MouseArea { y: 148; width: parent.width; height: parent.height - y }     // the header bar stays usable
    Plate {
        objectName: "ammo.plate"
        x: 40; y: 168; width: 2080; height: 1440
        rivets: false
        title: "Munition laden"
        note: Theme.unbroken(sheet.vehicle.name)

        Label { height: 60; font.pixelSize: 36; font.variableAxes: ({ wght: 700, wdth: 82 }); text: I18n.tr("Lager im Panzer") }
        Bar { x: 330; y: 12; width: 900; height: 36; share: sheet.vehicle.stats.cargo > 0 ? sheet.used / sheet.vehicle.stats.cargo : 0 }
        Label {
            objectName: "ammo.used"
            x: 1256; height: 60; width: parent.width - x
            font.pixelSize: 36
            font.variableAxes: ({ wght: 750, wdth: 80 })
            text: I18n.tr(sheet.used + " von " + sheet.vehicle.stats.cargo + " belegt" + (sheet.cap === null ? "" : ", höchstens " + sheet.cap + " erlaubt"))
        }

        Label {
            objectName: "ammo.lent"
            visible: text !== ""
            y: 1134; width: parent.width; height: 42
            font.pixelSize: 32
            font.variableAxes: ({ wght: 650, wdth: 82 })
            text: I18n.tr(sheet.lent)
        }
        Repeater {
            model: Style.pageOf(sheet.kinds, sheet.leaf, 8)
            Rectangle {
                id: tile
                required property var modelData
                required property int index
                readonly property int loaded: sheet.load[modelData.id] || 0
                readonly property string limit: Einsatz.loadLimit(sheet.profile, sheet.mission, sheet.uid, sheet.load, modelData.id)
                objectName: "ammo." + modelData.id
                x: index % 2 * 1022; y: 80 + Math.floor(index / 2) * 264
                width: 1002; height: 248
                radius: 12
                color: loaded > 0 ? Style.C.white : Style.C.sand
                border.color: Style.C.ink
                border.width: loaded > 0 ? 7 : 3
                Image { x: 20; y: 20; width: 120; height: 120; source: Qt.resolvedUrl("../../art/campaign/shell-" + tile.modelData.id + ".svg"); sourceSize: Qt.size(120, 120) }
                Label { x: 160; y: 16; width: 470; height: 50; font.pixelSize: 38; font.variableAxes: ({ wght: 750, wdth: 80 }); text: I18n.tr(tile.modelData.name) }
                Label { x: 160; y: 68; width: 440; wrapMode: Text.WordWrap; font.pixelSize: 32; lineHeight: 0.94; font.variableAxes: ({ wght: 500, wdth: 82 }); text: I18n.tr(tile.modelData.note) }
                Label {
                    x: 24; y: 196; width: 620; height: 44
                    font.pixelSize: 32
                    font.variableAxes: ({ wght: 700, wdth: 80 })
                    text: I18n.tr("Vorrat " + (sheet.profile.shells[tile.modelData.id] || 0) + ", braucht " + tile.modelData.weight + (tile.modelData.weight === 1 ? " Platz" : " Plätze"))
                }
                Key { objectName: "ammo." + tile.modelData.id + ".less"; x: 636; y: 36; width: 126; onDark: false; glyph: "minus"; enabled: tile.loaded > 0; onClicked: sheet.step(tile.modelData.id, -1) }
                Title { x: 766; y: 48; width: 84; height: 92; size: 60; horizontalAlignment: Text.AlignHCenter; text: I18n.tr(String(tile.loaded)) }
                Key { objectName: "ammo." + tile.modelData.id + ".more"; x: 854; y: 36; width: 126; onDark: false; glyph: "plus"; enabled: tile.limit === ""; onClicked: sheet.step(tile.modelData.id, 1) }
                Label {
                    x: 636; y: 160; width: 344; height: 50
                    horizontalAlignment: Text.AlignHCenter
                    font.pixelSize: 32
                    font.variableAxes: ({ wght: 600, wdth: 80 })
                    color: Style.C.rust
                    text: I18n.tr(tile.limit)
                }
            }
        }
        Notice {
            objectName: "ammo.empty"
            y: 120; width: 1400
            text: sheet.kinds.length > 0 ? "" : "Im Lager liegt nichts, das in dieses Rohr passt. Standardgeschosse hast du immer dabei, Sondergeschosse gibt es beim Händler."
        }

        Key { objectName: "ammo.done"; y: parent.height - height; width: 420; onDark: false; tone: "gold"; glyph: "check"; glyphSize: 40; text: "Übernehmen"; onClicked: sheet.accepted(sheet.load, sheet.touched) }
        Key {
            objectName: "ammo.auto"
            x: 444; y: parent.height - height; width: 380
            onDark: false
            enabled: sheet.kinds.length > 0
            text: "Vorschlag laden"
            onClicked: sheet.take(Einsatz.suggestLoad(sheet.profile, sheet.mission, sheet.uid))
        }
        Key { objectName: "ammo.clear"; x: 848; y: parent.height - height; width: 300; onDark: false; enabled: sheet.count > 0; text: "Leeren"; onClicked: sheet.take(({})) }
        Key { objectName: "ammo.shop"; visible: !pager.visible; x: parent.width - width; y: parent.height - height; width: 380; onDark: false; text: "Zum Händler"; onClicked: sheet.shopWanted() }
        Pager { id: pager; objectName: "ammo.pager"; x: parent.width - width; y: parent.height - height - 6; width: 720; page: sheet.leaf; pages: Style.pageCount(sheet.kinds.length, 8); note: sheet.kinds.length + " Sorten"; onTurned: page => { sheet.leaf = page; sheet.leafed() } }
    }
}
