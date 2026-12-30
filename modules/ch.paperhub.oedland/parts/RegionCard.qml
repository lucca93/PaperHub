import QtQuick
import PaperHub 1.4
import "look.mjs" as Look
import "ziel.mjs" as Aim
import "../rules/data/ausruestung.mjs" as Gear
import "../rules/data/gebiete.mjs" as Land

// Area sheet: what waits there, which level, with which contract, with what in the belt. Main button: "Breaking"
Item {
    id: card
    property var page                       // MapPage
    property var view                       // regionView
    property string plan                    // "" without a contract · number of a contract · "sonder"
    property int stage: view.stage
    property int leaf: 0
    readonly property var game: page.game
    readonly property var story: page.life && view.open ? Aim.storyHere(page.life, view.id) : null
    // the three most common resources, so that one knows where to go for an upgrade
    readonly property string mats: { const list = Land.region(view.id).loot.mats || {}; return Object.keys(list).sort((a, b) => list[b] - list[a]).slice(0, 3).map(id => Gear.mat(id).name).join(", ") }
    readonly property var mission: view.missions.filter(one => String(one.id) === plan)[0] || null
    readonly property var special: plan === "sonder" ? view.special : null
    // a contract requires its level, a special expedition has exactly one
    readonly property int level: special ? special.stage : mission ? Math.max(mission.stage, stage) : stage
    readonly property var now: view.stages.filter(one => one.stage === level)[0] || view.stages[0]
    readonly property var plans: [{ id: "", sign: "karte", name: "Ohne Auftrag", note: "Beute und Erfahrung" }]
        .concat(view.special ? [{ id: "sonder", sign: "fahne", name: view.special.name, note: view.special.stageName + ". " + view.special.leftText }] : [])
        .concat(view.missions.map(one => ({ id: String(one.id), sign: one.main ? "auftrag-haupt" : "auftrag-" + one.kind, name: one.title, note: (one.main ? "Hauptgeschichte, " : "") + one.stageName + ", " + one.place })))
    readonly property string stop: !view.open ? view.locked : special ? special.go.reason : now.go.reason !== "" ? now.go.reason : mission ? mission.go.reason : ""
    readonly property var risk: special ? special.risk : now.risk
    readonly property var food: special ? special.food : now.food
    readonly property int gear: view.stages.length
    readonly property int low: view.warnings.length || plans.length > 4 ? 0 : 92        // without a warning the path text moves down
    readonly property int spare: low + (plans.length > 2 ? 0 : 114)                      // the image gets this much taller
    readonly property string belted: {
        const full = view.belt.filter(one => one.n > 0), sum = full.reduce((n, one) => n + one.n, 0)
        return !sum ? "leer" : full.length < 3 ? full.map(one => one.name + " × " + one.n).join(", ") : sum + " Mittel in " + full.length + " Fächern"
    }

    function choose(at) { stage = at; if (special || (mission && mission.stage > at)) plan = "" }
    function leave() {
        const action = special ? special.go.action : Object.assign({}, now.go.action, mission ? { mission: mission.id } : {})
        if (risk.off > 3) game.confirm({ title: "Trotzdem aufbrechen?", text: "Die Gegner sind " + risk.off + " Stufen über dir. " + risk.text, yes: "Aufbrechen", no: "Hierbleiben", danger: true }, () => game.act(action))
        else game.act(action)
    }

    Rectangle {
        width: 1524; height: 420 + card.spare; color: Look.C.dim; border.width: 4; border.color: Look.C.ink
        Image { anchors.fill: parent; anchors.margins: 4; source: Look.art(card.view.art + ".png"); fillMode: Image.PreserveAspectCrop; smooth: true; opacity: card.view.open ? 1 : 0.45 }
        Rectangle {
            x: 24; anchors.bottom: parent.bottom; anchors.bottomMargin: 24; width: Math.max(head.implicitWidth, sort.implicitWidth) + 56; height: 122; color: Look.C.card; border.width: 4; border.color: Look.C.ink
            Txt { id: head; x: 28; y: 10; height: 62; role: "title"; size: 54; text: I18n.tr(card.view.name); wrapMode: Text.NoWrap }
            Txt { id: sort; x: 28; y: 72; height: 40; size: 30; color: Look.C.soft; text: I18n.tr(card.view.sort); wrapMode: Text.NoWrap }
        }
    }
    Row {
        objectName: "gebiet.geschichte"; visible: card.story !== null; y: 520 + card.spare; spacing: 12
        Sign { size: 46; name: "auftrag-haupt" }
        Txt { width: 1460; height: 46; verticalAlignment: Text.AlignVCenter; role: "strong"; size: 30; text: I18n.tr(card.story ? card.story.text : ""); wrapMode: Text.NoWrap; elide: Text.ElideRight }
    }
    Txt { y: 432 + card.spare; width: 1524; height: card.story ? 86 : 132; verticalAlignment: Text.AlignVCenter; role: "quote"; size: 38; text: I18n.tr(card.view.text); maximumLineCount: 3; elide: Text.ElideRight; fontSizeMode: Text.VerticalFit; minimumPixelSize: 32 }

    Row {
        y: 576 + card.spare; spacing: 12
        Repeater {
            model: card.view.stages
            Key {
                required property var modelData
                objectName: "gebiet.stufe." + modelData.stage
                width: Math.floor((1524 - (card.gear - 1) * 12) / card.gear); height: 104; size: 34; sign: modelData.open ? modelData.boss && modelData.boss.beaten ? "haken" : "" : "schloss"
                text: modelData.name; sub: modelData.open ? modelData.levels : "noch nicht offen"; chosen: card.level === modelData.stage
                onClicked: card.choose(modelData.stage)
            }
        }
    }

    // ---- Danger
    Panel {
        y: 696 + card.spare; width: 752; height: 560; pad: 20; title: "Gefahr"; note: "du bist Stufe " + card.view.hero.level
        Column {
            width: parent.width; spacing: 10
            Txt { width: parent.width; role: "strong"; size: 36; color: card.risk.off > 1 ? Look.C.bad : Look.C.ink; text: I18n.tr("Stufe " + (card.special ? card.special.lv : card.now.lv) + ": " + card.risk.word); wrapMode: Text.NoWrap }
            Txt { width: parent.width; size: 30; color: Look.C.soft; text: I18n.tr(card.risk.text); maximumLineCount: 2; elide: Text.ElideRight }
            Rectangle { width: parent.width; height: 2; color: Look.C.dim }
            Row {
                visible: !card.special || card.now.rules.length === 0
                spacing: 14
                Sign { size: 56; name: card.view.danger.off ? "haken" : "warnung" }
                Column {
                    width: 640
                    Txt { width: parent.width; role: "strong"; size: 32; text: I18n.tr(card.view.danger.name) }
                    Txt { width: parent.width; size: 30; text: I18n.tr(card.view.danger.eased !== "" ? card.view.danger.eased : card.view.danger.rule); maximumLineCount: 3; elide: Text.ElideRight }
                }
            }
            Repeater {
                model: card.now.rules
                Txt { required property var modelData; width: 712; size: 30; text: I18n.tr(modelData.name + ": " + modelData.text); maximumLineCount: 2; elide: Text.ElideRight }
            }
            Txt { width: parent.width; size: 30; text: I18n.tr(card.special ? card.special.text : card.now.eliteText); maximumLineCount: 3; elide: Text.ElideRight }
            Txt { visible: !card.special && card.now.boss !== null; width: parent.width; size: 30; text: I18n.tr(card.now.boss ? "Am Ende wartet: " + card.now.boss.name + ", Stufe " + card.now.boss.lv + "." : ""); maximumLineCount: 2; elide: Text.ElideRight }
        }
    }
    // ---- Opponents and loot
    Panel {
        x: 772; y: 696 + card.spare; width: 752; height: 560; pad: 20; title: "Wer dort lebt"; note: card.view.enemies.length + (card.view.boss ? 1 : 0) > 8 ? "8 von " + (card.view.enemies.length + (card.view.boss ? 1 : 0)) + " Arten" : ""
        Grid {
            columns: 2; columnSpacing: 12
            Repeater {
                model: (card.view.boss ? [card.view.boss] : []).concat(card.view.enemies).slice(0, 8)
                Item {
                    id: beast
                    required property var modelData
                    width: 350; height: 84
                    Rectangle { y: 1; width: 84; height: 82; color: Look.C.page; border.width: 3; border.color: beast.modelData.seen ? Look.C.ink : Look.C.line }
                    Image { visible: beast.modelData.seen; y: 2; x: 3; width: 78; height: 80; source: beast.modelData.seen ? Look.art("gegner/k/" + beast.modelData.id + ".png") : ""; fillMode: Image.PreserveAspectFit; smooth: true; sourceSize: Qt.size(width, height) }
                    Txt { visible: !beast.modelData.seen; y: 2; width: 84; height: 84; horizontalAlignment: Text.AlignHCenter; verticalAlignment: Text.AlignVCenter; role: "head"; color: Look.C.line; text: "?" }
                    Txt { x: 98; y: 4; width: 250; height: 44; role: "strong"; size: 30; text: I18n.tr(beast.modelData.name); wrapMode: Text.NoWrap; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; elide: Text.ElideRight }
                    Txt { x: 98; y: 46; width: 250; height: 38; size: 28; color: Look.C.soft; text: I18n.tr(beast.modelData.beatenStage !== undefined ? "Endgegner" : beast.modelData.family); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                }
            }
        }
        Txt { objectName: "gebiet.beute"; y: 342; width: parent.width; height: 122; verticalAlignment: Text.AlignVCenter; role: card.special ? "strong" : "body"; size: 30; color: card.special ? Look.C.good : Look.C.ink; text: I18n.tr((card.special ? card.special.reward : "Zu holen: " + card.view.loot + ".") + (card.mats !== "" ? " Rohstoffe vor allem: " + card.mats + "." : "")); fontSizeMode: Text.VerticalFit; minimumPixelSize: 28; lineHeight: 0.92; maximumLineCount: 3; elide: Text.ElideRight }
    }

    // ---- What you set out with
    Grid {
        y: 1272 + card.spare; columns: 2; columnSpacing: 12; rowSpacing: 12
        Repeater {
            model: card.view.open ? card.plans.slice(card.leaf * 4, card.leaf * 4 + 4) : []
            Key { required property var modelData; objectName: "gebiet.plan." + (modelData.id || "ohne"); width: 756; height: 104; size: 32; sign: modelData.sign; text: modelData.name; sub: modelData.note; chosen: card.plan === modelData.id; onClicked: card.plan = modelData.id }
        }
    }
    Pager { visible: card.plans.length > 4; x: 1000; y: 1506; page: card.leaf; pages: Math.ceil(card.plans.length / 4); onTurned: to => card.leaf = to }
    Column {
        visible: card.view.open
        y: 1504 + card.low; width: card.plans.length > 4 ? 980 : 1524; spacing: 4
        Repeater {
            model: card.view.warnings.slice(0, 2)
            Row {
                id: note
                required property string modelData
                spacing: 12
                Sign { size: 44; name: "warnung" }
                Txt { width: 900; height: 44; verticalAlignment: Text.AlignVCenter; role: "strong"; size: 30; color: Look.C.bad; text: I18n.tr(note.modelData); wrapMode: Text.NoWrap; elide: Text.ElideRight }
            }
        }
        Txt { width: parent.width; size: 30; color: card.food.enough ? Look.C.ink : Look.C.bad; text: I18n.tr(card.food.text); maximumLineCount: 2; elide: Text.ElideRight }
    }

    Key { objectName: "gebiet.guertel"; y: 1700; width: 560; height: 124; sign: "tat-mittel"; size: 34; text: "Gürtel"; sub: card.belted; onClicked: { card.game.remember({ plan: card.plan, stage: card.stage }); card.game.go("saetze", {}) } }
    Key { objectName: "gebiet.aufbrechen"; x: 580; y: 1700; width: 944; height: 124; kind: "main"; size: 42; text: "Aufbrechen"; sub: card.special ? card.special.name : card.mission ? card.mission.title + ", " + card.now.name : card.now.name; reason: card.stop; enabled: card.stop === ""; onClicked: card.leave() }
}
