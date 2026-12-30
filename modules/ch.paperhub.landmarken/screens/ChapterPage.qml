import QtQuick

// game is the root from Main.qml. It only loads this page when someone opens it.
ChapterScreen {
    required property var game
    objectName: "kapitel"
    shelf: game.shelf
    chapter: game.chapter
    notice: game.report
    keyboard: game.keyboard
    onChapterStarted: id => game.startChapter(id)
    onOpened: id => game.open(id)
    onPersonChosen: person => game.setPref("person", person)
    onTurned: game.cleaner.clean("page")
    onClosed: game.show(game.origin)
}
