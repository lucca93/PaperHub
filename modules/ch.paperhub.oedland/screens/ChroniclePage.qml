import QtQuick
import PaperHub 1.5
import "../parts"
import "../parts/look.mjs" as Look
import "../rules/erfolge.mjs" as Feats
import "../rules/ablage.mjs" as Shelf
import "../rules/kern.mjs" as Kern

// Chronicle: numbers of the life, achievements, collection, notes
Frame {
    id: page
    property var args: ({})
    property string part: args.part || "zahlen"          // zahlen | erfolge | sammlung | notizen
    property string group: args.group || ""              // Group of achievements or section of the collection
    property string picked: args.picked || ""
    property int leaf: args.leaf || 0
    readonly property var stats: life && part === "zahlen" ? Feats.statsView(life) : null
    readonly property var feats: life && part === "erfolge" ? Feats.featView(life) : null
    readonly property var album: life && (part === "sammlung" || part === "notizen") ? Feats.collectionView(life) : null
    readonly property var bunch: feats ? feats.groups.filter(one => one.id === group)[0] || feats.groups[0] : null
    readonly property var shelves: album ? album.parts.filter(one => one.id !== "notes") : []
    readonly property var tray: !album ? null : part === "notizen" ? album.parts.filter(one => one.id === "notes")[0] : shelves.filter(one => one.id === group)[0] || shelves[0]
    readonly property int per: part === "erfolge" ? 9 : part === "notizen" ? 11 : 20
    readonly property var list: bunch ? bunch.list : tray ? tray.list : []
    readonly property int leaves: Math.max(1, Math.ceil(list.length / per))
    readonly property var shown: list.slice(leaf * per, (leaf + 1) * per)
    readonly property var one: tray ? tray.list.filter(each => each.id === picked)[0] || shown.filter(each => each.known)[0] || shown[0] || null : null
    title: "Chronik"
    backText: "Zurück"
    objectName: "chronik"

    function keep() { game.remember({ part: part, group: group, picked: picked, leaf: leaf }) }
    function point(id) { picked = id; keep() }
    function turn(to, id) { group = to; picked = id || ""; leaf = 0; keep() }

    Choice {
        width: parent.width; current: page.part; leafs: true
        options: [{ id: "zahlen", name: "Zahlen" }, { id: "erfolge", name: "Erfolge" }, { id: "sammlung", name: "Sammlung" }, { id: "notizen", name: "Notizen" }]
        onPicked: id => { page.part = id; page.turn("") }
    }

    // ---- Numbers
    Item {
        visible: page.stats !== null
        y: 124; width: parent.width; height: parent.height - y
        Rectangle {
            width: parent.width; height: 172; color: Look.C.card; border.width: 4; border.color: Look.C.ink
            Portrait { x: 16; y: 16; width: 140; height: 140; small: true; face: page.life ? page.life.hero.face : "" }
            Txt { x: 184; y: 20; width: 1300; role: "title"; text: I18n.tr(page.life ? page.life.hero.name : ""); wrapMode: Text.NoWrap; elide: Text.ElideRight }
            Txt { x: 184; y: 100; width: 1300; size: 36; text: I18n.tr(page.life && page.stats ? "Stufe " + page.life.hero.level + " · Tag " + page.stats.day + " · " + Shelf.timeText(page.stats.seconds) + " gespielt" : ""); wrapMode: Text.NoWrap }
        }
        Flow {
            y: 190; width: parent.width; height: 1642; spacing: 20; flow: Flow.TopToBottom
            Repeater {
                model: page.stats ? page.stats.groups : []
                Panel {
                    id: box
                    required property var modelData
                    width: 752; height: 56 + 32 + modelData.lines.length * 50; pad: 16; title: modelData.name
                    Column {
                        width: parent.width
                        Repeater {
                            model: box.modelData.lines
                            Item {
                                required property var modelData
                                width: 720; height: 50
                                Txt { width: 470; height: 50; verticalAlignment: Text.AlignVCenter; size: 31; text: I18n.tr(modelData.name); wrapMode: Text.NoWrap; elide: Text.ElideRight; color: modelData.n ? Look.C.ink : Look.C.soft }
                                Txt { anchors.right: parent.right; height: 50; verticalAlignment: Text.AlignVCenter; role: "num"; size: 31; text: I18n.tr(modelData.text); wrapMode: Text.NoWrap; color: modelData.n ? Look.C.ink : Look.C.soft }
                            }
                        }
                    }
                }
            }
            Panel {
                visible: page.stats !== null && page.stats.foes.length > 0
                width: 752; height: 56 + 32 + (page.stats ? page.stats.foes.length : 0) * 66; pad: 16; title: "Am häufigsten begegnet"
                Column {
                    width: parent.width
                    Repeater {
                        model: page.stats ? page.stats.foes : []
                        Item {
                            required property var modelData
                            width: 720; height: 66
                            Image { width: 62; height: 62; source: Look.art("gegner/k/" + modelData.id + ".png"); fillMode: Image.PreserveAspectFit; smooth: true; sourceSize: Qt.size(width, height) }
                            Txt { x: 80; width: 450; height: 66; verticalAlignment: Text.AlignVCenter; role: "strong"; text: I18n.tr(modelData.name); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                            Txt { anchors.right: parent.right; height: 66; verticalAlignment: Text.AlignVCenter; role: "num"; size: 31; text: I18n.tr(modelData.text); wrapMode: Text.NoWrap }
                        }
                    }
                }
            }
        }
    }

    // ---- Achievements
    Item {
        visible: page.feats !== null
        y: 124; width: parent.width; height: parent.height - y
        Txt { width: 700; height: 60; verticalAlignment: Text.AlignVCenter; role: "head"; text: page.feats ? I18n.format("%1 von %2", [page.feats.done, page.feats.of]) : "" }
        Txt { x: 420; width: 1104; height: 60; verticalAlignment: Text.AlignVCenter; horizontalAlignment: Text.AlignRight; size: 29; color: Look.C.soft; text: I18n.tr(page.feats && page.feats.near.length ? "Fast geschafft: " + page.feats.near.map(one => one.name).join(", ") : ""); wrapMode: Text.NoWrap; elide: Text.ElideRight }
        Grid {
            y: 68; columns: 6; spacing: 12
            Repeater {
                model: page.feats ? page.feats.groups : []
                Key { required property var modelData; objectName: "chronik.gruppe." + modelData.id; width: 244; height: 96; size: 28; text: modelData.name; sub: I18n.format("%1 von %2", [modelData.done, modelData.of]); chosen: page.bunch !== null && page.bunch.id === modelData.id; onClicked: { page.turn(modelData.id); page.game.renew() } }
            }
        }
        Column {
            y: 288; width: parent.width; spacing: 10
            Repeater {
                model: page.feats ? page.shown : []
                Rectangle {
                    id: feat
                    required property var modelData
                    width: 1524; height: 142; color: modelData.done ? Look.C.card : "transparent"; border.width: 3; border.color: modelData.done ? Look.C.ink : Look.C.line
                    Rectangle { x: 22; y: 23; width: 96; height: 96; radius: 48; color: feat.modelData.done ? Look.C.ochre : "transparent"; border.width: 5; border.color: feat.modelData.done ? Look.C.ink : Look.C.line; Sign { anchors.centerIn: parent; size: 60; name: feat.modelData.done ? "haken" : "schloss"; opacity: feat.modelData.done ? 1 : 0.6 } }
                    Txt { x: 144; y: 16; width: 760; role: "strong"; size: 36; text: I18n.tr(feat.modelData.name); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                    Txt { x: 144; y: feat.modelData.done ? 72 : 60; width: feat.modelData.done ? 1080 : 740; role: feat.modelData.done ? "quote" : "body"; size: feat.modelData.done ? 34 : 28; color: Look.C.soft; text: I18n.tr(feat.modelData.done ? feat.modelData.say : feat.modelData.text); maximumLineCount: feat.modelData.done ? 1 : 2; elide: Text.ElideRight }
                    Txt { visible: feat.modelData.done; anchors.right: parent.right; anchors.rightMargin: 24; y: 18; role: "strong"; size: 30; color: Look.C.soft; text: I18n.tr(feat.modelData.dayText) }
                    Txt { visible: !feat.modelData.done && feat.modelData.count !== ""; anchors.right: parent.right; anchors.rightMargin: 24; y: 10; role: "strong"; size: 30; text: I18n.format("%1 von %2", [Kern.thousands(feat.modelData.now), Kern.thousands(feat.modelData.of)]); wrapMode: Text.NoWrap }
                    Meter { visible: !feat.modelData.done && feat.modelData.count !== ""; x: 1080; y: 56; width: 420; height: 26; value: feat.modelData.share; tone: Look.C.ochre }
                    Txt { visible: !feat.modelData.done; x: 900; y: feat.modelData.count !== "" ? 90 : 50; width: 600; horizontalAlignment: Text.AlignRight; size: 28; color: Look.C.soft; text: I18n.tr(feat.modelData.reward.map(line => line.text).join(", ")); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                }
            }
        }
    }

    // ---- Collection
    Item {
        visible: page.part === "sammlung" && page.album !== null
        y: 124; width: parent.width; height: parent.height - y
        Grid {
            columns: 3; spacing: 12
            Repeater {
                model: page.shelves
                Key { required property var modelData; objectName: "chronik.fach." + modelData.id; width: 500; height: 96; size: 32; text: modelData.name; sub: I18n.format("%1 von %2", [modelData.now, modelData.of]); chosen: !!page.tray && page.tray.id === modelData.id; onClicked: { page.turn(modelData.id); page.game.renew() } }
            }
        }
        Grid {
            y: 224; columns: 5; spacing: 12
            Repeater {
                model: page.part === "sammlung" ? page.shown : []
                Rectangle {
                    id: cell
                    required property var modelData
                    readonly property bool on: page.one !== null && page.one.id === modelData.id
                    objectName: "chronik.stueck." + modelData.id
                    width: 295; height: 296; color: modelData.known ? Look.C.card : "transparent"; border.width: on ? 8 : 3; border.color: on ? Look.C.ochre : modelData.known ? Look.C.ink : Look.C.line
                    Image { visible: cell.modelData.known; x: 16; y: 14; width: parent.width - 32; height: 196; source: cell.modelData.known ? Look.art(cell.modelData.art) : ""; fillMode: Image.PreserveAspectFit; smooth: true; sourceSize: Qt.size(width, height) }
                    Txt { visible: !cell.modelData.known; y: 14; width: parent.width; height: 196; horizontalAlignment: Text.AlignHCenter; verticalAlignment: Text.AlignVCenter; role: "big"; color: Look.C.line; text: "?" }
                    Txt { x: 12; y: 214; width: parent.width - 24; height: 72; horizontalAlignment: Text.AlignHCenter; verticalAlignment: Text.AlignVCenter; role: "strong"; size: 28; lineHeight: 0.92; text: I18n.tr(cell.modelData.name); color: cell.modelData.known ? Look.C.ink : Look.C.soft; maximumLineCount: 2; elide: Text.ElideRight }
                    MouseArea { anchors.fill: parent; onClicked: page.point(cell.modelData.id) }
                }
            }
        }
        Txt { y: 1468; width: parent.width; height: 130; verticalAlignment: Text.AlignVCenter; role: page.one && page.one.known ? "quote" : "body"; size: 36; color: page.one && page.one.known ? Look.C.ink : Look.C.soft; text: I18n.tr(page.one ? page.one.name + ". " + page.one.note + (/[.?»…]$/.test(page.one.note) ? "" : ".") : ""); maximumLineCount: 3; elide: Text.ElideRight }
    }

    // ---- Notes
    Item {
        visible: page.part === "notizen" && page.album !== null
        y: 124; width: parent.width; height: parent.height - y
        Txt { width: parent.width; height: 60; verticalAlignment: Text.AlignVCenter; role: "head"; text: I18n.tr(page.part === "notizen" && page.tray ? page.tray.now + " von " + page.tray.of + " gefunden" : "") }
        Column {
            y: 72; width: 560; spacing: 12
            Repeater {
                model: page.part === "notizen" ? page.shown : []
                Rectangle {
                    id: note
                    required property var modelData
                    readonly property bool on: page.one !== null && page.one.id === modelData.id
                    objectName: "chronik.notiz." + modelData.id
                    width: 560; height: 124; color: on ? Look.C.steel : modelData.known ? Look.C.card : "transparent"; border.width: 3; border.color: modelData.known ? Look.C.ink : Look.C.line
                    Txt { x: 20; y: 16; width: 520; role: "strong"; text: I18n.tr(note.modelData.name); color: note.on ? Look.C.card : note.modelData.known ? Look.C.ink : Look.C.soft; wrapMode: Text.NoWrap; elide: Text.ElideRight }
                    Txt { x: 20; y: 68; width: 520; size: 28; text: I18n.tr(note.modelData.note); color: note.on ? Look.C.card : Look.C.soft; wrapMode: Text.NoWrap; elide: Text.ElideRight }
                    MouseArea { anchors.fill: parent; onClicked: page.point(note.modelData.id) }
                }
            }
        }
        Rectangle {
            x: 588; y: 72; width: 936; height: 1464; color: Look.C.card; border.width: 4; border.color: Look.C.ink
            Txt { x: 48; y: 48; width: 840; role: "head"; size: 48; text: I18n.tr(page.one && page.part === "notizen" ? page.one.name : "") }
            Txt { x: 48; y: 170; width: 840; size: 31; color: Look.C.soft; text: I18n.tr(page.one && page.part === "notizen" ? page.one.note : "") }
            Rectangle { x: 48; y: 250; width: 840; height: 3; color: Look.C.dim }
            Txt { x: 48; y: 290; width: 840; role: "story"; size: 48; lineHeight: 1.1; text: I18n.tr(page.one && page.part === "notizen" ? page.one.text || "Diese Seite fehlt noch. Manche Notizen liegen in Verstecken, andere behält jemand für sich." : "") }
        }
    }
    Pager { visible: page.part !== "zahlen" && page.leaves > 1; y: page.space.height - 116; page: page.leaf; pages: page.leaves; onTurned: to => { page.leaf = to; page.picked = ""; page.keep() } }
}
