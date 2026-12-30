import QtQuick
import PaperHub 1.4
import "../parts"
import "../parts/look.mjs" as Look
import "../rules/held.mjs" as Held
import "../rules/spiel.mjs" as Spiel

// Character: who you are, seven attributes, all values with their origin, abilities
Frame {
    id: page
    property var args: ({})
    property string shelf: args.shelf || "werte"        // werte | schutz | mehr
    property int leaf: args.leaf || 0
    property string asked: args.asked || ""             // Value whose origin is shown, otherwise the abilities
    property string picked: ""                          // chosen ability
    property var plan: []                               // reserved attribute points. The whole page already shows what they would bring
    readonly property var trial: life ? plan.reduce((state, id) => { const done = Spiel.apply(state, { type: "held.attribut", id: id }); return done.ok ? done.state : state }, life) : null
    readonly property var view: trial ? Held.heroView(trial) : null
    readonly property bool dealing: view !== null && (view.attrPoints > 0 || plan.length > 0)
    readonly property var origin: life && asked !== "" ? Held.explain(trial, asked) : null
    readonly property int per: 10
    readonly property var values: !view ? [] : shelf === "werte" ? view.values : shelf === "schutz" ? view.resist : view.extra
    readonly property int leaves: Math.max(1, Math.ceil(values.length / per))
    readonly property var skill: view ? view.abilities.filter(one => one.id === picked)[0] || view.abilities[0] || null : null
    title: "Charakter"
    tab: "charakter"
    objectName: "charakter"

    function keep() { game.remember({ shelf: shelf, leaf: leaf, asked: asked }) }
    function spend() { const ids = plan; plan = []; for (const id of ids) if (!game.act({ type: "held.attribut", id: id })) return }
    function ask(id) { asked = asked === id ? "" : id; keep() }

    // ---- Header: face, name, progress
    Portrait { objectName: "charakter.gesicht"; width: 288; height: 360; face: page.view ? page.view.face : "" }
    Column {
        x: 324; width: parent.width - x; spacing: 8
        Item {
            width: parent.width; height: 74
            Txt { width: parent.width - 330; height: parent.height; role: "title"; text: page.view ? page.view.name : ""; wrapMode: Text.NoWrap; elide: Text.ElideRight; verticalAlignment: Text.AlignVCenter }
            Txt { anchors.right: parent.right; height: parent.height; role: "title"; color: Look.C.rust; text: I18n.tr(page.view ? page.view.title : ""); verticalAlignment: Text.AlignVCenter }
        }
        Txt {
            width: parent.width; size: 30; lineHeight: 0.9; color: Look.C.soft; maximumLineCount: 2; elide: Text.ElideRight
            text: page.view
                ? I18n.tr(page.view.origin.name) + ". " + I18n.tr(page.view.origin.trait.name) + ": " + page.brief(page.view.origin.trait.lines)
                : ""
        }
        Bar { name: "Erfahrung"; sign: "erfahrung"; value: page.view ? page.view.xp.share : 0; tone: Look.C.ochre; note: page.view ? page.view.xp.text + " " + page.view.xp.goal : "" }
        Bar { name: "Leben"; sign: "leben"; value: page.view ? page.view.hp.share : 0; tone: Look.C.rust; note: page.view ? page.view.hp.text : "" }
        Bar { name: "Strahlung"; sign: "strahlung"; value: page.view ? page.view.rad.value / 100 : 0; tone: Look.C.rad; note: page.view ? page.view.rad.name + (page.view.rad.lines.length ? ": " + page.view.rad.lines.map(one => one.text).join(", ") : "") : "" }
    }
    component Bar: Item {
        id: bar
        property string name
        property string sign
        property string note
        property real value
        property color tone
        width: parent.width; height: 60
        Sign { anchors.verticalCenter: parent.verticalCenter; size: 54; name: bar.sign }
        Txt { x: 68; width: 180; height: parent.height; verticalAlignment: Text.AlignVCenter; text: I18n.tr(bar.name); role: "strong"; size: 31; wrapMode: Text.NoWrap }
        Meter { x: 250; width: 330; height: 34; anchors.verticalCenter: parent.verticalCenter; value: bar.value; tone: bar.tone }
        Txt { x: 600; width: parent.width - x; height: parent.height; verticalAlignment: Text.AlignVCenter; text: I18n.tr(bar.note); size: 29; wrapMode: Text.NoWrap; elide: Text.ElideRight }
    }

    // Effects of an attribute in two short lines
    function brief(lines) {
        return lines.map(one => I18n.isEnglish ? Look.tie(I18n.tr(one.text))
            : Look.brief(one.text).replace(/(Nahkampf|Flinten)schaden/, "$1").replace("Kritische Treffer", "Kritisch").replace("Bessere Preise", "Preise")).join(", ")
    }

    // ---- Attributes
    Panel {
        y: 380; width: 752; height: 860; pad: 12
        title: "Attribute"
        note: !page.view ? "" : page.plan.length ? page.plan.length + " vorgemerkt, " + page.view.attrPoints + " frei" : page.view.attrPoints > 0 ? (page.view.attrPoints === 1 ? "1 Punkt frei" : page.view.attrPoints + " Punkte frei") : ""
        tone: page.dealing ? Look.C.rust : Look.C.steel
        Column {
            spacing: 2
            Repeater {
                model: page.view ? page.view.attrs : []
                Item {
                    id: row
                    required property var modelData
                    width: 724; height: 109
                    Rectangle { visible: row.modelData.id !== "st"; width: parent.width; height: 2; color: Look.C.dim }
                    Sign { x: 4; anchors.verticalCenter: parent.verticalCenter; size: 72; name: "attr-" + row.modelData.id }
                    Txt { x: 92; y: about.lineCount > 1 ? 2 : 13; text: I18n.tr(row.modelData.name); role: "strong"; size: 32; wrapMode: Text.NoWrap }
                    Txt {
                        id: about
                        x: 92; y: lineCount > 1 ? 41 : 57; width: page.dealing ? 446 : 548; size: 28; lineHeight: 0.84; role: "small"; color: page.view.attrPoints > 0 ? Look.C.good : Look.C.soft; maximumLineCount: 2; elide: Text.ElideRight
                        text: page.view.attrPoints > 0 && row.modelData.gain.length ? "▲ " + page.brief(row.modelData.gain) : row.modelData.lines.length ? page.brief(row.modelData.lines) : Look.tie(I18n.tr(row.modelData.text))
                    }
                    Txt { x: page.dealing ? 536 : 636; width: 80; color: line.visible ? Look.C.good : Look.C.ink; height: parent.height; horizontalAlignment: Text.AlignRight; verticalAlignment: Text.AlignVCenter; role: "head"; size: 54; text: I18n.tr(row.modelData.value) }
                    Rectangle { id: line; visible: page.plan.indexOf(row.modelData.id) >= 0; x: 556; y: 88; width: 60; height: 6; color: Look.C.good }
                    Key { objectName: "charakter.plus." + row.modelData.id; visible: page.dealing; x: 628; y: 6; width: 96; height: 96; sign: "plus"; enabled: row.modelData.can; onClicked: page.plan = page.plan.concat([row.modelData.id]) }
                }
            }
        }
    }

    // ---- Values
    Panel {
        x: 772; y: 380; width: 752; height: 860; pad: 12
        title: "Werte"; note: "antippen: Woher?"
        Choice {
            width: 724; size: 30; current: page.shelf; leafs: true
            options: [{ id: "werte", name: "Grundwerte" }, { id: "schutz", name: "Schutz" }, { id: "mehr", name: "Weiteres" }]
            onPicked: id => { page.shelf = id; page.leaf = 0; page.keep() }
        }
        Grid {
            y: 110; columns: page.shelf === "werte" ? 1 : 2; columnSpacing: 12; rowSpacing: 12
            Repeater {
                model: page.values.slice(page.leaf * page.per, (page.leaf + 1) * page.per)
                Rectangle {
                    id: tile
                    required property var modelData
                    required property int index
                    readonly property bool on: page.asked === modelData.id
                    objectName: "charakter.wert." + modelData.id
                    width: page.shelf === "werte" ? 724 : 356; height: 98
                    color: on ? Look.C.steel : tap.pressed ? Look.C.dim : Look.C.page
                    border.width: 3; border.color: on ? Look.C.ink : Look.C.line
                    Txt { x: 14; width: parent.width - 28; height: page.shelf === "werte" ? parent.height : 48; verticalAlignment: Text.AlignVCenter; text: I18n.tr(tile.modelData.name); size: page.shelf === "werte" ? 34 : 28; color: tile.on ? Look.C.card : Look.C.ink; wrapMode: Text.NoWrap; elide: Text.ElideRight }
                    Txt { x: 14; y: page.shelf === "werte" ? 0 : 44; width: parent.width - 28; height: page.shelf === "werte" ? parent.height : 48; horizontalAlignment: Text.AlignRight; verticalAlignment: Text.AlignVCenter; role: "num"; size: page.shelf === "werte" ? 40 : 34; text: I18n.tr(tile.modelData.text); color: tile.on ? Look.C.card : tile.modelData.good === false ? Look.C.bad : Look.C.ink; wrapMode: Text.NoWrap }
                    MouseArea { id: tap; anchors.fill: parent; onClicked: page.ask(tile.modelData.id) }
                }
            }
        }
        Txt { visible: page.values.length === 0; y: 130; width: 724; color: Look.C.soft; text: I18n.tr("Noch nichts Besonderes. Talente, Module und gute Kleidung ändern das.") }
        Txt { visible: page.shelf === "werte"; y: 656; width: 724; size: 29; color: Look.C.soft; text: I18n.tr(!page.view ? "" : page.view.load.text + " getragen. " + (page.view.load.note !== "" ? "Das bremst: " + page.view.load.note + "." : "Das spürst du kaum.")); maximumLineCount: 2; elide: Text.ElideRight }
        Pager { visible: page.leaves > 1; anchors.bottom: parent.bottom; page: page.leaf; pages: page.leaves; onTurned: to => { page.leaf = to; page.keep() } }
    }

    // ---- Where a value comes from
    Panel {
        visible: page.origin !== null
        y: 1260; width: parent.width; height: 420; pad: 16
        title: page.origin ? page.origin.name + ": woher er kommt" : ""; note: page.origin ? page.origin.total : ""
        Grid {
            columns: 2; columnSpacing: 32; flow: Grid.TopToBottom; rows: 6
            Repeater {
                model: page.origin ? page.origin.rows.slice(0, page.origin.rows.length > 12 ? 11 : 12) : []
                Item {
                    required property var modelData
                    width: 730; height: 42
                    Txt { width: 580; text: I18n.tr(modelData.name); size: 30; wrapMode: Text.NoWrap; elide: Text.ElideRight }
                    Txt { anchors.right: parent.right; role: "num"; size: 30; text: I18n.tr(modelData.text); color: modelData.good ? Look.C.ink : Look.C.bad; wrapMode: Text.NoWrap }
                }
            }
            Txt { visible: page.origin !== null && page.origin.rows.length > 12; width: 730; height: 42; size: 28; color: Look.C.soft; text: I18n.tr(page.origin ? "und " + (page.origin.rows.length - 11) + " weitere" : "") }
        }
        Txt { y: 268; width: 1180; height: 76; verticalAlignment: Text.AlignVCenter; size: 28; color: Look.C.soft; text: I18n.tr(page.origin ? page.origin.note : "") }
        Key { objectName: "charakter.zu"; anchors.right: parent.right; anchors.bottom: parent.bottom; width: 260; height: 96; size: 32; text: "Schliessen"; onClicked: page.ask("") }
    }

    // ---- Abilities
    Panel {
        visible: page.origin === null
        y: 1260; width: parent.width; height: skills.stacked ? 440 : 420; pad: 16
        title: "Fähigkeiten im Kampf"
        Flow {
            id: skills
            // If they no longer fit into one row at a width of 96, they stand flatter in two
            readonly property int count: page.view ? Math.max(1, page.view.abilities.length) : 1
            readonly property bool stacked: Math.floor(1504 / count) - 12 < 96
            readonly property int side: Math.min(126, Math.floor(1504 / (stacked ? Math.ceil(count / 2) : count)) - 12)
            readonly property int tall: stacked ? 96 : 126
            width: parent.width; spacing: 12
            Repeater {
                model: page.view ? page.view.abilities : []
                Rectangle {
                    id: mark
                    required property var modelData
                    readonly property bool on: page.skill && page.skill.id === modelData.id
                    objectName: "charakter.kann." + modelData.id
                    width: skills.side; height: skills.tall; color: on ? Look.C.steel : press.pressed ? Look.C.dim : Look.C.page
                    border.width: on ? 5 : 3; border.color: on ? Look.C.ochre : Look.C.line
                    Sign { anchors.centerIn: parent; size: skills.stacked ? 80 : 96; name: "kann-" + mark.modelData.id; light: mark.on }
                    MouseArea { id: press; anchors.fill: parent; onClicked: page.picked = mark.modelData.id }
                }
            }
        }
        Txt { visible: page.skill !== null; y: skills.stacked ? 210 : 144; width: parent.width; role: "strong"; text: I18n.tr(page.skill ? page.skill.name + (page.skill.talent !== page.skill.name ? "  ·  aus «" + page.skill.talent + "»" : "") : ""); wrapMode: Text.NoWrap; elide: Text.ElideRight }
        Txt { visible: page.skill !== null; y: skills.stacked ? 256 : 192; width: parent.width; size: skills.stacked ? 30 : 34; text: I18n.tr(page.skill ? page.skill.text : ""); maximumLineCount: skills.stacked ? 2 : 3; elide: Text.ElideRight }
        Txt { visible: page.skill === null; y: 20; width: parent.width; color: Look.C.soft; text: I18n.tr("Noch keine. In jedem Talentbaum warten zwei oder drei davon.") }
    }

    // ---- Footer
    Key { objectName: "charakter.verwerfen"; visible: page.plan.length > 0; y: page.space.height - 116; width: 420; height: 116; text: "Abbrechen"; onClicked: { page.plan = []; page.game.still() } }
    Key { objectName: "charakter.nehmen"; visible: page.plan.length > 0; x: parent.width - 700; y: page.space.height - 116; width: 700; height: 116; kind: "main"; text: "Übernehmen"; sub: page.plan.length === 1 ? "1 Attributpunkt" : page.plan.length + " Attributpunkte"; onClicked: page.spend() }
    Key { objectName: "charakter.chronik"; visible: page.plan.length === 0; y: page.space.height - 116; width: 420; height: 116; sign: "buch"; text: "Chronik"; onClicked: { page.keep(); page.game.go("chronik", {}) } }
    Key {
        objectName: "charakter.talente"; visible: page.plan.length === 0; x: parent.width - 700; y: page.space.height - 116; width: 700; height: 116; kind: "main"; text: "Talente"
        sub: !page.view ? "" : page.view.talentPoints + page.view.masteryPoints > 0 ? (page.view.talentPoints ? page.view.talentPoints + (page.view.talentPoints === 1 ? " Punkt" : " Punkte") + " zu vergeben" : page.view.masteryPoints + (page.view.masteryPoints === 1 ? " Meisterpunkt" : " Meisterpunkte") + " zu vergeben") : page.view.trees.filter(one => one.points > 0).sort((a, b) => b.points - a.points).slice(0, 3).map(one => one.name + " " + one.points).join(" · ")
        onClicked: { page.keep(); page.game.go("talente", {}) }
    }
}
