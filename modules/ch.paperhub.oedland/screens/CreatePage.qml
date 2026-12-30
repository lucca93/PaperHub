import QtQuick
import PaperHub 1.5
import "../parts"
import "../parts/look.mjs" as Look
import "../rules/held.mjs" as Held
import "../rules/balance/grund.mjs" as Base
import "../rules/balance/held.mjs" as Numbers

// New life: face, name, origin, attributes, difficulty. Everything is pre-filled, "Start game" works right away
Frame {
    id: page
    property var args: ({})
    readonly property string defaultName: I18n.tr("Neun")
    property string name: args.name || defaultName                              // "Restart" brings the previous details along
    property int face: args.face ? Number(args.face.slice(2)) || 1 : 1
    property string origin: args.origin || ""
    property var attrs: null                    // null: the origin's suggestion
    property string difficulty: args.difficulty || "normal"
    readonly property int at: args.at || 0
    readonly property var before: game.shelf.profiles[at]                        // if there is already a life there, it only makes way after a confirmation
    readonly property var view: Held.createView({ origin: origin, attrs: attrs })
    readonly property var from: view.origins.filter(one => one.chosen)[0]
    readonly property var grade: Base.DIFFICULTY.filter(one => one.id === difficulty)[0]
    title: "Neues Leben"
    backText: "Zurück"
    objectName: "erstellen"

    function begin() { game.found(at, { name: name, face: "h_" + face, origin: from.id, attrs: attrs || view.suggest, difficulty: difficulty }) }
    function come(id) { origin = id; attrs = null }
    function change(id, by) {
        const next = {}
        for (const one of view.attrs) next[one.id] = one.value + (one.id === id ? by : 0)
        attrs = next
    }
    function equipmentHint() {
        const weapons = from.weapons.map(name => I18n.tr(name)).join(" " + I18n.tr("und") + " ")
        const attributes = from.bonus.map(one => "+" + one.value + " " + I18n.tr(one.name)).join(", ")
        return Look.tie(I18n.format("Du beginnst mit %1. %2", [weapons, attributes]))
    }

    // ---- Face and name
    Portrait { width: 420; height: 520; face: "h_" + page.face }
    // The name field shows the name, "Edit" opens the keyboard
    Rectangle {
        x: 444; width: 756; height: 116; radius: 10; color: Look.C.card; border.width: 3; border.color: Look.C.line
        Sign { x: 24; anchors.verticalCenter: parent.verticalCenter; size: 64; name: "charakter" }
        Txt { objectName: "erstellen.angabe"; x: 110; width: 622; height: parent.height; verticalAlignment: Text.AlignVCenter; role: "strong"; size: 44; text: page.name; wrapMode: Text.NoWrap; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; elide: Text.ElideRight }
    }
    Key {
        objectName: "erstellen.name"; x: 1224; width: 300; height: 116; text: "Ändern"
        onClicked: page.game.type({ title: "Name für Person 1", value: page.name, maximum: Numbers.NAME_MAX, placeholder: page.defaultName }, text => { page.name = Held.cleanName(text, page.defaultName) })
    }
    Grid {
        x: 444; y: 136; columns: 5; spacing: 12
        Repeater {
            model: 10
            Item {
                id: small
                required property int index
                objectName: "erstellen.gesicht." + (index + 1)
                width: 206; height: 186
                Portrait { anchors.centerIn: parent; width: 186; height: 186; small: true; face: "h_" + (small.index + 1); chosen: page.face === small.index + 1 }
                MouseArea { anchors.fill: parent; onClicked: page.face = small.index + 1 }
            }
        }
    }

    // ---- Origin
    Row {
        y: 548; spacing: 12
        Repeater {
            model: page.view.origins.length          // only the number: that way the cards stay in place and only their values change
            Rectangle {
                id: card
                required property int index
                readonly property var modelData: page.view.origins[index]
                objectName: "erstellen.herkunft." + modelData.id
                width: 244; height: 160; color: modelData.chosen ? Look.C.steel : tap.pressed ? Look.C.dim : Look.C.card; border.width: modelData.chosen ? 8 : 4; border.color: modelData.chosen ? Look.C.ochre : Look.C.ink
                Sign { anchors.horizontalCenter: parent.horizontalCenter; y: 8; size: 76; name: "herkunft-" + card.modelData.id; light: card.modelData.chosen }
                Txt { x: 14; y: 86; width: parent.width - 28; height: 68; horizontalAlignment: Text.AlignHCenter; verticalAlignment: Text.AlignVCenter; role: "strong"; size: 29; lineHeight: 0.92; text: I18n.tr(card.modelData.name); color: card.modelData.chosen ? Look.C.card : Look.C.ink; maximumLineCount: 2 }
                MouseArea { id: tap; anchors.fill: parent; onClicked: page.come(card.modelData.id) }
            }
        }
    }
    Rectangle {
        objectName: "erstellen.kasten"
        y: 712; width: parent.width; height: 414; color: Look.C.card; border.width: 4; border.color: Look.C.steel
        Txt { x: 28; y: 20; width: 780; height: 374; verticalAlignment: Text.AlignVCenter; role: "quote"; size: 39; text: I18n.tr(page.from.text) }
        Rectangle { x: 836; y: 24; width: 3; height: 366; color: Look.C.dim }
        Column {
            objectName: "erstellen.angaben"
            x: 864; width: 632; spacing: 2; anchors.verticalCenter: parent.verticalCenter
            Txt { width: parent.width; role: "strong"; text: I18n.tr(page.from.trait.name) }
            Txt { width: parent.width; size: 29; text: Look.tie(page.from.trait.lines.map(one => I18n.tr(one.text)).join(", ")); maximumLineCount: 2; elide: Text.ElideRight }
            Txt { width: parent.width; role: "strong"; color: Look.C.tone; text: I18n.tr("Fähigkeit: " + page.from.ability.name); wrapMode: Text.NoWrap; elide: Text.ElideRight }
            Txt { width: parent.width; size: 29; text: I18n.tr(page.from.ability.text); maximumLineCount: 3; elide: Text.ElideRight }
            Txt { width: parent.width; size: 29; color: Look.C.soft; text: page.equipmentHint(); maximumLineCount: 2; elide: Text.ElideRight }
        }
    }

    // ---- Attributes
    Txt { y: 1132; height: 52; verticalAlignment: Text.AlignVCenter; role: "head"; text: I18n.tr("Attribute") }
    Txt { anchors.right: parent.right; y: 1132; height: 52; verticalAlignment: Text.AlignVCenter; role: "strong"; color: page.view.left ? Look.C.rust : Look.C.soft; text: I18n.tr(page.view.left === 0 ? "alles verteilt" : page.view.left === 1 ? "noch 1 Punkt" : "noch " + page.view.left + " Punkte") }
    Grid {
        y: 1190; columns: 2; columnSpacing: 20; rowSpacing: 8; flow: Grid.TopToBottom; rows: 4
        Repeater {
            model: page.view.attrs.length
            Rectangle {
                id: row
                required property int index
                readonly property var modelData: page.view.attrs[index]
                width: 752; height: 124; color: Look.C.card; border.width: 2; border.color: Look.C.line
                Sign { x: 10; anchors.verticalCenter: parent.verticalCenter; size: 72; name: "attr-" + row.modelData.id }
                Txt { x: 94; y: 4; width: 340; role: "strong"; text: I18n.tr(row.modelData.name); wrapMode: Text.NoWrap }
                Txt { x: 94; y: 48; width: 344; size: 28; lineHeight: 0.88; color: Look.C.soft; text: I18n.tr(row.modelData.text); maximumLineCount: 2; elide: Text.ElideRight }
                Key { objectName: "erstellen.minus." + row.modelData.id; x: 444; y: 14; width: 96; height: 96; sign: "minus"; enabled: row.modelData.less; onClicked: page.change(row.modelData.id, -1) }
                Txt { x: 544; width: 104; height: parent.height; horizontalAlignment: Text.AlignHCenter; verticalAlignment: Text.AlignVCenter; role: "head"; size: 54; text: I18n.tr(row.modelData.total); color: row.modelData.bonus > 0 ? Look.C.good : row.modelData.bonus < 0 ? Look.C.bad : Look.C.ink }
                Key { objectName: "erstellen.plus." + row.modelData.id; x: 648; y: 14; width: 96; height: 96; sign: "plus"; enabled: row.modelData.more; onClicked: page.change(row.modelData.id, 1) }
            }
        }
        Item {
            width: 752; height: 124
            Txt { width: 460; height: parent.height; verticalAlignment: Text.AlignVCenter; size: 29; color: Look.C.soft; text: I18n.tr(page.view.values.slice(0, 1).concat(page.view.values.slice(4)).map(one => one.name + " " + one.text).join("\n")); maximumLineCount: 3 }
            Key { objectName: "erstellen.vorschlag"; x: 480; y: 14; width: 272; height: 96; size: 32; text: "Vorschlag"; enabled: page.attrs !== null; onClicked: page.attrs = null }
        }
    }

    // ---- Difficulty
    Choice {
        y: 1726; width: parent.width; size: 34; current: page.difficulty
        options: Base.DIFFICULTY.map(one => ({ id: one.id, name: one.name }))
        onPicked: id => page.difficulty = id
    }
    Txt { y: 1836; width: 700; height: 120; verticalAlignment: Text.AlignVCenter; text: I18n.tr(page.grade.text); size: 32; maximumLineCount: 3; color: page.grade.last ? Look.C.bad : Look.C.ink }

    Key {
        objectName: "erstellen.los"; x: parent.width - 800; y: page.space.height - 120; width: 800; height: 120; kind: "main"; size: 46; text: "Partie beginnen"; sub: page.name + ", " + I18n.tr(page.from.name)
        enabled: page.view.ok; reason: page.view.reason
        onClicked: {
            if (page.before === null) { page.begin(); return }
            const old = page.before.state
            page.game.confirm({ title: "Altes Leben ersetzen?", text: old.hero.name + ", Stufe " + old.hero.level + ", Tag " + old.day + ", verschwindet von diesem Platz, samt allen eigenen Ständen.", yes: "Ersetzen", no: "Behalten", danger: true }, () => page.begin())
        }
    }
}
