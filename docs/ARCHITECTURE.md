# Architecture

PaperHub Games is a native Qt Quick app for the reMarkable Paper Pro. A small C++ program provides device services. The hub and the games are QML and JavaScript and live as files on the tablet. A new game therefore does not need a new build.

```
systemd (PID 1)        stops Xochitl, starts it again after every end
└─ paperhub            C++: display, input, power, storage, modules
   └─ Shell.qml        window, orientation, pause, screen cleaning, sleep screen
      ├─ Hub.qml       game library
      └─ Game module   its own directory, loaded via the manifest
```

## Layout on the tablet

Everything is under `/home/root/paperhub/games-platform/`.

| Path | Contents |
| --- | --- |
| `ph` | entry point for all commands, rescue even if a version is damaged |
| `versions/<Version>/` | program, interface, scripts, checksums |
| `current`, `previous` | links to the active and previous version |
| `modules/<ID>/` | one folder per game, `.vorher-<ID>` for the way back |
| `saves/<ID>/` | `spielstand.json` (saved game), `sicherung.json` (backup), `defekt.json` in case of damage |
| `settings/` | settings per game, `platform.json` of the platform (language, screen refresh, sleep timeout, sort order, favourites, recently played) and approved firmware |
| `logs/` | technical log without game content |
| `run/` | volatile files and QML cache, plus `zeiten` (phases of the last start), `geprueft` (stamp of the passed check), `bereit.log`, `startfehler` |

## Session and return

`device/sitzung.sh` writes a service file to `/run/systemd/system`. It disappears when the tablet restarts. `Conflicts=xochitl.service` stops the interface. `OnSuccess=` and `OnFailure=` start it again, even after SIGKILL. The watchdog detects hangs. If the app crashes, it restarts up to twice, after which Xochitl takes over. If it does not report in within one minute of starting, Xochitl takes over immediately.

On a regular exit, `main.cpp` discards a garbage collection step that is still pending before Qt tears down the `WorkerScript` thread, because Qt 6.10.3 otherwise crashed while doing so. If a worker keeps computing, the process still ends after five seconds, with its exit code, so that systemd does not treat the exit as an error and restart PaperHub.

`xochitl.service` triggers `emergency.target` after more than four starts within ten minutes, and the tablet restarts. The service therefore resets the start counter before and after every session.

### Protection against the emergency restart

`xochitl.service` carries `OnFailure=emergency.target`: if the interface is considered failed, the tablet restarts. On firmware 3.30.0.121, Xochitl occasionally crashes with SIGSEGV when stopped regularly, after it has finished its work. Measured on 27.12.2026: two out of three times, one of them with an emergency restart.

For the duration of the stop, `sitzung.sh` therefore places a copy of the service definition without `OnFailure` in `/run`. `ExecStartPre` removes it before the program starts, and `ExecStopPost` and the start script clean up as well. So when Xochitl is started again, the original definition applies. If the protection cannot be set up, nothing is stopped. If a firmware update is prepared (`swu_status`, `swu_applied`), `ph` refuses to start, because an emergency restart would roll it back.

### Start and check

`ph start` checks the firmware, the checksums of the version and the free space, and then has the interface and games compiled without a display (`--selbsttest`, self-test). After a passed check, `ph` records in `run/geprueft` a stamp made of firmware, `VERSION` and the `SHA256SUMS` of the version and all games. If it still matches at the next start, the self-test is skipped. The checksums themselves are still compared at every start, and the program checks every module file by file when starting. `PH_PRUEFEN=voll`, `ph pruefen` and `ph test` always check everything. A failed start or a session that did not end successfully deletes the stamp.

`ph` and `sitzung.sh` write the uptime of each phase to `run/zeiten`; the program adds "programm", "spiele-geprueft", "oberflaeche-geladen" and "erstes-bild" (program, games checked, interface loaded, first frame). `ph zeiten` shows the intervals. Marks are only created with `ph start` (`PAPERHUB_ZEITEN`), and each only once: the device test and a restart after a crash do not change them.

### Start gesture

`ph bereit` starts `paperhub --lauschen` as a transient service `paperhub-bereit` with `Type=notify`: it only reports ready once the Marker and touch are readable, and exits with an error if one of them fails. The gesture starts `ph start kabellos` as the service `paperhub-start`. The fixed name prevents a second start from running. Without a readable power button there is neither gesture readiness nor a start without a cable.

### SSH watchdog

A session tied to SSH is monitored by the service `paperhub-wache-<PID>`. It begins before the takeover and watches the SSH service process of the connection and the state of the USB port. If either of them ends, it starts Xochitl, and that ends the session. The opposite approach, stopping the session, would have no effect while Xochitl is still shutting down for the start.

