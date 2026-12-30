import QtQuick
import PaperHub 1.4
import "../../parts"
import "../../parts/campaign"
import "../../parts/campaign/style.mjs" as Style

// Main menu of the game: menu on the left, on the right what is saved. Knows no rules of the campaign,
// brief is the short information of the most recently played profile from the storage.
Item {
    id: page
    property var brief: null            // { name, emblem, rank, rankName, won, total, stars, ng, vehicle, look } or null
    property bool begun: false          // at least one campaign exists, even an unreadable one
    property bool newer: false          // profiles come from a newer version
    property bool fighting: false       // a battle is waiting
    property bool duel: false           // a duel is saved
    property string duelLine
    property bool duelLast: false       // the duel was played last
    property string notice
    signal campaignWanted()
    signal profilesWanted()
    signal freshWanted()
    signal duelResumed()
    signal duelWanted()
    signal guideRequested()
    signal settingsRequested()
    signal leaveRequested()

    readonly property bool campaign: brief !== null && !newer
    // What "Continue" opens: "duell", "kampagne" or "" if there is nothing to continue
    readonly property string next: duel && (duelLast || !campaign) ? "duell" : campaign ? "kampagne" : ""
    // The top button leads. Without an open match it is the campaign, otherwise the duel.
    readonly property string lead: next !== "" ? "resume" : newer ? "duel" : "profiles"
    readonly property string company: brief ? "Feldzug " + Theme.unbroken(brief.name) + ", Rang " + brief.rank : ""

    width: 2160; height: 1620

    component Entry: Key {
        property bool leads: false
        width: menu.width; height: leads ? 150 : Theme.touch
        tone: leads ? "gold" : "hell"
        textSize: leads ? 46 : 38
    }

    Image { anchors.fill: parent; source: Qt.resolvedUrl("../../art/campaign/scene-start.png"); fillMode: Image.PreserveAspectCrop }
    MouseArea { anchors.fill: parent }

    Title { x: Theme.margin; y: 40; width: 1100; size: 190; color: Style.C.sandLight; text: I18n.tr("Eisenwall") }
    Rectangle { x: 64; y: 282; width: 560; height: 10; color: Style.C.yellow }
    Label { x: 64; y: 306; width: 1100; height: 60; font.pixelSize: 46; font.variableAxes: ({ wght: 600, wdth: 85 }); color: Style.C.sandLight; text: I18n.tr("Feldzug und Duell") }
    Key { objectName: "home.leave"; x: parent.width - width - Theme.margin; y: 40; width: 480; text: "Zur Spielebibliothek"; onClicked: page.leaveRequested() }

    Notice { objectName: "home.notice"; x: Theme.margin; y: 400; width: 1200; kind: "warnung"; text: page.notice }

    // --- Menu ---

    Column {
        id: menu
        objectName: "home.menu"
        x: Theme.margin; y: parent.height - height - Theme.margin
        width: 1000
        spacing: Theme.gap
        Entry { objectName: "home.resume"; visible: page.next !== ""; leads: true; text: "Fortsetzen"; onClicked: { if (page.next === "duell") page.duelResumed(); else page.campaignWanted() } }
        Entry { objectName: "home.profiles"; visible: !page.newer; leads: page.lead === "profiles"; text: page.begun ? "Feldzüge" : "Neuer Feldzug"; onClicked: { if (page.begun) page.profilesWanted(); else page.freshWanted() } }
        Entry { objectName: "home.duel"; leads: page.lead === "duel"; text: "Duell zu zweit"; onClicked: page.duelWanted() }
        Entry { objectName: "home.guide"; text: "Spielregeln"; onClicked: page.guideRequested() }
        Entry { objectName: "home.settings"; text: "Einstellungen"; onClicked: page.settingsRequested() }
    }

    // --- What is saved ---

    Plate {
        objectName: "home.card"
        x: 1100; y: parent.height - height - Theme.margin
        width: 1000; height: 430
        title: page.next === "kampagne" ? "Dein Feldzug" : page.next === "duell" ? "Euer Duell" : page.newer ? "Neuere Version" : "Zwei Arten zu spielen"
        note: page.next === "" ? "" : "Zuletzt gespielt"
        head: page.next === "kampagne" ? "oliv" : "stahl"
        rivets: false

        Item {
            visible: page.next === "kampagne"
            width: parent.width; height: parent.height
            Emblem { width: 104; emblem: page.brief ? page.brief.emblem : ""; tint: page.brief && page.brief.look.tint ? page.brief.look.tint : "blau" }
            NameLabel { objectName: "home.name"; x: 128; y: -6; width: 480; size: 46; text: I18n.tr(page.brief ? page.brief.name : "") }
            Label {
                objectName: "home.rank"
                x: 128; y: 58; width: 480; height: 46
                font.pixelSize: 32; font.variableAxes: ({ wght: 600, wdth: 82 }); fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28
                text: I18n.tr(page.brief ? "Rang " + page.brief.rank + ", " + page.brief.rankName : "")
            }
            Label {
                objectName: "home.progress"
                y: 122; width: 610; height: 44
                font.pixelSize: 32; font.variableAxes: ({ wght: 500, wdth: 85 })
                text: I18n.tr(page.brief ? page.brief.won + " von " + page.brief.total + " Missionen gewonnen" : "")
            }
            Bar { y: 176; width: 600; height: 30; tone: Style.C.olive; share: page.brief ? page.brief.won / Math.max(1, page.brief.total) : 0 }
            TankArt { x: 636; y: 32; width: 300; height: 170; look: page.brief ? page.brief.look : null }
            Label {
                objectName: "home.more"
                y: 222; width: parent.width; height: parent.height - y
                verticalAlignment: Text.AlignTop; wrapMode: Text.WordWrap
                font.pixelSize: 32; lineHeight: 1.02; font.variableAxes: ({ wght: 600, wdth: 82 })
                text: I18n.tr([page.fighting ? "Ein Gefecht wartet auf dich." : "", page.duel ? "Auch ein Duell ist gespeichert." : ""].filter(text => text !== "").join(" "))
            }
        }
        Label {
            objectName: "home.pitch"
            visible: page.next !== "kampagne"
            width: parent.width; height: parent.height
            verticalAlignment: Text.AlignTop; wrapMode: Text.WordWrap
            font.pixelSize: 36; lineHeight: 1.08; font.variableAxes: ({ wght: 500, wdth: 88 })
            text: I18n.tr(page.next === "duell" ? (page.duelLine !== "" ? Theme.unbroken(page.duelLine) + "." : "Eine Partie zu zweit ist gespeichert.")
                    + (page.newer ? "\nDeine Feldzüge stammen von einer neueren Version. Sie bleiben erhalten, lassen sich hier aber nicht öffnen."
                        : page.campaign ? "\n\nAuch gespeichert: " + page.company + ". Du findest ihn unter «Feldzüge»." : page.begun ? "\n\nDer letzte Feldzug lässt sich nicht lesen. Unter «Feldzüge» siehst du alle drei Plätze." : "")
                : page.newer ? "Deine Feldzüge stammen von einer neueren Version von IRON WALL. Sie bleiben erhalten, lassen sich hier aber nicht öffnen."
                : page.begun ? "Der letzte Feldzug lässt sich nicht lesen. Unter «Feldzüge» siehst du alle drei Plätze."
                : "Im Feldzug führst du die Kompanie Wacholder allein durch Varland, baust deinen Panzer aus und forderst Marschall Korvin heraus.\n\nIm Duell spielt ihr zu zweit abwechselnd am selben Tablet.")
        }
    }
}
