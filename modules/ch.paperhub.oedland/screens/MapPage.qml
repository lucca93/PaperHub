import QtQuick
import PaperHub 1.4
import "../parts"
import "../parts/look.mjs" as Look
import "../parts/kartenbild.mjs" as Plan
import "../rules/tour.mjs" as Tour

// World map. args.region opens the region sheet, args.picked is the chosen location on the map
Frame {
    id: page
    property var args: ({})
    readonly property bool close: typeof args.region === "string"
    readonly property var view: life && !close ? Tour.mapView(life) : null
    property string picked: args.picked || ""
    readonly property var one: {
        if (!view) return null
        const list = view.regions, wanted = list.filter(each => each.id === picked)[0]
        if (wanted) return wanted
        const open = list.filter(each => each.open)
        return open.filter(each => each.main)[0] || open.filter(each => each.special)[0] || open.filter(each => each.risk.off >= -1).pop() || open[0] || list[0]
    }
    title: close ? "Aufbruch" : "Weltkarte"
    tab: "karte"
    wave: close
    backText: close ? "Zurück" : ""
    objectName: "karte"

    function point(id) { picked = id; game.remember({ picked: id }) }
    function show(id, plan) { game.remember({ picked: id }); game.go("karte", plan ? { region: id, plan: plan } : { region: id }) }

    // ---- Map
    Item {
        visible: page.view !== null
        x: -48; y: -30; width: 1620; height: 1500
        Image { anchors.fill: parent; source: page.close ? "" : Look.art("karte.png") }
        Rectangle { y: parent.height - 4; width: parent.width; height: 4; color: Look.C.ink }
        Rectangle {
            x: Plan.BASE_AT[0] - width / 2; y: Plan.BASE_AT[1] + 62; width: home.implicitWidth + 28; height: 44; color: Look.C.steel; border.width: 3; border.color: Look.C.ink
            Txt { id: home; anchors.centerIn: parent; role: "strong"; size: 28; color: Look.C.card; text: I18n.tr("Posten 9"); wrapMode: Text.NoWrap }
        }
        Repeater {
            model: page.view ? page.view.regions : []
            Item {
                id: mark
                required property var modelData
                readonly property bool on: page.one !== null && page.one.id === modelData.id
                readonly property var at: Plan.REGIONS_AT[modelData.id]
                objectName: "karte.ort." + modelData.id
                x: at[0] - width / 2; y: at[1] - 80; z: on ? 2 : 1; width: Math.max(180, tag.implicitWidth + 28); height: 190
                Rectangle { visible: mark.on; x: parent.width / 2 - 90; y: -10; width: 180; height: 180; radius: 90; color: "transparent"; border.width: 18; border.color: Look.C.ink; Rectangle { anchors.fill: parent; anchors.margins: 5; radius: 85; color: "transparent"; border.width: 8; border.color: Look.C.ochre } }
                Rectangle {
                    anchors.horizontalCenter: parent.horizontalCenter; y: 144; width: tag.implicitWidth + 28; height: 44
                    color: mark.on ? Look.C.ochre : mark.modelData.open ? Look.C.card : Look.C.dim; border.width: 3; border.color: mark.modelData.open ? Look.C.ink : Look.C.line
                    Txt { id: tag; anchors.centerIn: parent; role: mark.modelData.open ? "strong" : "small"; size: 28; text: I18n.tr(mark.modelData.name); wrapMode: Text.NoWrap }
                }
                // States, each with its own sign: locked, contract, special expedition, boss defeated
                Row {
                    x: parent.width / 2 + 22; y: -10; spacing: -8
                    Repeater {
                        model: !mark.modelData.open ? ["schloss"] : [].concat(mark.modelData.main ? ["auftrag-haupt"] : [], mark.modelData.missions > (mark.modelData.main ? 1 : 0) ? ["journal"] : [], mark.modelData.special ? ["fahne"] : [], mark.modelData.beaten ? ["haken"] : [])
                        Rectangle { required property string modelData; width: 64; height: 64; radius: 32; color: Look.C.card; border.width: 4; border.color: Look.C.ink; Sign { anchors.centerIn: parent; size: 44; name: parent.modelData } }
                    }
                }
                MouseArea { objectName: "tap"; anchors.horizontalCenter: parent.horizontalCenter; width: Math.min(parent.width, 240); height: parent.height; onClicked: page.point(mark.modelData.id) }
            }
        }
    }

    // ---- Chosen location in brief
    Rectangle {
        visible: page.view !== null
        y: 1486; width: 1524; height: 336; color: Look.C.card; border.width: 4; border.color: Look.C.ink
        Image { x: 4; y: 4; width: 470; height: 328; source: page.one ? Look.art(page.one.art + ".png") : ""; fillMode: Image.PreserveAspectCrop; smooth: true; sourceSize: Qt.size(width, height); opacity: page.one && page.one.open ? 1 : 0.4 }
        Rectangle { x: 474; width: 4; height: parent.height; color: Look.C.ink }
        Column {
            x: 504; y: 20; width: 580; spacing: 6
            Txt { width: parent.width; role: "head"; size: 46; text: I18n.tr(page.one ? page.one.name : ""); wrapMode: Text.NoWrap; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 34 }
            Txt { width: parent.width; size: 31; color: Look.C.soft; text: I18n.tr(page.one ? page.one.sort : ""); wrapMode: Text.NoWrap; elide: Text.ElideRight }
            Txt { visible: page.one !== null && page.one.open; width: parent.width; role: "strong"; size: 32; color: page.one && page.one.risk.off > 1 ? Look.C.bad : Look.C.ink; text: I18n.tr(page.one ? page.one.levels + " · " + page.one.risk.word : ""); wrapMode: Text.NoWrap; elide: Text.ElideRight }
            Txt { visible: page.one !== null && !page.one.open; width: parent.width; size: 31; text: I18n.tr(page.one ? page.one.locked : ""); maximumLineCount: 3; elide: Text.ElideRight }
            Txt { visible: page.one !== null && page.one.open; width: parent.width; size: 30; text: I18n.tr(!page.one ? "" : [page.one.missions ? page.one.missions === 1 ? "Ein Auftrag führt hierher." : page.one.missions + " Aufträge führen hierher." : "", page.one.beatenText !== "" ? page.one.beatenText + "." : page.one.fresh ? "Noch nie betreten." : page.one.boss !== "" ? "Hier herrscht: " + page.one.boss + "." : ""].filter(line => line !== "").join(" ")); maximumLineCount: 3; elide: Text.ElideRight }
        }
        Key { objectName: "karte.ansehen"; x: 1112; y: 20; width: 392; height: page.view && page.view.offer ? 142 : 296; kind: "main"; sign: "karte"; text: "Ansehen"; sub: page.one && page.one.open ? page.one.stageText : "noch gesperrt"; onClicked: page.show(page.one.id) }
        Key {
            objectName: "karte.sonder"; visible: page.view !== null && page.view.offer !== null; x: 1112; y: 174; width: 392; height: 142; sign: "fahne"; size: 32
            text: "Sonderexpedition"; sub: page.view && page.view.offer ? page.view.offer.name + ". " + page.view.offer.leftText : ""
            onClicked: page.show(page.view.offer.region, "sonder")
        }
    }

    // Handed over instead of bound: on departure the sheet does not compute once more with the running expedition
    Loader {
        objectName: "karte.gebiet"; width: page.space.width; height: page.space.height
        Component.onCompleted: if (page.close && page.life) setSource("../parts/RegionCard.qml", Object.assign({ page: page, view: Tour.regionView(page.life, page.args.region), plan: page.args.plan || "" }, page.args.stage ? { stage: page.args.stage } : {}))
    }
}
