import QtQuick

// game is the root from Main.qml. It only loads this page when someone opens it.
ChronicleScreen {
    required property var game
    objectName: "chronik"
    shelf: game.shelf
    chapter: game.chapter
    notice: game.report
    onChapterRequested: id => game.showChapter(id)
    onTurned: game.cleaner.clean("page")
    onClosed: game.show("tisch")
}
