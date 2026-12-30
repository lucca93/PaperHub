pragma Singleton
import QtQuick
import PaperHub.Host 1.0
import "i18n/english.mjs" as English

QtObject {
    readonly property string language: Prefs.language
    readonly property bool isEnglish: language === "en"

    // Translate at display time. Game rules, saved text and player input stay language-independent.
    function tr(value) {
        if (!isEnglish || typeof value !== "string" || !value)
            return value
        return English.translate(value)
    }

    // Values are already display-ready. Keep names and punctuation as supplied.
    function format(source, values) {
        return English.format(source, values, isEnglish)
    }

    function playerName(name) {
        return isEnglish ? English.playerName(name) : name
    }
}
