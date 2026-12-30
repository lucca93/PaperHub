import QtQuick
import PaperHub 1.4
import "look.mjs" as Look

// Combat field: 9 × 9 squares of 168 pixels in a slight top view. Draws only what the combat page dictates.
Item {
    id: field
    property var view                       // battleView
    property var dots: []                   // reachable squares [{ x, y, cover, danger, seen }] or throw targets [{ x, y }]
    property var odds: ({})                 // hit chance per opponent: { [uid]: text }
    property var area: []                   // squares that the selection hits
    property var spot: null                 // selected square { x, y }
    property int spare: 99                  // up to this much AP of movement, enough remains for an attack afterwards
    property var path: []                   // path there
    property var effects: ({ cells: [], trail: [], actor: 0 })
    readonly property int unit: 168
    signal touched(int cx, int cy)
    width: 9 * unit
    height: 9 * unit

    Image { anchors.fill: parent; source: Look.art("kampf/boden-" + field.view.ground + ".png") }
    Rectangle { anchors.fill: parent; color: "transparent"; border.width: 4; border.color: Look.C.ink }

    Repeater { model: field.view.zones; Image { required property var modelData; x: modelData.x * field.unit; y: modelData.y * field.unit; width: field.unit; height: field.unit; source: Look.art("kampf/zone-" + modelData.kind + ".png") } }
    // something is about to strike here
    Repeater { model: field.view.marks; Image { required property var modelData; x: modelData.x * field.unit; y: modelData.y * field.unit; width: field.unit; height: field.unit; source: Look.art("kampf/zone-gefahr.png") } }

    // Reachable: dot = open (filled: enough remains for an attack afterwards), small shield = half, large = full cover, warning sign = dangerous
    Repeater {
        model: field.dots
        Item {
            required property var modelData
            x: modelData.x * field.unit; y: modelData.y * field.unit; width: field.unit; height: field.unit
            Rectangle { visible: !modelData.danger && !modelData.cover; anchors.centerIn: parent; width: 26; height: 26; radius: 13; color: modelData.ap > field.spare ? Look.C.card : Look.C.ink; border.width: 5; border.color: Look.C.ink }
            Sign { visible: !modelData.danger && !!modelData.cover; anchors.centerIn: parent; name: "schild"; size: modelData.cover === 2 ? 64 : 40 }
            Sign { visible: !!modelData.danger; anchors.centerIn: parent; name: "warnung"; size: 48 }
        }
    }
    Repeater { model: field.path; Rectangle { required property var modelData; x: (modelData.x + 0.5) * field.unit - 22; y: (modelData.y + 0.5) * field.unit - 22; width: 44; height: 44; radius: 22; color: Look.C.ochre; border.width: 5; border.color: Look.C.ink } }
    // trace of the last turn
    Repeater { model: field.effects.trail; Rectangle { required property var modelData; x: (modelData.x + 0.5) * field.unit - 17; y: (modelData.y + 0.5) * field.unit - 17; width: 34; height: 34; radius: 17; color: "transparent"; border.width: 6; border.color: Look.C.rust } }

    Repeater {
        model: field.view.objects
        Image { required property var modelData; x: modelData.x * field.unit; y: (modelData.y + 1) * field.unit - 210; z: modelData.y * 10 + 1; width: field.unit; height: 210; source: Look.art("kampf/" + modelData.art + ".png") }
    }

    component Body: Item {
        id: body
        property var who
        property string picture
        property bool hero: false
        readonly property bool foe: !hero && who.side === 1
        x: who.x * field.unit; y: who.y * field.unit; z: who.y * 10 + 5; width: field.unit; height: field.unit
        // footprint: opponents rust red dashed, own side blue-grey and solid
        Rectangle { x: 14; y: 118; width: 140; height: 44; radius: 22; color: body.foe ? "transparent" : Look.C.card; opacity: 0.9; border.width: body.foe ? 4 : 7; border.color: body.foe ? Look.C.rust : Look.C.steel }
        Image { anchors.fill: parent; source: body.picture; opacity: body.who.hidden === true ? 0.45 : 1; fillMode: Image.PreserveAspectFit }
        Rectangle { visible: field.effects.actor === body.who.uid; anchors.fill: parent; anchors.margins: 3; color: "transparent"; border.width: 7; border.color: Look.C.rust }
    }
    // Health, hit chance, intent and conditions. A crate in the square in front must not cover them
    component Tags: Item {
        id: body
        property var who
        property string odd
        property bool hero: false
        readonly property bool foe: !hero && who.side === 1
        x: who.x * field.unit; y: who.y * field.unit; z: 110; width: field.unit; height: field.unit
        Rectangle {
            x: 14; y: 146; width: 140; height: 18; color: Look.C.card; border.width: 3; border.color: Look.C.ink
            Rectangle { x: 3; y: 3; height: 12; width: Math.max(body.who.hp > 0 ? 4 : 0, Math.round(134 * body.who.hp / body.who.hpMax)); color: body.foe ? Look.C.rust : Look.C.good }
        }
        Rectangle {
            visible: body.odd !== ""
            x: 2; y: 2; width: oddText.implicitWidth + 14; height: 38; color: Look.C.card; border.width: 3; border.color: Look.C.ink
            Txt { id: oddText; anchors.centerIn: parent; role: "strong"; size: 28; text: I18n.tr(body.odd); wrapMode: Text.NoWrap }
        }
        Rectangle {
            visible: !!body.who.intent && body.foe
            anchors { right: parent.right; top: parent.top; margins: 2 } width: 58; height: 58; radius: body.who.intent && body.who.intent.fixed ? 6 : 29; color: body.who.intent && body.who.intent.fixed && !body.who.intent.broken ? "#F3D0C2" : Look.C.card; border.width: 3; border.color: Look.C.ink
            Sign { anchors.centerIn: parent; size: 48; name: body.who.intent && body.who.intent.loot ? "auftrag-schutz" : body.who.intent && body.who.intent.sign ? body.who.intent.sign : ""; opacity: body.who.intent && body.who.intent.broken ? 0.35 : 1 }
        }
        Column {
            x: 2; y: 44; spacing: 2
            Repeater { model: Math.min(2, body.who.states.length); Sign { required property int index; size: 44; name: body.who.states[index] ? body.who.states[index].sign : "" } }
        }
        Row {
            anchors { right: parent.right; rightMargin: 4; bottom: parent.bottom; bottomMargin: 24 }
            Sign { visible: body.who.duck === true; size: 40; name: "tat-deckung" }
            Sign { visible: body.who.elite === true; size: 40; name: "ort-elite" }
            Sign { visible: body.who.boss === true && !body.hero; size: 40; name: "ort-boss" }
        }
    }
    Body { who: field.view.hero; hero: true; picture: Look.art("gegner/k/held.png") }
    // Via the slot instead of via the list: a turn creates no figure anew, only what changes is redrawn. was holds the last figure while one disappears
    Repeater { model: field.view.units.length; Body { required property int index; readonly property var was: ({ one: null }); objectName: "kampf.einheit." + who.uid; who: { const now = field.view.units[index]; if (now) was.one = now; return was.one } picture: Look.art("gegner/k/" + who.kind + ".png") } }
    Tags { who: field.view.hero; hero: true }
    Repeater { model: field.view.units.length; Tags { required property int index; readonly property var was: ({ one: null }); who: { const now = field.view.units[index]; if (now) was.one = now; return was.one } odd: field.odds[who.uid] || "" } }

    // what is protected in this fight: a plate and how much of it is still intact
    Item {
        id: ward
        readonly property var one: field.view.goal.ward || null
        objectName: "kampf.schutz"
        visible: one !== null
        x: one ? one.x * field.unit : 0; y: one ? one.y * field.unit : 0; z: 111; width: field.unit; height: field.unit
        Rectangle { anchors.fill: parent; anchors.margins: 3; color: "transparent"; border.width: 7; border.color: Look.C.steel }
        Rectangle { x: 2; y: 2; width: 58; height: 58; color: Look.C.card; border.width: 3; border.color: Look.C.ink; Sign { anchors.centerIn: parent; size: 48; name: "schild" } }
        Rectangle { anchors { right: parent.right; rightMargin: 8 } y: 8; width: count2.implicitWidth + 14; height: 44; color: Look.C.card; border.width: 3; border.color: Look.C.ink; Txt { id: count2; anchors.centerIn: parent; role: "strong"; size: 30; text: I18n.tr(ward.one ? ward.one.left + "/" + ward.one.of : ""); wrapMode: Text.NoWrap } }
        Rectangle { x: 14; y: 146; width: 140; height: 18; color: Look.C.card; border.width: 3; border.color: Look.C.ink; Rectangle { x: 3; y: 3; height: 12; width: ward.one ? Math.round(134 * ward.one.left / ward.one.of) : 0; color: Look.C.steel } }
    }

    // what has just hit
    Repeater {
        model: field.effects.cells
        Item {
            id: hit
            required property var modelData
            x: modelData.x * field.unit; y: modelData.y * field.unit; z: 120; width: field.unit; height: field.unit
            Image { visible: hit.modelData.burst; anchors.fill: parent; source: Look.art("kampf/zone-treffer.png") }
            Rectangle {
                visible: hit.modelData.text !== ""
                anchors.horizontalCenter: parent.horizontalCenter; y: 62; width: count.implicitWidth + 24; height: 52; color: Look.C.card; border.width: 4; border.color: hit.modelData.good ? Look.C.good : Look.C.bad
                Txt { id: count; anchors.centerIn: parent; role: "strong"; size: 38; color: hit.modelData.good ? Look.C.good : Look.C.bad; text: I18n.tr(hit.modelData.text); wrapMode: Text.NoWrap }
            }
        }
    }
    Repeater { model: field.area; Rectangle { required property var modelData; x: modelData.x * field.unit + 5; y: modelData.y * field.unit + 5; z: 130; width: field.unit - 10; height: field.unit - 10; color: "transparent"; border.width: 5; border.color: Look.C.bad } }
    Rectangle { visible: field.spot !== null; x: field.spot ? field.spot.x * field.unit - 8 : 0; y: field.spot ? field.spot.y * field.unit - 8 : 0; z: 140; width: field.unit + 16; height: field.unit + 16; color: "transparent"; border.width: 10; border.color: Look.C.ochre; Rectangle { anchors.fill: parent; anchors.margins: 9; color: "transparent"; border.width: 3; border.color: Look.C.ink } }

    MouseArea { objectName: "kampf.feld"; anchors.fill: parent; z: 150; onClicked: mouse => field.touched(Math.max(0, Math.min(8, Math.floor(mouse.x / field.unit))), Math.max(0, Math.min(8, Math.floor(mouse.y / field.unit)))) }
}
