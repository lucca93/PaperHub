import QtQuick
import PaperHub 1.4
import "../rules/tanks.mjs" as Tanks
import "ui.mjs" as Ui

// A player's sheet in the preparation: name, tank with values, colour, crest.
Rectangle {
    id: sheet
    property int player: 0
    property var wish
    readonly property string shownName: wish.names[player] || "Person " + (player + 1)
    readonly property var tank: Tanks.tankById(wish.tanks[player]) || Tanks.TANKS[0]
    readonly property string takenColor: wish.colors[1 - player]
    readonly property string takenEmblem: wish.emblems[1 - player]
    function most(key) { return Math.max(0.01, ...Tanks.TANKS.map(tank => tank[key])) }     // Bars measure against the best tank
    signal nameWanted()
    signal tankPicked(string id)
    signal colorPicked(string id)
    signal emblemPicked(string id)

    width: 1010; height: 940
    color: Theme.white
    border.color: Theme.ink
    border.width: 4

    component Meter: Item {
        property string title
        property real value
        property real most
        property string figure
        width: 400; height: 44
        Label { width: 170; height: parent.height; font.pixelSize: 28; font.variableAxes: ({ wght: 550, wdth: 85 }); text: I18n.tr(parent.title) }
        Rectangle {
            x: 172; y: 10; width: 150; height: 24
            color: Theme.white
            border.color: Theme.ink
            border.width: 3
            Rectangle { x: 6; y: 6; height: 12; width: Math.round(138 * Math.min(1, value / most)); color: Theme.petrol; readonly property real value: parent.parent.value; readonly property real most: parent.parent.most }
        }
        Label { x: 330; width: 70; height: parent.height; horizontalAlignment: Text.AlignRight; font.pixelSize: 28; font.variableAxes: ({ wght: 700, wdth: 80 }); text: I18n.tr(parent.figure) }
    }

    // Header: crest and name, a tap opens the keyboard
    Rectangle {
        width: parent.width; height: 132
        color: Theme.ink
        Emblem { x: 20; y: 14; width: 104; emblem: sheet.wish.emblems[sheet.player]; tint: sheet.wish.colors[sheet.player]; border.color: Theme.white }
        NameLabel {
            x: 148; anchors.verticalCenter: parent.verticalCenter
            width: 610
            size: 60
            color: Theme.white
            text: I18n.tr(sheet.shownName)
        }
        Rectangle {
            objectName: "setup.name." + sheet.player
            x: parent.width - width - 18; y: 16
            width: 210; height: 100
            radius: 12
            color: typing.pressed ? Theme.gold : "transparent"
            border.color: Theme.white
            border.width: 3
            Label { anchors.centerIn: parent; font.pixelSize: 32; font.variableAxes: ({ wght: 650, wdth: 85 }); color: typing.pressed ? Theme.ink : Theme.white; text: I18n.tr("Ändern") }
            MouseArea { id: typing; objectName: "tap"; anchors.fill: parent; onClicked: sheet.nameWanted() }
        }
    }

    // Chosen tank large, role and values next to it
    Item {
        x: 30; y: 152; width: 950; height: 292
        Rectangle { y: 254; width: 490; height: 6; color: Theme.ink }
        Repeater {      // Hatching of the ground
            model: 16
            Rectangle { required property int index; x: 14 + index * 30; y: 260; width: 4; height: 24; rotation: 35; color: Theme.ink; antialiasing: true }
        }
        TankPortrait {
            x: 45; y: 254 - height + 2
            zoom: 2.75
            type: sheet.tank.id
            tint: sheet.wish.colors[sheet.player]
            mirrored: sheet.player === 1
        }
        Label { x: 540; y: 0; width: 410; height: 56; role: "heading"; text: I18n.tr(sheet.tank.name) }
        Label { x: 540; y: 54; width: 410; height: 40; font.pixelSize: 32; font.variableAxes: ({ wght: 600, wdth: 85 }); color: Theme.petrol; text: I18n.tr(sheet.tank.role) }
        Column {
            x: 540; y: 104
            Meter { title: "Leben"; value: sheet.tank.hp; most: sheet.most("hp"); figure: sheet.tank.hp }
            Meter { title: "Panzerung"; value: sheet.tank.armor; most: sheet.most("armor"); figure: Math.round(sheet.tank.armor * 100) + " %" }
            Meter { title: "Treibstoff"; value: sheet.tank.fuel; most: sheet.most("fuel"); figure: sheet.tank.fuel }
            Meter { title: "Fahrt je Zug"; value: sheet.tank.reach; most: sheet.most("reach"); figure: sheet.tank.reach }
        }
    }
    Label {
        x: 30; y: 444; width: 950; height: 44
        font.pixelSize: 32
        horizontalAlignment: Text.AlignLeft
        color: Theme.muted
        text: I18n.tr(sheet.tank.note)
    }

    Row {
        x: 30; y: 498
        spacing: 14
        Repeater {
            model: Tanks.TANKS
            Rectangle {
                id: choice
                required property var modelData
                readonly property bool chosen: sheet.tank.id === modelData.id
                objectName: "setup.tank." + sheet.player + "." + modelData.id
                width: 227; height: 176
                radius: 12
                color: chosen ? Theme.mist : tankTouch.pressed ? Theme.mist : Theme.white
                border.color: chosen ? Theme.ink : Theme.line
                border.width: chosen ? 8 : 3
                TankPortrait { anchors.horizontalCenter: parent.horizontalCenter; y: 20; zoom: 1.2; elevation: 12; type: choice.modelData.id; tint: sheet.wish.colors[sheet.player]; mirrored: sheet.player === 1 }
                Label { y: 126; width: parent.width; height: 42; horizontalAlignment: Text.AlignHCenter; font.pixelSize: 32; font.variableAxes: ({ wght: choice.chosen ? 750 : 550, wdth: 85 }); text: I18n.tr(choice.modelData.name) }
                MouseArea { id: tankTouch; objectName: "tap"; anchors.fill: parent; onClicked: sheet.tankPicked(choice.modelData.id) }
            }
        }
    }

    component Swatch: Rectangle {
        property bool chosen: false
        property bool open: true
        width: 122; height: 104
        radius: 12
        border.color: chosen ? Theme.ink : open ? Theme.muted : Theme.line
        border.width: chosen ? 8 : 3
    }
    Label { x: 30; y: 692; width: 130; height: 104; font.pixelSize: 32; font.variableAxes: ({ wght: 650, wdth: 90 }); text: I18n.tr("Farbe") }
    Row {
        x: 160; y: 692
        spacing: 17.6
        Repeater {
            model: Ui.COLORS
            Swatch {
                id: paint
                required property var modelData
                objectName: "setup.color." + sheet.player + "." + modelData.id
                chosen: sheet.wish.colors[sheet.player] === modelData.id
                open: sheet.takenColor !== modelData.id
                color: Theme.white
                Rectangle { x: 10; y: 10; width: 102; height: 50; radius: 4; color: paint.modelData.fill; opacity: paint.open ? 1 : 0.35; border.color: Theme.ink; border.width: 2 }
                Label { y: 60; width: parent.width; height: 38; horizontalAlignment: Text.AlignHCenter; font.pixelSize: 28; font.variableAxes: ({ wght: paint.chosen ? 750 : 500, wdth: 80 }); color: paint.open ? Theme.ink : Theme.line; text: I18n.tr(paint.modelData.name) }
                Rectangle {
                    visible: paint.chosen
                    anchors.horizontalCenter: parent.horizontalCenter
                    y: 12; width: 46; height: 46; radius: 23
                    color: Theme.ink
                    Glyph { anchors.centerIn: parent; width: 32; height: 32; name: "check"; tint: Theme.white }
                }
                // The other player's colour is taken.
                Glyph { visible: !paint.open; anchors.horizontalCenter: parent.horizontalCenter; y: 15; width: 40; height: 40; name: "lock" }
                MouseArea { objectName: "tap"; anchors.fill: parent; enabled: paint.open; onClicked: sheet.colorPicked(paint.modelData.id) }
            }
        }
    }
    Label { x: 30; y: 816; width: 130; height: 104; font.pixelSize: 32; font.variableAxes: ({ wght: 650, wdth: 90 }); text: I18n.tr("Wappen") }
    Row {
        x: 160; y: 816
        spacing: 17.6
        Repeater {
            model: Ui.EMBLEMS
            Swatch {
                id: crest
                required property var modelData
                objectName: "setup.emblem." + sheet.player + "." + modelData.id
                chosen: sheet.wish.emblems[sheet.player] === modelData.id
                open: sheet.takenEmblem !== modelData.id
                color: chosen ? Ui.colorOf(sheet.wish.colors[sheet.player]) : crestTouch.pressed ? Theme.mist : Theme.white
                Image {
                    anchors.centerIn: parent
                    width: 80; height: 80
                    opacity: crest.open ? 1 : 0.3
                    source: Qt.resolvedUrl("../art/emblem-" + crest.modelData.id + ".svg")
                    sourceSize: Qt.size(80, 80)
                }
                Glyph { visible: !crest.open; anchors.centerIn: parent; width: 44; height: 44; name: "lock" }
                MouseArea { id: crestTouch; objectName: "tap"; anchors.fill: parent; enabled: crest.open; onClicked: sheet.emblemPicked(crest.modelData.id) }
            }
        }
    }
}
