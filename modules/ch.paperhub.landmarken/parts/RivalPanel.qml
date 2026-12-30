import QtQuick
import PaperHub 1.4
import "../rules/characters.mjs" as Characters
import "texts.mjs" as Texts
import "look.mjs" as Look

// Turn of a computer opponent: portrait, what it does and what it received for it
Item {
    id: panel
    property var match
    property bool waiting: false        // the turn has been played, "Next" leads to the next player
    signal proceed()

    readonly property var last: match.log.length ? match.log[match.log.length - 1] : null
    readonly property int seat: waiting && last ? last.player : match.current
    readonly property var player: match.players[seat]
    readonly property var character: player.kind === "computer" ? Characters.characterById(player.character) : null
    readonly property var recap: waiting && last ? Texts.recapOf(match, last) : null
    readonly property var lines: !visible ? [] : recap
        ? Texts.reasonLines(match, last.items, seat, 5, 84, 10, [recap.deed], line => I18n.tr(line))
        : Texts.fitLines(Texts.recapsBefore(match).map(one => [one.text, one.brief]), 84, 13, line => I18n.tr(line))

    // While it is thinking, the status line sits above: portrait and panel then start lower.
    readonly property int drop: waiting ? 0 : 44

    Face { x: 4; y: 30 + panel.drop; player: panel.visible ? panel.player : null; size: 330 }
    Coat { x: 236; y: 250 + panel.drop; coat: panel.visible ? panel.player.coat : ""; size: 120 }
    NameTag {
        x: 0; y: 380 + panel.drop; width: 340; height: 64
        horizontalAlignment: Text.AlignHCenter
        size: 46
        text: I18n.tr(panel.player.name)
    }
    Label { y: 442 + panel.drop; width: 340; height: 40; horizontalAlignment: Text.AlignHCenter; role: "caption"; color: Theme.muted; text: I18n.tr(panel.player.level ? Characters.levelById(panel.player.level).name : "") }

    Plate {
        x: 370; y: panel.waiting ? 20 : 66; width: panel.width - x; height: panel.waiting ? 516 : 600
        Script {
            objectName: "rival"
            x: 36; y: 18; width: parent.width - 72; height: 64
            size: 46
            text: I18n.tr(panel.recap ? panel.recap.points === 0 ? "Zug ohne Punkte" : Texts.pointsText(panel.recap.points) + " in diesem Zug" : panel.character ? panel.character.name : "")
        }
        Rectangle { x: 36; y: 86; width: parent.width - 72; height: 2; color: Look.HAIR }
        Label {
            objectName: "rival.lines"
            x: 36; y: 96; width: parent.width - 72; height: parent.height - y - 14
            verticalAlignment: Text.AlignTop
            wrapMode: Text.WordWrap
            font.pixelSize: 32
            fontSizeMode: Text.Fit
            minimumPixelSize: 28
            lineHeight: 0.96
            text: I18n.tr(panel.lines.length ? panel.lines.join("\n") : panel.visible && panel.character ? panel.character.text : "")
        }
    }
    // Only over the right-hand seat: "Undo" lies there afterwards, which is disabled at the start of a turn.
    MapButton {
        objectName: "proceed"
        visible: panel.waiting
        x: 1244; y: 548; width: 336; height: 120
        kind: "haupt"; sign: "weiter"; text: "Weiter"; textSize: 46       // main button, as wide as "Undo" below it
        onClicked: panel.proceed()
    }
}
