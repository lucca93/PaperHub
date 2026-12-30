import QtQuick
QtObject {
    property bool exists: false
    property string summary: ""
    property string payload: ""
    property int schema: 0
    property string status: ""      // for tests: force "defekt", "neuer" or "sicherung"
    property bool failSave: false
    property int saves: 0
    property var values: ({})
    signal changed()
    function load() {
        return { status: status !== "" ? status : exists ? "ok" : "leer", payload: payload, summary: summary, schema: schema, gameVersion: "1.0.0", savedAt: "" }
    }
    function save(p, s, v) {
        if (failSave) return false
        payload = p; summary = s; schema = v; exists = true; status = ""; saves++
        changed()
        return true
    }
    function clear() { exists = false; summary = ""; payload = ""; status = ""; changed(); return true }
    function settings() { return values }
    function storeSettings(v) { values = v; return true }
}