import QtQuick
import PaperHub 1.4
import "../rules/basis.mjs" as Base
import "../rules/held.mjs" as Held
import "../rules/kern.mjs" as Kern
import "../rules/data/ausruestung.mjs" as Gear
import "look.mjs" as Look

// resting: health and radiation before and after, price in cans of stew
Item {
    id: box
    property var game: null
    readonly property var life: game ? game.life : null
    readonly property var stats: life ? Held.heroStats(life) : null
    readonly property var rest: life ? Base.restView(life, stats) : null
    Panel {
        width: parent.width; height: 560; title: "Ausruhen"; note: box.rest ? box.rest.have + " Eintopf im Vorrat" : ""
        Portrait { width: 336; height: 416; face: box.life ? box.life.hero.face : "" }
        Column {
            x: 376; width: parent.width - x; spacing: 18
            Txt { width: parent.width; role: "quote"; text: I18n.tr(box.rest && box.rest.can ? "Die Pritsche ist hart, das Dach ist dicht. Mehr verlangt hier niemand." : box.rest ? box.rest.reason : "") }
            Row { spacing: 16; Sign { size: 56; name: "leben" } Txt { height: 56; verticalAlignment: Text.AlignVCenter; role: "strong"; text: I18n.tr(box.stats && box.rest ? "Leben " + Kern.thousands(box.life.hero.hp) + " von " + Kern.thousands(box.stats.hpMax) + (box.rest.hp ? ", danach " + Kern.thousands(box.life.hero.hp + box.rest.hp) : "") : ""); wrapMode: Text.NoWrap } }
            Meter { width: parent.width; value: box.life ? box.life.hero.hp : 0; maximum: box.stats ? box.stats.hpMax : 1; tone: Look.C.good }
            Row { spacing: 16; Sign { size: 56; name: "strahlung" } Txt { height: 56; verticalAlignment: Text.AlignVCenter; role: "strong"; text: I18n.tr(box.rest ? "Strahlung " + Kern.comma(box.life.hero.rad) + (box.rest.rad ? ", danach " + Kern.comma(box.life.hero.rad - box.rest.rad) : "") : ""); wrapMode: Text.NoWrap } }
            Meter { width: parent.width; value: box.life ? box.life.hero.rad : 0; maximum: 100; tone: Look.C.rad }
        }
    }
    Panel {
        y: 732; width: parent.width; height: 400; title: "Im Medizinschrank"; note: "Nachschub: «Arznei» oder Ilke"
        Grid {
            columns: 2; columnSpacing: 20; rowSpacing: 16
            Repeater {
                model: ["binde", "tasche", "salbe", "jod"]
                Item {
                    id: cure
                    required property string modelData
                    readonly property int have: box.life ? box.life.goods.uses[modelData] || 0 : 0
                    width: 720; height: 140
                    Rectangle { width: 130; height: 130; color: Look.C.page; border.width: 3; border.color: cure.have ? Look.C.ink : Look.C.line; Image { x: 8; y: 8; width: parent.width - 16; height: parent.height - 16; opacity: cure.have ? 1 : 0.4; source: Look.art("dinge/" + cure.modelData + ".png"); fillMode: Image.PreserveAspectFit; smooth: true; sourceSize: Qt.size(width, height) } }
                    Txt { x: 150; y: 8; width: 550; height: 46; role: "strong"; size: 34; color: cure.have ? Look.C.ink : Look.C.soft; text: I18n.tr(cure.have + " × " + Gear.use(cure.modelData).name); wrapMode: Text.NoWrap }
                    Txt { x: 150; y: 56; width: 550; size: 30; color: Look.C.soft; text: I18n.tr(Gear.use(cure.modelData).text); maximumLineCount: 2; elide: Text.ElideRight }
                }
            }
        }
    }
    Key {
        objectName: "raum.ruhen"; x: 772; y: 584; width: 752; height: 124; kind: "main"; text: "Ausruhen"; sub: box.rest ? "Kostet " + Kern.plural(box.rest.cost, "Eintopfdose", "Eintopfdosen") : ""
        enabled: box.rest !== null && box.rest.can; reason: box.rest ? box.rest.reason : ""; onClicked: box.game.act(box.rest.action)
    }
}
