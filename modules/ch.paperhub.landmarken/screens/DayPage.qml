import QtQuick

// game is the root from Main.qml. It only loads this page when someone opens it.
DayScreen {
    required property var game
    objectName: "tag"
    shelf: game.shelf
    today: game.today
    day: game.day || game.today
    notice: game.report
    keyboard: game.keyboard
    onDayStarted: key => game.startDay(key)
    onOpened: id => game.open(id)
    onPersonChosen: person => game.setPref("person", person)
    onTurned: game.cleaner.clean("page")
    onClosed: game.show("tisch")
}
