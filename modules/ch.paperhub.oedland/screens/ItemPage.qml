import QtQuick
import PaperHub 1.4
import "../parts"
import "../parts/look.mjs" as Look
import "../rules/inventar.mjs" as Inv
import "../rules/handwerk.mjs" as Werk
import "../rules/kern.mjs" as Kern

// An item large: picture, values, quirks, comparison with what you wear, equip, dismantle
Frame {
    id: page
    property var args: ({})
    property string slot: args.slot || ""
    property string table: "werte"          // "werte", "lagen" or "held"
    property bool sums: false               // Damage calculation instead of values
    readonly property var view: life ? Inv.detailView(life, { id: args.id || 0, slot: slot }) : null
    readonly property var item: view ? view.item : null
    readonly property var raw: life && item ? Inv.itemOf(life, item.id) : null
    readonly property bool gun: item !== null && item.k === "w"
    readonly property var scrap: life && item && !view.worn ? Werk.salvageView(life, [item.id]) : null
    title: item ? item.kind : "Gegenstand"
    backText: "Zurück"
    tab: "ausruestung"
    objectName: "stueck"

    // The piece no longer exists: back to the list
    Txt { visible: page.item === null; y: 300; width: parent.width; role: "story"; text: I18n.tr("Dieses Stück ist nicht mehr da.") }

    Item {
        visible: page.item !== null
        anchors.fill: parent

        // Picture
        Image { visible: page.gun; width: parent.width; height: 640; source: Look.art("rahmen/werkbank.png") }
        WeaponArt {
            visible: page.gun; x: 62; y: 60; width: 1400; height: 520
            base: page.gun ? page.item.base : ""
            mods: { const out = {}; if (page.gun && page.raw && page.raw.mods) for (const name in page.raw.mods) out[name] = page.raw.mods[name] ? page.raw.mods[name].base : ""; return out }
        }
        Rectangle {
            visible: !page.gun; width: parent.width; height: 640
            color: page.item ? Look.RARITY[page.item.rarity.id].tint : "transparent"; border.color: Look.C.ink; border.width: 3
            Image { x: page.item !== null && page.item.k === "g" ? 180 : (parent.width - width) / 2; anchors.verticalCenter: parent.verticalCenter; width: page.item !== null && page.item.k === "m" ? 840 : 528; height: 528; fillMode: Image.PreserveAspectFit; source: page.item ? Look.big(page.item) : ""; smooth: true }
            FigureArt {
                visible: page.item !== null && page.item.k === "g"; x: 940; y: 14; width: 360; height: 612
                equip: { const out = page.life ? Object.assign({}, page.life.hero.equip) : {}; if (page.view && page.view.slot && page.raw) out[page.view.slot] = page.raw; return out }
            }
        }
        // Name
        Column {
            y: 656; width: parent.width
            Txt { width: parent.width; height: 66; role: "head"; size: 48; text: I18n.tr(page.item ? page.item.title : ""); wrapMode: Text.NoWrap; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 34 }
            Row {
                spacing: 28; height: 46
                Rarity { level: page.item ? page.item.rarity.id : 0; size: 40 }
                Txt { height: 46; size: 32; text: I18n.tr(!page.item ? "" : [page.item.form !== page.item.title ? page.item.form : "", page.item.lv ? "Stufe " + page.item.lv : "", Kern.comma(page.item.kg) + " kg", "Wert " + Kern.thousands(page.item.value), page.item.durMax ? "Haltbarkeit " + Math.ceil(page.item.dur) + " von " + page.item.durMax : "", page.view.worn ? "getragen" : ""].filter(one => one).join(" · ")); wrapMode: Text.NoWrap }
            }
        }

        // Left: what it can do
        Panel {
            y: 792; width: 752; height: parent.height - y - 140; pad: 20; title: page.sums ? "So entsteht der Schaden" : "Werte"
            Item {
                anchors.fill: parent
                Choice { id: kinds; visible: page.gun; width: parent.width; height: visible ? 98 : 0; size: 30; current: page.sums ? "rechnung" : "werte"; options: [{ id: "werte", name: "Werte" }, { id: "rechnung", name: "Rechnung" }]; onPicked: id => page.sums = id === "rechnung" }
                Column {
                    visible: page.sums; y: 110; width: parent.width
                    Repeater {
                        model: page.sums && page.item ? page.item.steps.slice(-13) : []
                        Item {
                            required property var modelData
                            width: parent.width; height: 48
                            Txt { width: 400; height: 48; size: 30; text: I18n.tr(parent.modelData.text); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                            Txt { x: 400; width: 150; height: 48; horizontalAlignment: Text.AlignRight; role: "strong"; size: 30; text: I18n.tr(parent.modelData.change); wrapMode: Text.NoWrap }
                            Txt { x: 550; width: parent.width - 550; height: 48; horizontalAlignment: Text.AlignRight; role: "num"; size: 30; text: I18n.tr(parent.modelData.value); wrapMode: Text.NoWrap }
                        }
                    }
                }
                Facts { visible: !page.sums; y: page.gun ? 110 : 0; width: parent.width; tall: parent.height - y; size: 31; lines: page.item ? page.item.lines : []; traits: page.item ? page.item.traits : []; tale: page.item ? page.item.story : ""; special: page.item !== null && page.item.rarity.id >= 4 }
            }
        }

        // Right: comparison
        Panel {
            x: 772; y: 792; width: parent.width - x; height: parent.height - y - 140; pad: 20
            title: !page.view ? "" : page.view.worn ? "Getragen: " + page.view.slots.filter(one => one.chosen).map(one => one.name).join("") : page.view.against ? "Statt " + page.view.against.title : page.view.slot ? "Der Platz ist frei" : "An deinen Waffen"
            Item {
                anchors.fill: parent
                Choice {
                    id: slots
                    visible: page.view !== null && !page.view.worn && page.view.slots.length > 1
                    width: parent.width; height: visible ? 98 : 0; size: 30; current: page.view ? page.view.slot : ""
                    options: page.view ? page.view.slots.map(one => ({ id: one.slot, name: one.name })) : []
                    onPicked: id => page.slot = id
                }
                Choice {
                    id: tables
                    visible: page.view !== null && page.view.slot !== "" && !page.view.worn
                    y: slots.visible ? 110 : 0; width: parent.width; height: visible ? 98 : 0; size: 30; current: page.table
                    options: [{ id: "werte", name: "Werte" }].concat(page.gun ? [{ id: "lagen", name: "Je Lage" }] : [], [{ id: "held", name: "Für dich" }])
                    onPicked: id => page.table = id
                }
                Compare {
                    visible: tables.visible
                    y: tables.y + 110; width: parent.width; line: 44; most: Math.max(1, Math.floor((parent.height - y - 40) / line))
                    rows: !page.view ? [] : page.table === "held" ? page.view.hero : page.table === "lagen" ? page.view.situations : page.view.rows
                    lead: page.view && page.view.against ? page.view.against.fitted : ""; beforeName: "jetzt"; nowName: "danach"
                }
                Mount { visible: page.item !== null && page.item.k === "m"; anchors.fill: parent; mounts: page.view ? page.view.mounts : []; fits: page.item ? page.item.fits + "." : "" }
                Column {
                    visible: !tables.visible && page.item !== null && page.item.k !== "m"; width: parent.width; spacing: 14
                    Txt { visible: page.view !== null && page.view.worn === ""; width: parent.width; text: I18n.tr(page.item ? page.item.fits + "." : "") }
                    Column {
                        visible: page.view !== null && page.view.worn !== "" && page.gun; width: parent.width
                        Txt { width: parent.width; height: 48; role: "label"; text: I18n.tr("Schaden je AP, mit Treffern und Nachladen"); wrapMode: Text.NoWrap }
                        Repeater {
                            model: page.view && page.view.worn !== "" && page.gun ? page.view.situations : []
                            Rectangle {
                                id: lage
                                required property var modelData
                                required property int index
                                width: parent.width; height: 46; color: index % 2 === 0 ? "#EBE1C6" : "transparent"
                                Txt { x: 8; width: 560; height: 46; verticalAlignment: Text.AlignVCenter; size: 30; text: I18n.tr(lage.modelData.name); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                                Txt { x: 568; width: parent.width - x - 8; height: 46; verticalAlignment: Text.AlignVCenter; horizontalAlignment: Text.AlignRight; role: "num"; size: 30; text: I18n.tr(lage.modelData.now); wrapMode: Text.NoWrap }
                            }
                        }
                    }
                    Column {
                        visible: page.item !== null && page.item.affixes.length > 0; width: parent.width
                        Txt { width: 712; height: 48; role: "label"; text: I18n.tr(page.item && page.item.affixes.length === 1 ? "Zusatz" : "Zusätze"); Txt { x: 512; width: 200; height: 48; horizontalAlignment: Text.AlignRight; role: "small"; color: Look.C.soft; text: I18n.tr("höchstens"); wrapMode: Text.NoWrap } }
                        Repeater {
                            model: page.item ? page.item.affixes : []
                            Item {
                                required property var modelData
                                width: 712; height: 44
                                Txt { width: 540; height: 44; size: 30; text: I18n.tr(Look.brief(parent.modelData.text)); wrapMode: Text.NoWrap; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; elide: Text.ElideRight }
                                Txt { x: 552; width: 160; height: 44; horizontalAlignment: Text.AlignRight; role: "num"; size: 28; color: Look.C.soft; text: I18n.tr(parent.modelData.most); wrapMode: Text.NoWrap }
                            }
                        }
                    }
                }
            }
        }

        // Buttons
        Key {
            objectName: "item.fav"; y: parent.height - height; width: 250; size: 32; sign: page.item && page.item.fav ? "liebling" : "liebling-leer"; text: "Liebling"; chosen: page.item !== null && page.item.fav
            onClicked: page.game.act({ type: "inv.liebling", id: page.item.id })
        }
        Key {
            objectName: "item.hand"; visible: page.gun && page.view.worn !== ""; x: 266; y: parent.height - height; width: 300; size: 32
            readonly property bool first: page.life !== null && page.view !== null && page.life.hero.active === page.view.worn
            text: first ? "In der Hand" : "In die Hand"; sub: "damit beginnst du"; reason: "damit beginnst du"; enabled: !first
            onClicked: page.game.act({ type: "inv.waffe", active: page.view.worn })
        }
        Key {
            objectName: "item.scrap"; visible: !page.gun || page.view.worn === ""; x: 266; y: parent.height - height; width: 300; size: 32; text: "Zerlegen"
            enabled: page.scrap !== null && page.scrap.can !== false && !page.item.fav; reason: page.view && page.view.worn ? "Du trägst es" : page.item && page.item.fav ? "Es ist ein Liebling" : page.scrap ? page.scrap.reason || "" : ""
            onClicked: page.game.confirm({ title: Kern.quoted(page.item.title) + " zerlegen?", text: "Du erhältst " + page.scrap.text + ". Das Stück ist danach weg.", yes: "Zerlegen", no: "Behalten", danger: true }, () => { if (page.game.act(page.life.trip ? { type: "tour.zerlegen", id: page.item.id } : { type: "werk.zerlegen", ids: [page.item.id] })) page.game.back() })
        }
        Key {
            objectName: "item.more"; x: 582; y: parent.height - height; width: 340; size: 32
            readonly property bool away: page.life !== null && page.life.trip !== null      // on the road: put down to become lighter
            text: away ? "Liegen lassen" : page.gun ? "Zur Werkbank" : "In der Schmiede"; visible: page.item !== null && (away ? page.view.worn === "" : page.item.k !== "m")
            onClicked: if (away) page.game.confirm({ title: Kern.quoted(page.item.title) + " liegen lassen?", text: "Du nimmst es nicht mit nach Hause.", yes: "Liegen lassen", no: "Behalten", danger: true }, () => { if (page.game.act({ type: "tour.liegenlassen", id: page.item.id })) page.game.back() }); else if (page.gun) page.game.go("werkstatt", { weapon: page.item.id }); else page.game.go("raum", { id: "schmiede", item: page.item.id })
        }
        Key {
            objectName: "item.wear"; x: 938; y: parent.height - height; width: parent.width - x; kind: page.view && page.view.worn ? "plain" : "main"
            readonly property bool part: page.item !== null && page.item.k === "m"
            text: part ? "In die Werkstatt" : page.view && page.view.worn ? "Ablegen" : "Anlegen"; enabled: page.view !== null && (part || page.view.worn !== "" || page.view.reason === ""); reason: page.view ? page.view.reason : ""
            onClicked: if (part) page.game.go("werkstatt", page.view.mounts.length ? { weapon: page.view.mounts[0].id, slot: page.view.mounts[0].slot, mod: page.item.id } : {}); else page.game.act(page.view.worn ? { type: "inv.ablegen", slot: page.view.worn } : { type: "inv.anlegen", id: page.item.id, slot: page.view.slot })
        }
    }
}
