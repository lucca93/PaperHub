import QtQuick
import PaperHub 1.4
import "../parts"
import "../parts/look.mjs" as Look
import "../parts/lesen.mjs" as Read
import "../rules/missionen.mjs" as Quests
import "../rules/gegenstand.mjs" as Things
import "../rules/data/geschichte.mjs" as Tale

// A scene of the story. args: {} the current step · { past: id } to read again · { paid: true } reward of a contract from game.last
Frame {
    id: page
    property var args: ({})
    property int leaf: 0
    property var paid: args.paid && game ? wage() : null         // Reward currently being shown
    property var opening: null                                   // chapter that has just begun: first gets a sheet of its own
    readonly property var past: life && args.past ? Quests.pastView(life).filter(one => one.id === args.past)[0] || null : null
    readonly property var view: life ? Quests.storyView(life) : null
    readonly property string mode: paid ? "lohn" : past ? "frueher" : opening ? "kapitel" : "jetzt"
    readonly property var who: paid ? paid.who : past ? past.who : opening ? null : view ? view.who : null
    readonly property string scene: (paid ? paid.scene : past ? past.scene : view ? view.scene : "") || ""
    readonly property var words: paid ? paid.reply : past ? past.text.concat(past.choice !== "" ? ["Du hast dich entschieden: «" + past.choice.replace(/[«»]/g, "") + "»"] : [], past.reply.length ? past.reply : past.after) : opening ? [Tale.CHAPTERS.filter(one => one.id === opening.chapter)[0].text] : !view ? [] : view.ready && view.after.length ? view.after : view.text
    readonly property bool choosing: mode === "jetzt" && view !== null && view.ready && view.choice !== null
    readonly property int lines: choosing ? 9 : mode === "jetzt" ? 13 : mode === "lohn" ? 12 : 17
    readonly property var pages: Read.leaves(words.map(text => I18n.tr(text)), 66, lines)
    readonly property int at: Math.min(leaf, pages.length - 1)
    readonly property bool ended: at >= pages.length - 1
    readonly property bool asking: choosing && ended             // The choice only appears once everything has been read
    readonly property bool reaping: mode === "jetzt" && view !== null && view.ready && !choosing && view.action !== null       // done, only the reward is left to take
    title: paid ? paid.title : past ? past.title : opening ? opening.text : view ? view.title : ""
    backText: paid ? "" : "Zurück"
    objectName: "szene"

    onLeafChanged: if (game) game.still()
    // The reward of the last deed. A received piece is listed with its name
    function wage() {
        const list = game.last.filter(one => one.kind === "lohn"), one = list[list.length - 1]
        return one ? Object.assign({}, one, { reward: one.reward.map(line => line.id === "gegenstand" && one.item ? { id: line.id, text: Things.itemName(one.item) } : line) }) : null
    }
    function act(action) {
        const before = life.quests.ending, told = reaping
        if (!game.act(action)) return
        const got = wage()
        paid = told ? null : got
        opening = game.last.filter(one => one.kind === "kapitel")[0] || null
        leaf = 0
        game.renew()
        if (told && got && got.item) game.say("Du hast bekommen: " + Things.itemName(got.item) + ".", false)
        if (life.quests.ending !== before) game.go("ende", {})
    }
    function decide(one) { game.confirm({ title: one.text, text: one.hint + " Diese Entscheidung lässt sich nicht zurücknehmen.", yes: "So soll es sein", no: "Noch einmal überlegen" }, () => act(one.action)) }
    // After the reward comes the next step of the story, after a contract the journal
    function onward() {
        if (paid && paid.id === "haupt") { paid = null; leaf = 0; args = ({}); game.renew() }
        else if (paid) game.back()
        else if (opening) { opening = null; leaf = 0; game.renew() }
        else { if (view && !view.over && !view.read) game.act({ type: "mission.lesen" }); game.home() }
    }

    Rectangle {
        width: 1524; height: 720; color: Look.C.dim; border.width: 4; border.color: Look.C.ink
        Image { anchors.fill: parent; anchors.margins: 4; source: page.scene !== "" ? Look.art("szenen/" + page.scene + ".png") : ""; fillMode: Image.PreserveAspectCrop }
    }
    Txt { visible: page.mode === "jetzt" && page.view !== null && page.view.chapter !== null; y: 732; width: parent.width; height: 48; verticalAlignment: Text.AlignVCenter; role: "label"; color: Look.C.soft; text: I18n.tr(page.view && page.view.chapter ? page.view.chapter.title + " · " + page.view.at + " von " + page.view.of : ""); wrapMode: Text.NoWrap }
    Portrait { visible: !!page.who; x: 0; y: 792; width: 270; height: 336; face: page.who ? page.who.id : "" }
    Txt { visible: !!page.who; y: 1136; width: 270; horizontalAlignment: Text.AlignHCenter; role: "strong"; size: 31; text: I18n.tr(page.who ? page.who.name : ""); wrapMode: Text.NoWrap; elide: Text.ElideRight }
    Txt { visible: !!page.who; y: 1180; width: 270; horizontalAlignment: Text.AlignHCenter; size: 28; color: Look.C.soft; text: I18n.tr(page.who ? page.who.role : ""); maximumLineCount: 3; elide: Text.ElideRight }
    Txt { x: page.who ? 310 : 100; y: 788; width: page.who ? 1204 : 1324; role: "story"; text: Read.joined(page.pages[page.at] || []) }
    Pager { visible: page.pages.length > 1; x: page.who ? 310 : 100; y: page.choosing ? 1330 : page.mode === "jetzt" ? 1530 : 1500; page: page.at; pages: page.pages.length; onTurned: to => page.leaf = to }

    // ---- Reward
    Panel {
        visible: page.mode === "lohn"
        y: 1630; width: parent.width; height: 176; title: ""; pad: 24
        Reward { width: parent.width; size: 32; lines: page.paid ? page.paid.reward : [] }
    }
    // ---- Destination
    Panel {
        visible: page.mode === "jetzt" && page.view !== null && !page.choosing && !page.view.over
        y: 1640; width: parent.width; height: 176; pad: 20
        Goals { visible: !page.reaping; y: (130 - height) / 2; width: 880; goals: page.view ? page.view.goals : []; most: 2 }
        Reward { visible: page.reaping; width: page.view && page.view.reason !== "" ? 880 : parent.width; size: 32; lines: page.reaping ? page.view.reward : [] }
        Txt { visible: !page.reaping || page.view.reason !== ""; x: 920; width: 560; height: 130; verticalAlignment: Text.AlignVCenter; size: 29; color: Look.C.soft; text: I18n.tr(page.view ? (page.view.reason || page.view.hint) : ""); maximumLineCount: 3; elide: Text.ElideRight }
    }
    // ---- Decision
    Column {
        visible: page.asking
        y: 1440; width: parent.width; spacing: 14
        Txt { width: parent.width; role: "strong"; size: 38; text: I18n.tr(page.view && page.view.choice ? page.view.choice.ask : ""); maximumLineCount: 1; elide: Text.ElideRight }
        Repeater {
            model: page.asking ? page.view.choice.options : []
            Rectangle {
                id: option
                required property var modelData
                objectName: "szene.wahl." + modelData.id
                width: 1524; height: page.view.choice.options.length > 2 ? 136 : 204; color: tap.pressed ? Look.C.dim : Look.C.card; border.width: 4; border.color: modelData.can ? Look.C.rust : Look.C.line
                Txt { x: 28; y: page.view.choice.options.length > 2 ? 12 : 24; width: 1468; role: "strong"; size: 36; text: I18n.tr(option.modelData.text); maximumLineCount: 1; elide: Text.ElideRight }
                Txt { x: 28; y: page.view.choice.options.length > 2 ? 62 : 80; width: 1468; size: 30; color: Look.C.soft; text: I18n.tr(option.modelData.hint); maximumLineCount: page.view.choice.options.length > 2 ? 1 : 2; elide: Text.ElideRight }
                Txt { x: 28; anchors.bottom: parent.bottom; anchors.bottomMargin: 10; width: 1468; size: 28; color: Look.C.tone; text: I18n.tr(option.modelData.effects.join(" · ")); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                MouseArea {
                    id: tap; anchors.fill: parent; enabled: option.modelData.can
                    onClicked: page.decide(option.modelData)
                }
            }
        }
    }

    Key {
        objectName: "szene.weiter"; visible: !page.asking && !(page.mode === "frueher" && page.ended); anchors.right: parent.right; y: page.space.height - 120; width: 640; height: 120; kind: "main"
        text: !page.ended ? "Nächste Seite" : page.mode === "lohn" || page.mode === "kapitel" ? "Weiter" : page.view && page.view.ready && page.view.action && page.view.can ? "Lohn nehmen" : "Verstanden"
        onClicked: if (!page.ended) { page.leaf = page.at + 1; page.game.renew() } else page.mode === "jetzt" && page.view && page.view.ready && page.view.action && page.view.can ? page.act(page.view.action) : page.onward()
    }
}
