pragma Singleton
import QtQuick
// Substitute for the platform settings. It keeps the values across a new program start
// of the shell until reset() sets them back as on a new device.
QtObject {
    id: prefs
    property string sort: "favoriten"
    property var favorites: []
    property var recent: []
    property int sleepMinutes: 10
    property string language: "de"
    property int refreshEvery: 1
    property bool saveFailed: false
    function toggleFavorite(id) {
        favorites = favorites.includes(id) ? favorites.filter(one => one !== id) : favorites.concat(id)
    }
    function used(id) { recent = [id].concat(recent.filter(one => one !== id)) }
    function reset() { sort = "favoriten"; favorites = []; recent = []; sleepMinutes = 10; language = "de"; refreshEvery = 1; saveFailed = false }
}
