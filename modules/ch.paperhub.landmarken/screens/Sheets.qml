import QtQuick

// All sheets that are laid over a page. game is the root from Main.qml.
// Every sheet has its own file and is only compiled when someone opens it.
// A new sheet needs an entry in files, its values in values and at most one receiver below.
Item {
    id: sheets
    property var game: null
    readonly property var files: ({
        menue: "MenuSheet", punkte: "PointsSheet", auftraege: "OrdersSheet", verlauf: "HistorySheet", optionen: "OptionsSheet",
        regeln: "RulesSheet", bauten: "BuildingsSheet", statistik: "StatsSheet", abschluesse: "FinishedSheet", abschluss: "RecordSheet"
    })
    readonly property string name: game && files[game.sheet] ? game.sheet : ""
    onNameChanged: if (name === "") frame.source = ""; else frame.setSource(files[name] + ".qml", Object.assign({ objectName: name }, values(name)))

    // player a sheet applies to first: the human to move, otherwise the first
    function reader() {
        const players = game.match.players
        return players[game.match.current].kind === "mensch" ? game.match.current : Math.max(0, players.findIndex(player => player.kind === "mensch"))
    }
    // Values of the sheet. Each stays bound to the game.
    function values(name) {
        const match = Qt.binding(() => game.match)
        switch (name) {
        case "menue": case "punkte": case "verlauf": return { match: match }
        case "auftraege": return { match: match, seat: game.sheetSeat < 0 ? reader() : game.sheetSeat }
        case "bauten": return { match: match, seat: reader() }
        case "optionen": return { waits: Qt.binding(() => game.waitsAfterRival), quick: Qt.binding(() => game.endsAfterBuilding), hints: Qt.binding(() => game.givesHints) }
        case "statistik": return { shelf: Qt.binding(() => game.shelf) }
        case "abschluesse": return { finished: Qt.binding(() => game.shelf.finished) }
        case "abschluss": return { record: Qt.binding(() => game.record) }
        }
        return {}
    }

    Loader { id: frame; anchors.fill: parent }
    Binding { target: frame.item; property: "pausable"; value: true; when: frame.item !== null && sheets.game.page === "partie" }
    Connections {
        target: frame.item
        ignoreUnknownSignals: true
        function onClosed() { sheets.game.closeSheet() }
        function onTurned() { sheets.game.cleaner.clean("page") }
        function onSheetRequested(name) { sheets.game.openSheet(name) }
        function onTableRequested() { sheets.game.toTable() }
        // After the pause the same sheet is there, only the menu is then closed.
        function onPauseRequested() { const game = sheets.game; if (game.sheet === "menue") game.sheet = ""; game.pauseRequested() }
        function onChosen(name, value) { sheets.game.setPref(name, value) }
        function onOpened(entry) { sheets.game.openRecord(entry) }
    }
}
