import QtQuick
import PaperHub 1.4
import ".."
import "style.mjs" as Style
import "perkview.mjs" as View
import "../../rules/campaign/perks.mjs" as Perks

// A branch of the skill tree as a circuit, 1400 × 228: the levels from left to right, the two paths at top and bottom.
Item {
    id: lane
    property var branch                 // Entry from BRANCHES
    property var profile
    property string chosen              // Id of the chosen skill
    signal picked(string id)

    readonly property int nodeWidth: 226
    readonly property int nodeHeight: 96
    readonly property int begin: 116
    readonly property real stride: (width - begin - 22 - nodeWidth) / 4
    readonly property var perks: branch ? Perks.PERKS.filter(perk => perk.branch === branch.id) : []
    readonly property var count: branch && profile ? View.branchCount(profile, branch.id) : ({ now: 0, most: 0 })
    readonly property var states: {
        const all = {}
        if (profile) for (const perk of perks) all[perk.id] = View.perkState(profile, perk)
        return all
    }
    function placeX(perk) { return Math.round(begin + perk.at[1] * stride) }
    function placeY(perk) { return Math.round(2 + (height - nodeHeight - 4) * perk.at[0] / 2) }

    implicitWidth: 1400
    implicitHeight: 228

    readonly property var locks: {
        const list = []
        for (const perk of perks) for (const id of perk.excludes) {
            const other = Perks.perkById(id)
            if (other.at[0] > perk.at[0]) list.push({ x: placeX(perk) + nodeWidth / 2, y1: placeY(perk) + nodeHeight, y2: placeY(other) })
        }
        return list
    }

    PerkLinks {
        anchors.fill: parent
        locks: lane.locks
        links: {
            const list = [], half = lane.nodeHeight / 2
            const kindOf = (from, to) => from !== "erworben" ? 0 : to === "erworben" ? 2 : to === "moeglich" || to === "punkte" ? 1 : 0
            for (const perk of lane.perks) {
                const x2 = lane.placeX(perk), y2 = lane.placeY(perk) + half, state = lane.states[perk.id]
                if (perk.needs.length === 0) list.push({ x1: 86, y1: y2, x2: x2, y2: y2, kind: kindOf("erworben", state) })
                for (const id of perk.needs) {
                    const from = Perks.perkById(id)
                    list.push({ x1: lane.placeX(from) + lane.nodeWidth, y1: lane.placeY(from) + half, x2: x2, y2: y2, kind: kindOf(lane.states[id], state) })
                }
            }
            return list
        }
    }
    Repeater {
        model: lane.locks
        Rectangle {
            required property var modelData
            z: 2            // also readable over the selection frame
            x: modelData.x + 22; y: modelData.y1 - 1; width: 76; height: modelData.y2 - modelData.y1 + 2
            radius: 6
            color: Style.C.sandLight
            Label {
                anchors.fill: parent
                horizontalAlignment: Text.AlignHCenter
                font.pixelSize: 28
                font.variableAxes: ({ wght: 750, wdth: 80 })
                color: Style.C.rust
                text: I18n.tr("oder")
            }
        }
    }
    Rectangle {
        x: 18; anchors.verticalCenter: parent.verticalCenter
        width: 76; height: 76; radius: 12
        color: Style.C.white
        border.color: Style.C.ink
        border.width: 4
        Image { anchors.centerIn: parent; width: 60; height: 60; source: lane.branch ? Qt.resolvedUrl("../../art/campaign/branch-" + lane.branch.id + ".svg") : ""; sourceSize: Qt.size(60, 60) }
    }
    NameLabel {
        x: 116; y: 4; width: lane.begin + lane.nodeWidth + 30 - x
        size: 32
        text: I18n.tr(lane.branch ? lane.branch.name : "")
    }
    Label {
        x: 116; y: lane.height - 52; width: lane.nodeWidth; height: 40
        font.pixelSize: 28
        font.variableAxes: ({ wght: 550, wdth: 82 })
        color: Style.C.muted
        text: I18n.tr(lane.count.now + " von " + lane.count.most + " gelernt")
    }
    Repeater {
        model: lane.perks
        PerkNode {
            required property var modelData
            objectName: "perk." + modelData.id
            x: lane.placeX(modelData); y: lane.placeY(modelData)
            z: chosen ? 1 : 0
            width: lane.nodeWidth; height: lane.nodeHeight
            name: modelData.name
            cost: modelData.cost
            status: lane.states[modelData.id] || "gesperrt"
            chosen: lane.chosen === modelData.id
            onClicked: lane.picked(modelData.id)
        }
    }
}