### Power

Without Xochitl running, the tablet goes to sleep immediately when no charging cable is connected. PaperHub therefore holds the wake lock `paperhub`. `sitzung.sh` sets it for 120 seconds before the takeover and after every end, and the program turns it into a permanent one. That leaves no gap during the switch.

After the sleep timeout from the settings without input (default ten minutes, `PAPERHUB_RUHE_MINUTEN=5 …/ph start` takes precedence) or after a short press of the power button, PaperHub shows the sleep screen, turns off the front light and releases the lock four seconds later. Only a short press of the power button wakes it from sleep. If the button cannot be read, a tap with the Marker does; that tap triggers nothing underneath. Fingers have no effect, as they could touch the display by accident. The button is read by a separate thread. After being held for three seconds it requests the app to end, after two more it sends SIGTERM, and after another three it kills the process.

With Xochitl stopped, nobody else switches off the hardware that is not needed during sleep. So before the lock is released, `Power` runs `sitzung.sh ruhe` (path in `PAPERHUB_ENERGIE`, set by `ph` only when the real Xochitl is replaced):

- Wi-Fi off, with the firmware's `csl wifi -p off` if `wpa_supplicant` is active, without `csl` through `rfkill`.
- Touch and Marker: `power/wakeup` to `disabled` and `inhibited` to `1`. The power button stays untouched. The Marker stays on if the button cannot be read.

Every change is noted in `run/energie` before it is made. `sitzung.sh wach` undoes it on waking; `ExecStopPost`, `ph rettung`, the next start and `ph bereit` do the same if a session ended or the tablet lost power while resting. Waking up writes one line to the log with the duration, the share spent in suspend, the number of suspends and the battery level before and after. Another wake lock that keeps the tablet awake is logged when going to sleep.

The library sets the front light in ten steps. The value also applies in the games and after sleep, but only until the end of the session: before the start, `ph` remembers reMarkable's brightness (`PAPERHUB_LICHT`), and `ExecStopPost` restores it. The program reads the maximum from `max_brightness`. If there is no front light, or the previous value could not be read (`PAPERHUB_LICHT` empty), the setting does not appear, and PaperHub never writes a made-up value. A failed write is indicated by the setting (`Power.lightFailed`). Together, the ten steps form one touch area of 720 × 116 pixels like a slider, each step being 72 pixels wide; "−" and "+" remain for precise adjustment.

`Power` reads the charge level from the first entry of type `Battery` under `/sys/class/power_supply` (`capacity`, `status`): at start, when going to sleep, when waking up and on input if the last value is older than ten seconds. Entries with `scope` "Device" (accessories such as a pen) do not count. No separate timer runs for this. The screen is only redrawn when the value changes. Unreadable means `-1` and no indicator.

## Leaving and sleep

If someone leaves a game whose latest state has not been saved (`saveFailed`), the shell asks first. If the game has already asked with a `danger` choice itself and calls `exitRequested()` in the callback, the shell does not ask again. The power button leads out without asking. When going to sleep, the library, pause menu, confirmation dialog and keyboard drop a finger that is already touching them.

## Native services: `import PaperHub.Host 1.0`

| Singleton | Most important parts |
| --- | --- |
| `Host` | `version`, `api`, `qtVersion`, `selfTest`, `exitToRemarkable()`, `note(key, value)`. For the hub only: `firmware`, `gestureReady` |
| `Display` | `epaper`, `available`, `details`, `ghostControl("BlinkNow"\|"BlinkLater"\|"BleachNow")`, `setMode(item, mode)` |
| `Input` | `device` ("Finger", "Marker", "Maus"), `hold(ms)`, `held()`, signal `pressed(device, x, y)` |
| `Power` | `asleep`. For the shell only: `dimmable`, `brightness` (0 to `brightnessSteps`), `lightFailed`, `keyWorks`, `battery` (percent, -1 unknown), `charging` |
| `Prefs` | For the hub only: `language` (`de` or `en`), `refreshEvery` (1, 2, 3, or 0 for important only), `sort`, `favorites`, `toggleFavorite(id)`, `recent`, `used(id)`, `sleepMinutes`, `saveFailed` |
| `Modules` | `list`, `module(id)`, `storage(id)`, `enter(id)`, `leave()`, `takeCrash()`, `rescan()` |

For each game, `Modules.list` contains `id`, `title`, `subtitle`, `description`, `version`, `players`, `landscape`, `slots`, `entry`, `preview`, `ok`, `problem`.

