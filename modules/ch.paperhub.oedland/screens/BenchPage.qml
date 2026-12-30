import QtQuick
import PaperHub 1.4
import "../parts"
import "../parts/look.mjs" as Look
import "../rules/inventar.mjs" as Inv

// Weapon workshop: large weapon with module slots, suitable modules, before and after, three templates
Frame {
    id: page
    property var args: ({})
    property int weapon: args.weapon || 0
    property string slot: args.slot || ""
    property int part: args.mod || 0        // module selected as a trial, 0 = none
    property string side: "module"          // "module", "vorlagen" or "waffen"
    property string table: "werte"          // "werte" or "lagen"
    property int leaf: 0
    readonly property var bench: life ? Inv.workbenchView(life, weapon) : null
    readonly property string place: !bench ? "" : bench.slots.some(one => one.slot === slot) ? slot : bench.slots[0].slot
    readonly property var here: bench ? bench.slots.filter(one => one.slot === place)[0] || null : null
    readonly property var modules: bench ? Inv.moduleView(life, { weapon: bench.weapon.id, slot: place, page: leaf, per: 5 }) : null
    readonly property var trial: bench && part ? Inv.moduleChange(life, { weapon: bench.weapon.id, slot: place, mod: part }) : null
    readonly property var mounted: {
        const out = {}
        if (bench) for (const one of bench.slots) out[one.slot] = one.mod ? one.mod.base : ""
        if (trial && trial.ok) out[place] = trial.module.base
        return out
    }
    readonly property var kit: { const out = {}; if (life && side === "waffen") for (const one of Inv.weaponsOf(life)) { const mods = {}; for (const name of Object.keys(one.mods || {})) mods[name] = one.mods[name] ? one.mods[name].base : ""; out[one.id] = mods } return out }
    readonly property var lagen: ({ ideal: "Ideal, freies Ziel", nah: "Auf Tuchfühlung", fern: "2 Felder zu weit", deckung: "Volle Deckung", panzer: "Schwer gepanzert", gruppe: "Zwei Gegner", lauf: "Nach 1 Schritt", lang: "Langes Gefecht", kurz: "Erster Angriff" })
    readonly property int turn: bench ? bench.weapons.findIndex(one => one.chosen) : 0
    title: "Werkstatt"
    tab: "werkstatt"
    objectName: "werkstatt"
    backText: game && game.trail.length ? "Zurück" : ""

    function take(id) {
        weapon = id
        part = 0
        leaf = 0
        game.remember({ weapon: id, slot: place })
    }
    function pick(name) {
        slot = name
        part = 0
        leaf = 0
        side = "module"
        game.remember({ weapon: bench.weapon.id, slot: name })
    }
    // Labels above and below the weapon, as close as possible to their attachment point and without overlapping each other
    function lay(slots, room, unit) {
        const list = slots.map(one => ({ slot: one, x: art.x + art.spot(one.slot).x - unit / 2 })).sort((a, b) => a.x - b.x)
        const wish = list.map(one => one.x)
        for (let i = 1; i < list.length; i++) list[i].x = Math.max(list[i - 1].x + unit + 14, list[i].x)
        const drift = list.reduce((sum, one, i) => sum + one.x - wish[i], 0) / Math.max(1, list.length)
        for (let i = 0; i < list.length; i++) list[i].x = Math.max(i ? list[i - 1].x + unit + 14 : 14, list[i].x - drift)
        for (let i = list.length - 1; i >= 0; i--) list[i].x = Math.min(i < list.length - 1 ? list[i + 1].x - unit - 14 : room - unit - 14, list[i].x)
        return list
    }
    readonly property var upper: bench ? lay(bench.slots.filter(one => ["optik", "gehaeuse", "lauf"].indexOf(one.slot) >= 0), bank.width, 350) : []
    readonly property var lower: bench ? lay(bench.slots.filter(one => ["optik", "gehaeuse", "lauf"].indexOf(one.slot) < 0), bank.width, 350) : []

    // Without a weapon
    Panel {
        visible: page.bench === null
        y: 300; width: parent.width; title: "Die Werkbank ist leer"
        Txt { width: parent.width; role: "story"; text: I18n.tr("Hier liegt keine Waffe. Lege eine an oder bring eine von draussen mit, dann kannst du sie umbauen.") }
    }

    Item {
        visible: page.bench !== null
        anchors.fill: parent

        // Header line: which weapon
        Key { objectName: "bench.back"; width: 150; height: 96; sign: "zurueck"; enabled: page.bench !== null && page.bench.weapons.length > 1; onClicked: page.take(page.bench.weapons[(page.turn + page.bench.weapons.length - 1) % page.bench.weapons.length].id) }
        Column {
            x: 174; width: parent.width - 348; height: 96
            Txt { width: parent.width; height: 54; horizontalAlignment: Text.AlignHCenter; role: "head"; text: I18n.tr(page.bench ? page.bench.weapon.title : ""); wrapMode: Text.NoWrap; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 30 }
            Row {
                anchors.horizontalCenter: parent.horizontalCenter; height: 42; spacing: 24
                Rarity { level: page.bench ? page.bench.weapon.rarity.id : 0; size: 38 }
                Txt { height: 42; role: "small"; text: I18n.tr(page.bench ? page.bench.weapon.kind + ", Stufe " + page.bench.weapon.lv + (page.bench.worn ? ", getragen" : "") + " · " + (page.turn + 1) + " von " + page.bench.weapons.length : ""); wrapMode: Text.NoWrap }
            }
        }
        Key { objectName: "bench.next"; x: parent.width - 150; width: 150; height: 96; sign: "weiter"; enabled: page.bench !== null && page.bench.weapons.length > 1; onClicked: page.take(page.bench.weapons[(page.turn + 1) % page.bench.weapons.length].id) }

        // Workbench
        Image {
            id: bank
            y: 110; width: parent.width; height: 772
            source: Look.art("rahmen/werkbank.png")
            WeaponArt { id: art; x: 62; y: 126; width: 1400; height: 520; base: page.bench ? page.bench.weapon.base : ""; mods: page.mounted }
            Repeater {
                model: page.upper
                SlotMark {
                    required property var modelData
                    objectName: "bench.slot." + modelData.slot.slot
                    x: modelData.x; y: 14
                    slot: modelData.slot; chosen: page.place === modelData.slot.slot
                    preview: chosen && page.trial && page.trial.ok ? page.trial.module.title : ""
                    target: Qt.point(art.x + art.spot(modelData.slot.slot).x - x, art.y + art.spot(modelData.slot.slot).y - y)
                    onClicked: page.pick(modelData.slot.slot)
                }
            }
            Repeater {
                model: page.lower
                SlotMark {
                    required property var modelData
                    objectName: "bench.slot." + modelData.slot.slot
                    x: modelData.x; y: bank.height - height - 14
                    slot: modelData.slot; chosen: page.place === modelData.slot.slot
                    preview: chosen && page.trial && page.trial.ok ? page.trial.module.title : ""
                    target: Qt.point(art.x + art.spot(modelData.slot.slot).x - x, art.y + art.spot(modelData.slot.slot).y - y)
                    onClicked: page.pick(modelData.slot.slot)
                }
            }
        }

        // Left: what can be installed
        Item {
            y: 902; width: 752; height: parent.height - y
            Choice { width: parent.width; current: page.side; options: [{ id: "module", name: "Module" }, { id: "vorlagen", name: "Vorlagen" }, { id: "waffen", name: "Waffen" }]; leafs: true; onPicked: id => { page.side = id; page.leaf = 0; page.part = 0 } }
            Loader { y: 110; width: parent.width; height: parent.height - y; sourceComponent: page.side === "module" ? moduleList : page.side === "vorlagen" ? presetList : weaponList }
        }

        // Right: before and after
        Panel {
            x: 772; y: 902; width: parent.width - x; height: parent.height - y - 132; pad: 20
            title: page.trial ? page.trial.module ? page.trial.module.title : "" : page.here && page.here.mod ? "Eingebaut: " + page.here.mod.title : "Werte der Waffe"
            Item {
                anchors.fill: parent
                Txt { id: about; visible: text !== ""; width: parent.width; role: "small"; text: I18n.tr(Look.tie(page.trial && page.trial.module ? page.modules.rows.filter(one => one.id === page.part).map(one => one.text).join("") : page.here && page.here.mod ? page.here.mod.text : "")); maximumLineCount: 2; elide: Text.ElideRight }
                Choice { id: tables; visible: page.trial !== null && page.trial.ok; y: about.visible ? about.height + 10 : 0; width: parent.width; current: page.table; options: [{ id: "werte", name: "Werte" }, { id: "lagen", name: "Schaden je Lage" }]; onPicked: id => page.table = id }
                Compare {
                    visible: page.trial !== null && page.trial.ok
                    y: tables.y + 110; width: parent.width; line: 44
                    most: Math.max(1, Math.floor((parent.height - y - 40 - (gift.visible ? gift.height + 12 : 0)) / line))
                    // The condition changes during the modification only because the upper limit moves. That would not be a repair
                    rows: !page.trial ? [] : page.table === "werte" ? page.trial.rows.filter(one => one.id !== "dur") : page.trial.situations.map(one => Object.assign({}, one, { name: page.lagen[one.id] || one.name }))
                    beforeName: "jetzt"; nowName: "danach"
                }
                // What an ability of the module means
                Txt { id: gift; objectName: "bench.gabe"; visible: page.trial !== null && page.trial.ok && page.trial.module.traits.length > 0; anchors.bottom: parent.bottom; width: parent.width; size: 29; color: Look.C.tone; text: visible ? page.trial.module.traits.map(one => I18n.tr(one.name) + ": " + I18n.tr(one.text)).join(" ") : ""; maximumLineCount: 4; elide: Text.ElideRight }
                Txt { visible: page.trial !== null && !page.trial.ok; y: about.height + 20; width: parent.width; text: I18n.tr(page.trial ? page.trial.reason : "") }
                Facts { visible: page.trial === null; y: about.visible ? about.height + 16 : 0; width: parent.width; tall: parent.height - y; line: 48; size: 32; lines: page.bench ? page.bench.weapon.lines : []; traits: page.bench ? page.bench.weapon.traits : [] }
            }
        }
        Key {
            objectName: "bench.remove"; x: 772; y: parent.height - height; width: 300
            text: "Abbauen"; enabled: page.here !== null && page.here.mod !== null; reason: page.trial !== null && page.trial.ok ? "Erst Vorschau" : "Platz ist leer"
            onClicked: if (page.game.act({ type: "inv.modul", weapon: page.bench.weapon.id, slot: page.place, mod: null })) page.part = 0
        }
        Key {
            objectName: "bench.fit"; x: 1088; y: parent.height - height; width: parent.width - x; kind: "main"
            text: page.here && page.here.mod && page.part ? "Austauschen" : "Einbauen"; enabled: page.trial !== null && page.trial.ok && page.trial.reason === ""
            reason: page.trial ? page.trial.reason : page.side !== "module" ? "Öffne links «Module»" : page.modules && page.modules.total ? "Wähle links ein Modul" : "Kein passendes Modul da"
            onClicked: if (page.game.act({ type: "inv.modul", weapon: page.bench.weapon.id, slot: page.place, mod: page.part })) page.part = 0
        }
    }

    Component {
        id: moduleList
        Item {
            Txt { width: parent.width; height: 48; role: "label"; text: I18n.tr(page.modules ? page.modules.name + ": " + page.modules.text : ""); wrapMode: Text.NoWrap; elide: Text.ElideRight }
            Column {
                y: 54; width: parent.width; spacing: 12
                Repeater {
                    model: page.modules ? page.modules.rows.length : 0
                    ItemRow {
                        required property int index
                        readonly property var was: ({ one: null })
                        readonly property var modelData: { const now = page.modules ? page.modules.rows[index] : null; if (now) was.one = now; return was.one }
                        objectName: "bench.module." + index
                        width: parent.width; height: 116
                        view: modelData; facts: modelData.text; better: modelData.better; gain: modelData.better > 0 ? "besser" : modelData.better < 0 ? "schwächer" : "ähnlich"
                        chosen: page.part === modelData.id
                        onClicked: page.part = page.part === modelData.id ? 0 : modelData.id
                    }
                }
            }
            Txt { visible: page.modules !== null && page.modules.total === 0; y: 70; width: parent.width; color: Look.C.soft; text: I18n.tr("Module findest du draussen, kaufst sie bei Händlern oder stellst sie in der Waffenwerkstatt der Basis her.") }
            Pager { anchors.bottom: parent.bottom; page: page.modules ? page.modules.page : 0; pages: page.modules ? page.modules.pages : 1; onTurned: to => { page.leaf = to; page.part = 0 } }
        }
    }
    Component {
        id: presetList
        Column {
            spacing: 14
            Repeater {
                model: page.bench ? page.bench.presets : []
                Panel {
                    required property var modelData
                    width: 752; pad: 18; title: modelData.name; note: modelData.on ? "angebaut" : ""
                    Column {
                        width: parent.width; spacing: 10
                        Txt { width: parent.width; role: "small"; text: I18n.tr(modelData.text); maximumLineCount: 2; elide: Text.ElideRight }
                        Row {
                            spacing: 14
                            Key { objectName: "bench.load." + modelData.at; width: 344; height: 96; text: "Umbauen"; enabled: modelData.saved && !modelData.on; onClicked: page.game.act({ type: "inv.vorlage.laden", weapon: page.bench.weapon.id, at: modelData.at }) }
                            Key { objectName: "bench.save." + modelData.at; width: 344; height: 96; kind: modelData.saved ? "danger" : "plain"; sign: modelData.saved ? "warnung" : ""; text: modelData.saved ? "Überschreiben" : "Jetzigen Bau sichern"; enabled: !modelData.on; onClicked: page.keepPreset(modelData) }
                        }
                    }
                }
            }
        }
    }
    function keepPreset(one) {
        const save = name => game.act({ type: "inv.vorlage.sichern", weapon: bench.weapon.id, at: one.at, name: name })
        game.type({ title: one.saved ? "Vorlage überschreiben" : "Name der Vorlage", value: one.saved ? one.name : "", placeholder: "Vorlage " + (one.at + 1) }, name => save(name))
    }
    Component {
        id: weaponList
        Item {
            readonly property int pages: page.bench ? Math.ceil(page.bench.weapons.length / 6) : 1
            readonly property int at: Math.min(page.leaf, pages - 1)
            Column {
                width: parent.width; spacing: 12
                Repeater {
                    model: page.bench ? page.bench.weapons.slice(at * 6, at * 6 + 6) : []
                    Item {
                        id: entry
                        required property var modelData
                        required property int index
                        objectName: "bench.weapon." + index
                        width: parent.width; height: 104
                        Rectangle { anchors.fill: parent; color: entry.modelData.chosen ? "#F6DDB8" : Look.C.card; border.color: Look.C.ink; border.width: entry.modelData.chosen ? 5 : 2 }
                        WeaponArt { x: 12; y: 10; width: 224; height: 84; base: entry.modelData.base; mods: page.kit[entry.modelData.id] || ({}) }
                        Txt { x: 252; width: parent.width - 270; height: entry.modelData.slot ? 64 : parent.height; role: "strong"; text: I18n.tr(entry.modelData.title); color: entry.modelData.rarity.id ? Look.RARITY[entry.modelData.rarity.id].colour : Look.C.ink; wrapMode: Text.NoWrap; elide: Text.ElideRight }
                        Txt { x: 252; y: 56; height: 40; role: "small"; text: I18n.tr(entry.modelData.slot ? "getragen" : ""); wrapMode: Text.NoWrap }
                        MouseArea { objectName: "tap"; anchors.fill: parent; onClicked: page.take(entry.modelData.id) }
                    }
                }
            }
            Pager { anchors.bottom: parent.bottom; page: parent.at; pages: parent.pages; onTurned: to => page.leaf = to }
        }
    }
}
