# Your own game for PaperHub

A game is a folder with QML, JavaScript and images. It is written and tested on the PC and copied to the tablet as a small file. The app itself does not have to be rebuilt for this.

What makes a good game (banner, colour, operation with finger and Marker, tests, known pitfalls) is set out as binding rules in [GAME-GUIDELINES.md](GAME-GUIDELINES.md). This guide shows the technology.

Use the most similar game under `modules/` as a template. Complete games must follow the [game guidelines](GAME-GUIDELINES.md).

## 1. Create the folder

Create a folder. The folder name is the ID of the game, for example `ch.beispiel.muehle`. It consists of at least two parts with a dot between them and at most 64 characters. Lowercase letters and digits are allowed, from the second part also hyphens.

```
ch.beispiel.muehle/
  manifest.json
  Main.qml
  rules.mjs
  preview.svg
```

`manifest.json`:

| Field | Meaning |
| --- | --- |
| `manifest` | always `1` |
| `id` | same as the folder name |
| `title` | at most 24 characters |
| `subtitle` | type of game in at most 40 characters, always shown on the card |
| `description` | at most 200 characters. Only visible on the card while there is no saved game. There is room for two short lines |
| `version` | three numbers, for example `1.0.0` |
| `hubApi` | Required interface. `1.2` is needed for `PageHeader`, `1.3` for `GameColors`, `1.4` for `I18n.tr()` and `1.5` for `I18n.format()`. |
| `entry`, `preview` | entry point and preview image |
| `players` | number of players as text, at most 12 characters, for example `2` or `2–4` |
| `orientation` | `portrait` (1620 × 2160) or `landscape` (2160 × 1620) |
| `slots` | optional. `true` if your game keeps several games itself. The library then starts "New game" without asking. `start(false)` and `restart()` must therefore not delete any other game |

### Banner

Every game appears in the library with the same card and an equally large banner of 260 × 182 pixels. The size is set by `ui/GameCard.qml`; a game cannot change it. Draw the preview image at 1500 × 900 pixels and keep in mind:

- With this format the hub crops about 107 pixels each on the left and right. Important content belongs in the middle 1280 pixels.
- The image appears scaled down to about one fifth. A few large shapes work; fine lines and lettering disappear. The title is next to it anyway.

## 2. Main.qml

The skeleton shows the flow. You find `askAboutNewer()`, `askAboutBroken()` and the playing area in the games under `modules/`. `rules.mjs` provides `SCHEMA`, `fresh()`, `play(state, move)`, `parse(text)` and `summary(state)` for it.

```qml
import QtQuick
import PaperHub 1.2
import PaperHub.Host 1.0
import "rules.mjs" as Rules

GameModule {
    id: game
    property var match: Rules.fresh()

    function start(resume) {
        const saved = resume ? storage.load() : { status: "leer" }
        if (saved.status === "neuer" || saved.schema > Rules.SCHEMA) {
            askAboutNewer()     // asks first, see the games under modules/
            return
        }
        const loaded = Rules.parse(saved.payload)
        if (saved.status !== "leer" && (saved.status === "defekt" || !loaded)) {
            askAboutBroken()    // ask first here too
            return
        }
        match = loaded || Rules.fresh()
        keep()
    }
    function restart() { match = Rules.fresh(); keep(); Input.hold(500) }
    function keep() { saveFailed = !storage.save(JSON.stringify(match), Rules.summary(match), Rules.SCHEMA) }
    function conceal() { if (saveFailed) keep() }     // try again before pause, sleep and leaving
    function play(move) {
        match = Rules.play(match, move)
        keep()
        Input.hold(500)         // last, so that computing time does not shorten the block: a double tap does not move for both players
    }

    PageHeader { title: "MÜHLE"; corner: "pause"; onPauseRequested: game.pauseRequested() }
}
```

