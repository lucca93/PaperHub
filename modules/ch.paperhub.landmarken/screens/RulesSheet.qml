import QtQuick
import PaperHub 1.4
import "../rules/balance.mjs" as Balance
import "../rules/buildings.mjs" as Buildings
import "../rules/characters.mjs" as Characters
import "../rules/chronicle.mjs" as Chronicle
import "../rules/events.mjs" as Events
import "../rules/gifts.mjs" as Gifts
import "../rules/honors.mjs" as Honors
import "../rules/tiles.mjs" as Tiles
import "../rules/words.mjs" as Words
import "../rules/works.mjs" as Works
import "../parts/pages.mjs" as Pages
import "../parts/look.mjs" as Look
import "../parts/setup.mjs" as Setup
import "../parts"

// Game rules on eight pages. All numbers come from balance.mjs, all images from the game.
// The example maps follow the rules. Only the one with objectName "falsch" shows what is not allowed.
SheetFrame {
    id: page
    readonly property var b: Balance.BALANCE
    readonly property var pages: [goal, laying, building, landmarks, routes, areas, works, more]
    function points(count) { return Words.pointsText(count) }

    title: "Spielregeln"

    Loader { objectName: "rules.page"; width: 1500; height: 1710; sourceComponent: page.pages[pager.page] }
    Pager { id: pager; y: 1740; count: page.pages.length; onPageChanged: page.turned() }

    component Head: Script { width: 1500; height: 72; size: 60; strength: 700 }
    component Prose: Label { property string say; text: Pages.tied(I18n.tr(say)); width: 1500; wrapMode: Text.WordWrap; font.pixelSize: 36; lineHeight: 1.1; verticalAlignment: Text.AlignTop }
    // row with icon and text
    component Point: Item {
        property string sign
        property string text
        width: 1500; height: Math.max(80, words.implicitHeight + 4)
        Sign { name: parent.sign; size: 66; anchors.verticalCenter: parent.verticalCenter }
        Prose { id: words; x: 92; width: parent.width - x; anchors.verticalCenter: parent.verticalCenter; say: parent.text }
    }

    Component {
        id: goal
        Column {
            spacing: 24
            Head { text: I18n.tr("Darum geht es") }
            Prose { say: "Alle legen an derselben Karte. Du baust darauf Höfe, Dörfer, Burgen und Häfen. Wer am Ende die meisten Punkte hat, gewinnt." }
            Scene {
                anchors.horizontalCenter: parent.horizontalCenter
                unit: 214
                tiles: [
                    { id: "waldecke", x: 0, y: 0, rot: 2 }, { id: "dorfende", x: 1, y: 0, rot: 2, kind: "dorf", coat: "hirsch" }, { id: "huegel", x: 2, y: 0, rot: 1, kind: "steinbruch", coat: "fisch" },
                    { id: "waldbogen", x: 0, y: 1, rot: 1, kind: "saegewerk", coat: "hirsch" }, { id: "marktplatz", x: 1, y: 1, rot: 0 }, { id: "landstrasse", x: 2, y: 1, rot: 1, kind: "handelsposten", coat: "fisch" }
                ]
            }
            Head { text: I18n.tr("Dein Zug") }
            Point { sign: "stapel"; text: "Wähle eines der drei offenen Plättchen und lege es an die Karte." }
            Point { sign: "bauen"; text: "Baue, wenn du willst, ein Gebäude auf das neue Plättchen oder auf eines der acht Felder darum." }
            Point { sign: "weiter"; text: "Beende den Zug. Deine Gebäude liefern Rohstoffe, und die nächste Person ist dran." }
            Prose { say: "Jeden Schritt kannst du zurücknehmen, bis du den Zug beendest oder neue Plättchen aufdeckst." }
            Head { text: I18n.tr("Ende der Partie") }
            Point { sign: "runde"; text: "Eine kurze Partie dauert " + page.b.rounds.kurz + " Runden, eine mittlere " + page.b.rounds.mittel + " und eine lange " + page.b.rounds.lang + ". Ausser dem Königreich hat jede Landschaft eine Sonderregel. Sie steht im Menü." }
            Point { sign: "punkte"; text: "Danach kommen Punkte für offene Gebiete, Mühlen, Meisterwerke und übrige Rohstoffe dazu. Bei Gleichstand entscheiden die Zahl der Gebäude und dann die übrigen Rohstoffe." }
        }
    }
    Component {
        id: laying
        Column {
            spacing: 20
            Head { text: I18n.tr("Plättchen legen") }
            Prose { say: "Berührte Seiten müssen zusammenpassen: Wald an Wald, Strasse an Strasse, Wiese an Wiese. Fluss und See sind verschieden." }
            Row {
                spacing: 90
                anchors.horizontalCenter: parent.horizontalCenter
                Column {
                    spacing: 8
                    Scene { unit: 250; tiles: [{ id: "waldbucht", x: 0, y: 0, rot: 0 }, { id: "waldecke", x: 1, y: 0, rot: 3 }] }
                    Row { spacing: 12; Sign { name: "haken"; size: 54 } Prose { width: 430; say: "Wald trifft Wald" } }
                }
                Column {
                    spacing: 8
                    Scene { objectName: "falsch"; unit: 250; tiles: [{ id: "landstrasse", x: 0, y: 0, rot: 1 }, { id: "blumenwiese", x: 1, y: 0, rot: 0 }] }
                    Row { spacing: 12; Sign { name: "schliessen"; size: 54 } Prose { width: 430; say: "Strasse trifft Wiese" } }
                }
            }
            Point { sign: "drehen-rechts"; text: "Drehe das Plättchen mit den Tasten oder tippe nochmals auf sein Feld." }
            Point { sign: "punkte"; text: page.points(page.b.touchPoints) + " gibt es für jede Seite, an der Wald, Gebirge, Strasse, Fluss oder See zusammenwachsen. Wiesen zählen nicht." }
            Point { sign: "merken"; text: "Einmal je Zug darfst du vor dem Legen ein Plättchen auf deinen Merkplatz legen oder für " + page.b.swapCost + " Gold drei neue aufdecken. Passt keines an die Karte, sind die neuen kostenlos." }
            Head { text: I18n.tr("Rohstoffe und Bank") }
            Row {
                spacing: 15
                Repeater {
                    model: [{ id: "holz", name: "Holz", from: "Wald" }, { id: "stein", name: "Stein", from: "Gebirge" }, { id: "nahrung", name: "Nahrung", from: "Wiese, Wasser" }, { id: "gold", name: "Gold", from: "Strasse" }]
                    Plate {
                        id: good
                        required property var modelData
                        width: 363; height: 156
                        Sign { x: 20; y: 24; name: good.modelData.id; size: 108 }
                        Script { x: 140; y: 26; width: 214; height: 56; size: 46; text: I18n.tr(good.modelData.name) }
                        Label { x: 140; y: 82; width: 214; height: 44; font.pixelSize: 32; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; text: I18n.tr(good.modelData.from) }
                    }
                }
            }
            Point { sign: "holz"; text: "Jedes gelegte Plättchen bringt den Ertrag, der daneben steht. Höfe, Sägewerke, Steinbrüche, Handelsposten und Häfen liefern am Ende deines Zuges." }
            Point { sign: "hinweis"; text: "In dein Lager passen höchstens " + page.b.storeLimit + " Stück von jeder Sorte. Am Ende der Partie bringen je " + page.b.goodsPerPoint + " übrige Rohstoffe 1 Punkt." }
            Point { sign: "tauschen"; text: "Die Bank tauscht in deinem Zug " + page.b.bankRate + " gleiche Rohstoffe gegen 1 beliebigen. Mit einem eigenen Handelsposten oder Hafen genügen " + page.b.bankRateTrader + "." }
        }
    }
    Component {
        id: building
        Column {
            spacing: 18
            Head { text: I18n.tr("Bauen") }
            Prose { say: "Einmal je Zug, auf dem neuen Plättchen oder auf einem Feld darum. Auf jedem Plättchen steht höchstens ein Gebäude. Ein eigenes Dorf baust du überall zur Stadt aus." }
            Grid {
                columns: 3
                spacing: 15
                Repeater {
                    model: Buildings.BUILDINGS
                    Plate {
                        id: house
                        required property var modelData
                        readonly property var numbers: Buildings.numbersOf(modelData.id, "mittel")
                        width: 490; height: 430
                        Image { x: 145; y: 10; width: 200; height: 200; source: Look.buildingArt(house.modelData.id); sourceSize: Qt.size(200, 200) }
                        Script { y: 206; width: parent.width; height: 50; horizontalAlignment: Text.AlignHCenter; size: 46; text: I18n.tr(house.modelData.name) }
                        Label { x: 20; y: 256; width: parent.width - 40; height: 74; horizontalAlignment: Text.AlignHCenter; wrapMode: Text.WordWrap; font.pixelSize: 28; text: I18n.tr(Pages.tied(house.modelData.ground)) }
                        Goods { anchors.horizontalCenter: parent.horizontalCenter; y: 332; amounts: house.numbers.cost; size: 42 }
                        Label { y: 378; width: parent.width; height: 42; horizontalAlignment: Text.AlignHCenter; font.pixelSize: 32; font.variableAxes: ({ wght: 650, wdth: 95 }); text: I18n.tr(page.points(house.numbers.points)) }
                    }
                }
            }
            Prose { say: "In kurzen Partien kosten " + Words.listText(Object.keys(page.b.short.buildings).map(id => Buildings.kindOf(id).name)) + " weniger, manche bringen dafür weniger Punkte." }
        }
    }
    Component {
        id: landmarks
        Column {
            spacing: 14
            Head { text: I18n.tr("Landmarken") }
            Prose { say: "Auf manchen Plättchen steht schon etwas. Das passende Gebäude kostet dort " + page.b.landmarkDiscount + " Rohstoffe weniger und bringt " + page.points(page.b.landmarkPoints) + " mehr. Ein Kloster macht Routen wertvoll." }
            Grid {
                columns: 3
                spacing: 10
                Repeater {
                    model: [["weiler", "weiler"], ["gutshof", "gutshof"], ["holzschlag", "holzschlag"], ["bergwerk", "bergwerk"], ["wassermuehle", "wassermuehle"],
                            ["markt", "strassenmarkt"], ["ruine", "waldruine"], ["anlegestelle", "hafenweg"], ["kloster", "klosterweg"]]
                    Mark {}
                }
            }
            Head { text: I18n.tr("Ereignisse") }
            Prose { say: "Sind sie eingeschaltet, gilt alle " + page.b.eventEvery + " Runden eines. Eine Runde vorher steht es oben angekündigt." }
            Grid {
                columns: 2
                columnSpacing: 12
                rowSpacing: 8
                Repeater {
                    model: Events.EVENTS
                    Plate {
                        id: event
                        required property var modelData
                        width: 744; height: 136
                        Sign { x: 20; anchors.verticalCenter: parent.verticalCenter; name: event.modelData.id; size: 92 }
                        Script { x: 130; y: 8; height: 46; size: 38; text: I18n.tr(event.modelData.name) }
                        Label { x: 130; y: 52; width: 598; height: 74; wrapMode: Text.WordWrap; verticalAlignment: Text.AlignTop; font.pixelSize: 28; lineHeight: 0.94; text: I18n.tr(Pages.tied(event.modelData.text)) }
                    }
                }
            }
        }
    }
    component Mark: Plate {
        id: mark
        required property var modelData
        readonly property var info: Tiles.LANDMARKS[modelData[0]]
        width: 493; height: 128
        TileArt { x: 14; y: 12; size: 104; tile: Tiles.indexOf(mark.modelData[1]) }
        Script { x: 136; y: 18; width: 346; height: 50; size: 38; text: I18n.tr(mark.info.name) }
        Label { x: 136; y: 66; width: 346; height: 42; font.pixelSize: 32; text: I18n.tr(mark.info.building ? "für " + Buildings.kindOf(mark.info.building).name : "für Routen") }
    }
    Component {
        id: routes
        Column {
            spacing: 21
            Head { text: I18n.tr("Handelsrouten") }
            Prose { say: "Eine Route verbindet zwei Orte über Strassen, ohne dass ein dritter Ort dazwischen liegt. Orte sind Dörfer, Städte, Handelsposten und Häfen, dazu Weiler, Marktplatz, Kloster und Anlegestelle." }
            Scene {
                anchors.horizontalCenter: parent.horizontalCenter
                unit: 270
                tiles: [{ id: "dorfende", x: 0, y: 0, rot: 1, kind: "dorf", coat: "hirsch" }, { id: "landstrasse", x: 1, y: 0, rot: 1 }, { id: "forststrasse", x: 2, y: 0, rot: 1 }, { id: "strassenmarkt", x: 3, y: 0, rot: 1, kind: "handelsposten", coat: "hirsch" }]
            }
            Point { sign: "strasse"; text: "Gehören dir beide Enden, erhältst du alle Punkte. Je länger, desto mehr:" }
            Row {
                spacing: 15
                Repeater {
                    model: page.b.routePoints.length - 2
                    Plate {
                        required property int index
                        readonly property int length: index + 2
                        readonly property bool last: length === page.b.routePoints.length - 1
                        width: last ? 324 : 279; height: 88
                        Label { x: 20; width: parent.width - 110; height: parent.height; font.pixelSize: 32; text: I18n.tr((parent.last ? "ab " : "") + parent.length + " Plättchen") }
                        Points { anchors { right: parent.right; rightMargin: 16; verticalCenter: parent.verticalCenter } text: page.b.routePoints[parent.length]; size: 46 }
                    }
                }
            }
            Point { sign: "punkte"; text: "Gehört ein Ende jemand anderem oder niemandem, erhältst du die Hälfte, aufgerundet. Mindestens ein Ende muss ein Gebäude sein." }
            Point { sign: "gold"; text: "Dazu gibt es " + page.b.routeGold + " Gold. Ein Kloster am Ende bringt " + page.points(page.b.routeAbbey) + " mehr, deine Stadt " + page.points(page.b.routeCity) + "." }
            Point { sign: "wasser"; text: "Häfen und Anlegestellen verbinden sich genauso über Fluss und See. Auch das sind Handelsrouten." }
            Point { sign: "hinweis"; text: "Jedes Paar von Orten zählt für dich nur einmal. Baust du später auch am anderen Ende, bringt dasselbe Paar nichts mehr." }
            Head { text: I18n.tr("Aufträge") }
            Point { sign: "auftrag"; text: page.b.commonOrders + " Aufträge gelten für alle. Wer einen zuerst erfüllt, erhält " + page.points(page.b.orderFirst) + ", ebenso alle, die es noch in derselben Runde schaffen. Später gibt es " + page.b.orderLater + "." }
            Point { sign: "auftrag"; text: "Dazu hast du eigene Aufträge: " + page.b.ownOrders.kurz + " in kurzen und mittleren Partien, " + page.b.ownOrders.lang + " in langen. Jeder bringt " + page.points(page.b.orderOwn) + "." }
        }
    }
    Component {
        id: areas
        Column {
            spacing: 22
            Head { text: I18n.tr("Gebiete und Einfluss") }
            Prose { say: "Zusammenhängender Wald und zusammenhängendes Gebirge sind Gebiete. Ab " + page.b.areaMinimum + " Plättchen bringen sie Punkte, sobald keine Seite mehr offen ist. Der Rand der Karte gilt als geschlossen." }
            Scene {
                anchors.horizontalCenter: parent.horizontalCenter
                unit: 226
                tiles: [
                    { id: "waldecke", x: 0, y: 0, rot: 1, kind: "saegewerk", coat: "eule" }, { id: "waldecke", x: 1, y: 0, rot: 2 }, { id: "landstrasse", x: 2, y: 0, rot: 0 },
                    { id: "waldecke", x: 0, y: 1, rot: 0 }, { id: "waldecke", x: 1, y: 1, rot: 3 }, { id: "burgweg", x: 2, y: 1, rot: 0, kind: "burg", coat: "hirsch" }
                ]
            }
            Prose { font.variableAxes: ({ wght: 650, wdth: 95 }); horizontalAlignment: Text.AlignHCenter; say: "Der Wald aus 4 Plättchen ist geschlossen. Die Burg daneben hat dort den grössten Einfluss und erhält " + page.points(4 * page.b.areaPoints) + "." }
            Point { sign: "gebiet-wald"; text: "Wer im Gebiet den grössten Einfluss hat, erhält " + page.points(page.b.areaPoints) + " je Plättchen, höchstens " + page.b.areaCap + ". Bei Gleichstand erhalten alle Beteiligten die Hälfte, aufgerundet." }
            Point { sign: "haken"; text: "Wer das letzte Plättchen legt und so ein Gebiet schliesst, erhält dafür " + page.points(page.b.areaClose) + ", egal, wem es gehört." }
            Point { sign: "bauen"; text: "Jedes Gebäude hat Einfluss " + page.b.buildings.hof.influence + ", eine Stadt " + page.b.buildings.stadt.influence + ", eine Burg " + page.b.buildings.burg.influence + ". Meisterwerke haben Einfluss " + page.b.buildings.dom.influence + ", die Bergfeste " + page.b.buildings.bergfeste.influence + ". Burg und Bergfeste wirken auch auf die acht Felder um sie herum." }
            Point { sign: "gebiet-gebirge"; text: "Hat beim Schliessen niemand Einfluss, zählt das Gebiet erst am Schluss, dann voll. Offene Gebiete zählen am Schluss die Hälfte." }
            Head { text: I18n.tr("Mühlen") }
            Point { sign: "nahrung"; text: "Eine Mühle bringt am Schluss " + page.points(page.b.millPoints) + " je Bauernhof auf den acht Feldern darum, höchstens " + page.b.millCap + ". Auch fremde Höfe zählen." }
        }
    }
    Component {
        id: works
        Column {
            spacing: 14
            Head { text: I18n.tr("Meisterwerke") }
            Prose { say: "Sind sie eingeschaltet, stehen in kurzen Partien " + page.b.workCount.kurz + " davon bereit, sonst " + page.b.workCount.mittel + ". Jedes entsteht nur einmal. Es gelten dieselben Bauplätze wie für Gebäude." }
            Grid {
                columns: 3
                spacing: 10
                Repeater {
                    model: Works.WORKS
                    Plate {
                        id: work
                        required property var modelData
                        width: 493; height: 262
                        Image { x: 12; y: 8; width: 88; height: 88; source: Look.buildingArt(work.modelData.id); sourceSize: Qt.size(88, 88) }
                        Script { x: 108; y: 28; width: 264; height: 52; size: 38; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; text: I18n.tr(work.modelData.name) }
                        Points { anchors { right: parent.right; rightMargin: 16 } y: 28; text: Buildings.numbersOf(work.modelData.id, "mittel").points; size: 38 }
                        Label { x: 18; y: 98; width: 460; height: 152; wrapMode: Text.WordWrap; verticalAlignment: Text.AlignTop; font.pixelSize: 28; lineHeight: 0.98; text: I18n.tr(Pages.tied(work.modelData.text)) }
                    }
                }
            }
            Item {
                width: 1500; height: 72
                Head { text: I18n.tr("Gaben") }
                Label { x: 200; width: 1300; height: 80; horizontalAlignment: Text.AlignRight; font.pixelSize: 32; text: I18n.tr("Sind sie eingeschaltet, kann jede Figur etwas, das sonst niemand kann.") }
            }
            Grid {
                columns: 2
                spacing: 10
                Repeater {
                    model: Characters.CHARACTERS
                    Plate {
                        id: figure
                        required property var modelData
                        readonly property var gift: Gifts.giftById(modelData.id)
                        width: 745; height: 184
                        Face { x: 16; y: 22; size: 140; player: ({ character: figure.modelData.id }) }
                        Script { x: 172; y: 10; width: 500; height: 44; size: 38; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; text: I18n.tr(Setup.figureName(figure.modelData.id)) + ": " + I18n.tr(figure.gift.name) }
                        Sign { x: 680; y: 14; name: "gabe-" + figure.modelData.id; size: 44 }
                        Label { x: 172; y: 56; width: 556; height: 116; wrapMode: Text.WordWrap; verticalAlignment: Text.AlignTop; font.pixelSize: 28; lineHeight: 0.96; text: I18n.tr(Pages.tied(figure.gift.text)) }
                    }
                }
            }
        }
    }
    Component {
        id: more
        Column {
            spacing: 19
            Head { text: I18n.tr("Die Chronik") }
            Row {
                anchors.horizontalCenter: parent.horizontalCenter
                spacing: 60
                Repeater { model: Chronicle.BOOKS; Image { required property var modelData; width: 360; height: 120; source: "../art/schmuck/buch-" + modelData.id + ".png"; sourceSize: Qt.size(360, 120) } }
            }
            Point { sign: "chronik"; text: Chronicle.CHAPTERS.length + " Kapitel in " + Chronicle.BOOKS.length + " Büchern führen dich durch das Spiel. Jedes hat drei Ziele, für jedes gibt es ein Siegel." }
            Point { sign: "siegel"; text: "Mit dem ersten Siegel öffnet sich das nächste Kapitel. Was dir einmal gehört, behältst du. Jedes Kapitel lässt sich nochmals spielen und beginnt immer gleich." }
            Head { text: I18n.tr("Karte des Tages") }
            Point { sign: "kalender"; text: "Jeden Tag liegt eine neue Karte bereit, auf jedem Tablet dieselbe. Am Montag ist sie gemütlich, bis zum Sonntag wird sie anspruchsvoller." }
            Point { sign: "haken"; text: "Im Kalender bleiben dein erster und dein bester Versuch. Vergangene Tage kannst du nachholen." }
            Head { text: I18n.tr("Der Rat") }
            Point { sign: "rat"; text: "In deinem Zug zeigt dir der Rat einen guten Zug. Ob du ihn spielst, entscheidest du. Der Rat achtet auf Punkte, nicht auf die Ziele des Kapitels." }
            Point { sign: "hinweis"; text: "Eine Partie mit Rat zählt nicht für Bestwerte und Stufen. In Buch 1 der Chronik darfst du ihn ohne Folgen fragen." }
            Head { text: I18n.tr("Statistik und Ehrenzeichen") }
            Point { sign: "punkte"; text: "Für jede Landschaft und Länge gibt es einen Bestwert. Es zählen freie Partien und der erste Versuch der Karte des Tages." }
            Point { sign: "ehrung"; text: Honors.HONORS.length + " Ehrenzeichen findest du unter «Statistik». Leistungen in einer Partie zählen in freien Partien und beim ersten Versuch der Karte des Tages, ohne Rat." }
            Point { sign: "statistik"; text: "Siege nach Stufe, Figur und Länge zählen in Kapiteln und bei der Karte des Tages beim ersten Versuch, später nur, wenn dir ein solcher Sieg noch fehlt." }
        }
    }
}
