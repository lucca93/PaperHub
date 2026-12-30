import QtQuick
import PaperHub 1.4
import PaperHub.Host 1.0
import "../rules/daily.mjs" as Daily
import "../rules/save.mjs" as Save
import "../rules/scenarios.mjs" as Scenarios
import "../parts/pages.mjs" as Pages
import "../parts/setup.mjs" as Setup
import "../parts/look.mjs" as Look
import "../parts"

// Map of the Day: at the top the selected day, below it the month with all results
SheetFrame {
    id: page
    property var shelf
    property string today
    property string day: today          // selected day
    property var keyboard
    property bool seated: false         // the choice of the own character lies above it
    signal dayStarted(string day)
    signal opened(int id)
    signal personChosen(var person)

    readonly property bool dated: Daily.isDay(today)
    readonly property string shown: Daily.isDay(day) ? day : today
    readonly property var plan: dated ? Daily.dayGame(shown, Setup.personOf(shelf.prefs)) : null
    readonly property var result: shelf.days[shown] || null
    readonly property var running: plan ? Save.gameOf(shelf, plan.setup) : null         // open game of this day
    property string month: shown        // any day of the month shown
    readonly property var days: Daily.monthOf(month)

    title: "Karte des Tages"
    onSeatedChanged: turned()

    function turn(by) {
        month = Daily.monthBeside(month, by)
        turned()
        Input.hold(500)
    }

    Column {
        visible: !page.dated
        y: 330; width: 1500
        spacing: 50
        Image { anchors.horizontalCenter: parent.horizontalCenter; width: 1120; height: 700; source: "../art/schmuck/szenario-zufall.png"; sourceSize: Qt.size(1120, 700) }
        Script { objectName: "undated"; width: 1500; horizontalAlignment: Text.AlignHCenter; wrapMode: Text.WordWrap; size: 46; text: I18n.tr("Das Datum des Tablets stimmt nicht.\nStelle es ein, dann liegt hier die Karte des Tages.") }
    }

    Loader { active: page.dated; sourceComponent: chosen }
    Loader { active: page.dated; y: 624; sourceComponent: calendar }
    Image { visible: page.dated; x: 450; y: 1816; width: 600; height: 48; source: "../art/schmuck/trenner.svg"; sourceSize: Qt.size(600, 48) }

    Component {
        id: chosen
        Item {
            readonly property var scenario: Scenarios.scenarioById(page.plan.setup.scenario)
            readonly property string rule: Pages.ruleText(page.plan.setup)
            Plate {
                width: 1500; height: 340
                Image { x: 24; y: 24; width: 467; height: 292; source: "../art/schmuck/szenario-" + scenario.id + ".png"; sourceSize: Qt.size(467, 292) }
                Script { objectName: "day.title"; x: 522; y: 18; width: 950; height: 64; size: 60; strength: 700; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 38; text: Daily.dayTitle(page.shown, I18n.isEnglish) }
                Label { x: 522; y: 84; width: 950; height: 46; font.variableAxes: ({ wght: 650, wdth: 95 }); text: I18n.tr(scenario.name + ", " + Pages.roundsOf(page.plan.setup) + " Runden, etwa " + Setup.minutesOf(page.plan.players, Pages.roundsOf(page.plan.setup)) + " Minuten"); fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28 }
                Label { x: 522; y: 130; width: 950; height: 46; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; text: I18n.tr(Pages.extrasText(page.plan.setup)) }
                Label { objectName: "day.rule"; x: 522; y: 176; width: 950; height: 46; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; text: I18n.tr(Pages.tied(rule)) }
                Row {
                    x: 522; y: rule ? 228 : 204
                    spacing: 30
                    Repeater {
                        model: page.plan.players.slice(1)
                        Row {
                            id: rival
                            required property var modelData
                            spacing: 12
                            Face { size: 96; player: rival.modelData }
                            Column {
                                width: 230
                                anchors.verticalCenter: parent.verticalCenter
                                Script { height: 50; size: 38; text: I18n.tr(rival.modelData.name) }
                                Label { height: 42; font.pixelSize: 32; text: I18n.tr(Pages.levelName(rival.modelData)) }
                            }
                        }
                    }
                }
            }
            Label {
                objectName: "day.result"
                x: 6; y: 350; width: 1488; height: 88
                wrapMode: Text.WordWrap
                font.pixelSize: 32
                text: I18n.tr(!page.result && page.running ? "Dein erster Versuch läuft" + (page.running.state.advised ? ", mit Rat." : ". Er zählt auch für Bestwerte und Ehrenzeichen.")
                    : !page.result ? "Noch nicht gespielt. Der erste Versuch zählt auch für Bestwerte und Ehrenzeichen."
                    : "Erster Versuch: " + Pages.tryText(page.result.first) + (page.result.plays > 1 ? "\nBester von " + page.result.plays + " Versuchen: " + Pages.tryText(page.result.best) : ". Beim nächsten Mal liegt genau dieselbe Karte da."))
            }
            PersonPlate { y: 446; person: page.plan.players[0]; gifts: page.plan.setup.gifts; onClicked: { page.seated = true; Input.hold(500) } }
            // The main button is at the bottom, below the calendar. If the day has been played, it is on the right: to the left of it
            // "All days" of the final page was just there, a second tap should not start a new game right away.
            MapButton {
                objectName: "day.begin"
                x: again ? 1024 : 0; y: 1614; width: page.running ? 1071 : again ? 476 : 1500; height: 150
                readonly property bool again: !page.running && page.result !== null
                kind: "haupt"; sign: again ? "" : "weiter"          // when narrow it only fits without an icon
                text: page.running ? "Fortsetzen in Runde " + page.running.state.round : page.result ? "Nochmals spielen" : "Partie beginnen"
                onClicked: if (page.running) page.opened(page.running.id); else page.dayStarted(page.shown)
            }
            MapButton { objectName: "day.again"; visible: page.running !== null; x: 1095; y: 1614; width: 405; height: 150; kind: "gefahr"; text: "Von vorn"; onClicked: page.dayStarted(page.shown) }
        }
    }

    // The month. A tap on a day shows it above. Below follows the main button, it ends above "Done" from SeatSheet.qml.
    Component {
        id: calendar
        Item {
            readonly property int rows: Math.ceil((page.days[0].weekday + page.days.length) / 7)
            readonly property int cell: Math.floor(816 / rows)
            MapButton { objectName: "month.back"; width: 300; height: 100; sign: "zurueck"; text: "Früher"; enabled: Daily.monthBeside(page.month, -1) !== null; onClicked: page.turn(-1) }
            Script { objectName: "month"; x: 300; width: 900; height: 100; horizontalAlignment: Text.AlignHCenter; size: 60; text: Daily.monthTitle(page.month, I18n.isEnglish) }
            MapButton { objectName: "month.next"; x: 1200; width: 300; height: 100; sign: "weiter"; text: "Später"; enabled: (Daily.monthBeside(page.month, 1) || "9999") <= page.today; onClicked: page.turn(1) }
            Row {
                y: 106
                Repeater { model: I18n.isEnglish ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] : ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"]; Label { required property string modelData; width: 214; height: 42; horizontalAlignment: Text.AlignHCenter; font.pixelSize: 32; text: modelData } }
            }
            Repeater {
                model: page.days
                Plate {
                    id: date
                    required property var modelData
                    readonly property bool open: modelData.key <= page.today
                    readonly property var result: page.shelf.days[modelData.key] || null
                    readonly property int place: page.days[0].weekday + modelData.day - 1
                    objectName: "day." + modelData.day
                    x: 1 + place % 7 * 214; y: 150 + Math.floor(place / 7) * parent.cell
                    width: 202; height: parent.cell - 12
                    picked: modelData.key === page.shown
                    down: hit.pressed
                    color: picked ? Look.GOLD : result ? Look.PLATE : open ? Look.SAND : "transparent"
                    border.width: picked ? 7 : !open ? 2 : modelData.key === page.today ? 6 : 4
                    Script { x: 16; y: 6; height: 52; size: 46; strength: modelData.key === page.today ? 800 : 600; color: date.open ? Theme.ink : Theme.muted; text: I18n.tr(date.modelData.day) }
                    Sign { visible: date.result !== null && date.result.best.won; anchors { right: parent.right; rightMargin: 14 } y: 10; name: "haken"; size: 46 }
                    Points { visible: date.result !== null; anchors { horizontalCenter: parent.horizontalCenter; bottom: parent.bottom; bottomMargin: 8 } text: date.result ? date.result.best.points : ""; size: 38 }
                    MouseArea { id: hit; objectName: "tap"; anchors.fill: parent; enabled: date.open; onClicked: page.day = date.modelData.key }
                }
            }
        }
    }

    Loader {
        parent: page
        anchors.fill: parent
        active: page.seated
        sourceComponent: SeatSheet {
            objectName: "seat"
            own: true
            fixed: page.plan.setup.gifts ? "An diesem Tag spielen alle mit dieser Figur." : ""
            seats: page.plan.players.concat([null, null, null]).slice(0, 4)
            gifts: page.plan.setup.gifts
            keyboard: page.keyboard
            notice: page.notice
            // A given character only applies to this day and is not remembered.
            onChanged: value => page.personChosen({ name: value.name, coat: value.coat, character: fixed ? Setup.personOf(page.shelf.prefs).character : value.character })
            onClosed: { page.seated = false; Input.hold(500) }
        }
    }
}
