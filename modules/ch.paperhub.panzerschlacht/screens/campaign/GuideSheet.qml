import QtQuick
import PaperHub 1.4
import "../../parts"
import "../../parts/campaign"
import "../../parts/campaign/style.mjs" as Style
import "../../rules/campaign/battle.mjs" as Battles
import "../../rules/campaign/rewards.mjs" as Rewards
import "../../rules/match.mjs" as Duel

// Game rules in sheets, over the start page or a battle of the campaign. The duel has its own,
// detailed sheet for this (RulesSheet). Changes nothing. Numbers come from the rules.
Item {
    id: sheet
    property bool playing: false        // over a running battle: begins with the sheet about it, shows the pause and no duel
    property bool direct: false         // "Fire" shoots without confirmation
    property string leaf: playing ? "gefecht" : "feldzug"
    readonly property string scene: leaf
    signal closed()
    signal pauseRequested()

    width: 2160; height: 1620

    readonly property var leaves: ({
        feldzug: [
            { picture: "type-duell", title: "Mission wählen", text: "Tippe auf der Karte auf eine offene Mission. Die Besprechung nennt Gegner, Ziel, Wetter und Lohn. Dort wählst du Panzer und Munition." },
            { picture: "item-stern", title: "Sterne", text: "Ein Stern für den Sieg, einer für ein erfülltes Zusatzziel, einer für alle drei im selben Gefecht. Gewonnene Missionen darfst du wiederholen." },
            { picture: "item-geld", title: "Lohn", text: "Siege bringen Kronen, Erfahrung und oft ein Teil. Auch nach einer Niederlage gibt es etwas, je nach angerichtetem Schaden." },
            { picture: "item-xp", title: "Ränge", text: "Erfahrung hebt deinen Rang. Jeder Rang bringt einen Fertigkeitspunkt, viele auch neue Ware beim Händler." },
            { picture: "type-turnier", title: "Turniere", text: "Mehrere Gefechte hintereinander mit demselben Panzer. Dazwischen wird nur ein Teil des Schadens ausgebessert." },
            { picture: "type-vorgabe", title: "Gesichert", text: "Jeder Schritt wird von selbst gesichert. «Fortsetzen» führt dich dorthin zurück, wo du aufgehört hast." }
        ],
        gefecht: [
            { picture: "slot-motor", title: "Aktionspunkte", text: "Fahren, schiessen und Fähigkeiten kosten Punkte, ein Schuss " + Battles.SHOT_AP + ". Der Zug endet, wenn nichts mehr möglich ist oder du ihn beendest." },
            { picture: "slot-ziel", title: "Zielen", text: "Ziehe über dem Boden, um das Rohr zu richten, und stelle rechts die Stärke ein. Die Punkte zeigen nur den Anfang der Flugbahn. Wind und Streuung lenken ab. " + (sheet.direct ? "«Feuer» schiesst sofort." : "Erst «Schuss bestätigen» schiesst.") },
            { picture: "slot-ketten", title: "Fahren", text: "Ziehe an deinem Panzer oder tippe auf die Pfeile. Ein Hang hält Schüsse auf und lässt dich steiler zielen." },
            { picture: "type-mehrere", title: "Reihenfolge", text: "Du beginnst jede Runde, danach handeln alle anderen der Reihe nach. Wind und Verstärkung wechseln nur zwischen zwei Runden." },
            { picture: "shell-spreng", title: "Munition", text: "Standardgeschosse gehen fast nie aus. Sondergeschosse sind gezählt: Was du verschiesst, fehlt danach im Lager. Mit einem Tipp wechselst du zur Nebenwaffe, sie schiesst zusätzlich." },
            { picture: "goal-ueberleben", title: "Ziel", text: "Oben steht, was zum Sieg fehlt und wie viele Runden bleiben. Wer durchhalten muss, besiegt dabei auch mindestens einen Gegner. Läuft die Zeit ab oder fällt dein Panzer, ist das Gefecht verloren." }
        ],
        panzer: [
            { picture: "slot-kanone", title: "Umbauen", text: "In der Werkstatt tauschst du Teile. Vor dem Einbau siehst du, welche Werte steigen und welche sinken." },
            { picture: "item-gewicht", title: "Drei Grenzen", text: "Zu viel Strom geht nicht. Zu viel Gewicht macht langsam, zu viel Rückstoss ungenau. Ein stärkeres Rohr verlangt oft zuerst ein besseres Fahrwerk." },
            { picture: "item-reparatur", title: "Schaden bleibt", text: "Nach dem Gefecht bleibt dein Panzer beschädigt. Unter " + Math.round(100 * Rewards.PAY.leastHealth) + " Prozent flickt ihn die Kompanie gratis, den Rest bezahlst du." },
            { picture: "item-kiste", title: "Händler", text: "Er verkauft Teile, Munition und Fahrzeuge. Seine Angebote wechseln, seltene Teile gibt es oft nur als Beute." },
            { picture: "branch-technik", title: "Fertigkeiten", text: "Sie gelten für alle deine Panzer. Manche schliessen einander aus. Gegen Kronen lassen sie sich zurücksetzen." },
            { picture: "slot-schutz", title: "Fähigkeiten", text: "Schutzsysteme und Module bringen Fähigkeiten ins Gefecht, etwa einen Schild. Jede lässt sich nur einige Male einsetzen." }
        ],
        duell: [
            { picture: "type-duell", title: "Zu zweit", text: "Ihr spielt abwechselnd am selben Tablet. Wer den anderen Panzer zerstört, gewinnt die Runde." },
            { picture: "type-wetter", title: "Vorbereiten", text: "Vor der Partie wählt ihr Panzer, Farben, Schlachtfeld, Wind und die Zahl der Runden. Eine Partie dauert eine, drei oder fünf Runden." },
            { picture: "slot-ziel", title: "Schiessen", text: "Ziehe über dem Boden, um zu zielen, und stelle die Stärke ein. " + (sheet.direct ? "«Feuer» schiesst sofort." : "«Feuer» lädt nur, erst «Schuss bestätigen» schiesst.") + " Das lässt sich in den Einstellungen ändern." },
            { picture: "slot-ketten", title: "Fahren", text: "Fahren kostet Treibstoff. Er muss für die ganze Runde reichen, bergauf braucht es mehr." },
            { picture: "item-stern", title: "Wertung", text: "Nach " + Duel.TURN_LIMIT + " Zügen gewinnt, wer anteilig mehr Lebenspunkte hat. Wer beginnt, startet mit " + Duel.STARTER_HANDICAP + " weniger." },
            { picture: "slot-lager", title: "Alles Weitere", text: "Munition, Fähigkeiten und Schlachtfelder erklären die Spielregeln des Duells. Du öffnest sie in der Vorbereitung oder mitten im Duell." }
        ]
    })

    Ground { }
    MouseArea { anchors.fill: parent }      // nothing underneath reachable
    Rectangle {
        width: 2160; height: 148
        color: Style.C.steelDark
        Rectangle { y: 134; width: parent.width; height: 14; color: Style.C.olive }
        Key { objectName: "guide.close"; x: Theme.margin; y: 16; width: 300; glyph: "left"; glyphSize: 40; text: "Zurück"; onClicked: sheet.closed() }
        Title { x: 388; y: 9; width: 900; height: Theme.touch; size: 60; color: Style.C.white; text: I18n.tr("Spielregeln") }
        Key { objectName: "guide.pause"; visible: sheet.playing; x: parent.width - width - Theme.margin; y: 16; width: 300; glyph: "pause"; glyphSize: 40; text: "Pause"; onClicked: sheet.pauseRequested() }
    }
    Tabs {
        id: tabs
        objectName: "guide.tab"
        x: 40; y: 180; width: 2080
        options: [{ value: "feldzug", text: "Feldzug", sign: "map" }, { value: "gefecht", text: "Gefecht", sign: "aim" }, { value: "panzer", text: "Panzer", sign: "wrench" }]
            .concat(sheet.playing ? [] : [{ value: "duell", text: "Duell", sign: "swap" }])
        value: sheet.leaf
        onPicked: value => sheet.leaf = value
    }
    Rectangle {
        x: 40; y: tabs.y + tabs.height; width: 2080; height: 1280
        color: Style.C.sandLight
        border.color: Style.C.ink
        border.width: 4
        Rectangle { x: 4; width: parent.width - 8; height: 4; color: Style.C.sandLight }
        Grid {
            x: 40; y: 40
            columns: 2
            columnSpacing: 40; rowSpacing: 30
            Repeater {
                model: sheet.leaves[sheet.leaf]
                Rectangle {
                    id: card
                    required property var modelData
                    width: 980; height: 380
                    radius: 12
                    color: Style.C.white
                    border.color: Style.C.ink
                    border.width: 4
                    Rectangle {
                        x: 28; y: 28; width: 176; height: 176
                        radius: 12
                        color: Style.C.sand
                        border.color: Style.C.ink
                        border.width: 3
                        Image { anchors.centerIn: parent; width: 136; height: 136; source: Qt.resolvedUrl("../../art/campaign/" + card.modelData.picture + ".svg"); sourceSize: Qt.size(136, 136) }
                    }
                    Title { x: 236; y: 24; width: parent.width - x - 24; size: 46; text: I18n.tr(card.modelData.title) }
                    Label { x: 236; y: 98; width: parent.width - x - 32; height: 260; verticalAlignment: Text.AlignTop; wrapMode: Text.WordWrap; font.pixelSize: 38; lineHeight: 1.0; font.variableAxes: ({ wght: 480, wdth: 88 }); text: I18n.tr(card.modelData.text) }
                }
            }
        }
    }
}
