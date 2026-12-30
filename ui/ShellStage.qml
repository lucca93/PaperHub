import QtQuick
import PaperHub 1.0
import PaperHub.Host 1.0

// Content of the window. Separated from the window so that tests can load it directly.
Item {
    id: stage
    objectName: "stage"
    property size area: Qt.size(1620, 2160)
    readonly property var game: gameLoader.item
    property var manifest: ({})
    property bool paused: false
    readonly property bool landscape: manifest.landscape === true
    readonly property bool unsaved: !!game && game.saveFailed === true
    readonly property bool turned: landscape !== (area.width > area.height)
    property alias cleaner: cleaner
    property alias dialog: dialog
    property alias keyboard: keyboard

    width: landscape ? 2160 : 1620
    height: landscape ? 1620 : 2160
    rotation: turned ? 90 : 0
    scale: Math.min((turned ? area.height : area.width) / width, (turned ? area.width : area.height) / height)

    function launch(id, resume) {
        if (Power.asleep) return        // a finger put down before falling asleep starts nothing under the sleep screen
        const entry = Modules.module(id)
        const storage = Modules.storage(id)
        if (!entry.ok || !storage) { problem(entry.title || id, entry.problem || "Das Spiel ist nicht installiert."); return }
        Modules.enter(id)
        manifest = entry
        gameLoader.setSource(entry.entry, { storage: storage, manifest: entry, cleaner: cleaner, dialog: dialog, keyboard: keyboard })
        const item = gameLoader.item
        if (gameLoader.status !== Loader.Ready || !item || typeof item.start !== "function" || typeof item.conceal !== "function") {
            leaveGame()
            problem(entry.title, "Das Spiel konnte nicht gestartet werden. Andere Spiele sind davon nicht betroffen.")
            return
        }
        try {
            item.pauseRequested.connect(openPause)
            item.exitRequested.connect(requestLeave)
            item.start(resume)
        } catch (error) {
            blame("start", error)
            leaveGame()
            problem(entry.title, "Das Spiel hat beim Start einen Fehler gemeldet.")
            return
        }
        // The game may also abort its own start and is then already unloaded.
        if (gameLoader.item) {
            Prefs.used(id)
            cleaner.cleanImportant()
        }
    }
    // Voluntary leaving, from the pause menu or from the game: if the latest state is not
    // saved, the shell asks first. The power button still leads out without asking.
    function requestLeave() {
        if (!unsaved || dialog.confirming) { leaveGame(); return }
        dialog.open({
            title: "Der letzte Stand liess sich nicht sichern",
            text: "Gehst du jetzt, geht verloren, was seit dem letzten gesicherten Stand geschah.",
            actions: [{ id: "nein", label: "Zurück" }, { id: "ja", label: "Trotzdem verlassen", kind: "danger" }]
        }, choice => { if (choice === "ja") stage.leaveGame() })
    }
    function leaveGame() {
        const deep = !!game && game.secret === true
        dialog.close()
        keyboard.close()
        paused = false
        gameLoader.setSource("")
        manifest = ({})
        Modules.leave()
        if (deep) cleaner.clean("secret")
        else cleaner.cleanImportant()
    }
    function problem(title, text) {
        dialog.open({ title: title, text: text, actions: [{ id: "ok", label: "Zur Spielebibliothek" }] })
    }
    // Only the location instead of the text: the message of an exception could contain secrets.
    function blame(action, error) {
        const place = error && error.fileName ? ", " + String(error.fileName).split("/").pop() + ":" + error.lineNumber : ""
        Host.note(action, "Ausnahme in " + manifest.id + place)
    }
    // An error in the game does not stop concealing and cleaning.
    function tell(action) {
        try { game[action]() } catch (error) { blame(action, error) }
    }
    // The game conceals first and cleans afterwards. That way nothing secret stays on screen.
    function cover() {
        if (!game || paused) return false
        const deep = game.secret === true
        tell("conceal")
        paused = true
        return deep
    }
    function openPause() {
        if (!game || paused) return
        cleaner.clean(cover() ? "secret" : "page")
    }
    function resume() {
        paused = false
        if (game) tell("reveal")
        cleaner.clean("page")
    }
    // Optional part of the game contract, see GameModule. Takes the place of reveal():
    // the game lifts its pause state itself and shows its own main menu.
    function openMainMenu() {
        paused = false
        if (game) tell("openMainMenu")
        cleaner.clean("page")
    }

    Component.onCompleted: {
        if (Host.selfTest) return
        const crashed = Modules.takeCrash()
        if (!crashed || !crashed.id) return
        const storage = Modules.storage(crashed.id)
        problem(crashed.title + " wurde unerwartet beendet", !storage ? crashed.problem
            // Whether it is the latest state or the backup before it only shows on loading.
            : storage.exists ? "Eine gespeicherte Partie ist vorhanden. Wähle «Fortsetzen», um sie zu laden. Die letzten Änderungen sind möglicherweise verloren gegangen."
            : "Es war noch keine Partie gespeichert.")
    }
    Connections {
        target: Power
        function onAsleepChanged() {
            if (Power.asleep) {
                const deep = stage.cover()
                sleep.visible = true
                if (deep) cleaner.clean("secret")
                else cleaner.cleanImportant()
            } else {
                sleep.visible = false
                cleaner.cleanImportant()
            }
        }
    }

    Rectangle { anchors.fill: parent; color: Theme.paper }
    // When falling asleep, library, pause menu, confirmation dialog and keyboard lose a finger
    // that is already down: releasing it under the sleep screen triggers nothing.
    Hub {
        objectName: "hub"
        anchors.fill: parent
        visible: !stage.game
        enabled: !Power.asleep
        onLaunch: (id, resume) => stage.launch(id, resume)
        onAsk: (spec, done) => dialog.open(spec, done)
        onTurned: cleaner.clean("page")
    }
    // Locked as long as it is concealed: even a finger that is already down has no effect any more.
    Loader { id: gameLoader; objectName: "gameLoader"; anchors.fill: parent; enabled: !stage.paused }
    PauseMenu {
        objectName: "pauseMenu"
        anchors.fill: parent
        visible: stage.paused
        enabled: !Power.asleep
        gameTitle: stage.manifest.title || ""
        saved: !!stage.game && stage.game.storage.exists
        unsaved: stage.unsaved
        mainMenu: !!stage.game && stage.game.canOpenMainMenu === true
        onContinued: stage.resume()
        onMainMenuRequested: stage.openMainMenu()
        onLibraryRequested: stage.requestLeave()
        onRestarted: dialog.open({
            title: "Partie neu starten?",
            text: stage.manifest.slots === true ? "Die laufende Partie beginnt von vorn. Andere gespeicherte Partien bleiben erhalten."
                : "Die laufende Partie und ihr Spielstand gehen verloren.",
            actions: [{ id: "nein", label: "Weiterspielen" }, { id: "ja", label: "Neu starten", kind: "danger" }]
        }, choice => {
            stage.paused = false
            stage.tell(choice === "ja" ? "restart" : "reveal")
            cleaner.clean("page")
        })
    }
    ModalDialog { id: dialog; objectName: "dialog"; enabled: !Power.asleep }
    NameKeyboard { id: keyboard; objectName: "keyboard"; enabled: !Power.asleep }
    SleepPage { id: sleep; objectName: "sleep"; anchors.fill: parent; visible: false; z: 900; playing: !!stage.game; unsaved: stage.unsaved; keyWorks: Power.keyWorks }
    Cleaner { id: cleaner; objectName: "cleaner" }
}
