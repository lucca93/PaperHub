import QtQuick
import PaperHub 1.4
import "../parts"
import "../parts/look.mjs" as Look
import "../parts/lesen.mjs" as Read
import "../rules/missionen.mjs" as Quests
import "../rules/erfolge.mjs" as Feats
import "../rules/ablage.mjs" as Shelf
import "../rules/spiel.mjs" as Play

// The end: one of the three endings of the story or the last day on "Unrelenting"
Frame {
    id: page
    property var args: ({})
    property int leaf: 0
    readonly property bool again: args.again === true            // read again from the journal
    readonly property bool dead: life !== null && Play.isOver(life)
    readonly property var view: life && !dead ? Quests.endingView(life) : null
    readonly property var stats: life ? Feats.statsView(life) : null
    readonly property var pages: {
        const localize = text => I18n.tr(text)
        if (view) return Read.leaves(view.text.map(localize), 80, 14)
            .concat(Read.leaves(view.deeds.concat([view.close]).map(localize), 80, 14))
        if (dead) return [[
            localize("Es war kein grosser Moment. Ein Schritt zu viel, ein Schuss zu wenig, und dann sehr viel Himmel."),
            localize(Play.lifeText(life)),
            localize("Auf «Unerbittlich» bleibt es dabei. Der Name kommt ins Gedenkbuch, der Platz im Dienstbuch wird frei.")
        ]]
        return [[]]
    }
    readonly property bool sum: leaf >= pages.length            // last page: the life in numbers
    readonly property var facts: {
        if (!stats) return []
        const pick = []
        for (const group of stats.groups) for (const line of group.lines) if (line.n > 0) pick.push(line)
        return pick.slice(0, 16)
    }
    title: dead ? "Das Ende" : view ? view.name : "Das Ende"
    backText: again ? "Zurück" : ""
    purse: null
    leave: again ? "" : "ende.bibliothek"
    onLeaveRequested: {
        if (dead) game.confirm({ title: "Vorher ins Gedenkbuch?", text: "Der Platz im Dienstbuch wird dabei frei.", yes: "Eintragen und gehen", no: "Noch bleiben" }, () => { game.bury(); game.exit() })
        else game.exit()
    }
    objectName: "ende"

    Rectangle {
        width: 1524; height: 720; color: Look.C.dim; border.width: 4; border.color: Look.C.ink
        Image { anchors.fill: parent; anchors.margins: 4; source: page.dead ? Look.art("szenen/tod.png") : page.view ? Look.art("szenen/" + page.view.scene + ".png") : ""; fillMode: Image.PreserveAspectCrop }
    }
    Txt { visible: !page.sum; x: 60; y: 772; width: 1404; role: "story"; text: Read.joined(page.pages[Math.min(page.leaf, page.pages.length - 1)]) }

    Item {
        visible: page.sum
        y: 752; width: parent.width; height: 1020
        Portrait { x: 0; y: 10; width: 270; height: 336; face: page.life ? page.life.hero.face : "" }
        Txt { x: 310; y: 14; width: 1200; role: "title"; text: I18n.tr(page.life ? page.life.hero.name : ""); wrapMode: Text.NoWrap; elide: Text.ElideRight }
        Txt { x: 310; y: 100; width: 1200; size: 36; text: I18n.tr(page.life ? "Stufe " + page.life.hero.level + " · Tag " + page.life.day + " · " + Shelf.timeText(page.life.seconds) : ""); wrapMode: Text.NoWrap }
        Txt { x: 310; y: 168; width: 1200; role: "quote"; color: Look.C.soft; text: I18n.tr(page.view ? page.view.short : page.life ? Play.lifeText(page.life) : ""); maximumLineCount: 3; elide: Text.ElideRight }
        Grid {
            y: 376; columns: 2; columnSpacing: 40; rowSpacing: 4; flow: Grid.TopToBottom; rows: 8
            Repeater {
                model: page.facts
                Item {
                    required property var modelData
                    width: 742; height: 66
                    Rectangle { anchors.bottom: parent.bottom; width: parent.width; height: 2; color: Look.C.dim }
                    Txt { width: 500; height: parent.height; verticalAlignment: Text.AlignVCenter; text: I18n.tr(modelData.name); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                    Txt { anchors.right: parent.right; height: parent.height; verticalAlignment: Text.AlignVCenter; role: "num"; text: I18n.tr(modelData.text); wrapMode: Text.NoWrap }
                }
            }
        }
    }

    // Position of the sheets. The last one is the life in numbers
    Txt { objectName: "ende.seite"; y: page.space.height - 196; width: parent.width; height: 56; horizontalAlignment: Text.AlignHCenter; verticalAlignment: Text.AlignVCenter; role: "num"; text: I18n.tr((Math.min(page.leaf, page.pages.length) + 1) + " / " + (page.pages.length + 1)); wrapMode: Text.NoWrap }

    Key { objectName: "ende.zurueck"; visible: page.leaf > 0; y: page.space.height - 120; width: 360; height: 120; sign: "zurueck"; text: "Vorige Seite"; size: 32; onClicked: { page.leaf--; page.game.renew() } }
    // After an ending of the story, there is also a way from here to a new game. It is not where you were just turning pages
    Key { objectName: "ende.neu"; visible: page.sum && !page.dead && !page.again; x: 384; y: page.space.height - 120; width: 476; height: 120; text: "Neue Partie"; sub: "im Hauptmenü"; onClicked: page.game.toTitle() }
    // When reading again, paging ends on the last sheet: "Back" at the top left leads to the journal
    Key {
        objectName: "ende.weiter"; visible: !(page.sum && page.again); anchors.right: parent.right; y: page.space.height - 120; width: 640; height: 120; kind: "main"
        text: !page.sum ? "Nächste Seite" : page.dead ? "Neue Partie" : "Fortsetzen"; sub: !page.sum ? "" : page.dead ? "vorher ins Gedenkbuch" : "Die Grauzone ist offen"
        onClicked: if (!page.sum) { page.leaf++; page.game.renew() } else page.dead ? page.game.bury() : page.game.home()
    }
}
