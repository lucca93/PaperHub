import QtQuick
import PaperHub 1.4
import "../rules/arsenal.mjs" as Arsenal
import "../rules/match.mjs" as Rules
import "ui.mjs" as Ui

// Control console below the field. From left to right in the order of a turn:
// driving, ammunition, aiming, power, fire. At the top: whose turn it is and what happened last.
//
// Every button that ends a turn, a round or a panel is in the header line or in a place
// where there is nothing to tap afterwards. Whoever taps twice because of the slow display triggers nothing further this way.
Rectangle {
    id: desk
    property var view
    property string notice              // takes precedence over the last result
    property bool armed: false
    property bool busy: false           // Shot sequence running, no input. The buttons keep their appearance, which saves two large screen changes.
    property bool over: false           // Round decided, the field still stays
    property var reach: ({ from: 0, to: 0 })
    property var ahead: null            // The match's prediction for the drive that someone is dragging
    readonly property string risk: !ahead || ahead.fall + ahead.danger === 0 ? ""
        : (ahead.danger === 0 ? "Sturz" : (ahead.fall > 0 ? "Sturz, dann " : "Dort ") + Ui.hazardPlace(view.hazard)) + ": " + (ahead.fall + ahead.danger) + " Schaden"
    readonly property var tank: view.tanks[view.active]
    readonly property var rival: view.tanks[1 - view.active]
    readonly property var ammo: Arsenal.ammoById(tank.ammo) || Arsenal.AMMO[0]
    readonly property int rest: tank.stock[tank.ammo] === undefined ? 0 : tank.stock[tank.ammo]
    readonly property int skillsLeft: Object.values(tank.skills).filter(count => count > 0).length
    readonly property bool mobile: fuelLeft >= 1 && reach.to - reach.from >= 2
    // Whoever has never fired yet sees how it works.
    readonly property bool fresh: view.phase === "zug" && view.round === 1 && view.roundStats[view.active].shots === 0
    readonly property string hint: !fresh ? "" : "Ziehe über dem Boden, um zu zielen" + (mobile ? ", und am Panzer, um zu fahren." : ".")
    // At the start of a round there is no result to name yet.
    readonly property string opening: view.phase === "zug" && !view.last
        ? view.tanks[view.opener].name + " beginnt, dafür mit " + Rules.STARTER_HANDICAP + " Lebenspunkten weniger." : ""
    readonly property int row: 126          // Upper edge of the controls
    readonly property int fuelLeft: Math.max(0, Math.floor(tank.fuel))
    // An ordinary drive is visible on the field, then the result of the last shot stays.
    readonly property var told: view.shot && view.last && view.last.kind === "fahrt" && view.last.damage.length === 0 ? view.shot : view.last
    readonly property string words: busy ? tank.name + " schiesst."
        : notice !== "" ? notice
        : [told ? told.text : opening, hint].filter(text => text !== "").join(" ")

    signal driven(int way)
    signal ammoWanted()
    signal skillWanted()
    signal turned(int angle)
    signal powered(int power)
    signal armRequested()
    signal confirmed()
    signal disarmed()
    signal proceeded()
    signal rulesRequested()

    width: 2160; height: 410
    color: Theme.ink

    component Caption: Row {
        property int step
        property string text
        property string glyph
        spacing: 12
        height: 40
        Rectangle {
            width: 38; height: 38; radius: 19
            anchors.verticalCenter: parent.verticalCenter
            color: Theme.mist
            Label { anchors.centerIn: parent; font.pixelSize: 28; font.variableAxes: ({ wght: 800, wdth: 85 }); text: I18n.tr(parent.parent.step) }
        }
        Label {
            anchors.verticalCenter: parent.verticalCenter
            font.pixelSize: 32
            font.variableAxes: ({ wght: 650, wdth: 85 })
            color: Theme.mist
            text: I18n.tr(parent.text)
        }
    }
    component Divider: Rectangle { y: desk.row; width: 2; height: 262; color: Theme.muted }

    // --- Header ---

    Emblem { x: 30; y: 14; width: 88; emblem: desk.tank.emblem; tint: desk.tank.color; border.color: Theme.white }
    NameLabel {
        id: who
        objectName: "turn"
        x: 138; y: 0
        width: 560
        size: 60
        least: 40
        color: Theme.white
        text: I18n.tr(desk.over ? (desk.view.result && desk.view.result.winner >= 0 ? desk.view.tanks[desk.view.result.winner].name : "Unentschieden") : desk.tank.name)
    }
    Label {
        objectName: "lage"
        x: 138; y: 76; width: 566; height: 38
        role: "caption"
        font.pixelSize: 30
        font.variableAxes: ({ wght: 600, wdth: 80 })
        color: Theme.gold
        text: I18n.tr(!desk.over ? (desk.tank.danger > 0 ? "steht " + Ui.hazardPlace(desk.view.hazard) + ": " + desk.tank.danger + " Schaden am Zugende" : desk.tank.smoked ? "im Rauch: ohne Zielhilfe, ungenau" : desk.view.turnsLeft <= 10 ? "am Zug, noch " + desk.view.turnsLeft + (desk.view.turnsLeft === 1 ? " Zug" : " Züge") + " bis zur Wertung" : "ist am Zug")
            : !desk.view.result || desk.view.result.winner < 0 ? "beide Panzer sind zerstört"
            : desk.view.phase === "ende" ? "gewinnt die Partie" : "gewinnt die Runde")
    }
    Rectangle { x: 716; y: 18; width: 8; height: 84; color: desk.notice !== "" ? Theme.gold : Theme.line }
    Label {
        objectName: "result"
        visible: !desk.armed
        x: 744; y: 3; width: 1070; height: 112
        wrapMode: Text.WordWrap
        maximumLineCount: 3
        fontSizeMode: Text.Fit
        minimumPixelSize: 28
        font.pixelSize: 36
        lineHeight: 0.95
        color: Theme.white
        text: I18n.tr(desk.words)
    }
    // Confirm and cancel are above the text: afterwards this spot is empty again for both players.
    Key {
        objectName: "fire.confirm"
        visible: desk.armed
        x: 744; y: 6; width: 550; height: 106
        tone: "rot"
        glyph: "flame"; glyphSize: 60
        textSize: 48
        text: "Schuss bestätigen"
        onClicked: desk.confirmed()
    }
    Key { objectName: "fire.cancel"; visible: desk.armed; x: 1318; y: 6; width: 376; height: 106; glyph: "cross"; glyphSize: 44; text: "Abbrechen"; onClicked: desk.disarmed() }
    Key { objectName: "rules.open"; x: 1830; y: 10; width: 300; height: 104; text: "Spielregeln"; onClicked: desk.rulesRequested() }
    Rectangle { x: 30; y: 117; width: 2100; height: 2; color: Theme.muted }

    // --- 1 Driving ---

    Item {
        visible: !desk.over
        x: 30; y: desk.row; width: 340; height: 262
        Caption { step: 1; text: "Fahren" }
        Key {
            objectName: "drive.left"
            y: 50; width: 164; height: 116
            enabled: desk.reach.from < desk.tank.x - 1
            glyph: "left"; glyphSize: 64
            onClicked: desk.driven(-1)
        }
        Key {
            objectName: "drive.right"
            x: 176; y: 50; width: 164; height: 116
            enabled: desk.reach.to > desk.tank.x + 1
            glyph: "right"; glyphSize: 64
            onClicked: desk.driven(1)
        }
        Glyph { y: 182; width: 36; height: 36; name: "fuel"; tint: Theme.white }
        Rectangle {
            x: 48; y: 184; width: 292; height: 32
            color: "transparent"
            border.color: Theme.white
            border.width: 3
            Rectangle {
                x: 7; y: 7; height: 18
                width: Math.round((parent.width - 14) * Math.min(1, desk.fuelLeft / Math.max(1, desk.tank.maxFuel)))
                color: Theme.gold
            }
        }
        Label {
            objectName: "drive.note"
            y: 222; width: 340; height: 40
            font.pixelSize: 28
            font.variableAxes: ({ wght: 500, wdth: 80 })
            color: desk.risk !== "" ? Theme.gold : Theme.mist
            text: I18n.tr(desk.risk !== "" ? desk.risk
                : desk.fuelLeft < 1 ? "Kein Treibstoff mehr" : desk.tank.reach < 1 ? "Weiter im nächsten Zug"
                : !desk.mobile ? "Kein Weg: steil oder versperrt"
                : "Dieser Zug: noch " + Math.floor(desk.tank.reach) + " Meter")
        }
    }
    Divider { visible: !desk.over; x: 390 }

    // --- 2 Ammunition and abilities ---

    Item {
        visible: !desk.over
        x: 412; y: desk.row; width: 446; height: 262
        Caption { step: 2; text: "Munition" }
        Rectangle {
            objectName: "ammo"
            y: 50; width: 446; height: 104
            radius: 14
            color: ammoTouch.pressed ? Theme.gold : Theme.white
            Image {
                x: 14; anchors.verticalCenter: parent.verticalCenter
                width: 80; height: 80
                source: Qt.resolvedUrl("../art/ammo-" + desk.ammo.id + ".svg")
                sourceSize: Qt.size(80, 80)
            }
            Label {
                objectName: "ammo.name"
                x: 106; y: 8; width: 328; height: 48
                font.pixelSize: 36
                font.variableAxes: ({ wght: 750, wdth: 75 })
                fontSizeMode: Text.HorizontalFit
                minimumPixelSize: 28
                text: I18n.tr(desk.ammo.name)
            }
            Label {
                objectName: "ammo.count"
                x: 106; y: 54; width: 328; height: 40
                font.pixelSize: 30
                font.variableAxes: ({ wght: 550, wdth: 80 })
                color: Theme.muted
                text: I18n.tr(desk.rest < 0 ? "unbegrenzt" : "noch " + desk.rest)
            }
            MouseArea { id: ammoTouch; objectName: "tap"; anchors.fill: parent; onClicked: desk.ammoWanted() }
        }
        Key {
            objectName: "skills"
            y: 162; width: 446; height: 100
            visible: desk.view.wish.skills
            enabled: !desk.view.skillUsed && desk.skillsLeft > 0
            glyph: "skill"; glyphSize: 44
            textSize: 34
            text: desk.view.skillUsed ? "Fähigkeit eingesetzt" : desk.skillsLeft === 0 ? "Fähigkeiten verbraucht" : "Fähigkeiten: " + desk.skillsLeft
            onClicked: desk.skillWanted()
        }
        Label {
            visible: !desk.view.wish.skills
            y: 166; width: 446; height: 92
            verticalAlignment: Text.AlignTop
            wrapMode: Text.WordWrap
            font.pixelSize: 28
            font.variableAxes: ({ wght: 500, wdth: 80 })
            color: Theme.mist
            text: I18n.tr(desk.ammo.note)
        }
    }
    Divider { visible: !desk.over; x: 878 }

    // --- 3 Aiming ---

    Item {
        visible: !desk.over
        x: 900; y: desk.row; width: 380; height: 262
        Caption { step: 3; text: "Zielen" }
        Stepper {
            objectName: "angle"
            y: 50
            width: 380; height: 104
            text: Ui.steepness(desk.tank.angle) + "°"
            canLess: flat >= 0
            canMore: steep >= 0
            readonly property int flat: Ui.lowered(desk.tank.angle, desk.rival.x > desk.tank.x)
            readonly property int steep: Ui.raised(desk.tank.angle)
            onLess: desk.turned(flat)
            onMore: desk.turned(steep)
        }
        // Coarse steps and side switching, so that every angle can be set even without dragging
        Key {
            objectName: "angle.less10"
            readonly property int next: Ui.lowered(desk.tank.angle, desk.rival.x > desk.tank.x, 10)
            y: 160; width: 116; height: 102
            enabled: next >= 0
            textSize: 28
            text: "−10°\nflacher"
            onClicked: desk.turned(next)
        }
        Key {
            objectName: "angle.flip"
            readonly property int next: Ui.flipped(desk.tank.angle)
            x: 124; y: 160; width: 132; height: 102
            enabled: next >= 0
            stacked: true
            glyph: desk.tank.angle === 90 ? "up" : desk.tank.angle > 90 ? "left" : "right"; glyphSize: 40
            textSize: 28
            text: desk.tank.angle === 90 ? "senkrecht" : desk.tank.angle > 90 ? "links" : "rechts"
            onClicked: desk.turned(next)
        }
        Key {
            objectName: "angle.more10"
            readonly property int next: Ui.raised(desk.tank.angle, 10)
            x: 264; y: 160; width: 116; height: 102
            enabled: next >= 0
            textSize: 28
            text: "+10°\nsteiler"
            onClicked: desk.turned(next)
        }
    }
    Divider { visible: !desk.over; x: 1300 }

    // --- 4 Power ---

    Item {
        visible: !desk.over
        x: 1322; y: desk.row; width: 484; height: 262
        Caption { step: 4; text: "Stärke" }
        Stepper {
            objectName: "power"
            y: 50
            width: 484; height: 104
            text: desk.tank.power
            canLess: desk.tank.power > 10
            canMore: desk.tank.power < 100
            onLess: desk.powered(desk.tank.power - 1)
            onMore: desk.powered(desk.tank.power + 1)
        }
        PowerSlider {
            objectName: "power.slider"
            y: 158
            width: 484
            value: desk.tank.power
            onMoved: value => desk.powered(value)
        }
    }
    Divider { visible: !desk.over; x: 1826 }

    // --- 5 Fire: arm first, then confirm in a different place ---

    Key {
        objectName: "fire"
        visible: !desk.over && !desk.armed
        x: 1848; y: desk.row; width: 282; height: 262
        tone: "rot"
        stacked: true
        glyph: "flame"; glyphSize: 96
        textSize: 64
        text: "Feuer"
        onClicked: desk.armRequested()
    }
    // Stands in the place of the fire button and accepts no tap.
    Rectangle {
        visible: !desk.over && desk.armed
        x: 1848; y: desk.row; width: 282; height: 262
        radius: 14
        color: "transparent"
        border.color: Theme.gold
        border.width: 6
        Column {
            anchors.centerIn: parent
            Label { width: 262; horizontalAlignment: Text.AlignHCenter; font.pixelSize: 32; font.variableAxes: ({ wght: 700, wdth: 80 }); color: Theme.gold; text: I18n.tr("Oben bestätigen") }
            Label { objectName: "armed.angle"; width: 262; horizontalAlignment: Text.AlignHCenter; role: "heading"; font.pixelSize: 48; color: Theme.white; text: I18n.tr("Winkel " + Ui.steepness(desk.tank.angle) + "°") }
            Label { objectName: "armed.power"; width: 262; horizontalAlignment: Text.AlignHCenter; role: "heading"; font.pixelSize: 48; color: Theme.white; text: I18n.tr("Stärke " + desk.tank.power) }
            Label { width: 262; height: 44; horizontalAlignment: Text.AlignHCenter; font.pixelSize: 30; color: Theme.mist; text: I18n.tr(Ui.shortAmmo(desk.tank.ammo)) }
        }
    }

    // --- Round decided ---

    Label {
        objectName: "over.score"
        visible: desk.over
        x: 1010; y: desk.row + 14; width: 520; height: 150
        role: "display"
        font.pixelSize: 130
        color: Theme.white
        text: I18n.tr(desk.view.score[0] + " : " + desk.view.score[1])
    }
    Label {
        visible: desk.over
        x: 1010; y: desk.row + 164; width: 1100; height: 60
        color: Theme.mist
        text: I18n.tr(desk.view.rounds === 1 ? "Die Partie ist entschieden." : "Rundensiege bis jetzt, " + desk.view.needed + " entscheiden die Partie.")
    }
    Key {
        objectName: "proceed"
        visible: desk.over
        x: 412; y: desk.row + 14; width: 540; height: 236
        tone: "gold"
        stacked: true
        glyph: "right"; glyphSize: 72
        textSize: 48
        text: desk.view.phase === "ende" ? "Zur Siegerehrung" : "Zum Rundenergebnis"
        onClicked: desk.proceeded()
    }
    MouseArea { objectName: "cover"; z: 1; anchors.fill: parent; visible: desk.busy }
}
