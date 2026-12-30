pragma Singleton
import QtQuick
QtObject {
    id: modules
    property var storages: ({})
    property var crash: ({})
    property string active: ""
    readonly property url base: Qt.resolvedUrl("../../../../modules/")
    property var list: [{
        id: "ch.paperhub.nordlot", title: "NORDLOT", subtitle: "Schiffe versenken",
        description: "Zwei Kommandos, ein Tisch. Versteckt eure Flotten und sucht abwechselnd nach der Gegenseite.",
        version: "1.0.0", players: "2", landscape: true, slots: false, ok: true, problem: "",
        entry: base + "ch.paperhub.nordlot/Main.qml", preview: base + "ch.paperhub.nordlot/art/preview.svg"
    }]
    property Component storageComponent: GameStorage {}
    function rescan() { listChanged() }
    function module(id) { for (const m of list) if (m.id === id) return m; return ({}) }
    function storage(id) {
        if (!module(id).ok) return null
        if (!storages[id]) storages[id] = storageComponent.createObject(modules)
        return storages[id]
    }
    function enter(id) { active = id }
    function leave() { active = "" }
    function takeCrash() { const c = crash; crash = ({}); return c }
    function reset() { storages = ({}); active = ""; crash = ({}) }
}