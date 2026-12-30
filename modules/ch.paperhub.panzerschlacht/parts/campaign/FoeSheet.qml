import QtQuick
import PaperHub 1.5
import PaperHub.Host 1.0
import ".."
import "../ui.mjs" as Ui
import "gefecht.mjs" as Words
import "../../rules/campaign/fleet.mjs" as Fleet
import "../../rules/campaign/foes.mjs" as Foes
import "style.mjs" as Style

// Panel of the units, 2160 × 1450, covers field and console: on the left all units on the field, on the right values, intent,
// load and, for bosses, the weak spot.
Item {
    id: sheet
    property var view
    property int index: -1          // chosen unit
    readonly property int per: 8
    // Enemies first, then your own side, destroyed ones last
    readonly property var list: view.tanks.filter(tank => !tank.incoming).sort((a, b) => (a.alive ? 0 : 1) - (b.alive ? 0 : 1) || b.side - a.side || a.id - b.id)
    readonly property var tank: view.tanks[index] || list[0]
    property int page: Style.validPage(Math.floor(Math.max(0, list.findIndex(entry => entry.id === index)) / per), list.length, per)
    readonly property bool foe: tank.side === 1
    readonly property var states: Words.statesOf(view, tank)
    readonly property var brain: tank.brain
    readonly property var level: brain === null ? null : Foes.LEVELS.filter(entry => entry.id === brain.level)[0] || null
    readonly property var style: brain === null ? null : Foes.STYLES.filter(entry => entry.id === brain.style)[0] || null
    readonly property var load: Object.keys(tank.stock).filter(id => id !== Words.SECOND && tank.stock[id] !== 0)
    readonly property var stats: rowsOf(tank)
    signal closed()
    signal leafed()                 // paged: a new picture

    width: 2160; height: 1450
    Component.onCompleted: Input.hold(500)      // the second tap of a double tap should select nothing

    // Words and bars as in garage and workshop: a full bar is good everywhere, for spread too.
    function rowsOf(tank) {
        const known = Fleet.describe({ hp: tank.maxHp, armor: tank.armor, force: tank.force, ap: tank.maxAp, reach: tank.reach, spread: tank.spread })
        const keys = tank.kind === "bau" && tank.box.gun === null ? ["hp", "armor"] : ["hp", "armor", "force", "ap", "reach", "spread"]
        return keys.map(key => {
            const row = known.filter(entry => entry.key === key)[0]
            if (key === "hp") return { key: key, label: row.label, value: Math.ceil(tank.hp) + "/" + tank.maxHp, share: tank.hp / tank.maxHp }
            return { key: key, label: row.label, value: key === "reach" && tank.reach <= 0 ? "steht fest" : row.text, share: row.share }
        })
    }

    MouseArea { anchors.fill: parent }
    Ground { }
    Rectangle { width: parent.width; height: 140; color: Style.C.steelDark }
    Key { objectName: "foes.close"; x: Theme.margin; y: 16; width: 300; glyph: "left"; glyphSize: 40; text: "Zurück"; onClicked: sheet.closed() }
    Title { x: 388; y: 0; width: 1500; height: 140; size: 60; color: Style.C.white; text: I18n.tr("Einheiten auf dem Feld") }

    // --- List ---

    Repeater {
        model: sheet.list.slice(sheet.page * sheet.per, (sheet.page + 1) * sheet.per)
        Rectangle {
            id: card
            required property var modelData
            required property int index
            readonly property bool chosen: modelData.id === sheet.tank.id
            readonly property bool enemy: modelData.side === 1
            readonly property color front: chosen ? Style.C.white : Style.C.ink
            objectName: "unit." + modelData.id
            x: 40; y: 170 + index * 136
            width: 600; height: 122
            radius: 10
            color: chosen ? Style.C.steelDark : modelData.alive ? Style.C.sandLight : Style.C.stone
            border.color: chosen ? Style.C.yellow : modelData.alive ? Style.C.ink : Style.C.line
            border.width: chosen ? 7 : 4
            Rectangle {
                x: 18; y: 19; width: 84; height: 84; radius: 8
                color: card.enemy ? Style.C.red : Style.C.green
                border.color: card.front
                border.width: 4
                opacity: card.modelData.alive ? 1 : 0.4
                Image { anchors.centerIn: parent; width: 66; height: 66; source: card.modelData.emblem === "" ? "" : Qt.resolvedUrl("../../art/emblem-" + card.modelData.emblem + ".svg"); sourceSize: Qt.size(66, 66) }
            }
            NameLabel { objectName: "unit.name"; x: 120; y: 10; width: 460; size: 38; color: card.front; text: I18n.tr(card.modelData.name) }
            Bar { visible: card.modelData.alive; x: 120; y: 72; width: 250; height: 28; share: card.modelData.hp / card.modelData.maxHp; tone: card.enemy ? Style.C.rust : Style.C.olive }
            Label {
                x: card.modelData.alive ? 386 : 120; y: 62; width: 580 - x; height: 48
                font.pixelSize: 32
                font.variableAxes: ({ wght: 650, wdth: 80 })
                color: card.front
                text: {
                    if (!card.modelData.alive) return I18n.tr("zerstört")
                    const hp = Math.ceil(card.modelData.hp)
                    if (card.modelData.own) return I18n.format("%1 LP, du", [hp])
                    const metres = Math.round(Math.abs(card.modelData.x - Words.ownOf(sheet.view).x))
                    return hp + " " + I18n.tr("LP") + ", " + metres + " m"
                }
            }
            MouseArea { objectName: "tap"; anchors.fill: parent; onClicked: sheet.index = card.modelData.id }
        }
    }
    Pager { objectName: "foes.pager"; x: 40; y: 1280; width: 600; page: sheet.page; pages: Style.pageCount(sheet.list.length, sheet.per); onTurned: page => { sheet.page = page; sheet.leafed() } }

    // --- Details ---

    Plate {
        id: plate
        objectName: "details"
        x: 670; y: 170
        width: 1450; height: Math.min(1250, about.y + about.height + chrome)
        head: sheet.foe ? "rost" : "oliv"
        title: sheet.tank.name
        note: sheet.tank.own ? "Dein Panzer" : sheet.tank.title.toLowerCase() === sheet.tank.name.toLowerCase() ? "" : sheet.tank.title
        component Section: Title { size: 36; color: Style.C.rust }
        component Body: Label { wrapMode: Text.WordWrap; verticalAlignment: Text.AlignTop; font.pixelSize: sheet.tank.boss !== null ? 32 : 36; font.variableAxes: ({ wght: 500, wdth: 82 }) }

        Rectangle {     // Picture
            width: 540; height: 330; radius: 8
            color: Style.C.sand
            border.color: Style.C.ink
            border.width: 3
            clip: true
            TankArt {
                visible: sheet.tank.kind === "panzer" && sheet.tank.alive
                readonly property real scaling: sheet.tank.size > 1 ? Math.min(1.05, 290 / (raster[1] + 58)) : 1.4     // 58: masts above the grid
                x: (parent.width - width) / 2; y: 306 - height
                width: raster[0] * scaling; height: raster[1] * scaling
                look: visible ? sheet.tank.look : null
                mirrored: sheet.foe
            }
            Image {
                visible: sheet.tank.kind === "panzer" && !sheet.tank.alive
                anchors.horizontalCenter: parent.horizontalCenter
                y: 306 - height
                width: 380; height: 220
                source: visible ? Qt.resolvedUrl("../../art/wreck.svg") : ""
                sourceSize: Qt.size(380, 220)
            }
            Loader {
                active: sheet.tank.kind === "bau"
                x: 270; y: 302
                scale: 1.45
                transformOrigin: Item.TopLeft
                sourceComponent: BuildView { kind: sheet.tank.type; side: sheet.tank.side; share: sheet.tank.hp / sheet.tank.maxHp; angle: sheet.tank.angle }
            }
        }
        Column {        // Values
            x: 580
            spacing: 4
            Repeater {
                model: sheet.stats
                StatRow { required property var modelData; width: 814; labelWidth: 260; label: modelData.label; value: modelData.value; share: modelData.share }
            }
        }
        Flow {          // what is currently in effect
            id: marks
            y: 346; width: 1394
            spacing: 12
            Badge { visible: sheet.level !== null; tone: "stahl"; text: sheet.level ? "Können: " + sheet.level.name : "" }
            Badge { visible: sheet.style !== null && sheet.tank.kind !== "bau"; tone: "stahl"; text: sheet.style ? "Spielweise: " + sheet.style.name : "" }
            Repeater { model: sheet.states; Badge { required property var modelData; text: modelData.text; sign: modelData.sign; tone: modelData.tone } }
        }
        Column {
            id: about
            objectName: "about"
            y: marks.y + Math.max(44, marks.height) + 18
            width: 1394
            spacing: 10
            Body { objectName: "note"; visible: text !== ""; width: parent.width; font.variableAxes: ({ wght: 650, wdth: 85 }); text: I18n.tr(Words.noteOf(sheet.tank)) }
            Section { visible: weak.visible; topPadding: 6; text: "Schwachstelle" }
            Rectangle {
                id: weak
                objectName: "weakness"
                visible: sheet.tank.boss !== null && sheet.tank.alive
                width: parent.width; height: weakText.height + 28; radius: 8
                color: Style.C.yellow
                border.color: Style.C.ink
                border.width: 4
                Sign { x: 18; anchors.verticalCenter: parent.verticalCenter; width: 48; height: 48; name: "aim" }
                Body { id: weakText; objectName: "weakness.text"; x: 86; y: 14; width: parent.width - 106; font.variableAxes: ({ wght: 700, wdth: 85 }); text: I18n.tr(Words.weaknessOf(sheet.tank)) }
            }
            Repeater {
                model: sheet.tank.boss !== null && sheet.tank.alive ? sheet.tank.boss.rules : []
                Item {
                    required property var modelData
                    width: 1394; height: Math.max(48, ruleText.height)
                    Badge { id: gate; tone: parent.modelData.open ? "oliv" : "rost"; sign: parent.modelData.open ? "check" : "lock"; text: parent.modelData.open ? "jetzt offen" : "Schutz wirkt" }
                    Body { id: ruleText; x: 250; width: parent.width - x; y: 2; text: I18n.tr(parent.modelData.text) }
                }
            }
            Body { visible: sheet.tank.boss !== null && sheet.tank.alive && sheet.tank.boss.text !== ""; width: parent.width; font.variableAxes: ({ wght: 700, wdth: 85 }); text: I18n.tr(sheet.tank.boss ? sheet.tank.boss.text : "") }
            Section { visible: intent.visible; topPadding: 6; text: "Absicht" }
            Body { id: intent; objectName: "intent"; visible: sheet.foe && sheet.tank.alive; width: parent.width; text: Words.intentOf(sheet.view, sheet.tank.id).map(line => I18n.tr(line)).join(" ") }
            Section { visible: cargo.visible; topPadding: 6; text: "An Bord" }
            Flow {
                id: cargo
                objectName: "cargo"
                visible: sheet.tank.alive && sheet.load.length > 0 && (sheet.tank.kind === "panzer" || sheet.tank.box.gun !== null)
                width: parent.width
                spacing: 14
                Repeater {
                    model: sheet.load
                    Row {
                        required property string modelData
                        spacing: 6
                        height: 60
                        Image { width: 56; height: 56; anchors.verticalCenter: parent.verticalCenter; source: Qt.resolvedUrl("../../art/campaign/shell-" + parent.modelData + ".svg"); sourceSize: Qt.size(48, 48) }
                        Label { anchors.verticalCenter: parent.verticalCenter; font.pixelSize: 32; font.variableAxes: ({ wght: 600, wdth: 78 }); text: I18n.tr(Ui.shortAmmo(parent.modelData)) + (sheet.tank.stock[parent.modelData] < 0 ? "" : " × " + sheet.tank.stock[parent.modelData]) }
                    }
                }
                Row {
                    visible: sheet.tank.weapon !== null
                    spacing: 6
                    height: 60
                    Image { width: 56; height: 56; anchors.verticalCenter: parent.verticalCenter; source: Qt.resolvedUrl("../../art/campaign/slot-neben.svg"); sourceSize: Qt.size(56, 56) }
                    Label { anchors.verticalCenter: parent.verticalCenter; font.pixelSize: 32; font.variableAxes: ({ wght: 600, wdth: 78 }); text: sheet.tank.weapon ? I18n.tr(sheet.tank.weapon.name) + " × " + sheet.tank.weapon.left : "" }
                }
            }
        }
    }
}
