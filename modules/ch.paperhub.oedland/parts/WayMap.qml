import QtQuick
import "look.mjs" as Look

// Route map as a sketch: the starting point on the left, the destination on the right. layers from tripView(state).map.
// State always by shape and stroke: here = dark with ring, done = pale with tick, reachable = thick border, past = pale
Rectangle {
    id: way
    property var map: ({ at: null, layers: [] })
    property var picked: null               // tapped location
    readonly property int size: 104
    readonly property real step: (width - 150) / Math.max(1, map.layers.length)
    readonly property var nodes: {
        const out = [{ e: -1, s: 0, kind: "start", name: "Posten 9", place: "", text: "Von hier bist du aufgebrochen.", state: map.at === null ? "hier" : "erledigt", hold: false, x: 74, y: height / 2 }]
        map.layers.forEach((row, e) => {
            const rows = row.reduce((most, one) => Math.max(most, one.s + 1), 1)
            for (const one of row) out.push(Object.assign({}, one, { e: e, x: 74 + (e + 1) * step, y: (one.s + 0.5) * height / rows + ((e * 7 + one.s * 5) % 5 - 2) * 9 * (rows > 1 ? 1 : 0) }))
        })
        return out
    }
    readonly property var paths: {
        const out = [], find = (e, s) => nodes.filter(one => one.e === e && one.s === s)[0], been = one => one.state === "hier" || one.state === "erledigt"
        for (const one of nodes) {
            const targets = one.e < 0 ? (map.layers[0] || []).map(each => each.s) : one.next
            for (const s of targets) {
                const to = find(one.e + 1, s)
                if (to) out.push({ x: one.x, y: one.y, dx: to.x - one.x, dy: to.y - one.y, kind: been(one) && been(to) ? "gegangen" : one.state === "hier" && to.state === "frei" ? "frei" : (one.state === "frei" || one.state === "offen") && to.state === "offen" ? "offen" : "vorbei" })
            }
        }
        return out
    }
    color: Look.C.card
    border.width: 4
    border.color: Look.C.ink

    Repeater {
        model: way.paths
        Rectangle {
            required property var modelData
            readonly property real far: Math.sqrt(modelData.dx * modelData.dx + modelData.dy * modelData.dy)
            x: modelData.x; y: modelData.y - height / 2; width: far
            height: modelData.kind === "gegangen" ? 12 : modelData.kind === "frei" ? 8 : modelData.kind === "offen" ? 4 : 2
            color: modelData.kind === "gegangen" ? Look.C.rust : modelData.kind === "vorbei" ? Look.C.dim : modelData.kind === "offen" ? Look.C.line : Look.C.ink
            transformOrigin: Item.Left; rotation: Math.atan2(modelData.dy, modelData.dx) * 180 / Math.PI; antialiasing: true
        }
    }
    Repeater {
        model: way.nodes
        Item {
            id: node
            required property var modelData
            readonly property string how: modelData.state
            readonly property bool chosen: way.picked !== null && way.picked.e === modelData.e && way.picked.s === modelData.s
            objectName: "weg.ort." + modelData.e + "." + modelData.s
            x: modelData.x - width / 2; y: modelData.y - height / 2; width: way.size; height: way.size
            Rectangle { visible: node.how === "hier" || node.chosen; anchors.centerIn: parent; width: way.size + 28; height: width; radius: width / 2; color: Look.C.card; border.width: 8; border.color: node.how === "hier" ? Look.C.rust : Look.C.ochre }
            Rectangle {
                anchors.fill: parent; radius: width / 2
                color: node.how === "hier" ? Look.C.steel : node.how === "frei" ? "#F6DDB8" : node.how === "offen" ? Look.C.page : Look.C.card
                border.width: node.how === "frei" ? 8 : node.how === "offen" || node.how === "hier" ? 4 : 2; border.color: node.how === "vorbei" ? Look.C.line : Look.C.ink
            }
            Sign { anchors.centerIn: parent; size: 68; name: "ort-" + node.modelData.kind; light: node.how === "hier"; opacity: node.how === "vorbei" ? 0.35 : node.how === "erledigt" ? 0.5 : 1 }
            Sign { visible: node.how === "erledigt" || node.modelData.hold; x: 64; y: 64; size: 46; name: node.modelData.hold ? "warnung" : "haken" }
            MouseArea { objectName: "tap"; anchors.fill: parent; onClicked: way.picked = node.modelData }
        }
    }
}
