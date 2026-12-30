import QtQuick
import PaperHub 1.5
import "../parts"
import "../parts/look.mjs" as Look
import "../rules/ablage.mjs" as Shelf
import "../rules/balance/grund.mjs" as Base

// Saves: four lives, the current one with three save slots of its own. Behind it what all lives add up to: numbers, achievements, Memory Book
Frame {
    id: page
    property var args: ({})
    property string part: args.part || "leben"          // leben | zahlen | erfolge | gedenken | unlesbar
    property int leaf: 0
    property string group                               // Group of achievements
    readonly property var view: game ? Shelf.shelfView(game.shelf) : null
    readonly property var mine: view && view.active >= 0 ? view.profiles[view.active] : null
    readonly property var record: game && (part === "zahlen" || part === "erfolge") ? Shelf.recordView(game.shelf) : null
    readonly property var bunch: record && part === "erfolge" ? record.feats.groups.filter(one => one.id === group)[0] || record.feats.groups[0] : null
    readonly property var list: !view ? [] : part === "gedenken" ? view.memorial : part === "zahlen" ? (record ? record.lives : []) : bunch ? bunch.list : part === "unlesbar" ? view.lost : []
    readonly property int per: part === "zahlen" ? 9 : part === "erfolge" ? 10 : part === "unlesbar" ? 4 : 5
    // Confirmations belong to the page: if the tablet falls asleep meanwhile, the game saves, and the row with the button no longer exists
    function toss(one) { game.confirm({ title: "Partie löschen?", text: one.name + " verschwindet endgültig, auch wenn eine spätere Fassung den Stand lesen könnte.", yes: "Löschen", no: "Behalten", danger: true }, () => { game.eraseLost(one.at); if (!view.lost.length) part = "leben" }) }
    function erase(at, one) { game.confirm({ title: "Partie löschen?", text: one.name + ", Stufe " + one.level + ", verschwindet endgültig, samt allen eigenen Ständen. Andere Leben, Statistik und Gedenkbuch bleiben.", yes: "Löschen", no: "Behalten", danger: true }, () => game.erase(at)) }
    function lay(at, one) { if (one) game.confirm({ title: "Platz " + (at + 1) + " überschreiben?", text: "Dort liegt ein Stand von Tag " + one.day + ", Stufe " + one.level + ". Er wird ersetzt.", yes: "Überschreiben", no: "Behalten", danger: true }, () => game.saveManual(at)); else game.saveManual(at) }
    function fetch(at, one) { game.confirm({ title: "Zu Tag " + one.day + " zurück?", text: "Alles seither geht verloren. Willst du das Jetzige behalten, sichere es zuerst auf einem anderen Platz.", yes: "Zurückgehen", no: "Hierbleiben", danger: true }, () => game.loadManual(at)) }
    readonly property int leaves: Math.max(1, Math.ceil(list.length / per))
    readonly property int at: Math.min(leaf, leaves - 1)
    readonly property var shown: list.slice(at * per, at * per + per)
    title: part === "leben" || part === "unlesbar" ? "Spielstände" : "Statistik"
    backText: "Zurück"
    objectName: "staende"

    function grade(id) { const one = Base.DIFFICULTY.filter(each => each.id === id)[0]; return one ? one.name : "" }
    // Only the date, as the tablet knows it
    function stamp(ms) {
        if (!ms) return ""
        const at = new Date(ms), two = n => (n < 10 ? "0" : "") + n
        if (I18n.isEnglish) return Qt.formatDateTime(at, "yyyy-MM-dd, HH:mm")
        return at.getDate() + "." + (at.getMonth() + 1) + "." + at.getFullYear() + ", " + two(at.getHours()) + "." + two(at.getMinutes()) + " Uhr"
    }
    function chapter(one) { return one.done ? "Geschichte beendet" : "Kapitel " + one.chapter }

    Choice {
        width: parent.width; current: page.part; size: 31; leafs: true
        options: [{ id: "leben", name: "Spielstände" }, { id: "zahlen", name: "Statistik" }, { id: "erfolge", name: "Erfolge" }, { id: "gedenken", name: "Gedenkbuch", count: page.view ? page.view.memorial.length : 0 }].concat(page.view && page.view.lost.length ? [{ id: "unlesbar", name: "Unlesbar", count: page.view.lost.length }] : [])
        onPicked: id => { page.part = id; page.leaf = 0; page.game.remember({ part: id }) }
    }

    // ---- Four lives
    Column {
        visible: page.part === "leben"
        y: 124; width: parent.width; spacing: 14
        Repeater {
            model: page.view ? page.view.profiles : []
            Rectangle {
                id: card
                required property var modelData
                required property int index
                readonly property bool on: modelData !== null && modelData.active
                width: 1524; height: 232; color: modelData ? Look.C.card : Look.C.page; border.width: on ? 8 : 3; border.color: on ? Look.C.ochre : modelData ? Look.C.ink : Look.C.line
                Portrait { visible: card.modelData !== null; x: 24; y: 24; width: 184; height: 184; small: true; face: card.modelData ? card.modelData.face : "h_1" }
                Column {
                    visible: card.modelData !== null
                    x: 236; y: 15; width: 800; spacing: 2
                    Txt { width: parent.width; role: "head"; text: card.modelData ? card.modelData.name : ""; wrapMode: Text.NoWrap; elide: Text.ElideRight }
                    Txt { width: parent.width; text: I18n.tr(card.modelData ? "Stufe " + card.modelData.level + " · " + page.chapter(card.modelData) + " · " + page.grade(card.modelData.difficulty) : ""); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                    Txt { width: parent.width; size: 30; color: Look.C.soft; text: I18n.tr(card.modelData ? "Tag " + card.modelData.day + " · " + card.modelData.place + " · " + card.modelData.time : ""); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                    Txt { width: parent.width; size: 28; color: Look.C.soft; text: I18n.tr(card.modelData && card.modelData.savedAt ? "gesichert " + page.stamp(card.modelData.savedAt) : ""); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                }
                Txt { visible: card.modelData === null; x: 40; width: 800; height: parent.height; verticalAlignment: Text.AlignVCenter; role: "quote"; color: Look.C.soft; text: I18n.tr("Eine leere Seite im Dienstbuch.") }
                Key {
                    objectName: "staende.leben." + card.index
                    x: 1080; y: card.modelData === null ? 68 : 16; width: 420; height: 96; size: 34
                    text: card.modelData === null ? "Neue Partie" : card.on ? "Fortsetzen" : "Öffnen"; chosen: card.on
                    onClicked: card.modelData === null ? page.game.go("erstellen", { at: card.index }) : page.game.open(card.index)
                }
                Key {
                    objectName: "staende.loeschen." + card.index
                    visible: card.modelData !== null; x: 1080; y: 128; width: 420; height: 96; size: 32; kind: "danger"; sign: "papierkorb"; text: "Löschen"
                    onClicked: page.erase(card.index, card.modelData)
                }
            }
        }
    }

    // ---- Save slots of the current life
    Panel {
        visible: page.part === "leben" && page.mine !== null
        y: 1122; width: parent.width; height: 590; pad: 20
        title: page.mine ? I18n.format("Eigene Stände von %1", [page.mine.name]) : ""; note: "das laufende Leben sichert sich selbst"
        Txt { visible: page.view !== null && page.view.manualReason !== ""; width: parent.width; height: 60; color: Look.C.soft; text: I18n.tr(page.view ? page.view.manualReason : "") }
        Column {
            y: page.view && page.view.manualReason !== "" ? 70 : 0; spacing: 14
            Repeater {
                model: page.mine ? page.mine.manual : []
                Item {
                    id: slot
                    required property var modelData
                    required property int index
                    width: 1484; height: 132
                    Rectangle { width: 780; height: parent.height; color: Look.C.page; border.width: 3; border.color: Look.C.line }
                    Txt { x: 20; y: 16; width: 740; role: "strong"; text: I18n.tr(slot.modelData ? "Stufe " + slot.modelData.level + " · Tag " + slot.modelData.day + " · " + slot.modelData.place : "Platz " + (slot.index + 1) + " ist leer"); wrapMode: Text.NoWrap; elide: Text.ElideRight; color: slot.modelData ? Look.C.ink : Look.C.soft }
                    Txt { x: 20; y: 72; width: 740; size: 29; color: Look.C.soft; text: I18n.tr(slot.modelData ? page.chapter(slot.modelData) + " · " + slot.modelData.time + " · " + page.stamp(slot.modelData.savedAt) : "Lege den jetzigen Stand hier ab, bevor du etwas wagst."); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                    Key {
                        objectName: "staende.sichern." + slot.index; x: 796; width: 336; height: 132; sign: "speichern"; size: 32; text: "Sichern"; enabled: page.view !== null && page.view.manualReason === ""
                        onClicked: page.lay(slot.index, slot.modelData)
                    }
                    Key {
                        objectName: "staende.laden." + slot.index; x: 1148; width: 336; height: 132; sign: "zurueck"; size: 32; text: "Laden"; enabled: slot.modelData !== null
                        onClicked: page.fetch(slot.index, slot.modelData)
                    }
                }
            }
        }
    }

    // ---- Memory Book
    Column {
        visible: page.part === "gedenken"
        y: 124; width: parent.width; spacing: 14
        Repeater {
            model: page.part === "gedenken" ? page.shown : []
            Rectangle {
                id: stone
                required property var modelData
                width: 1524; height: 272; color: Look.C.card; border.width: 3; border.color: Look.C.ink
                Portrait { x: 28; y: 28; width: 172; height: 216; face: stone.modelData.face }
                Txt { x: 236; y: 30; width: 1250; role: "head"; text: stone.modelData.name; wrapMode: Text.NoWrap }
                Txt { x: 236; y: 92; width: 1250; text: I18n.tr("Stufe " + stone.modelData.level + " · Tag " + stone.modelData.day + " · " + Shelf.timeText(stone.modelData.seconds)); size: 32; color: Look.C.soft }
                Txt { x: 236; y: 146; width: 1250; role: "quote"; text: I18n.tr(stone.modelData.text); maximumLineCount: 2; elide: Text.ElideRight }
            }
        }
    }
    Txt { visible: page.part === "gedenken" && page.view !== null && page.view.memorial.length === 0; y: 180; width: parent.width; color: Look.C.soft; text: I18n.tr("Noch steht hier niemand. Wer auf «Unerbittlich» fällt, bekommt eine Seite.") }

    // ---- Statistics over all lives
    Panel {
        visible: page.part === "zahlen"
        y: 124; width: 640; height: 1580; pad: 24; title: "Alle Leben zusammen"
        Column {
            width: parent.width
            Repeater {
                model: page.part === "zahlen" ? page.record.lines : []
                Item {
                    required property var modelData
                    width: 592; height: 66
                    Txt { width: 380; height: 66; verticalAlignment: Text.AlignVCenter; size: 31; text: I18n.tr(modelData.name); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                    Txt { anchors.right: parent.right; height: 66; verticalAlignment: Text.AlignVCenter; role: "num"; size: 31; text: I18n.tr(modelData.text); wrapMode: Text.NoWrap }
                    Rectangle { y: 64; width: parent.width; height: 2; color: Look.C.dim }
                }
            }
        }
    }
    Column {
        visible: page.part === "zahlen"
        x: 660; y: 124; width: 864; spacing: 10
        Txt { visible: page.part === "zahlen" && page.record.lives.length === 0; width: parent.width; color: Look.C.soft; text: I18n.tr("Noch kein Leben. Hier steht später, wie weit jedes kam.") }
        Repeater {
            model: page.part === "zahlen" ? page.shown : []
            Rectangle {
                id: past
                required property var modelData
                width: 864; height: 160; color: Look.C.card; border.width: 3; border.color: Look.C.ink
                Txt { x: 24; y: 10; width: 816; role: "strong"; size: 36; text: I18n.tr(past.modelData.name); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                Txt { x: 24; y: 60; width: 816; size: 29; text: I18n.tr("Stufe " + past.modelData.level + " · Tag " + past.modelData.day + " · " + past.modelData.time); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                Txt { x: 24; y: 106; width: 816; size: 29; color: Look.C.soft; text: I18n.tr(past.modelData.text); wrapMode: Text.NoWrap; elide: Text.ElideRight }
            }
        }
        Txt { visible: page.part === "zahlen" && page.record.more > 0 && page.at === page.leaves - 1; width: parent.width; size: 28; color: Look.C.soft; text: I18n.tr(page.part === "zahlen" ? "Ältere Leben zählen nur noch links mit: " + page.record.more + "." : "") }
    }
    // ---- Achievements of all lives
    Txt { visible: page.part === "erfolge"; y: 112; width: parent.width; height: 60; verticalAlignment: Text.AlignVCenter; role: "head"; text: page.bunch ? I18n.format("%1 von %2", [page.record.feats.done, page.record.feats.of]) : "" }
    Grid {
        visible: page.part === "erfolge"
        y: 180; columns: 6; spacing: 12
        Repeater {
            model: page.bunch ? page.record.feats.groups : []
            Key { required property var modelData; objectName: "staende.gruppe." + modelData.id; width: 244; height: 96; size: 28; text: modelData.name; sub: I18n.format("%1 von %2", [modelData.done, modelData.of]); chosen: page.bunch !== null && page.bunch.id === modelData.id; onClicked: { page.group = modelData.id; page.leaf = 0; page.game.renew() } }
        }
    }
    Column {
        visible: page.part === "erfolge"
        y: 400; width: parent.width; spacing: 10
        Repeater {
            model: page.bunch ? page.shown : []
            Rectangle {
                id: feat
                required property var modelData
                width: 1524; height: 128; color: modelData.done ? Look.C.card : "transparent"; border.width: 3; border.color: modelData.done ? Look.C.ink : Look.C.line
                Sign { x: 28; anchors.verticalCenter: parent.verticalCenter; size: 68; name: feat.modelData.done ? "haken" : "schloss"; opacity: feat.modelData.done ? 1 : 0.6 }
                Txt { x: 124; y: 14; width: 960; role: "strong"; size: 34; text: I18n.tr(feat.modelData.name); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                Txt { x: 124; y: 66; width: 1376; size: 29; color: Look.C.soft; text: I18n.tr(feat.modelData.text); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                Txt { visible: feat.modelData.done; anchors { right: parent.right; rightMargin: 24 } y: 16; role: "strong"; size: 29; text: I18n.tr(feat.modelData.by ? "zuerst " + feat.modelData.by : ""); wrapMode: Text.NoWrap }
            }
        }
    }
    // ---- What this version cannot read
    Column {
        visible: page.part === "unlesbar"
        y: 124; width: parent.width; spacing: 14
        Repeater {
            model: page.part === "unlesbar" ? page.shown : []
            Rectangle {
                id: wreck
                required property var modelData
                width: 1524; height: 260; color: Look.C.card; border.width: 3; border.color: Look.C.ink
                Txt { x: 28; y: 18; width: 1020; role: "head"; text: wreck.modelData.name; wrapMode: Text.NoWrap; elide: Text.ElideRight }
                Txt { x: 28; y: 76; width: 1020; size: 30; color: Look.C.soft; text: I18n.tr([wreck.modelData.sub, wreck.modelData.savedAt ? "gesichert " + page.stamp(wreck.modelData.savedAt) : ""].filter(one => one !== "").join(" · ")); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                Txt { x: 28; y: 122; width: 1020; size: 30; text: I18n.tr(wreck.modelData.text); maximumLineCount: 3; elide: Text.ElideRight }
                Key { objectName: "staende.wegwerfen." + wreck.modelData.at; x: 1080; y: 72; width: 420; height: 116; size: 32; kind: "danger"; sign: "papierkorb"; text: "Löschen"; onClicked: page.toss(wreck.modelData) }
            }
        }
    }
    // The paging sits between the two buttons so that the way to the main menu never disappears
    Pager { visible: page.part !== "leben" && page.leaves > 1; x: page.life !== null ? (parent.width - width) / 2 : 0; y: page.space.height - 106; page: page.at; pages: page.leaves; onTurned: to => page.leaf = to }
    // Coming from the title, "Back" leads there
    Key { objectName: "staende.titel"; visible: page.life !== null; y: page.space.height - 116; width: 420; height: 116; text: "Zum Hauptmenü"; sub: page.game && !page.game.saveFailed ? "dieses Leben ist gesichert" : ""; size: 34; onClicked: page.game.toTitle() }
    Key { objectName: "staende.hilfe"; anchors.right: parent.right; y: page.space.height - 116; width: 420; height: 116; sign: "hilfe"; text: "Spielregeln"; size: 34; onClicked: page.game.go("hilfe", {}) }
}
