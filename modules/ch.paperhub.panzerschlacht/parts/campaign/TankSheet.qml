import QtQuick
import PaperHub 1.0
import PaperHub.Host 1.0
import ".."
import "../../rules/campaign/missions.mjs" as Missions
import "../../rules/campaign/vehicles.mjs" as Vehicles
import "einsatz.mjs" as Einsatz
import "style.mjs" as Style

// Choose a tank for a mission, the most suitable first. picked(uid) for a different tank, closed() for the current one.
Item {
    id: sheet
    property var profile
    property string mission
    property int uid
    property int leaf: 0                // opened page
    signal picked(int uid)
    signal closed()
    signal leafed()                 // paged: a new picture
    signal shopWanted()                 // only offered as long as there is only one tank

    // Compute suitability and order once, not per page
    readonly property var rows: profile.vehicles.map((own, n) => ({ own: own, n: n, fit: Einsatz.fitOf(profile, mission, own.uid, Einsatz.usualLoad(profile, mission, own.uid)) }))
        .sort((a, b) => b.fit.share - a.fit.share || a.n - b.n)

    anchors.fill: parent
    z: 400
    Component.onCompleted: Input.hold(500)

    MouseArea { y: 148; width: parent.width; height: parent.height - y }     // the header bar stays usable
    Plate {
        objectName: "tank.plate"
        x: 40; y: 168; width: 2080; height: 1440
        rivets: false
        title: "Panzer wählen"
        // The current tank may be on a different page
        readonly property int at: sheet.rows.findIndex(row => row.own.uid === sheet.uid)
        note: sheet.rows.length < 2 ? "" : sheet.rows.length > 8 && at >= 0 && Math.floor(at / 8) !== sheet.leaf ? "Gewählt: " + sheet.rows[at].own.name + ", Seite " + (Math.floor(at / 8) + 1)
            : "Der geeignetste steht zuerst"

        Repeater {
            model: Style.pageOf(sheet.rows, sheet.leaf, 8)
            ItemCard {
                id: card
                required property var modelData
                required property int index
                readonly property var own: modelData.own
                readonly property var type: Vehicles.vehicleById(own.type)
                // The suitability already says that the enemies are stronger. Here what sets this tank apart counts.
                readonly property var trait: modelData.fit.reasons.filter(reason => !reason.general)[0] || ({ good: true, text: type.pro })
                objectName: "tank." + own.uid
                x: index % 4 * 511; y: Math.floor(index / 4) * 588
                width: 491; height: 568
                layout: "hoch"
                title: own.name
                note: (own.name === type.name ? "" : type.name + " · ") + Vehicles.classById(type.klass).name
                chosen: own.uid === sheet.uid
                badge: sheet.rows.length > 1 && index === 0 && sheet.leaf === 0 ? "Dein bester dafür" : ""
                traits: [
                    { label: "Eignung", text: modelData.fit.word, better: modelData.fit.grade < 2 ? 1 : -1 },
                    { label: "Zustand", text: Math.round(own.hp * 100) + " %", better: own.hp < 0.75 ? -1 : 0 },
                    { label: trait.good ? "Stärke" : "Achtung", text: trait.text }
                ]
                picture: Component {
                    Item {
                        TankArt {
                            width: Math.min(parent.width, parent.height / 1.3 * 288 / 176); height: width * 176 / 288      // Superstructures jut out at the top
                            anchors.horizontalCenter: parent.horizontalCenter
                            y: parent.height - height
                            look: ({ type: card.own.type, paint: card.own.paint, camo: card.own.camo, tint: card.own.tint, emblem: sheet.profile.emblem, mounts: Missions.mountsOf(card.own.loadout) })
                        }
                    }
                }
                onClicked: { if (own.uid === sheet.uid) sheet.closed(); else sheet.picked(own.uid) }
            }
        }
        Notice { objectName: "tank.only"; x: 540; y: 24; width: 1300; text: sheet.rows.length > 1 ? "" : "Du hast erst einen Panzer. Weitere gibt es beim Händler." }
        Key { objectName: "tank.shop"; visible: sheet.rows.length < 2; x: 540; y: 164; width: 420; onDark: false; text: "Zum Händler"; onClicked: sheet.shopWanted() }
        Pager { objectName: "tank.pager"; x: parent.width - width; y: parent.height - height - 6; width: 720; page: sheet.leaf; pages: Style.pageCount(sheet.rows.length, 8); note: sheet.rows.length + " Panzer"; onTurned: page => { sheet.leaf = page; sheet.leafed() } }
    }
}
