# PaperHub Games

PaperHub is an offline game library for the **reMarkable Paper Pro**. The games are designed for the colour E Ink screen and for use with a finger or the Marker. The hub offers an English and a German interface (it starts in English; German can be selected in the settings), favourites and local saved games. While you play, the usual reMarkable interface is paused. It takes over again when you leave.

> **Install and use at your own risk.** PaperHub is an independent project without any support from reMarkable. Enabling developer mode triggers a factory reset, deletes local files and disables software authenticity checks. Back up your files and check that synchronisation has completed before you begin. PaperHub runs with root privileges. Only install packages from sources you trust.

## Compatibility

The only supported model is the **reMarkable Paper Pro (Ferrari)**. The Paper Pro Move, Paper Pure, reMarkable 1 and reMarkable 2 are not supported.

**Requires reMarkable Paper Pro with firmware 3.30.0.121 or newer.** PaperHub triggers screen refreshes through the display library of this firmware. Versions newer than 3.30.0.121 have not been tested.

The reference firmware is **3.30.0.121 with Qt 6.10.3**. The [test status](docs/TEST-STATUS.md) lists the versions that have been checked and the device tests that are still outstanding. Run the guided device test on your firmware before first use. A firmware update may make a reinstallation necessary.

## Games

The complete package contains all nine games. Multiplayer games are played locally on the same tablet.

| Game | Players | In short |
| --- | --- | --- |
| [NORDLOT](docs/NORDLOT.md) | 2 | Battleship with hidden fleet placement and passing the tablet between players. |
| [LANDMARKS](docs/LANDMARKS.md) | 1–4 | Lay out a landscape, build places and connect trade routes. Also against the computer. |
| [WASTELAND](docs/WASTELAND.md) | 1 | Role-playing game with expeditions, tactical battles and a base you can expand. |
| [IRON WALL](docs/IRON-WALL.md) | 1–2 | Turn-based tank duels with a solo campaign and local duels. |
| [SUMMIT CHESS](docs/SUMMIT-CHESS.md) | 1 | Chess against computer opponents with several difficulty levels. |
| [Solitaire](docs/SOLITAIRE.md) | 1 | Klondike with four foundation piles from ace to king. |
| [Sudoku](docs/SUDOKU.md) | 1 | Three difficulty levels, enter digits by handwriting or with the number pad. |
| [Tidal Watch](docs/TIDAL-WATCH.md) | 1 | Minefield puzzle in which the four directly adjacent squares count. |
| [Turning Stones](docs/TURNING-STONES.md) | 2 | Trap and flip your opponent's stones, as a single game or a series. |

<img src="docs/screenshots/paperhub-bibliothek.png" alt="PaperHub game library" width="300"> <img src="docs/screenshots/paperhub-iron-wall.png" alt="A duel in IRON WALL" width="520">

*Game library and a duel in IRON WALL, rendered on a PC with the PaperHub interface.*

> **Known gap in the English interface:** menus and library are in English, but parts of the in-game text, especially in WASTELAND, still appear in German. Translations are being completed.

## Installation

### 1. Set up developer mode and USB SSH

1. Back up your documents and check that you can get back into your reMarkable account. If developer mode is already enabled, go straight to step 3.
2. On the tablet, open **Settings → General → Software**, tap your software version and choose **Advanced → Developer mode**. Read the notes, confirm the factory reset with your device passcode and complete the setup after the restart. [Instructions from reMarkable](https://support.remarkable.com/articles/Knowledge/Developer-mode)
3. Open **Settings → General → Help → About → Copyrights and licenses → GPLv3 Compliance**. It shows the SSH user `root` and the device-specific SSH password. Enter this password only at the SSH prompt. [SSH credentials at reMarkable](https://support.remarkable.com/articles/Knowledge/Developer-mode)
4. Connect the tablet to your computer with a USB-C data cable. Open PowerShell on Windows or a terminal on macOS/Linux. The USB address of the tablet is `10.11.99.1`.

### 2. Transfer and install the complete package

Download **`PaperHub-Games-1.6.1.tgz`** and **`PaperHub-Games-1.6.1.tgz.sha256`** from [GitHub Releases](https://github.com/lucca93/PaperHub/releases). Open the terminal in your download folder and copy both files to the tablet.

```sh
scp PaperHub-Games-1.6.1.tgz PaperHub-Games-1.6.1.tgz.sha256 root@10.11.99.1:/home/root/
ssh root@10.11.99.1
```

If `scp` fails because of a missing SFTP subsystem, repeat the copy command with `scp -O`. Once you are logged in over SSH, this one line is enough for PaperHub and all nine games.

```sh
( set -e; cd /home/root; paket=PaperHub-Games-1.6.1; sha256sum -c "$paket.tgz.sha256"; ordner=$(mktemp -d /home/root/.paperhub-install.XXXXXX); trap 'rm -rf "$ordner"' EXIT; tar -xzf "$paket.tgz" -C "$ordner"; sh "$ordner/$paket/installieren.sh" )
```

The package checks itself during installation and leaves the reMarkable interface running while it does so. Afterwards you can delete the two transferred files from `/home/root`.

### 3. Test the display and enable the five-finger gesture

Close all documents on the tablet. Run the device test in the SSH session, confirm the prompt and follow the instructions on the screen. Answer the yes/no prompt with `y` for yes.

```sh
/home/root/paperhub/games-platform/ph test && /home/root/paperhub/games-platform/ph bereit
```

From then on, close your document before playing. Hold **five spread fingers still on the screen for about three seconds** until the game library appears. You can unplug the cable once the gesture has been enabled. After the tablet restarts, enable the gesture again with `/home/root/paperhub/games-platform/ph bereit`.

## Returning, updating and uninstalling

- **Back to reMarkable** is selected in the library. If the interface hangs, hold the power button for about three seconds. Over SSH, `/home/root/paperhub/games-platform/ph rettung` (rescue) is also available.
- **Updating PaperHub** works like the first installation, with the new package and its checksum file. Exit PaperHub first and use the version number of the new package in the commands. Saved games and settings are kept during installation.
- **After a reMarkable update**, run `ph test` again and re-enable the gesture. If PaperHub is missing or the test does not pass, check the release notes for your firmware. You may need a newer package or have to reinstall PaperHub.
- **To remove** PaperHub, use `/home/root/paperhub/games-platform/ph deinstallieren`. Saved games and settings are kept. `deinstallieren alles` also deletes this data permanently.

The [user guide](docs/USER-GUIDE.md) explains the other SSH commands, individual game packages and how to return to the previous version.

## Development and bug reports

- [Build and tests](docs/BUILD.md) · [Architecture](docs/ARCHITECTURE.md) · [Developing your own games](docs/DEVELOPMENT.md)
- You can report bugs in [GitHub Issues](https://github.com/lucca93/PaperHub/issues). State the tablet model, firmware and PaperHub version, the steps leading to the problem and the relevant error message. Before sharing logs, remove credentials, serial numbers, IP addresses and names.
- For security problems, see the [security policy](SECURITY.md).

The project's own code and game content are under the [MIT license](LICENSE). The [test fonts](tests/fonts/README.md) are covered by the SIL Open Font License.
