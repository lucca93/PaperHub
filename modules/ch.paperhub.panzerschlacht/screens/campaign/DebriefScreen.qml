import QtQuick
import PaperHub 1.4
import PaperHub.Host 1.0
import "../../parts"
import "../../parts/campaign"
import "../../parts/campaign/style.mjs" as Style
import "../../parts/campaign/einsatz.mjs" as Einsatz
import "../../rules/campaign/missions.mjs" as Missions
import "../../rules/campaign/perks.mjs" as Perks
import "../../rules/campaign/profile.mjs" as Profile
import "../../rules/campaign/shells.mjs" as Shells

// Evaluation after a battle. The result comes first, below it pay with reasons, what is new and the tank.
// Everything is already booked. Reports proceeded() to the map, again() for the same mission or the next
// tournament battle, and go("karte", { mission }) on a tap on a new mission.
Item {
    id: page
    property var profile
    property var given: ({})            // { mission, won, result, gained, tally }
    property string message
    property string mood: "info"
    property var gained: null
    property bool locked: false
    property var keyboard
    property var dialog
    signal act(var action)
    signal go(string page, var given)
    signal back()
    signal pauseRequested()
    signal again()
    signal proceeded()

    width: 2160; height: 1620

    readonly property var book: given && given.gained && given.gained.settlement ? given.gained.settlement : null
    readonly property bool ready: profile !== undefined && profile !== null && book !== null
    readonly property bool won: ready && given.won
    readonly property bool quit: ready && given.result.reason === "aufgabe"
    readonly property var entry: ready ? Missions.missionById(given.mission) : null
    readonly property var cup: ready ? book.cup : null
    readonly property bool underway: won && cup !== null && !cup.done       // the tournament continues
    readonly property var tally: ready ? given.tally : null
    readonly property var advice: ready && !won ? Einsatz.adviceFor(profile, given.mission, given.result, tally, book) : []
    readonly property var news: ready ? Einsatz.newsOf(given.gained, won ? 410 : 276) : []
    readonly property bool anything: news.length > 0
    readonly property var rank: profile ? Perks.rankProgress(profile.xp) : null
    readonly property var tank: ready && book.repair !== null ? Profile.vehicleOf(profile, book.repair.uid) : null

    // The last tap of the battle should not trigger anything here
    Component.onCompleted: Input.hold(700)

    function leave(what) {
        Input.hold(600)
        what()
    }

    Ground { tone: "sand" }
    TopBar {
        title: page.entry ? page.entry.name : ""
        note: "Auswertung"
        canBack: false
        money: page.profile ? page.profile.money : -1
        rank: page.rank
        onPauseRequested: page.pauseRequested()
    }

    // --- Result ---

    // Only the visible strip of the picture is loaded, that saves memory.
    Image {
        y: 148; width: 2160; height: 330
        // Whoever aborts has lost nothing that would have to burn: then only a calm evening sky is to be seen.
        sourceClipRect: Qt.rect(0, page.won ? 230 : page.quit ? 190 : 210, 2160, 330)
        source: !page.ready ? "" : Qt.resolvedUrl("../../art/campaign/scene-" + (page.won ? "sieg" : page.quit ? "start" : "niederlage") + ".png")
        Rectangle { y: parent.height - 4; width: parent.width; height: 4; color: Style.C.ink }
        Rectangle { objectName: "verdict.back"; visible: page.ready && !page.won; x: 40; y: 20; width: 1160; height: 286; radius: 12; color: Style.C.steelDark }     // White needs a dark background
    }
    readonly property color front: won ? Style.C.ink : Style.C.white
    Title {
        id: verdict
        objectName: "verdict"
        x: 60; y: 176; width: Math.min(1120, implicitWidth)
        size: 112
        least: 60
        color: page.front
        text: I18n.tr(!page.ready ? "" : page.underway ? "Etappensieg" : page.won ? (page.cup !== null ? "Pokal gewonnen" : "Sieg") : page.given.result.reason === "aufgabe" ? "Abgebrochen" : page.cup !== null ? "Ausgeschieden" : "Niederlage")
    }
    Pips {
        objectName: "stars"
        visible: page.won && !page.underway
        x: verdict.x + verdict.width + (page.cup === null ? 50 : 36); y: page.cup === null ? 192 : 212
        shape: "stern"
        size: page.cup === null ? 116 : 80
        total: 3
        count: page.ready ? page.book.stars : 0
    }
    Label {
        objectName: "verdict.text"
        x: 64; y: 312; width: 1096; height: 104
        verticalAlignment: Text.AlignTop
        wrapMode: Text.WordWrap
        font.pixelSize: 38
        lineHeight: 0.98
        font.variableAxes: ({ wght: 650, wdth: 84 })
        color: page.front
        text: I18n.tr(!page.ready ? "" : page.given.result.text + (page.underway ? " Als Nächstes: " + page.cup.next + "." : !page.won && page.cup !== null ? " Das Turnier beginnt von vorn." : ""))
    }

    // --- Column 1: settlement and rank ---

    Plate {
        objectName: "payPlate"
        x: 40; y: 498; width: 680; height: 966
        rivets: false
        title: "Abrechnung"
        Loader {
            width: parent.width
            active: page.ready
            sourceComponent: PayTable { objectName: "pay"; settlement: page.book }
        }
        Column {
            objectName: "rankBox"
            y: parent.height - height; width: parent.width
            spacing: 10
            Item {
                width: parent.width; height: 48
                Label { height: 48; font.pixelSize: 32; font.variableAxes: ({ wght: 700, wdth: 80 }); text: I18n.tr(page.rank ? "Rang " + page.rank.rank + ", " + page.rank.name : "") }
                Badge { objectName: "promoted"; visible: page.ready && page.given.gained.rank > 0; x: parent.width - width; y: 2; tone: "oliv"; sign: "up"; text: "Befördert" }
            }
            Bar { width: parent.width; height: 34; share: page.rank ? page.rank.share : 0 }
            Label {
                readonly property int free: page.profile ? Profile.pointsOf(page.profile).free : 0
                width: parent.width; height: 44
                font.pixelSize: 32
                font.variableAxes: ({ wght: 550, wdth: 80 })
                text: I18n.tr(free > 0 ? free + (free === 1 ? " Fertigkeitspunkt frei" : " Fertigkeitspunkte frei") : page.rank && !page.rank.last ? "Noch " + Style.money(page.rank.to - page.rank.xp, false) + " Erfahrung bis zum nächsten Rang" : "Höchster Rang erreicht")
            }
        }
    }

    // --- Column 2: advice or bonus goals, below it everything new ---

    Plate {
        id: middle
        objectName: "advicePlate"
        visible: page.ready && !page.won
        x: 740; y: 498; width: 680; height: 540
        rivets: false
        head: "rost"
        title: "Rat"
        Column {
            objectName: "advice"
            width: parent.width
            spacing: 24
            Repeater {
                model: page.advice
                GoalRow { required property string modelData; width: parent.width; sign: "info"; size: 32; text: modelData }
            }
        }
    }
    Plate {
        id: extras
        objectName: "extraPlate"
        visible: page.ready && (page.won || !page.anything)
        x: 740; y: page.won ? 498 : 1058; width: 680; height: 406
        rivets: false
        title: "Zusatzziele"
        note: page.ready && page.won ? (page.underway ? "bisher erfüllt: " : "") + page.book.extras.filter(Boolean).length + " von " + page.book.extras.length : ""
        Column {
            objectName: "extras"
            width: parent.width
            spacing: 12
            Repeater {
                model: page.ready ? page.entry.extras : []
                GoalRow { required property var modelData; required property int index; width: parent.width; extra: true; mark: page.book.extras[index] ? "erfuellt" : page.won ? "verfehlt" : "offen"; size: 32; text: Einsatz.shortGoal(modelData.text) }
            }
        }
    }
    Plate {
        objectName: "newsPlate"
        visible: page.anything || page.won
        x: 740; y: page.won ? 924 : 1058; width: 680; height: 1464 - y
        rivets: false
        title: "Neu"
        Column {
            objectName: "news"
            width: parent.width
            spacing: 12
            Repeater {
                model: page.news
                Item {
                    id: line
                    required property var modelData
                    readonly property bool link: modelData.kind === "mission"
                    width: parent.width; height: link ? open.height : words.height
                    GoalRow {
                        id: words
                        visible: !line.link
                        width: parent.width
                        picture: line.modelData.picture
                        sign: line.modelData.sign
                        icon: picture === "" ? 44 : 52
                        size: 32
                        strength: picture === "" ? 550 : 700
                        text: line.modelData.text
                    }
                    Key {
                        id: open
                        objectName: "new." + line.modelData.id
                        visible: line.link
                        width: parent.width; height: 100
                        onDark: false
                        textSize: 32
                        glyph: "right"
                        glyphSize: 36
                        text: line.modelData.text
                        onClicked: page.leave(() => page.go("karte", { mission: line.modelData.id }))
                    }
                }
            }
            Label {
                visible: !page.anything
                width: parent.width
                wrapMode: Text.WordWrap
                font.pixelSize: 32
                text: I18n.tr(page.underway ? "Die Beute gibt es am Schluss des Turniers." : "Diesmal keine Beute.")
            }
        }
    }

    // --- Column 3: tank and battle ---

    Plate {
        objectName: "tankPlate"
        x: 1440; y: 498; width: 680; height: 406
        rivets: false
        head: "oliv"
        title: page.tank ? Theme.unbroken(page.tank.name) : "Gestellter Panzer"
        Column {
            objectName: "tankFacts"
            width: parent.width
            spacing: 10
            DeltaRow {
                visible: page.tank !== null
                width: parent.width
                readonly property var repair: page.tank !== null ? page.book.repair : ({ before: 1, after: 1 })
                label: "Zustand"
                from: Math.round(repair.before * 100) + " %"; to: Math.round(repair.after * 100) + " %"
                text: changed ? Style.money(Math.round((repair.after - repair.before) * 100), true).replace("\u2212", "\u2212\u200A") + " %" : ""
                better: repair.after > repair.before ? 1 : -1
                changed: Math.round(repair.before * 100) !== Math.round(repair.after * 100)
                shareFrom: repair.before; shareTo: repair.after
            }
            GoalRow {
                visible: page.tank !== null && (page.book.repair.rescued > 0 || page.book.repair.patched > 0)
                width: parent.width
                sign: "wrench"
                text: page.tank === null ? "" : page.book.repair.rescued > 0 ? "Die Kompanie hat ihn gratis auf " + Math.round(page.book.repair.after * 100) + " % geflickt." : "Unterwegs repariert: +" + Math.round(page.book.repair.patched * 100) + " %."
            }
            GoalRow {
                width: parent.width
                sign: page.tank === null || page.book.repair.cost === 0 ? "check" : "info"
                text: page.tank === null ? "Er geht an die Kompanie zurück. Der Schaden kostet dich nichts." : page.book.repair.cost === 0 ? "Keine Reparatur nötig."
                    : page.underway ? "Im Turnier fährt er so weiter." : "Eine Reparatur kostet " + Style.money(page.book.repair.cost, false) + " Kronen. Das geht in der nächsten Besprechung."
            }
        }
    }
    Plate {
        objectName: "tallyPlate"
        x: 1440; y: 924; width: 680; height: 540
        rivets: false
        title: "Gefecht"
        note: page.tally ? page.tally.rounds + (page.tally.rounds === 1 ? " Runde" : " Runden") : ""
        Column {
            objectName: "tally"
            width: parent.width
            spacing: 4
            StatRow { width: parent.width; label: "Treffer"; value: page.tally ? page.tally.hits + " von " + page.tally.shots : ""; share: page.tally && page.tally.shots > 0 ? page.tally.hits / page.tally.shots : 0 }
            StatRow { width: parent.width; label: "Schaden verursacht"; labelWidth: 400; value: page.tally ? page.tally.damage + " LP" : "" }
            StatRow { width: parent.width; label: "Schaden eingesteckt"; labelWidth: 400; value: page.tally ? page.tally.taken + " LP" : "" }
            Rectangle { width: parent.width; height: 3; color: Style.C.sandLine }
            Label { height: 46; font.pixelSize: 32; font.variableAxes: ({ wght: 700, wdth: 80 }); text: I18n.tr("Verbrauchte Munition") }
            Grid {
                objectName: "used"
                width: parent.width
                columns: 2
                columnSpacing: 20
                rowSpacing: 2
                Repeater {
                    // At most three lines. The standard shells cost nothing and are therefore not listed.
                    model: page.ready ? page.book.shells.slice(0, 6) : []
                    Item {
                        id: used
                        required property var modelData
                        width: 302; height: 58
                        Image { width: 52; height: 52; source: Qt.resolvedUrl("../../art/campaign/shell-" + used.modelData.id + ".svg"); sourceSize: Qt.size(52, 52) }
                        Label {
                            x: 62; width: parent.width - x; height: 54
                            font.pixelSize: 32
                            font.variableAxes: ({ wght: 600, wdth: 72 })
                            text: I18n.tr(used.modelData.used + " × " + Shells.shellById(used.modelData.id).short + (used.modelData.back > 0 ? ", " + used.modelData.back + " zurück" : ""))
                        }
                    }
                }
            }
            Label { visible: page.ready && page.book.shells.length === 0; height: 46; font.pixelSize: 32; font.variableAxes: ({ wght: 500, wdth: 82 }); text: I18n.tr(page.given.tally.shots === 0 ? "Kein Schuss abgegeben." : "Nur Standardgeschosse, die kosten nichts.") }
        }
    }

    // --- Continue ---

    Key {
        objectName: "second"
        x: 40; y: 1484; width: 520
        onDark: false
        text: page.won && !page.underway ? (page.entry.repeat ? "Nächste Stufe" : "Nochmals spielen") : "Zur Karte"
        // In a running tournament proceeded() leads straight to the next briefing.
        onClicked: page.leave(page.underway ? () => page.go("karte", { mission: page.given.mission }) : page.won ? page.again : page.proceeded)
    }
    Key {
        objectName: "first"
        x: 580; y: 1484; width: 700      // ends before "Start battle" of the briefing
        onDark: false
        tone: "gold"
        glyph: "right"
        glyphSize: 40
        textSize: 46
        text: page.underway ? "Weiter: " + page.cup.next : page.won ? "Zur Karte" : "Nochmals spielen"
        onClicked: page.leave(page.won && !page.underway ? page.proceeded : page.again)
    }
    Notice {
        objectName: "notice"
        x: 1300; y: 1484; width: 820; height: 116
        kind: page.mood === "info" ? "hinweis" : page.mood
        text: page.message
    }
}
