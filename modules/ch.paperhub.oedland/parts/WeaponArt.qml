import QtQuick
import "look.mjs" as Look
import "waffenbild.mjs" as Plan

// Weapon made of body, base parts and fitted modules, as it looks right now.
// mods: { slot: id of the module or "" }. The area is 1400 × 520, the weapon is fitted into it.
Item {
    id: art
    property string base
    property var mods: ({})
    readonly property real unit: Math.min(width / 1400, height / 520)
    readonly property real left0: (width - 1400 * unit) / 2
    readonly property real top0: (height - 520 * unit) / 2
    readonly property var anchors0: Plan.WEAPON_ART[base] ? Plan.WEAPON_ART[base].anchors : ({})
    // point of a module slot in the coordinates of this element
    function spot(slot) {
        const at = anchors0[slot] || [700, 260]
        return Qt.point(left0 + at[0] * unit, top0 + at[1] * unit)
    }
    implicitWidth: 1400
    implicitHeight: 520
    Repeater {
        model: Plan.weaponLayers(art.base, art.mods)
        Image {
            required property var modelData
            x: art.left0 + modelData.x * art.unit
            y: art.top0 + modelData.y * art.unit
            width: modelData.w * art.unit
            height: modelData.h * art.unit
            source: Look.art(modelData.src)
            smooth: true
            sourceSize: art.unit < 0.5 ? Qt.size(width, height) : undefined          // shown small, a small image is enough
        }
    }
}