`GameStorage` (from `Modules.storage(id)`): `exists`, `summary`, `load()`, `save(payload, summary, schema)`, `clear()`, `settings()`, `storeSettings(map)`. `load()` returns `status` with `ok`, `sicherung` (backup), `leer` (empty), `defekt` (damaged) or `neuer` (newer), as well as `payload` and `schema`.

In QML, finger and Marker both arrive as ordinary mouse events. `MouseArea` is enough. Only one pointer ever counts.

## Shared building blocks: `import PaperHub 1.0`

Directory `ui/PaperHub/`. All dimensions are display pixels (228 ppi, 9 pixels are about 1 mm). Portrait measures 1620 × 2160, landscape 2160 × 1620.

| Building block | Interface |
| --- | --- |
| `Theme` (singleton) | colours `ink`, `petrol`, `paper`, `white`, `gold`, `red`, `line`, `mist`, `muted`; fonts `sans`, `serif`; dimensions `touch` (at least 96), `gap`, `radius`; `unbroken(text)` keeps hyphenated names together; since 1.3 `contrast(a, b)` (1 to 21, text needs 4.5) and `textOn(surface, colours)` |
| `Label` | `Text` with `role`: `display`, `title`, `heading`, `body`, `caption`, `chart` (italic nautical chart lettering), `mono` |
| `ActionButton` | `text`, `kind`: `primary`, `secondary`, `danger`, `quiet`; `enabled`, `iconSource`, signal `clicked()`; since 1.3 `colors` |
| `ModalDialog` | `open({title, text, actions: [{id, label, kind}]}, callback)`, `close()`, covers the whole screen, blocks input for 500 ms on opening and closing |
| `NameKeyboard` | `open({title, value, maximum, placeholder}, callback)`, QWERTZ with umlauts, `callback(text)` or `callback(null)`, `close()`, same block |
| `Cleaner` | `clean(level, callback)` with `page` or `secret`, `schedulePage()` for a cleaning without an additional wait, `running` |
| `GameModule` | base of every game, see below |
| `PageHeader` (since 1.2) | header of a page: `title`, `canGoBack` ("Back" on the left), `corner`: `"pause"`, `"library"` or empty (button on the right), `ruled` (line); signals `backRequested()`, `pauseRequested()`, `exitRequested()`; since 1.3 `colors` |
| `GameColors` (since 1.3) | a game's colours for buttons and header, see below |
| `I18n` (since 1.4) | `tr(text)` reads the hub's language and translates the display text. `language` contains `de` or `en`. |

`PageHeader` places itself at the top edge of the page; the content begins below `y + height`. Titles that are too long are first shown smaller, then shortened. After "Back" it blocks input for 500 ms. It needs `import PaperHub 1.2` and `"hubApi": "1.2"` in the manifest:

```qml
PageHeader {
    title: "Spielregeln"; canGoBack: true; corner: "pause"
    onBackRequested: game.show("menu")
    onPauseRequested: game.pauseRequested()
}
```

### Colours per game (since 1.3)

A game sets `gameColors` on its `GameModule`. All `ActionButton`s and `PageHeader`s below it then use these colours. Dimensions, borders and states stay the same. Dialog, keyboard, pause menu, sleep screen and library keep the platform's look.

```qml
import PaperHub 1.3

GameModule {
    id: game
    gameColors: GameColors { ink: "#33241B"; paper: "#FCF5E0"; accent: "#7A3B12"; second: "#5B4A1E"; danger: "#A3281E" }

    Rectangle { anchors.fill: parent; color: game.gameColors.paper }
    Item {      // dark console with its own colours
        property var gameColors: GameColors { ink: "#FFFFFF"; paper: "#0B2436"; accent: "#FFC21A"; second: "#FFFFFF"; danger: "#FF9A8F" }
    }
}
```

| Colour | Affects | If not specified |
| --- | --- | --- |
| `ink` | title and line of the header, border of the main button, quiet button | `Theme.ink` |
| `paper` | background on which header and buttons lie. The game paints it itself | `Theme.paper` |
| `accent` | fill of the main button | same as `ink` |
| `second` | outline and lettering of the secondary button, also "Back" and "Pause" | `Theme.petrol` |
| `face` | fill of all buttons except the main button | transparent |
| `danger` | consequential actions, always a red | `Theme.red` |
| `faint` | disabled buttons | `Theme.line` |

- The nearest `gameColors` above the element applies. A single button can be coloured differently with `colors`.
- Always use a `GameColors`, not a plain object: only then are all colours set.
- The platform chooses the lettering on filled buttons: white or the darker shade of `ink` and `paper`, whichever is more readable.
- `ink`, `second` and `danger` need a contrast of at least 4.5 on `paper` and on `face`. The game's rule or interface test checks this with `Theme.contrast()`, not the program.
- Your own text and drawings do not inherit anything automatically. `Label` stays in `Theme.ink` until the game sets `color`.
- Needs `"hubApi": "1.3"` in the manifest.

