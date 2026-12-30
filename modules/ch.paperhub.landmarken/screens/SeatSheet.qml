import QtQuick
import PaperHub 1.5
import PaperHub.Host 1.0
import "../rules/characters.mjs" as Characters
import "../rules/gifts.mjs" as Gifts
import "../parts/pages.mjs" as Pages
import "../parts/setup.mjs" as Setup
import "../parts/look.mjs" as Look
import "../parts"

// A seat at the table: human, computer or free, plus name, character, level and coat of arms.
// With own it is only about the own player for chapters and Maps of the Day.
SheetFrame {
    id: page
    property var seats: [null, null, null, null]
    property int at: 0
    property bool gifts: false          // the gifts apply, which is why they are shown
    property bool own: false
    property string fixed               // why the character is given, empty = free to choose
    property var keyboard
    signal changed(var value)

    readonly property var one: seats[at]
    readonly property bool computer: one !== null && one.kind === "computer"
    readonly property int face: gifts ? computer ? 160 : own ? 340 : 288 : computer ? 250 : 450

    title: own ? "Deine Figur" : "Platz " + (at + 1)

    // Two players are needed at the table, at least one of them human.
    function allowed(kind) {
        const next = seats.slice()
        next[at] = kind === "frei" ? null : Setup.newSeat(seats, at, kind)
        return Setup.isReady({ seats: next })
    }
    function set(name, value) {
        const next = Object.assign({}, one)
        next[name] = value
        changed(next)
    }
    function setKind(kind) {
        if (kind === "frei") { changed(null); closed() }
        else if (one.kind !== kind) {
            const next = Setup.newSeat(seats, at, kind)
            next.coat = one.coat
            next.character = one.character
            changed(next)
        }
        Input.hold(500)
    }
    // A computer wears its character's coat of arms as long as it is free. Humans choose it themselves.
    function setCharacter(character) {
        const next = Object.assign({}, one, { character: character.id })
        if (computer && Setup.freeCoats(seats, at).some(coat => coat.id === character.coat)) next.coat = character.coat
        changed(next)
    }
    function askName() {
        keyboard.open({ title: "Name für Person " + (at + 1), value: one.name, maximum: Setup.NAME_LENGTH, placeholder: Setup.seatName({ kind: "mensch", name: "" }, at) },
                      text => { if (text !== null) set("name", text) })
    }

    Column {
        width: 1500
        spacing: 14

        Row {
            visible: !page.own
            spacing: 15
            Repeater {
                model: [{ id: "mensch", text: "Mensch" }, { id: "computer", text: "Computer" }, { id: "frei", text: "Platz räumen" }]
                Plate {
                    id: kind
                    required property var modelData
                    readonly property bool open: page.one !== null && page.allowed(modelData.id)
                    objectName: "kind." + modelData.id
                    width: 490; height: 116
                    picked: page.one !== null && page.one.kind === modelData.id
                    shut: !open
                    down: choose.pressed
                    Label { anchors.centerIn: parent; role: "heading"; color: kind.open ? Theme.ink : Theme.muted; text: I18n.tr(kind.modelData.text) }
                    MouseArea { id: choose; objectName: "tap"; anchors.fill: parent; enabled: kind.open; onClicked: page.setKind(kind.modelData.id) }
                }
            }
        }
        Plate {
            objectName: "rename"
            visible: page.one !== null && !page.computer
            width: 1500; height: 116
            down: edit.pressed
            Label { x: 34; width: 200; height: parent.height; color: Theme.muted; text: I18n.tr("Name") }
            NameTag { x: 240; y: 22; width: 820; height: 72; size: 60; text: I18n.tr(page.one ? Setup.seatName(page.one, page.at) : "") }
            Label { anchors { right: parent.right; rightMargin: 34 } height: parent.height; font.variableAxes: ({ wght: 700, wdth: 95 }); text: I18n.tr("Ändern") }
            MouseArea { id: edit; objectName: "tap"; anchors.fill: parent; onClicked: page.askName() }
        }

        Item {
            width: 1500; height: 54
            Script { height: 54; size: 46; text: I18n.tr("Figur") }
            Label { anchors.right: parent.right; height: 54; font.pixelSize: 32; visible: !page.computer && !page.gifts; text: I18n.tr("Ohne Gaben ist sie nur dein Bildnis.") }
        }
        Plate {
            visible: page.fixed !== ""
            width: 1500; height: 760
            Face { x: 40; y: 60; size: 640; player: page.one }
            Script { x: 730; y: 120; width: 730; height: 80; size: 60; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 46; text: I18n.tr(page.one ? Characters.characterById(page.one.character).name : "") }
            Label {
                readonly property var gift: page.one ? Gifts.giftById(page.one.character) : null
                x: 730; y: 220; width: 730; height: 320; wrapMode: Text.WordWrap; verticalAlignment: Text.AlignTop
                font.pixelSize: 46; fontSizeMode: Text.Fit; minimumPixelSize: 28; lineHeight: 1.1
                text: gift ? I18n.format("«%1»: %2", [I18n.tr(gift.name), Pages.tied(I18n.tr(gift.text))]) : ""
            }
            Label { objectName: "fixed"; x: 730; y: 560; width: 730; height: 110; wrapMode: Text.WordWrap; font.variableAxes: ({ wght: 650, wdth: 95 }); text: I18n.tr(page.fixed) }
        }
        Grid {
            visible: page.fixed === ""
            columns: 3
            spacing: 14
            Repeater {
                model: Characters.CHARACTERS
                Plate {
                    id: figure
                    required property var modelData
                    readonly property bool open: Setup.freeCharacters(page.seats, page.at).some(one => one.id === modelData.id)
                    readonly property var gift: Gifts.giftById(modelData.id)
                    objectName: "character." + modelData.id
                    width: 490; height: page.face + 78 + (page.computer ? 80 : 0) + (page.gifts ? 172 : 0)
                    picked: page.one !== null && page.one.character === modelData.id
                    shut: !open
                    down: cast.pressed
                    Face { x: (490 - size) / 2; y: 12; size: page.face; opacity: figure.open ? 1 : 0.4; player: ({ character: figure.modelData.id }) }
                    Label { x: 16; y: page.face + 14; width: parent.width - 32; height: 50; horizontalAlignment: Text.AlignHCenter; role: "heading"; font.pixelSize: 38; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; text: I18n.tr(figure.modelData.name) }
                    Label {     // how the computer plays with it, or why it is not free
                        visible: page.computer
                        x: 24; y: page.face + 64; width: parent.width - 48; height: 80
                        horizontalAlignment: Text.AlignHCenter
                        wrapMode: Text.WordWrap
                        font.pixelSize: 32
                        fontSizeMode: Text.Fit
                        minimumPixelSize: 28
                        text: I18n.tr(figure.modelData.text)
                    }
                    Rectangle { visible: page.gifts; x: 40; y: parent.height - 178; width: parent.width - 80; height: 2; color: Look.HAIR }
                    Label {
                        visible: page.gifts
                        x: 20; y: parent.height - 172; width: parent.width - 40; height: 160
                        horizontalAlignment: Text.AlignHCenter
                        wrapMode: Text.WordWrap
                        font.pixelSize: 28
                        lineHeight: 0.98
                        text: I18n.format("«%1»: %2", [I18n.tr(figure.gift.name), Pages.tied(I18n.tr(figure.gift.text))])
                    }
                    Rectangle {
                        visible: !figure.open
                        x: 60; y: page.face - 50; width: parent.width - 120; height: 56
                        radius: 6
                        color: Look.PLATE
                        border.color: Look.FRAME; border.width: 3
                        Label { anchors.centerIn: parent; font.pixelSize: 32; font.variableAxes: ({ wght: 650, wdth: 95 }); text: I18n.tr("Sitzt schon am Tisch") }
                    }
                    MouseArea { id: cast; objectName: "tap"; anchors.fill: parent; enabled: figure.open; onClicked: page.setCharacter(figure.modelData) }
                }
            }
        }

        Script { visible: page.computer; height: 54; size: 46; text: I18n.tr("Stufe") }
        Row {
            visible: page.computer
            spacing: 12
            Repeater {
                model: Characters.LEVELS
                Plate {
                    id: level
                    required property var modelData
                    objectName: "level." + modelData.id
                    width: (1500 - 12 * (Characters.LEVELS.length - 1)) / Characters.LEVELS.length; height: 146
                    picked: page.one !== null && page.one.level === modelData.id
                    down: grade.pressed
                    Label { y: 6; width: parent.width; height: 48; horizontalAlignment: Text.AlignHCenter; role: "heading"; font.pixelSize: 38; text: I18n.tr(level.modelData.name) }
                    Label { x: 14; y: 54; width: parent.width - 28; height: 80; horizontalAlignment: Text.AlignHCenter; wrapMode: Text.WordWrap; font.pixelSize: 28; lineHeight: 0.96; text: I18n.tr(level.modelData.text) }
                    MouseArea { id: grade; objectName: "tap"; anchors.fill: parent; onClicked: page.set("level", level.modelData.id) }
                }
            }
        }

        Script { height: 54; size: 46; text: I18n.tr("Wappen") }
        Grid {      // if the character is fixed, there is room for large coats of arms
            id: coats
            readonly property bool large: page.fixed !== ""
            columns: large ? 3 : 6
            spacing: large ? 15 : 12
            Repeater {
                model: Characters.COATS
                Plate {
                    id: shield
                    required property var modelData
                    readonly property bool open: page.own || Setup.freeCoats(page.seats, page.at).some(coat => coat.id === modelData.id)      // the opponents make way for the own player
                    objectName: "coat." + modelData.id
                    width: coats.large ? 490 : 240; height: coats.large ? 330 : 218
                    picked: page.one !== null && page.one.coat === modelData.id
                    shut: !open
                    down: arms.pressed
                    Coat { x: (parent.width - size) / 2; y: 14; size: coats.large ? 240 : 146; opacity: shield.open ? 1 : 0.4; coat: shield.modelData.id }
                    Label { y: parent.height - 56; width: parent.width; height: 46; horizontalAlignment: Text.AlignHCenter; role: "heading"; font.pixelSize: coats.large ? 38 : 32; text: I18n.tr(shield.open ? shield.modelData.name : "Vergeben") }
                    MouseArea { id: arms; objectName: "tap"; anchors.fill: parent; enabled: shield.open; onClicked: page.set("coat", shield.modelData.id) }
                }
            }
        }
    }
    // Lower than "Start game" (New game and chapter) and the calendar: a second tap hits nothing on the page below.
    MapButton { objectName: "seat.done"; y: 1776; width: 1500; height: 120; kind: "haupt"; sign: "haken"; text: "Fertig"; textSize: 46; onClicked: page.closed() }
}
