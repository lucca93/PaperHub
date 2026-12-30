import QtQuick

// Base of every game module (interface 1.0). The shell sets the services before start().
Item {
    property var storage        // GameStorage of this game
    property var manifest       // checked data from the manifest
    property var cleaner        // clean("page" | "secret", callback)
    property var dialog         // open({ title, text, actions }, callback)
    property var keyboard       // open({ title, value, maximum, placeholder }, callback)

    // true while secret content is visible. The shell then cleans the display
    // thoroughly before it shows the pause menu or sleep screen.
    property bool secret: false

    // true while the latest state could not be saved. Pause menu and sleep screen point this out.
    property bool saveFailed: false

    // Since interface 1.3: GameColors of the game. Applies to ActionButton and PageHeader in the whole
    // game. An element below with its own gameColors overrides it, for example a dark console.
    property var gameColors: null

    signal pauseRequested()
    signal exitRequested()

    function start(resume) {}
    function conceal() {}
    function reveal() {}
    function restart() {}
}