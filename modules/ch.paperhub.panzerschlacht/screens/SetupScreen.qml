import QtQuick
import PaperHub 1.4
import "../rules/arsenal.mjs" as Arsenal
import "../rules/lands.mjs" as Lands
import "../rules/match.mjs" as Rules
import "../parts"
import "../parts/campaign"
import "../parts/ui.mjs" as Ui

// Setup in two sheets: game mode and tanks, then battlefield and rules.
// "Start game" is at the bottom right on both, so the first sheet is enough for a quick start.
// Not quite at the edge: "Fire" is there in battle. Below the button there are only the power controls, below
// its centre the number, which takes no tap. So a second tap never shoots and arms nothing.
// The page owns nothing: every change goes to Main.qml as a complete wish and comes back from there.
Rectangle {
    id: page
    property var wish               // settings, empty names stay empty
    property string mode            // mode whose preset still applies unchanged, or empty
    property var sketch: null       // { view, terrain } of the first battlefield, only needed on the second sheet
    property var keyboard
    property string notice
    property int step: 1
    signal changed(var wish)
    signal modePicked(string id)
    signal sketchWanted()
    signal rerolled()
    signal begin()
    signal rulesRequested()
    signal backRequested()          // to the start page, a saved duel is kept
    signal turned()                 // the other sheet is open

    readonly property var land: Lands.landById(wish.land)
    readonly property var shownLand: sketch ? Lands.landById(sketch.view.land) : land

    // As individual texts, so that the "Who starts" choice is only rebuilt for new names.
    readonly property string leftName: wish.names[0] || "Person 1"
    readonly property string rightName: wish.names[1] || "Person 2"

    color: Theme.paper
    onStepChanged: {
        if (step === 2 && !sketch) sketchWanted()
        turned()
    }

    function change(part) { changed(Object.assign({}, wish, part)) }
    function changePlayer(key, player, value) {
        const pair = wish[key].slice()
        pair[player] = value
        const part = {}
        part[key] = pair
        change(part)
    }
    function editName(player) {
        keyboard.open({
            title: "Name für Person " + (player + 1),
            value: wish.names[player], maximum: 14, placeholder: "Person " + (player + 1)
        }, text => { if (text !== null) changePlayer("names", player, text) })
    }
    function toggleAmmo(id) {
        if (id === "standard") return
        change({ ammo: Ui.AMMO_ORDER.filter(entry => entry === "standard" || wish.ammo.includes(entry) !== (entry === id)) })
    }

    // --- Header ---

    Key { objectName: "setup.back"; x: Theme.margin; y: 16; width: 300; onDark: false; glyph: "left"; glyphSize: 40; text: "Zurück"; onClicked: page.backRequested() }
    Label { id: brand; x: 388; y: 16; height: Theme.touch; role: "display"; text: I18n.tr("IRON WALL") }
    Label {
        visible: page.notice === ""
        anchors { left: brand.right; leftMargin: 32; baseline: brand.baseline }
        role: "chart"
        font.pixelSize: 46
        color: Theme.petrol
        text: I18n.tr(page.step === 1 ? "Wähle eine Spielart und deinen Panzer" : "Schlachtfeld und Regeln")
    }
    // notice in the header line, instead of the subtitle
    Notice { objectName: "setup.notice"; x: brand.x + brand.width + 32; y: 16; width: 1776 - x; height: Theme.touch; kind: "warnung"; text: page.notice }
    Key { objectName: "rules.open"; x: parent.width - width - Theme.margin; y: 16; width: 300; onDark: false; text: "Spielregeln"; onClicked: page.rulesRequested() }

    // --- Sheet 1: mode and tanks ---

    Item {
        objectName: "setup.page.1"
        visible: page.step === 1
        Repeater {
            model: Ui.MODES
            Rectangle {
                id: card
                required property var modelData
                required property int index
                readonly property bool chosen: page.mode === modelData.id
                readonly property color front: chosen ? Theme.white : Theme.ink
                objectName: "setup.mode." + modelData.id
                x: 60 + index * 343; y: 156
                width: 325; height: 246
                radius: 14
                color: chosen ? Theme.ink : modeTouch.pressed ? Theme.mist : Theme.white
                border.color: Theme.ink
                border.width: 4
                Rectangle {
                    x: 20; y: 18; width: 84; height: 84; radius: 42
                    color: card.chosen ? Theme.gold : Theme.mist
                    border.color: Theme.ink
                    border.width: 4
                    Glyph { visible: card.modelData.glyph !== ""; anchors.centerIn: parent; width: 52; height: 52; name: card.modelData.glyph }
                    Label { visible: card.modelData.sign !== ""; anchors.centerIn: parent; role: "title"; font.pixelSize: 60; text: I18n.tr(card.modelData.sign) }
                }
                Glyph { visible: card.chosen; x: parent.width - width - 20; y: 20; width: 52; height: 52; name: "check"; tint: Theme.gold }
                Label { x: 20; y: 106; width: 290; height: 46; font.pixelSize: 36; font.weight: 750; font.variableAxes: ({ wght: 750, wdth: 80 }); color: card.front; text: I18n.tr(card.modelData.name) }
                Label { x: 20; y: 152; width: 290; height: 72; verticalAlignment: Text.AlignTop; wrapMode: Text.WordWrap; font.pixelSize: 28; lineHeight: 0.92; font.variableAxes: ({ wght: 500, wdth: 82 }); color: card.chosen ? Theme.mist : Theme.muted; text: I18n.tr(card.modelData.note) }
                MouseArea { id: modeTouch; objectName: "tap"; anchors.fill: parent; onClicked: page.modePicked(card.modelData.id) }
            }
        }
        Repeater {
            model: 2
            PlayerSheet {
                required property int index
                x: 60 + index * 1030; y: 420
                player: index
                wish: page.wish
                onNameWanted: page.editName(index)
                onTankPicked: id => page.changePlayer("tanks", index, id)
                onColorPicked: id => page.changePlayer("colors", index, id)
                onEmblemPicked: id => page.changePlayer("emblems", index, id)
            }
        }
    }

    // --- Sheet 2: battlefield and rules ---

    Loader {
        objectName: "setup.page.2"
        active: page.step === 2
        sourceComponent: Item {
            // preview of the first battlefield: the same playing field as in battle, scaled down
            Rectangle {
                x: 60; y: 160; width: 1180; height: 572
                color: Theme.mist
                clip: true
                Loader {
                    x: 4; y: 4
                    width: 1172; height: 564
                    active: page.sketch !== null
                    sourceComponent: Item {
                        id: easel
                        property bool built: false      // as in battle: terrain only after the tiles
                        Component.onCompleted: built = true
                        Field {
                            objectName: "setup.field"
                            width: 2160; height: 1040
                            transformOrigin: Item.TopLeft
                            scale: 1172 / 2160
                            view: page.sketch.view
                            terrain: easel.built ? page.sketch.terrain : null
                            aiming: false
                            locked: true
                        }
                    }
                }
                Rectangle { anchors.fill: parent; color: "transparent"; border.color: Theme.ink; border.width: 4 }
            }
            Label { objectName: "setup.land"; x: 60; y: 748; width: 800; height: 58; role: "heading"; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 34; text: I18n.tr(page.shownLand ? (page.wish.land === "zufall" ? "Zufall, zuerst: " : "") + page.shownLand.name : "Zufall: jede Runde ein anderes Land") }
            Label {
                x: 60; y: 804; width: 800; height: 84
                verticalAlignment: Text.AlignTop
                wrapMode: Text.WordWrap
                font.pixelSize: 32
                lineHeight: 0.95
                color: Theme.muted
                text: I18n.tr(page.shownLand ? page.shownLand.note : "")
            }
            Key { objectName: "setup.reroll"; x: 880; y: 758; width: 360; height: 116; onDark: false; glyph: "dice"; text: "Neu würfeln"; onClicked: page.rerolled() }

            Repeater {
                model: ["zufall"].concat(Lands.LANDS.map(land => land.id))
                Rectangle {
                    id: thumb
                    required property string modelData
                    required property int index
                    readonly property bool chosen: page.wish.land === modelData
                    objectName: "setup.land." + modelData
                    readonly property int slot: index === 0 ? 0 : index + 1     // Random occupies two fields
                    x: 60 + slot % 5 * 239; y: 902 + Math.floor(slot / 5) * 234
                    width: index === 0 ? 463 : 224; height: 220
                    color: chosen ? Theme.ink : Theme.white
                    border.color: Theme.ink
                    border.width: chosen ? 8 : 3
                    Image {
                        x: 8; y: 8; width: parent.width - 16; height: 130
                        source: Qt.resolvedUrl("../art/thumb-" + thumb.modelData + ".svg")
                        sourceSize: Qt.size(width, Math.round(width * 0.625))
                        fillMode: Image.PreserveAspectCrop
                    }
                    Label {
                        y: 144; width: parent.width; height: 64
                        horizontalAlignment: Text.AlignHCenter
                        font.pixelSize: 32
                        font.variableAxes: ({ wght: thumb.chosen ? 750 : 600, wdth: 85 })
                        color: thumb.chosen ? Theme.white : Theme.ink
                        text: I18n.tr(thumb.index === 0 ? "Zufall, jede Runde neu" : Ui.LAND_NAMES[thumb.modelData])
                    }
                    MouseArea { objectName: "tap"; anchors.fill: parent; onClicked: page.change({ land: thumb.modelData }) }
                }
            }

            Column {
                x: 1300; y: 154
                width: 800
                spacing: 16
                Segment {
                    objectName: "setup.rounds"
                    title: "Runden"
                    value: page.wish.rounds
                    options: [{ value: 1, text: "Eine" }, { value: 3, text: "Best of 3" }, { value: 5, text: "Best of 5" }]
                    onPicked: value => page.change({ rounds: value })
                }
                Segment {
                    objectName: "setup.first"
                    title: "Wer beginnt, mit " + Rules.STARTER_HANDICAP + " Lebenspunkten weniger"
                    widths: [308, 308, 164]
                    marks: false
                    value: page.wish.first
                    options: [{ value: 0, text: page.leftName }, { value: 1, text: page.rightName }, { value: -1, text: "Das Los" }]
                    onPicked: value => page.change({ first: value })
                }
                Segment {
                    objectName: "setup.wind"
                    title: "Wind"
                    value: page.wish.wind
                    options: Ui.WINDS.map((name, index) => ({ value: index, text: name }))
                    onPicked: value => page.change({ wind: value })
                }
                Column {
                    spacing: 6
                    Label { height: 40; font.pixelSize: 32; font.variableAxes: ({ wght: 650, wdth: 90 }); color: Theme.muted; text: I18n.tr("Erlaubte Munition") }
                    Grid {
                        columns: 4
                        spacing: 10
                        Repeater {
                            model: Arsenal.AMMO
                            Rectangle {
                                id: round
                                required property var modelData
                                readonly property bool allowed: page.wish.ammo.includes(modelData.id)
                                readonly property bool fixed: modelData.id === "standard"
                                objectName: "setup.ammo." + modelData.id
                                width: 192.5; height: 130
                                radius: 12
                                color: allowed ? Theme.white : "transparent"
                                border.color: allowed ? Theme.ink : Theme.line
                                border.width: allowed ? 5 : 3
                                Image { x: 20; y: 8; width: 76; height: 76; opacity: round.allowed ? 1 : 0.35; source: Qt.resolvedUrl("../art/ammo-" + round.modelData.id + ".svg"); sourceSize: Qt.size(76, 76) }
                                Rectangle {
                                    x: 122; y: 20; width: 50; height: 50; radius: 8
                                    color: round.allowed ? Theme.ink : "transparent"
                                    border.color: round.allowed ? Theme.ink : Theme.line
                                    border.width: 4
                                    Glyph { visible: round.allowed; anchors.centerIn: parent; width: 38; height: 38; name: round.fixed ? "lock" : "check"; tint: Theme.white }
                                }
                                Label { y: 84; width: parent.width; height: 40; horizontalAlignment: Text.AlignHCenter; font.pixelSize: 32; font.variableAxes: ({ wght: 600, wdth: 85 }); color: round.allowed ? Theme.ink : Theme.muted; text: I18n.tr(Ui.shortAmmo(round.modelData.id)) }
                                MouseArea { objectName: "tap"; anchors.fill: parent; enabled: !round.fixed; onClicked: page.toggleAmmo(round.modelData.id) }
                            }
                        }
                    }
                }
                Row {
                    spacing: 30
                    Segment { objectName: "setup.scarce"; width: 385; title: "Vorrat"; value: page.wish.scarce; options: [{ value: false, text: "normal" }, { value: true, text: "knapp" }]; onPicked: value => page.change({ scarce: value }) }
                    Segment { objectName: "setup.skills"; width: 385; title: "Fähigkeiten"; value: page.wish.skills; options: [{ value: true, text: "mit" }, { value: false, text: "ohne" }]; onPicked: value => page.change({ skills: value }) }
                }
                Row {
                    spacing: 30
                    Segment { objectName: "setup.preview"; width: 385; title: "Zielhilfe (Flugbahn)"; value: page.wish.preview; options: [{ value: true, text: "Ein" }, { value: false, text: "Aus" }]; onPicked: value => page.change({ preview: value }) }
                    Segment { objectName: "setup.show"; width: 385; title: "Schuss zeigen"; value: page.wish.show; options: [{ value: "still", text: "still" }, { value: "schritte", text: "Schritte" }]; onPicked: value => page.change({ show: value }) }
                }
            }
        }
    }

    // --- Foot: sheet switch, summary, start game ---

    Rectangle {
        x: 0; y: 1396; width: page.width; height: 224
        color: Theme.ink
        Repeater {      // The button of the open sheet stays and does nothing.
            model: ["Spielart\nund Panzer", "Schlachtfeld\nund Regeln"]
            Rectangle {
                id: sheet
                required property string modelData
                required property int index
                readonly property bool chosen: page.step === index + 1
                objectName: "setup.step." + (index + 1)
                x: 60 + index * 366; y: 17
                width: 350; height: 144
                radius: 14
                color: chosen ? Theme.ink : sheetTouch.pressed ? Theme.gold : Theme.white
                border.color: chosen ? Theme.gold : Theme.white
                border.width: 6
                Rectangle {
                    x: 22; anchors.verticalCenter: parent.verticalCenter
                    width: 64; height: 64; radius: 32
                    color: sheet.chosen ? Theme.gold : Theme.mist
                    Label { anchors.centerIn: parent; font.pixelSize: 38; font.variableAxes: ({ wght: 800, wdth: 85 }); text: I18n.tr(sheet.index + 1) }
                }
                Label { x: 104; width: 236; height: parent.height; font.pixelSize: 36; lineHeight: 0.95; wrapMode: Text.WordWrap; font.variableAxes: ({ wght: 750, wdth: 82 }); color: sheet.chosen ? Theme.white : Theme.ink; text: I18n.tr(sheet.modelData) }
                MouseArea { id: sheetTouch; objectName: "tap"; anchors.fill: parent; enabled: !sheet.chosen; onClicked: page.step = sheet.index + 1 }
            }
        }
        Image {
            x: 808; y: 24; width: 208; height: 130
            source: Qt.resolvedUrl("../art/thumb-" + (page.land ? page.land.id : "zufall") + ".svg")
            sourceSize: Qt.size(208, 130)
        }
        Rectangle {
            x: 808; y: 24; width: 208; height: 130
            color: "transparent"
            border.color: Theme.white
            border.width: 4
        }
        Label { objectName: "setup.summary"; x: 1040; y: 16; width: 340; height: 56; role: "heading"; font.pixelSize: 38; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; color: Theme.white; text: I18n.tr(page.land ? page.land.name : "Zufälliges Land") }
        Label {
            objectName: "setup.rules"
            x: 1040; y: 76; width: 340; height: 140
            verticalAlignment: Text.AlignTop
            wrapMode: Text.WordWrap
            font.pixelSize: 32
            lineHeight: 0.95
            font.variableAxes: ({ wght: 500, wdth: 85 })
            color: Theme.mist
            text: I18n.tr(Ui.roundsWord(page.wish.rounds) + ", Wind " + Ui.WINDS[page.wish.wind] + ", "
                  + (page.wish.scarce ? "knappe Munition, " : "") + (page.wish.skills ? "mit" : "ohne") + " Fähigkeiten")
        }
        // At the bottom right, but left of the "Fire" of the battle page (from x 1848)
        Key {
            objectName: "setup.begin"
            x: 1396; y: parent.height - height - Theme.margin
            width: 432; height: 150
            tone: "gold"
            textSize: 46
            text: "Partie beginnen"
            onClicked: page.begin()
        }
    }
}
