# PaperHub Games: User guide

The following commands run on the tablet once you are logged in over SSH. If a command asks whether all documents are closed, check that first and answer with `y` (yes) and Enter. An empty Enter cancels the prompt.

## One-time setup

The [installation instructions](../README.md#installation) lead from developer mode to the device test and the five-finger gesture. The device test ends after ten minutes at the latest. You can end it with "Cancel" on the screen or with Ctrl+C in the SSH session.

## Playing

PaperHub has two levels: first you start PaperHub from within the reMarkable interface, then you choose the game in the game library. While PaperHub is running, the reMarkable interface is stopped. So always close your document first.

### Choosing the language

PaperHub starts in English. In the game library, open **Settings → Language** and choose **Deutsch** or **English**. The choice applies immediately to the hub and all included games. PaperHub remembers it for the next start. Game names are English in both languages.

### Setting the screen refresh

Under **Settings → Screen refresh** you choose **Every time**, **Every second**, **Every third** or **Important only**. The default is **Important only**: no additional refresh runs on normal page changes. The less often it runs, the less often the screen flashes and the longer afterimages may remain visible. Switching games, going to sleep, waking up and hiding secret content still trigger a refresh. PaperHub saves the choice for the next start.

### Starting over SSH

```sh
/home/root/paperhub/games-platform/ph start kabellos
```

- Expected: "PaperHub runs independently of this connection. You may unplug the cable." The game library appears on the screen; the cable and iPhone can be removed.
- Back: see "Back to reMarkable"

Without the word `kabellos` (cordless), PaperHub ends as soon as you pull the cable or close the connection. Without a cable, PaperHub only starts if the power button can be read, because it is then the way back in case the interface does not respond.

A start checks whether the interface and games can be compiled. If nothing has changed since the last passed check (firmware, version, checksums of the platform and the games), this step is skipped. The files themselves are checked at every start. `PH_PRUEFEN=voll` forces the full check.

### Starting without an iPhone or PC

Enable the gesture once after each restart of the tablet:

```sh
/home/root/paperhub/games-platform/ph bereit
```

- Expected: "Ready. Close your document and hold five spread fingers still …"
- If the command reports "Standby not available", the Marker, touch or power button cannot be read. The reason follows it and is also in `ph status`
- Back: `ph bereit aus` or restart the tablet

From now on PaperHub starts with a gesture: close your document and hold five spread fingers still on the screen for three seconds. **The gesture does not ask about open documents.** To switch it off:

```sh
/home/root/paperhub/games-platform/ph bereit aus
```

- Expected: "Standby ended."

| Way to start | Intervention | Status |
| --- | --- | --- |
| Over SSH | none | available |
| Gesture after `ph bereit` | transient service, gone after a restart | available |
| Permanent menu entry or start at power-on | change to the operating system, lost with every firmware update | deliberately not included |

## Back to reMarkable

| Way | When |
| --- | --- |
| "Back to reMarkable" in the library. From a game, first "Pause", then "Back to library" | normal |
| Hold the power button for three seconds | if the interface does not respond. The return can take a few seconds |
| `ph stop` over SSH | end it from outside |
| `ph rettung` (rescue) over SSH | if the screen stays blank |
| Restart the tablet | last resort. PaperHub never starts by itself |

```sh
/home/root/paperhub/games-platform/ph stop
```

```sh
/home/root/paperhub/games-platform/ph rettung
```

- Expected for both: "The reMarkable interface is running again."

## Library

The library shows seven games per page. You reach more with "Previous page" and "Next page" at the bottom.

- **Star** on a card's image: mark the game as a favourite. With the sort order "Favourites first" (default), favourites are at the top.
- **Bookmark** next to the text line: there is a saved game, "Continue" loads it.
- **Details** on a card marked "Unavailable" gives the full reason.

If you leave a game whose latest state could not be saved, PaperHub asks first.

## Settings

At the top right of the library. Every change applies immediately. Sleep timeout, sort order and favourites are kept across restarts; the brightness applies until PaperHub is exited.

| Setting | Choice | If unchanged |
| --- | --- | --- |
| Language | English, Deutsch | English |
| Screen refresh | Every time, Every second, Every third, Important only | Important only |
| Sleep timeout | 5, 10, 15 or 30 minutes without input | 10 minutes |
| Library sort order | Favourites first, Name, Recently played | Favourites first, otherwise by name |
| Brightness | as in the library | as on reMarkable |

Below these are the state of the launch gesture at the last start, the version, the firmware and whether the power button is detected.

## Brightness

At the bottom of the game library you set the display light, from "Off" to 100 %: tap a box or step with "−" and "+". The setting also applies in the games. Back on reMarkable, the previous brightness applies again. If the brightness cannot be read at start, PaperHub leaves the light unchanged and hides the setting.

## Battery

From PaperHub 1.6.1, Wi-Fi, touch and Marker are switched off while PaperHub is asleep, to save the battery. They come back on waking and when PaperHub is exited. A Wi-Fi connection over SSH pauses during that time. If the tablet ran empty while asleep and Wi-Fi stays off afterwards, switch it on in the reMarkable settings; PaperHub also does this at its next start.

To check how well the tablet slept, wake it and run `ph protokoll`. The line "Slept … min" shows the share of the time spent in suspend and the battery level before and after. It should be close to 100 %.

From PaperHub 1.5.0, the charge level is shown at the top of the library, in the pause menu, in the settings and on the sleep screen. At 15 % or below it says "low" in red, and "charging" when on the charging cable. The value is read on waking, on going to sleep and on input, on input at most every ten seconds. If you plug or unplug the cable, the indicator only changes on a touch that comes more than ten seconds after the last reading, at the latest when going to sleep. The sleep screen shows the level at the time of going to sleep. If the battery cannot be read, the indicator is omitted.

## NORDLOT in brief

1. Type names or leave them empty (then they are "Player 1" and "Player 2"), choose the board and rules, decide or draw lots for who starts, then "Start game". "Game rules" explains the game, also during a game. If a game is in progress, "Continue" is shown here.
2. The tablet goes to the first player. They tap "I’m ready" and place their fleet: choose a ship in the list, then tap a square. Placed ships can be dragged and rotated. The random placement button places a whole fleet, "Undo" takes back the last step.
3. "Confirm fleet" hides the ships and cleans the screen. Take a quick look whether any outlines are still visible, and clean again if so. Then it is the second player's turn.
4. In battle you both look at the same picture. The map marked in gold is the target. Tap a square, then "Fire".
5. A cross on red means a hit, a ring means water. When a ship sinks, its outline appears.
6. After the victory you both see both fleets. "Rematch" keeps the names and rules, and the other player starts.

"Pause" is possible at any time during a game and is at the top right, in battle at the very top of the right console. "Main menu" in the pause menu leads to the game's own main menu, in every game. The running game or mission stays saved and "Continue" takes you back. If you start a new game there instead, the game asks before replacing the unfinished one. "Restart" in the pause menu starts the same game again with the same names and rules. The game is saved after every turn. A short press of the power button puts the tablet to sleep. Another press wakes it; fingers and the Marker do not. Only if the button is not recognised, a tap with the Marker wakes it. After ten minutes without input PaperHub goes to sleep by itself; you set the time in the settings. During placement, the neutral handover page appears first after every interruption.

## Updating and going back

You install a new version the same way as the first time. The current one is kept as the previous version; saved games stay unchanged. To go back to the previous version:

```sh
/home/root/paperhub/games-platform/ph zurueck
```

- Expected: "Version … is now active."
- Back: run the same command again

The games do not switch along with it. If NORDLOT then reports "Unavailable", or the fault is in a game, also restore that game's previous version:

```sh
/home/root/paperhub/games-platform/ph modul-zurueck ch.paperhub.nordlot
```

- Expected: "Earlier version active."
- Back: run the same command again

After a reMarkable firmware update, PaperHub first requires the device test again.

## Managing games

Show version, state and installed games without changing anything:

```sh
/home/root/paperhub/games-platform/ph status
```

Add or update a game (`DATEI.tgz` stands for your module file):

```sh
/home/root/paperhub/games-platform/ph modul-installieren /home/root/DATEI.tgz
```

- Confirm the prompt only if you trust the source. The module runs with root privileges during the installation test and in the game.
- Expected: "Installed:" followed by name, ID and version
- Back: `ph modul-zurueck KENNUNG` (`KENNUNG` is the module ID), for a new game `ph modul-entfernen KENNUNG`

Remove a game:

```sh
/home/root/paperhub/games-platform/ph modul-entfernen ch.paperhub.nordlot
```

- Expected: "Removed. Saved games are kept in …"
- Back: reinstall the game. The complete package contains all nine games.

## Uninstalling

Remove the program and games, keep saved games and settings:

```sh
/home/root/paperhub/games-platform/ph deinstallieren
```

- Expected: "Removed. Kept: …"
- Back: reinstall the package, the saved games are then there again

Delete everything including saved games (cannot be undone):

```sh
/home/root/paperhub/games-platform/ph deinstallieren alles
```

- Expected: "Completely removed."
- Back: none. A new installation starts without saved games

## If something does not work

| Message | Meaning and solution |
| --- | --- |
| "Firmware … is not approved yet" | Run the device test first |
| "Approve PaperHub despite these issues?" | The device test found a problem with input or cleaning, described above it. Decline with Enter and repeat the test. `y` only if you can live with the problem |
| "Please end smart-refresh … first" | End the other tool in its session with Ctrl+C |
| "A firmware update is pending" | Restart the tablet normally so that the update completes. Then run the device test |
| "cannot be stopped safely" | Nothing was started. Restart the tablet and try again |
| "Program files are damaged" | Transfer and install the package again |
| "Self-test failed" | Nothing was changed. The reason is in the lines directly above |
| "Standby not available" | The Marker, touch or power button cannot be read. Restart the tablet, otherwise use `ph start` over SSH |
| `ph status` reports "Last start: failed" | The reason follows it. It remains until a start succeeds |
| A card shows "Unavailable" | The reason is on the card. Reinstall the game or restore the previous version |

Duration of the individual phases of the last start, for example if it took long:

```sh
/home/root/paperhub/games-platform/ph zeiten
```

Latest messages (without game content):

```sh
/home/root/paperhub/games-platform/ph protokoll 80
```