## Language

The language selection is under "Settings" in the game library. `Prefs` stores the selection in `settings/platform.json`. If it is missing, English applies, and only the important screen cleanings run. Game names are English in both languages. The QML bindings update when you switch.

The English texts are in `ui/PaperHub/i18n/`. For `Label` and `Text`, the display site calls `I18n.tr(text)`. The shared action buttons and dialogs translate their captions when drawing. Game rules, modules and saved games continue to use their existing identifiers and German source strings.

Since interface 1.5, `I18n.format(source, values)` selects the translation of a numbered template before inserting display values. Translate individual game terms before passing them in and use `I18n.playerName()` for names with default placeholders. Existing summaries stored as German text are still translated by `I18n.tr()` when displayed.

## Contract for game modules (interface 1.5)

A module is a folder with `manifest.json`, `SHA256SUMS` and its own files. The folder name is the ID.

```json
{
  "manifest": 1,
  "id": "ch.paperhub.nordlot",
  "title": "NORDLOT",
  "subtitle": "Schiffe versenken",
  "description": "Zwei Kommandos, ein Tisch.",
  "version": "1.0.0",
  "hubApi": "1.0",
  "entry": "Main.qml",
  "preview": "art/preview.svg",
  "players": "2",
  "orientation": "landscape"
}
```

`"slots": true` (since 1.1) is optional: the game keeps several games in its save. "New game" in the library then calls `start(false)` without asking, and "Restart" points out that other games are kept. Games for 1.0 run unchanged. A game with `"hubApi": "1.0"` and `slots` also runs on PaperHub 1.0.0. There the confirmation prompt still appears.

The entry point has `GameModule` as its root. Before the start, the shell sets `storage`, `manifest`, `cleaner`, `dialog` and `keyboard`.

| Direction | Element | Meaning |
| --- | --- | --- |
| Shell → game | `start(resume)` | exactly once after loading. `resume` means: continue the saved game |
| Shell → game | `conceal()` | pause or sleep screen follows. The game immediately shows only neutral content |
| Shell → game | `reveal()` | pause ended |
| Shell → game | `restart()` | restart after confirmation by the shell |
| Game → shell | `secret` | true while anything secret is visible. The shell then cleans thoroughly |
| Game → shell | `saveFailed` | true while the latest state has not been saved. Pause menu and sleep screen point it out |
| Game → shell | `pauseRequested()` | open the pause menu |
| Game → shell | `exitRequested()` | back to the library |
| Game → shell | `canOpenMainMenu` | optional. true while the game is away from its own main menu |
| Shell → game | `openMainMenu()` | optional. Called instead of `reveal()`: the game lifts its pause state and shows its main menu |

In the pause menu, the shell shows "Resume", "Restart" and "Back to library", and "Main menu" while the game sets `canOpenMainMenu`. A game declares both members itself (`GameModule` does not), so it also runs on a hub without the button. `openMainMenu()` must not lose anything: the main menu offers the running game as "Continue", and starting a new game there instead asks first. Only the library leads to reMarkable. Pause menu and sleep screen are opaque. If a game throws in `conceal()`, `reveal()` or `restart()`, the shell still completes its work.

A module saves by itself via `storage.save`. `summary` appears on the game card and may only contain public information.

## Secrecy in NORDLOT

The complete state exists only in the closure of `rules/nordlot.mjs`. The interface receives either `publicView()` or, during the player's own placement, `placementView()`. The battle view has no other access. Two different fleets with the same public knowledge therefore cannot produce a different display. The protection applies to normal use and not against root access.

## Display

E Ink calls for restraint: no animations, no recurring timers, redraw only changed areas. After secret views, a neutral surface is drawn first and then physically cleaned.

Under "Screen refresh", the hub determines how often normal page changes, periodic game cleanings and scheduled tile cleanings get an additional full-screen refresh. "Important only" is the default. "Every second" and "Every third" count normal requests since the last cleaning; "Every time" refreshes on each request. With "Important only", switching games, going to sleep, waking up and hiding secret content keep their cleaning. When a page cleaning is skipped, the normal screen updates and the 500 ms input block against double taps remain active.

A cleaning scheduled via `schedulePage()` uses `BlinkLater` without an additional input pause. Game modules that also support older hub versions can check for this method before using it.

The window uses the display mode `UI`. In the device test of 27.12.2026 it showed the clearest colours.
