import QtQuick

// game is the root from Main.qml. It only loads this page when someone opens it.
VictoryScreen {
    required property var game
    objectName: "sieg"
    cleaner: game.cleaner
    match: game.match
    record: game.record
    shelf: game.shelf
    notice: game.report
    onMapOpenChanged: game.cleaner.clean("page")
    onAccountOpenChanged: game.cleaner.clean("page")
    onRematch: game.rematch()
    onNewRequested: game.show("neu")
    onDayRequested: key => game.showDay(key)
    onChapterRequested: id => game.showChapter(id)
    onChronicleRequested: { game.chapter = game.record.chapter; game.show("chronik") }
    onTableRequested: game.toTable()
    onLeaveRequested: game.leave()
}
