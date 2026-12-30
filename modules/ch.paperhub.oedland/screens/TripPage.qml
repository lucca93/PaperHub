import QtQuick
import "../parts"
import "../parts/ziel.mjs" as Aim
import "../rules/tour.mjs" as Tour
import "../rules/data/wegtexte.mjs" as Words

// On the road. Each phase has its building block: route, location, puzzle, loot, return home.
// The view is handed to the building block instead of bound: when the phase changes, the old one does not compute once more with foreign data.
Frame {
    id: page
    property var args: ({})
    property var view: null
    property string part
    readonly property var files: ({ weg: "TripWay", ort: "TripSpot", raetsel: "TripPuzzle", beute: "TripLoot", ende: "TripEnd" })
    title: view ? view.region.name : "Unterwegs"
    tab: part === "ende" ? "" : "tour"
    help: true
    objectName: "tour"

    function refresh() {
        const next = life && life.trip && life.trip.phase !== "kampf" ? Tour.tripView(life) : null
        if (!next) return
        const kind = next.phase === "ort" && next.spot.puzzle && next.spot.open ? "raetsel" : next.phase
        view = next
        if (kind === part) { stage.item.view = next; return }
        part = kind
        stage.setSource("../parts/" + files[kind] + ".qml", { page: page, view: next })
    }
    // Turning back ends the expedition, therefore always with a confirmation
    function turnBack() {
        const back = view.back, spot = life.trip.spot, left = spot && spot.loot ? spot.loot.items.length : 0, aim = Aim.storyHere(life, view.region.id)
        const lying = left > 1 ? "Hier liegen noch " + left + " Stücke, die du nicht angesehen hast. Sie bleiben zurück." : left ? "Hier liegt noch ein Stück, das du nicht angesehen hast. Es bleibt zurück." : ""
        game.confirm({ title: back.text + "?", text: [lying, back.hint, aim ? aim.text : ""].filter(one => one !== "").join(" "), yes: back.text, no: "Noch bleiben", danger: left > 0 }, () => game.act(back.action))
    }
    // Rest, hideout, trader and puzzle are somewhere in the region, their fixed pictures show a different place. The same applies to the road from Rosthain elsewhere.
    // Then a picture of the region carries the page, a different one from leg to leg. The sign says what is waiting there
    function picture(view) {
        const spot = view.spot, id = view.region.id, away = spot.kind !== "kampf" && !spot.mission && (["rast", "versteck", "raetsel", "haendler"].indexOf(spot.kind) >= 0 || spot.scene === "strasse" && id !== "rosthain")
        return !away ? spot.art : view.map.at.e % 2 ? "szenen/" + Words.REGION_SCENE[id] : view.region.art
    }
    onLifeChanged: refresh()
    Component.onCompleted: refresh()

    Loader { id: stage; objectName: "tour.abschnitt"; width: page.space.width; height: page.space.height }
}
