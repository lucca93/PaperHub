import QtQuick
import PaperHub 1.4
import ".."
import "style.mjs" as Style

// Right side of the trader: on top the chosen ware with comparison, below the cash register with quantity, buy and sell.
// All buttons keep their place. What is not possible right now is disabled instead of gone.
Item {
    id: detail
    property var ware: null             // Card from shoplist.mjs
    property var info: null             // detailsOf()
    property var sale: null             // saleOf()
    property string emptyTitle          // is shown as long as nothing is chosen
    property string emptyText
    property int money: 0
    property int price: 0               // payOf()
    property int count: 1               // Quantity for ammunition
    property int most: 1
    property var steps: []              // repairSteps(), only for repairs
    property real target: 1
    property real health: 1             // Condition of the tank, only for repairs
    property bool locked: false         // view only
    signal bought()
    signal sold()
    signal forwarded()
    signal counted(int count)
    signal aimed(real target)
    signal placeTapped()

    readonly property string kind: ware === null ? "" : ware.kind
    readonly property bool tank: ware !== null && ware.art === "tank"
    readonly property bool repair: kind === "repair"
    readonly property bool barred: ware !== null && ware.lock !== ""
    readonly property bool enough: price <= money
    readonly property bool counting: kind === "shell" && ware.offer < 0
    readonly property int after: kind === "own" ? money + sale.sum : money - price
    implicitWidth: 640
    implicitHeight: 1284

    Plate {
        id: plate
        objectName: "detail.plate"
        width: parent.width; height: till.visible ? till.y - 12 : parent.height
        rivets: false
        pad: 24
        title: detail.ware === null ? detail.emptyTitle : detail.ware.name
        note: detail.ware !== null && detail.ware.count > 1 ? detail.ware.count + " Stück" : ""

        Label {
            visible: detail.ware === null
            width: parent.width
            wrapMode: Text.WordWrap
            text: I18n.tr(detail.emptyText)
        }
        Item {
            visible: detail.ware !== null
            anchors.fill: parent
            Rectangle {
                id: frame
                width: detail.repair ? parent.width : detail.tank ? 300 : 210; height: detail.repair ? 300 : detail.tank ? 190 : 160
                color: Style.C.white
                border.color: Style.C.ink
                border.width: 3
                WarePicture { clip: true; anchors.fill: parent; anchors.margins: detail.tank ? 4 : 12; code: detail.ware === null ? "" : detail.ware.art + ":" + detail.ware.face }
            }
            Column {
                id: words
                x: detail.repair ? 0 : frame.width + 18; y: detail.repair ? frame.height + 12 : -4
                width: parent.width - x
                Label {
                    objectName: "detail.note"
                    width: parent.width; height: 44
                    font.pixelSize: 32
                    font.variableAxes: ({ wght: 750, wdth: 76 })
                    fontSizeMode: Text.HorizontalFit
                    minimumPixelSize: 28
                    text: I18n.tr(detail.info === null ? "" : detail.info.note)
                }
                Label {
                    width: parent.width
                    wrapMode: Text.WordWrap
                    font.pixelSize: 28
                    lineHeight: 0.92
                    font.variableAxes: ({ wght: 500, wdth: 80 })
                    text: I18n.tr(detail.info === null ? "" : detail.info.text)
                }
            }
            Column {
                id: body
                objectName: "detail.body"
                y: Math.max(frame.height, words.y + words.height) + (detail.tank ? 6 : 10)
                width: parent.width
                spacing: detail.tank ? 5 : 8
                component Line: Label {
                    visible: text !== ""
                    width: parent.width
                    wrapMode: Text.WordWrap
                    font.pixelSize: 28
                    lineHeight: 0.92
                    font.variableAxes: ({ wght: 600, wdth: 78 })
                }
                component Trait: Item {
                    id: trait
                    property string sign
                    property string text
                    visible: text !== ""
                    width: parent.width; height: traitText.implicitHeight
                    Rectangle {
                        y: 4; width: 30; height: 30; color: parent.sign === "plus" ? Style.C.green : Style.C.red
                        Sign { anchors.centerIn: parent; width: 22; height: 22; name: parent.parent.sign; tint: Style.C.white }
                    }
                    Label { id: traitText; x: 42; width: parent.width - x; wrapMode: Text.WordWrap; font.pixelSize: 28; lineHeight: 0.92; font.variableAxes: ({ wght: 550, wdth: 78 }); text: I18n.tr(trait.text) }
                }
                Trait { sign: "plus"; text: detail.info === null ? "" : detail.info.pro }
                Trait { sign: "minus"; text: detail.info === null ? "" : detail.info.contra }
                Line { text: detail.info === null ? "" : detail.info.facts }
                Line { font.variableAxes: ({ wght: 500, wdth: 78 }); text: detail.info === null ? "" : detail.info.extra }
                Item {
                    visible: heading.text !== ""
                    width: parent.width; height: placeKey.visible ? 100 : heading.implicitHeight + 8
                    Label {
                        id: heading
                        objectName: "detail.heading"
                        width: placeKey.visible ? placeKey.x - 16 : parent.width; height: parent.height
                        verticalAlignment: Text.AlignBottom
                        wrapMode: Text.WordWrap
                        font.pixelSize: placeKey.visible || detail.tank ? 30 : 32      // even the longest name stays on one line
                        lineHeight: 0.9
                        font.variableAxes: ({ wght: 780, wdth: 76 })
                        text: I18n.tr(detail.info === null ? "" : detail.info.heading)
                    }
                    Key {
                        id: placeKey
                        objectName: "detail.place"
                        visible: detail.info !== null && detail.info.places > 1
                        x: parent.width - width; width: 216; height: 96
                        onDark: false
                        textSize: 32
                        text: "Anderer Platz"
                        onClicked: detail.placeTapped()
                    }
                }
                CompareList { objectName: "detail.rows"; visible: rows.length > 0; width: parent.width; rows: detail.info === null ? [] : detail.info.rows }
                Column {
                    visible: detail.repair && !detail.barred
                    width: parent.width
                    spacing: 16
                    StatRow { width: parent.width; labelWidth: 150; valueWidth: 120; label: "Zustand"; value: Math.floor(detail.health * 100) + " %"; share: detail.health }
                    Segment { objectName: "detail.step"; width: parent.width; gap: 12; title: "So weit reparieren"; options: detail.steps; value: detail.target; onPicked: value => detail.aimed(value) }
                    Line { font.variableAxes: ({ wght: 500, wdth: 80 }); text: "Nach jedem Gefecht flickt die Kompanie gratis bis 40 Prozent. Beschädigte Panzer beginnen mit weniger Lebenspunkten." }
                }
                Rectangle {
                    visible: warning.text !== ""
                    width: parent.width; height: warning.implicitHeight + 16
                    radius: 6
                    color: Style.C.yellow
                    border.color: Style.C.ink
                    border.width: 3
                    Sign { x: 12; anchors.verticalCenter: parent.verticalCenter; width: 38; height: 38; name: "warn" }
                    Label { id: warning; objectName: "detail.warn"; x: 62; width: parent.width - x - 10; height: parent.height; wrapMode: Text.WordWrap; font.pixelSize: 28; lineHeight: 0.92; font.variableAxes: ({ wght: 650, wdth: 78 }); text: I18n.tr(detail.info === null ? "" : detail.info.warn) }
                }
            }
            Rectangle {
                id: forward
                objectName: "detail.forward"
                readonly property var goal: detail.info === null ? null : detail.info.forward
                visible: goal !== null
                y: parent.height - height; width: parent.width; height: 96
                radius: 12
                color: go.pressed ? Style.C.ink : Style.C.white
                border.color: Style.C.ink
                border.width: 4
                Row {
                    anchors.centerIn: parent
                    spacing: 16
                    Sign { anchors.verticalCenter: parent.verticalCenter; width: 46; height: 46; name: forward.goal === null ? "" : forward.goal.sign; tint: go.pressed ? Style.C.white : Style.C.ink }
                    Label { height: 60; font.pixelSize: 36; font.variableAxes: ({ wght: 750, wdth: 82 }); color: go.pressed ? Style.C.white : Style.C.ink; text: I18n.tr(forward.goal === null ? "" : forward.goal.text) }
                }
                MouseArea { id: go; objectName: "tap"; anchors.fill: parent; onClicked: detail.forwarded() }
            }
        }
    }

    // --- Cash register ---
    Rectangle {
        id: till
        objectName: "detail.till"
        visible: detail.ware !== null
        y: parent.height - height
        width: parent.width; height: detail.counting && !detail.barred ? 380 : 268
        radius: 12
        color: Style.C.steelDark
        border.color: Style.C.ink
        border.width: 4

        component Small: Label { height: 36; font.pixelSize: 28; font.variableAxes: ({ wght: 550, wdth: 78 }); color: Style.C.sand }
        Item {
            visible: detail.ware !== null && !detail.barred
            x: 24; y: 16; width: parent.width - 48; height: 96
            Small {
                width: 410
                fontSizeMode: Text.HorizontalFit
                minimumPixelSize: 28
                text: detail.kind === "own" ? "Verkauf bringt" : detail.repair ? "Kosten" : detail.ware === null || detail.ware.reason === "" ? "Preis"
                    : detail.ware.offer >= 0 ? detail.ware.reason : "Rabatt: " + detail.ware.reason
            }
            Money {
                objectName: "detail.price"
                y: 38; onDark: true; size: 46
                amount: detail.kind === "own" ? detail.sale.sum : detail.price
                full: detail.ware === null || detail.repair || detail.kind === "own" ? 0 : detail.ware.full * (detail.ware.offer < 0 ? detail.count : 1)
                showFull: longest < 330
            }
            Small { x: parent.width - width; text: detail.after < 0 ? "Es fehlen" : "Kasse danach" }
            Money { objectName: "detail.after"; x: parent.width - width; y: 42; onDark: true; size: 38; enough: detail.after >= 0; amount: Math.abs(detail.after) }
        }
        Item {
            visible: detail.barred
            x: 24; y: 12; width: parent.width - 48; height: 104
            Sign { y: 22; width: 56; height: 56; name: "lock"; tint: Style.C.yellow }
            Label {
                objectName: "detail.lock"
                x: 76; width: parent.width - x; height: parent.height
                wrapMode: Text.WordWrap
                font.pixelSize: 28
                lineHeight: 0.9
                font.variableAxes: ({ wght: 650, wdth: 78 })
                color: Style.C.sandLight
                text: I18n.tr(!detail.barred ? "" : detail.ware.lock + (detail.info !== null && detail.info.hint !== "" ? " " + detail.info.hint : ""))
            }
        }
        Row {
            visible: detail.counting && !detail.barred
            x: 24; y: 124
            spacing: 12
            component Step: Key {
                faint: Style.C.steelLight
                property int by: 0
                readonly property int next: Math.max(1, Math.min(detail.most, detail.count + by))
                width: 108; height: 104
                enabled: next !== detail.count && !detail.locked
                onClicked: detail.counted(next)
            }
            Step { objectName: "detail.less5"; by: -5; text: "\u22125" }
            Step { objectName: "detail.less"; by: -1; glyph: "minus"; glyphSize: 48 }
            Label {
                objectName: "detail.count"
                width: 112; height: 104
                horizontalAlignment: Text.AlignHCenter
                font.pixelSize: 60
                font.variableAxes: ({ wght: 780, wdth: 72 })
                color: Style.C.white
                text: I18n.tr(detail.count)
            }
            Step { objectName: "detail.more"; by: 1; glyph: "plus"; glyphSize: 48 }
            Step { objectName: "detail.more5"; by: 5; text: "+5" }
        }
        Key {
            faint: Style.C.steelLight
            objectName: "detail.sell"
            visible: detail.ware !== null && !detail.repair
            x: 24; y: parent.height - height - 22; width: 272
            enabled: !detail.locked && detail.sale !== null && detail.sale.count > 0
            text: detail.counting && enabled ? detail.sale.count + " verkaufen" : "Verkaufen"
            textSize: 32
            onClicked: detail.sold()
        }
        Key {
            faint: Style.C.steelLight
            objectName: "detail.buy"
            visible: detail.ware !== null && detail.kind !== "own"
            x: 312; y: parent.height - height - 22; width: 304
            tone: "gold"
            enabled: !detail.locked && !detail.barred && detail.enough && detail.price > 0
            text: detail.repair ? "Reparieren" : detail.counting && detail.count > 1 ? detail.count + " kaufen" : "Kaufen"
            onClicked: detail.bought()
        }
    }
}
