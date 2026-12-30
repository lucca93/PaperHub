import QtQuick
import PaperHub 1.4
import ".."
import "../ui.mjs" as Ui
import "gefecht.mjs" as Words
import "style.mjs" as Style

// Console of the battle in the campaign, built like that of the duel: on top whose turn it is and what happened, below
// from left to right driving, projectile, aiming, power, fire. Every button states its action points (AP).
// While the enemies act, FoeBoard is here instead of the buttons. After the battle only the way to the debriefing remains.
//
// Whatever ends a turn or a panel lies, as in the duel, where there is nothing to tap afterwards.
Rectangle {
    id: desk
    property var view
    property string notice
    property string alarm
    property bool armed: false
    property bool busy: false           // a shot is playing out
    property bool foesTurn: false       // opponent whose turn it is
    property bool thinking: false       // the enemy is computing
    property bool over: false
    property var reach: ({ from: 0, to: 0, shotFrom: 0, shotTo: 0 })
    property var ahead: null            // Prediction of the drive that someone is dragging
    property var leftTrip: null         // Prediction of one step to the left and one to the right
    property var rightTrip: null
    readonly property var tank: Words.ownOf(view)
    property string cannon              // last projectile of the main weapon
    readonly property var gun: Words.gunOf(tank)
    readonly property var other: Words.swapOf(tank, cannon)      // the other weapon, null = only one on board
    readonly property var target: tank.target >= 0 ? view.tanks[tank.target] : null
    readonly property bool enemyRight: target !== null ? target.x > tank.x : true
    readonly property int most: Math.min(100, gun.most)
    readonly property int skillsLeft: tank.abilities.filter(ability => ability.left > 0).length
    readonly property bool skillsOpen: tank.abilities.some(ability => ability.ready)
    readonly property bool idle: Words.canStill(tank) === ""        // no shot possible any more
    readonly property bool mine: !foesTurn && !over
    readonly property int row: 126
    readonly property string risk: !ahead || ahead.fall + ahead.danger === 0 ? ""
        : (ahead.danger === 0 ? "Sturz" : (ahead.fall > 0 ? "Sturz, dann " : "Dort ") + Ui.hazardPlace(view.hazard)) + ": " + (ahead.fall + ahead.danger) + " Schaden"
    readonly property bool lastShot: ahead !== null && tank.shot.ready && (ahead.x < reach.shotFrom - 1 || ahead.x > reach.shotTo + 1)
    readonly property bool fresh: view.phase === "zug" && view.round === 1 && view.tally.shots === 0
    readonly property string hint: tank.stunned ? "EMP hat die Technik gestört, Fähigkeiten sind in diesem Zug gesperrt."
        : fresh ? "Ziehe über dem Boden, um zu zielen, und am Panzer, um zu fahren."
        : idle ? "" : other !== null && !gun.ready && other.ready ? "Deine " + other.label + " kann noch schiessen." : ""
    readonly property bool acted: view.last !== null && view.last.by === tank.id && view.last.turn === view.turn
    // The message (notice) is only shown during your own idle turn, the save error always.
    readonly property string words: over ? [view.result ? view.result.text : "", alarm].filter(text => text !== "").join(" ")
        : foesTurn ? [Words.doingOf(view, view.active, busy ? "schuss" : thinking ? "denkt" : ""), alarm].filter(text => text !== "").join(" ")
        : busy ? ["Der Schuss ist unterwegs.", alarm].filter(text => text !== "").join(" ")
        : notice !== "" ? notice
        : [acted ? view.last.text : Words.recapOf(view), hint].filter(text => text !== "").join(" ") || "Du bist am Zug."

    signal driven(int way)
    signal arsenalWanted()
    signal swapWanted()
    signal abilityWanted()
    signal turned(int angle)
    signal powered(int power)
    signal armRequested()
    signal confirmed()
    signal disarmed()
    signal endWanted()
    signal proceeded()

    width: 2160; height: 410
    color: Theme.ink

    component Caption: Row {
        property int step
        property string text
        spacing: 12
        height: 40
        Rectangle {
            width: 38; height: 38; radius: 19
            anchors.verticalCenter: parent.verticalCenter
            color: Theme.mist
            Label { anchors.centerIn: parent; font.pixelSize: 28; font.variableAxes: ({ wght: 800, wdth: 85 }); text: I18n.tr(parent.parent.step) }
        }
        Label { anchors.verticalCenter: parent.verticalCenter; font.pixelSize: 32; font.variableAxes: ({ wght: 650, wdth: 85 }); color: Theme.mist; text: I18n.tr(parent.text) }
    }
    component Divider: Rectangle { visible: desk.mine; y: desk.row; width: 2; height: 262; color: Theme.muted }
    component Small: Label { font.pixelSize: 28; font.variableAxes: ({ wght: 550, wdth: 80 }); color: Theme.mist }

    // --- Header ---

    Rectangle {     // Crest on the colour of the side
        readonly property var who: desk.foesTurn && !desk.over ? desk.view.tanks[desk.view.active] : desk.tank
        x: 30; y: 14; width: 88; height: 88; radius: 12
        color: who.side === 1 ? Style.C.red : Style.C.green
        border.color: Theme.white
        border.width: 4
        Image {
            anchors.centerIn: parent
            width: 68; height: 68
            source: parent.who.emblem === "" ? "" : Qt.resolvedUrl("../../art/emblem-" + parent.who.emblem + ".svg")
            sourceSize: Qt.size(68, 68)
        }
    }
    NameLabel {
        objectName: "turn"
        x: 138; y: -2
        width: 560
        size: 54
        least: 34
        color: Theme.white
        text: I18n.tr(desk.over ? (desk.view.result && desk.view.result.won ? "Gewonnen" : "Verloren") : desk.foesTurn ? desk.view.tanks[desk.view.active].name : desk.tank.name)
    }
    Row {           // Action points
        visible: desk.mine
        x: 138; y: 70
        height: 42
        spacing: 16
        Pips { objectName: "ap.pips"; anchors.verticalCenter: parent.verticalCenter; count: desk.tank.ap; total: Math.max(desk.tank.ap, desk.tank.maxAp); shape: "punkt"; size: 38; onDark: true }
        Label {
            objectName: "ap"
            anchors.verticalCenter: parent.verticalCenter
            font.pixelSize: 32
            font.variableAxes: ({ wght: 700, wdth: 80 })
            color: Theme.gold
            text: I18n.tr(desk.tank.ap === 1 ? "noch 1 Aktionspunkt" : "noch " + desk.tank.ap + " Aktionspunkte")
        }
    }
    Label {
        objectName: "lage"
        visible: !desk.mine
        x: 138; y: 72; width: 566; height: 40
        font.pixelSize: 32
        font.variableAxes: ({ wght: 650, wdth: 80 })
        color: Theme.gold
        text: I18n.tr(desk.over ? "Das Gefecht ist entschieden" : desk.busy ? "schiesst" : desk.thinking ? "denkt nach" : "ist am Zug")
    }
    Rectangle { x: 716; y: 18; width: 8; height: 84; color: desk.notice !== "" && desk.mine ? Theme.gold : Theme.line }
    Label {
        objectName: "result"
        visible: !desk.armed
        x: 744; y: 3; width: desk.mine ? 1036 : 1386; height: 112
        wrapMode: Text.WordWrap
        fontSizeMode: Text.Fit
        minimumPixelSize: 28
        font.pixelSize: 36
        font.variableAxes: ({ wght: 500, wdth: text.length > 110 ? 80 : 100 })
        lineHeight: 0.95
        color: Theme.white
        text: I18n.tr(desk.words)
    }
    Key {
        objectName: "fire.confirm"
        visible: desk.armed
        x: 744; y: 12; width: 550; height: 100
        tone: "rot"
        glyph: "flame"; glyphSize: 60
        textSize: 48
        text: "Schuss bestätigen"
        onClicked: desk.confirmed()
    }
    Key { objectName: "fire.cancel"; visible: desk.armed; x: 1318; y: 12; width: 376; height: 100; glyph: "cross"; glyphSize: 44; text: "Abbrechen"; onClicked: desk.disarmed() }
    Key {
        objectName: "end"
        visible: desk.mine
        x: 1800; y: 12; width: 330; height: 100      // keeps 12 distance to the battlefield above
        tone: desk.idle ? "gold" : "hell"       // leads as soon as no shot is possible any more
        textSize: 42
        text: "Zug beenden"
        onClicked: desk.endWanted()
    }
    Rectangle { x: 30; y: 117; width: 2100; height: 2; color: Theme.muted }

    // --- 1 Driving ---

    Item {
        visible: desk.mine
        x: 30; y: desk.row; width: 340; height: 262
        Caption { step: 1; text: "Fahren" }
        Key {
            faint: Style.C.steelLight
            objectName: "drive.left"
            y: 46; width: 164; height: 128
            enabled: desk.leftTrip !== null
            stacked: true
            glyph: "left"; glyphSize: 56
            textSize: 30
            text: desk.leftTrip ? Words.apText(desk.leftTrip.ap) : ""
            onClicked: desk.driven(-1)
        }
        Key {
            faint: Style.C.steelLight
            objectName: "drive.right"
            x: 176; y: 46; width: 164; height: 128
            enabled: desk.rightTrip !== null
            stacked: true
            glyph: "right"; glyphSize: 56
            textSize: 30
            text: desk.rightTrip ? Words.apText(desk.rightTrip.ap) : ""
            onClicked: desk.driven(1)
        }
        Small {
            objectName: "drive.note"
            readonly property bool warned: desk.risk !== "" || desk.lastShot
            y: 184; width: 344; height: 78
            verticalAlignment: Text.AlignTop
            wrapMode: Text.WordWrap
            maximumLineCount: 2
            lineHeight: 0.95
            color: warned ? Theme.gold : Theme.mist
            text: desk.risk !== "" ? desk.risk
                : desk.ahead !== null ? Math.abs(Math.round(desk.ahead.distance)) + " m kosten " + (desk.ahead.ap === 0 ? "nichts, sie sind bezahlt" : desk.ahead.ap + " AP") + (desk.lastShot ? ", dann reicht es nicht zum Schuss" : "")
                : desk.tank.fuel < 1 ? "Kein Treibstoff mehr"
                : desk.reach.to - desk.reach.from < 2 ? (desk.tank.ap === 0 ? "Keine Aktionspunkte mehr" : "Kein Weg: steil oder versperrt")
                : desk.tank.reachLeft >= 1 ? "Noch " + Math.floor(desk.tank.reachLeft) + " m bezahlt, dann 1 AP je " + desk.tank.reach + " m"
                : "1 AP reicht für " + desk.tank.reach + " Meter"
        }
    }
    Divider { x: 390 }

    // --- 2 Projectile and abilities ---

    Item {
        visible: desk.mine
        x: 412; y: desk.row; width: 446; height: 262
        Caption { step: 2; text: "Geschoss" }
        Rectangle {
            objectName: "ammo"
            y: 46; width: 446; height: 104
            radius: 14
            color: ammoTouch.pressed ? Theme.gold : Theme.white
            Image {
                x: 12; anchors.verticalCenter: parent.verticalCenter
                width: 80; height: 80
                source: Qt.resolvedUrl("../../art/campaign/" + desk.gun.picture + ".svg")
                sourceSize: Qt.size(80, 80)
            }
            Label {
                objectName: "ammo.name"
                x: 102; y: 8; width: 334; height: 48
                font.pixelSize: 36
                font.variableAxes: ({ wght: 750, wdth: 75 })
                fontSizeMode: Text.HorizontalFit
                minimumPixelSize: 28
                text: I18n.tr(desk.gun.name)
            }
            Label {
                objectName: "ammo.count"
                x: 102; y: 54; width: 334; height: 40
                font.pixelSize: 30
                font.variableAxes: ({ wght: 600, wdth: 76 })
                color: Theme.muted
                text: I18n.tr((desk.gun.left < 0 ? "unbegrenzt" : desk.gun.left === 0 ? "leer" : "noch " + desk.gun.left) + ", " + Words.apText(desk.gun.ap) + " je Schuss")
            }
            MouseArea { id: ammoTouch; objectName: "tap"; anchors.fill: parent; onClicked: desk.arsenalWanted() }
        }
        Key {
            faint: Style.C.steelLight
            objectName: "swap"          // leads if only the other weapon can still shoot
            y: 162; width: desk.tank.abilities.length > 0 ? 217 : 446; height: 100
            visible: desk.other !== null
            enabled: desk.other !== null && desk.other.open
            tone: enabled && !desk.gun.ready && desk.other.ready ? "gold" : "hell"
            textSize: 32
            text: desk.other === null ? "" : desk.other.open ? "Zur\n" + desk.other.label : desk.other.label + "\nist leer"
            onClicked: desk.swapWanted()
        }
        Key {
            faint: Style.C.steelLight
            objectName: "skills"
            readonly property bool slim: desk.other !== null
            x: slim ? 229 : 0; y: 162; width: slim ? 217 : 446; height: 100
            visible: desk.tank.abilities.length > 0
            enabled: desk.skillsLeft > 0
            glyph: slim ? "" : "skill"; glyphSize: 44
            textSize: slim ? 32 : 34
            text: slim ? "Fähigkeiten\n" + (desk.skillsLeft === 0 ? "verbraucht" : desk.skillsOpen ? "noch " + desk.skillsLeft : "jetzt nicht")
                : desk.skillsLeft === 0 ? "Fähigkeiten verbraucht" : "Fähigkeiten: " + desk.skillsLeft + (desk.skillsOpen ? "" : "\nzurzeit nicht nutzbar")
            onClicked: desk.abilityWanted()
        }
        Small {
            visible: desk.tank.abilities.length === 0 && desk.other === null
            y: 166; width: 446; height: 92
            verticalAlignment: Text.AlignTop
            wrapMode: Text.WordWrap
            text: desk.gun.note
        }
    }
    Divider { x: 878 }

    // --- 3 Aiming ---

    Item {
        visible: desk.mine
        x: 900; y: desk.row; width: 380; height: 262
        Caption { step: 3; text: "Zielen" }
        Small { objectName: "spread"; x: 150; width: 230; height: 40; horizontalAlignment: Text.AlignRight; color: desk.tank.spread >= 3 ? Theme.gold : Theme.mist; text: "Streuung " + Words.spreadText(desk.tank.spread) }
        Stepper {
            objectName: "angle"
            readonly property int flat: Ui.lowered(desk.tank.angle, desk.enemyRight)
            readonly property int steep: Ui.raised(desk.tank.angle)
            y: 46
            width: 380; height: 104
            text: Ui.steepness(desk.tank.angle) + "°"
            canLess: flat >= 0
            canMore: steep >= 0
            onLess: desk.turned(flat)
            onMore: desk.turned(steep)
        }
        Key {
            faint: Style.C.steelLight
            objectName: "angle.less10"
            readonly property int next: Ui.lowered(desk.tank.angle, desk.enemyRight, 10)
            y: 162; width: 116; height: 100
            enabled: next >= 0
            textSize: 28
            text: "−10°\nflacher"
            onClicked: desk.turned(next)
        }
        Key {
            faint: Style.C.steelLight
            objectName: "angle.flip"
            readonly property int next: Ui.flipped(desk.tank.angle)
            x: 128; y: 162; width: 124; height: 100
            enabled: next >= 0
            stacked: true
            glyph: desk.tank.angle === 90 ? "up" : desk.tank.angle > 90 ? "left" : "right"; glyphSize: 40
            textSize: 28
            text: desk.tank.angle === 90 ? "senkrecht" : desk.tank.angle > 90 ? "links" : "rechts"
            onClicked: desk.turned(next)
        }
        Key {
            faint: Style.C.steelLight
            objectName: "angle.more10"
            readonly property int next: Ui.raised(desk.tank.angle, 10)
            x: 264; y: 162; width: 116; height: 100
            enabled: next >= 0
            textSize: 28
            text: "+10°\nsteiler"
            onClicked: desk.turned(next)
        }
    }
    Divider { x: 1300 }

    // --- 4 Power ---

    Item {
        visible: desk.mine
        x: 1322; y: desk.row; width: 484; height: 262
        Caption { step: 4; text: "Stärke" }
        Small {
            objectName: "target"
            x: 166; width: 318; height: 40
            horizontalAlignment: Text.AlignRight
            fontSizeMode: Text.HorizontalFit
            minimumPixelSize: 28
            font.variableAxes: ({ wght: 550, wdth: text.length > 20 ? 70 : 80 })
            text: desk.most < 100 ? "höchstens " + desk.most : desk.target === null ? "" : "Ziel: " + desk.target.name
        }
        Stepper {
            objectName: "power"
            y: 46
            width: 484; height: 104
            text: desk.tank.power
            canLess: desk.tank.power > 10
            canMore: desk.tank.power < desk.most
            onLess: desk.powered(desk.tank.power - 1)
            onMore: desk.powered(desk.tank.power + 1)
        }
        PowerSlider {
            objectName: "power.slider"
            y: 162
            width: 484
            value: desk.tank.power
            onMoved: value => { if (Math.min(desk.most, value) !== desk.tank.power) desk.powered(Math.min(desk.most, value)) }
        }
    }
    Divider { x: 1826 }

    // --- 5 Fire ---

    Key {
        objectName: "fire"
        visible: desk.mine && !desk.armed && desk.gun.ready
        x: 1848; y: desk.row; width: 282; height: 262
        tone: "rot"
        stacked: true
        glyph: "flame"; glyphSize: 96
        textSize: 56
        text: "Feuer\n" + Words.apText(desk.gun.ap)
        onClicked: desk.armRequested()
    }
    Rectangle {     // stands in the place of the fire button and accepts no tap
        visible: desk.mine && !desk.armed && !desk.gun.ready
        x: 1848; y: desk.row; width: 282; height: 262
        radius: 14
        color: "transparent"
        border.color: Theme.line
        border.width: 2
        Glyph { x: 109; y: 26; width: 64; height: 64; name: "lock"; tint: Theme.line }
        Small {
            objectName: "fire.why"
            x: 12; y: 96; width: 258; height: 156
            horizontalAlignment: Text.AlignHCenter
            wrapMode: Text.WordWrap
            font.pixelSize: 30
            text: desk.gun.why
        }
    }
    Rectangle {
        visible: desk.mine && desk.armed
        x: 1848; y: desk.row; width: 282; height: 262
        radius: 14
        color: "transparent"
        border.color: Theme.gold
        border.width: 6
        Column {
            anchors.centerIn: parent
            Label { width: 262; horizontalAlignment: Text.AlignHCenter; font.pixelSize: 32; font.variableAxes: ({ wght: 700, wdth: 80 }); color: Theme.gold; text: I18n.tr("Oben bestätigen") }
            Label { objectName: "armed.angle"; width: 262; horizontalAlignment: Text.AlignHCenter; role: "heading"; font.pixelSize: 46; color: Theme.white; text: I18n.tr("Winkel " + Ui.steepness(desk.tank.angle) + "°") }
            Label { objectName: "armed.power"; width: 262; horizontalAlignment: Text.AlignHCenter; role: "heading"; font.pixelSize: 46; color: Theme.white; text: I18n.tr("Stärke " + desk.tank.power) }
            Label { width: 262; height: 44; horizontalAlignment: Text.AlignHCenter; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; font.pixelSize: 30; font.variableAxes: ({ wght: 550, wdth: 76 }); color: Theme.mist; text: I18n.tr((desk.gun.second ? desk.gun.name : Ui.shortAmmo(desk.gun.id)) + ", " + Words.apText(desk.gun.ap)) }
        }
    }

    // --- Enemy's turn ---

    FoeBoard { visible: desk.foesTurn && !desk.over; x: 30; y: desk.row; view: desk.view }

    // --- Battle decided ---

    Key {
        objectName: "proceed"
        visible: desk.over
        x: 412; y: desk.row + 14; width: 540; height: 236
        tone: "gold"
        stacked: true
        glyph: "right"; glyphSize: 72
        textSize: 48
        text: "Zur Auswertung"
        onClicked: desk.proceeded()
    }
    Title {
        objectName: "over.title"
        visible: desk.over
        x: 1010; y: desk.row + 20; width: 1100
        size: 88
        color: desk.view.result && desk.view.result.won ? Theme.gold : Theme.white
        text: I18n.tr(desk.view.result && desk.view.result.won ? "Auftrag erfüllt" : "Auftrag gescheitert")
    }
    Label {
        visible: desk.over
        x: 1010; y: desk.row + 146; width: 1100; height: 100
        verticalAlignment: Text.AlignTop
        wrapMode: Text.WordWrap
        color: Theme.mist
        text: I18n.tr(Words.count(desk.view.tally.rounds, "Runde", "Runden") + ", " + Words.count(desk.view.tally.shots, "Schuss", "Schüsse") + ", " + Words.count(desk.view.tally.hits, "Treffer", "Treffer") + (desk.view.result && desk.view.result.won ? ". Beute und Lohn stehen" : ". Die Abrechnung steht") + " in der Auswertung.")
    }
    MouseArea { objectName: "cover"; z: 1; anchors.fill: parent; visible: desk.busy || desk.foesTurn }
}