The shell calls `start(resume)` exactly once. `restart()` follows after the confirmation in the pause menu. `conceal()` retries a failed save. Games with secret content, or with a computer opponent that must stop on pause, hide and stop there and carry on in `reveal()`. `PageHeader` needs `"hubApi": "1.2"`. Set `secret` to true while anything secret is visible. The shell then cleans the screen thoroughly before the pause. Set `saveFailed` to true if `storage.save` fails. Pause menu and sleep screen then say honestly that the latest state has not been saved.

All building blocks are described in [ARCHITECTURE.md](ARCHITECTURE.md).

## 3. Saving

```qml
storage.save(JSON.stringify(match), "Zug 12, Anna am Zug", 1)
const saved = storage.load()   // status, payload, schema
```

- Save after every turn, never after every frame or during a movement.
- The second argument appears in the library. Do not write anything secret there.
- Always validate the loaded content. If the save is unusable, ask "Could not read the saved game" instead of silently replacing it or throwing an error.
- Increase the third argument when the structure changes, and keep reading older saves.
- Do not overwrite a newer save without asking. `load().status` only reports `neuer` if the hub's file format is newer. Whether your own structure is newer you can tell from `load().schema`. Check both.

## 4. Rules for the E Ink display

- No animations, no recurring timers. Every change costs visible time and power.
- Change only what really changes. A static background belongs in a separate element.
- Touch targets at least 96 pixels high, text at least 28 pixels.
- Never use colour as the only distinguishing feature. The display shows colours matt.
- Use `MouseArea` for finger and Marker. A quick second tap otherwise hits whatever is in the same place afterwards. So block with `Input.hold(500)` after every turn and page change. Dialog, keyboard and cleaning do this by themselves.
- No shaders, no shadows, no `QtQuick.Controls`, no network.

## 5. Testing on the PC

The tool folder is set up once, see [BUILD.md](BUILD.md). For the interface test, copy `tests\qml\tst_solitaer.qml` to `tests\qml\tst_meinspiel.qml` and adapt the ID, folder and flows. Put the rule tests under `tests\rules`.

```powershell
$env:PAPERHUB_TC = "C:\Werkzeuge\paperhub"
node --test (Get-ChildItem tests\rules\*.test.mjs).FullName
powershell -ExecutionPolicy Bypass -File tools\shot.ps1 -File meinspiel\ch.beispiel.muehle\preview.svg -Out bild.png -Width 1500 -Height 900
powershell -ExecutionPolicy Bypass -File tools\test-ui.ps1 -Test tst_meinspiel.qml
```

Keep the rules in a separate file with no reference to the interface. That way they can be checked with Node in seconds.

## 6. Packing and installing

```powershell
node tools/pack-module.mjs meinspiel\ch.beispiel.muehle dist
scp dist\ch.beispiel.muehle-1.0.0.tgz root@10.11.99.1:/tmp/
ssh root@10.11.99.1 "/home/root/paperhub/games-platform/ph modul-installieren /tmp/ch.beispiel.muehle-1.0.0.tgz"
```

The last command checks structure, checksums and interface version, draws the preview image, compiles the entry point and reports the ID and version. If it rejects the module, the previous release remains. `ph modul-zurueck KENNUNG` and `ph modul-entfernen KENNUNG` provide the way back (`KENNUNG` is the module ID).

## What happens in case of errors

| Error | Behaviour |
| --- | --- |
| Faulty manifest, modified file, interface too new | The card shows "Unavailable" with the reason, other games keep working |
| QML error while loading or exception in `start()` | Message and return to the library, file and line in the log |
| Exception in the running game | The log only names file and line. The text could contain secrets |
| Endless loop | After 45 seconds the watchdog restarts the app. Holding the power button for three seconds leads to reMarkable |
| Crash | The app restarts with a notice; after repeated crashes it returns to reMarkable |

Modules run in the same process as the hub and with the same privileges. Only install games whose origin you know.
