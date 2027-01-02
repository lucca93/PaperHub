# Test status

As of 30.12.2026, firmware 3.30.0.121, Qt 6.10.3. Four levels:

- **PC**: checked on Windows, with the same QML and the same rules, image by the software renderer
- **Mock**: run on the Paper Pro, but without the display and with a stand-in service instead of Xochitl
- **Paper Pro**: on the real display with the original interface stopped
- **Open**: not yet checked

## Power saving during sleep (1.6.1)

Not yet measured on the Paper Pro. The cause of the drain is derived from the code and from reports about other reMarkable tools, not from a measurement.

| Item | Level | Result |
| --- | --- | --- |
| `tests/device/energie.sh`: switching off and back on, Marker kept without a power button, Wi-Fi that was off stays off, retry, end of session | Linux PC, dummy device files and dummy `csl` | 12 of 12 passed |
| C++ test `powerSaving`: script only after the sleep screen, again on waking, not at all when woken in time | Linux PC | passed |
| Whether `inhibited` and `power/wakeup` exist for the Elan devices and touch and Marker work again after waking | Open | |
| `csl wifi -p off` and `on` from the PaperHub service | Open | |
| Battery drain over a night asleep, compared with reMarkable | Open | |

## Release pre-check for PaperHub 1.5.0

The firmware `3.30.0.121` and the model `reMarkable Ferrari` were read directly on the Paper Pro. The ARM64 build passes the check of 403 library symbols. The rule test run passed 1,065 cases. On the PC, 52 C++ and five native integration test cases also passed.

The Qt Quick suite passed 1,188 cases in the parallel run. Two LANDMARKS tests for the advisor reached their time limit there and then passed in individual runs. This covers all 1,190 cases. The six Windows tests for exiting also passed after a repeat of one time-limit case. The program with an endlessly computing worker ended in the individual run after 6.6 seconds with exit code 0.

On the Paper Pro, 53 package checks passed with a program mock, including installation, upgrade, return to the previous version, unchanged saved games and the rejection of damaged archives and hard links.

The finished complete package was installed on the Paper Pro into its own temporary data folder. The checksum matched, all nine games were installed and passed `ph pruefen` with Qt 6.10.3. The running session kept its process ID.

The public source code and the new build were checked for private data. Earlier development archives with local build paths remain outside the public source code release. The visible device test for this release, including the real five-finger gesture, the Marker and the return to reMarkable, is outstanding.

## Development build on the tablet (30.12.2026, 13:22)

On the tablet with LANDMARKS 1.2.1, NORDLOT 1.2.0, WASTELAND 1.2.0, IRON WALL 1.4.0, SUMMIT CHESS 1.2.0, Solitaire 1.3.0, Matchsticks 1.2.0 (a test game, not part of this repository), Tidal Watch 1.3.0, Turning Stones 1.3.0. Previous version 1.4.0. Built from the project state of 12:45; later changes to `src/`, `device/` and Sudoku are not included. Nothing has been tried on the display.

| Item | Level | Result |
| --- | --- | --- |
| C++ tests, integration, clean exit | PC | 52 of 52, 5 of 5, passed |
| Rule tests | PC | 1057 of 1058. `eisenwall-grenzen.test.mjs` still expected version 1.3.0 |
| Interface tests | PC | 732 of 733 test functions passed in the full run, completed only after the installation. "Landmarken::test_pauseEverywhere" failed at the time limit on a busy PC and passed individually afterwards |
| Self-test, nine games, `ph pruefen` | Paper Pro, without display | passed |
| Saved games and settings (18 files) | Paper Pro, without display | unchanged |

## Previous state: PaperHub 1.4.0 (30.12.2026)

Installed on the tablet since 30.12.2026, previous version 1.3.0. **Nothing has been tried on the display.** Measurements are listed separately in [MEASUREMENTS.md](MEASUREMENTS.md).

| Item | Level | Result |
| --- | --- | --- |
| C++ tests: saving, modules, gesture, power button, front light, sleep timeout, settings file | PC | 51 of 51 passed |
| Clean exit, rule tests | PC | passed, 1054 rule tests |
| Interface tests with simulated device services, including library with 0, 1, 7, 8, 15 and 30 games, favourites, settings, double taps, touching down while going to sleep, leaving without a saved state | PC | 644 test functions, 640 passed in the full run. Four in IRON WALL, chess and LANDMARKS failed on a fully loaded PC and then passed individually; "Schach::test_leaveWhileThinking" also failed in the first individual run and then passed three times |
| Integration with the real C++ services | PC | 5 of 5 passed |
| Tablet program for ARM64, required libraries and symbols | PC | built, 386 symbols checked |
| Package `PaperHub-Games-1.4.0.tgz` | PC | 29 checksums match, scripts with Unix line endings |
| Shell scripts `installieren.sh`, `ph`, `sitzung.sh` and `tests/device/geste.sh` with `sh -n` | Paper Pro, without display | no syntax errors |
| Update from 1.3.0: package check, self-test, all eight games, `ph pruefen`, `ph status` | Paper Pro, without display | passed. Saved games and settings (17 files) unchanged |
| `ph bereit` | Paper Pro, without display | gesture service from 1.4.0 running, touch and Marker reported |
| Start, end and way back with the scripts from 1.4.0, `ph zurueck` (`tests/device/paket.sh`) | Open | |
| 30 valid gestures, no trigger with fewer fingers, reasons in `ph status` | Open | |
| Real power button, start and operation without a cable | Open | |
| Start phases with `ph zeiten`, at least ten starts | Open | |
| Library, star, settings, tappable brightness, double taps, colours and ghosting on the display | Open | |

## Games after alignment with the guidelines (30.12.2026)

Installed on the tablet since 30.12.2026: NORDLOT 1.1.0, SUMMIT CHESS 1.1.0, LANDMARKS 1.1.0, IRON WALL 1.3.0, WASTELAND 1.1.0, Turning Stones 1.2.0, Tidal Watch 1.2.0, Solitaire 1.2.0, Matchsticks 1.1.0 (a test game, not part of this repository). These are the releases **before language selection**; the newer states in the project (interface 1.4) are not installed. `PaperHub-Games-1.4.0.tgz` still contains NORDLOT 1.0.0; reinstalling the platform alone does not change the installed games.

| Item | Level | Result |
| --- | --- | --- |
| Rule tests | PC | 1055 of 1055 passed |
| Interface tests, all `tst_*.qml` in one run | PC | 726 of 726 test functions, 1152 cases passed |
| C++ tests and integration with the real C++ services | PC | 51 of 51 and 5 of 5 passed |
| After the last fixes (IRON WALL, LANDMARKS, WASTELAND): all interface tests of IRON WALL, LANDMARKS, WASTELAND, Turning Stones and the library, as well as the affected rule tests | PC | passed |
| Loading saved games of the previous releases | PC | read logic unchanged, old-save tests only for NORDLOT, SUMMIT CHESS and IRON WALL; open on the tablet |
| IRON WALL 1.3.0, 30.12.2026: 287 rule tests and 305 interface test functions (476 cases) | PC | passed |
| IRON WALL 1.3.0 installed with PaperHub 1.4.0: module test, `ph pruefen`, saved games and settings unchanged. Previous release 1.2.0 via `ph modul-zurueck ch.paperhub.panzerschlacht` | Paper Pro, without display | passed |
| Real saved games and settings from the tablet (18 files) into the new releases and back into the previous ones: no confirmation prompt, no setting lost | PC, with the interface of 1.4.0 | passed for LANDMARKS, NORDLOT, WASTELAND, SUMMIT CHESS, Tidal Watch, Turning Stones |
| The other eight releases installed, `ph pruefen` with nine games, saved games and settings unchanged. Previous release of each game via `ph modul-zurueck` | Paper Pro, without display | passed |
| Menus, settings, pause and final pages on the display: button positions, colours, red borders, cleaning, ghosting | Open | |

The [game guidelines](GAME-GUIDELINES.md) and the documentation of the individual games record the requirements and deviations.

## Battery indicator (1.5.0, on the tablet since 30.12.2026)

| Item | Level | Result |
| --- | --- | --- |
| C++ test `batteryLevel`: broken values, missing folder, re-reading on input and waking, accessory battery | PC | passed |
| Library and layout tests with battery indicator | PC | 55 of 55 test functions |
| All interface tests on the project state with battery indicator and language selection in progress | PC | 728 of 730 test functions in the full run; the two affected test files then passed (86 of 86). The project was changed during the full run, check again before packing |
| Entries under `/sys/class/power_supply`: `max1726x_battery` is chosen, with level and status ("Charging") | Paper Pro, without display | read; the indicator itself did not run there |
| Charge level at the top of the library on the display | Paper Pro | confirmed as correct by the user on 30.12. |
| Indicator in pause, settings and sleep screen on the display, change when plugging and unplugging | Open | |

## Earlier results: device and way back

These entries come from PaperHub 1.0.0 to 1.3.0. They were not repeated for 1.4.0; the section above is authoritative.

| Item | Level | Result |
| --- | --- | --- |
| Program starts, image 1620 × 2160 | Paper Pro | yes |
| Finger and Marker hit | Paper Pro | all five targets with both |
| No duplicate inputs | Paper Pro | ten and ten taps, each counted once |
| Colours | Paper Pro | mode "UI" looks clearest |
| Traces of ships after hiding | Paper Pro | "Nothing" with all four cleaning types |
| Start of installed version 1.0.0 | Paper Pro | yes, Xochitl stopped without a crash, mode "UI" active, game is saved |
| Return via the menu | Paper Pro | yes, Xochitl then runs without errors |
| Xochitl crashes when stopped | Paper Pro | no emergency restart thanks to the protection (occurred once) |
| Return after crash, SIGKILL, hang, start failure, time limit | Mock | yes |
| Return after SSH disconnect, also during the start | Mock | yes, after one to three seconds |
| Return after pulling the USB cable | Mock | simulated, not with a real cable |
| Sleep without CPU time | Mock | 0 ms in ten seconds, 69 MB of memory |
| Installation to `/home/root/paperhub/games-platform` | Paper Pro | yes, check passed, Xochitl kept running |
| Installation, update, way back, uninstallation | Mock | 52 checks each in the test folder and on the real storage |
| Transfer from an iPhone via SFTP in Termius | Open | SFTP service present on the tablet |
| Operation on battery without a cable (`ph start kabellos`) | Open | |
| Gesture after `ph bereit` | Paper Pro | state before 1.4.0: started twice, about ten seconds each until the library appeared. Placing the fingers again during the start is rejected |
| Power button short, long and with a hanging interface | Mock | with simulated button presses, real button open |
| Waking only with button or Marker, not with the finger | PC | with simulated inputs, waking from deep sleep with the real Marker open |
| Palm before the Marker | Mock | with simulated inputs, real hand open |
| Exit without crash, even while a computer opponent is computing | PC and mock | on the PC, 69 of 90 runs crashed before the fix, none of 90 afterwards. On the tablet with PaperHub 1.2.0, 26 of 26 clean |

## Earlier results: game and library

Each entry applies to the versions named in it.

| Item | Level |
| --- | --- |
| Rules: fleets, edges, rotation, errors, turn rules, victory, rematch, saved games | PC |
| Secrecy: same public view with different fleets | PC |
| Continuing from every phase, damaged and newer saves | PC |
| Integration with the real C++ services | PC and mock |
| Faulty modules remain isolated | PC and mock |
| Images of all pages reviewed in colour and greyscale | PC |
| Same card and same banner for every game, even with foreign image formats | PC |
| Shared header `PageHeader`: positions, words, signals, long titles, portrait and landscape. Not yet used in any game at the time of this check | PC |
| Colours per game `GameColors` (interface 1.3): unchanged appearance if not specified, all roles and states, contrast, dark console, platform parts stay untouched. Not yet packed and not used in any game at the time of this check | PC |
| Brightness in the library: steps, sleep, waking, non-writable light | PC, with a simulated front light |
| Brightness on the real front light and restoration after returning to reMarkable | Open |
| A game of NORDLOT with two players on the display | Open |
| IRON WALL 1.0.0: rules, operation, saved games, all pages in colour and greyscale | PC |
| IRON WALL: package check, all eight countries, saving and continuing with the real C++ services, duration and memory (values in `IRON-WALL.md`, section 9) | Mock |
| IRON WALL: installed on PaperHub 1.0.0 on 28.12.2026, checksums and module test passed | Paper Pro, without display |
| IRON WALL 1.1.0 (campaign): rules, all pages in colour and greyscale, complete flows by tapping (three missions with purchase, installation, skill and paint, defeat, tournament, two bosses, abort and continue on every page, duel alongside) | PC |
| IRON WALL 1.1.0: reading old duel saves, same games as 1.0.0, switching between duel and campaign, newer and damaged campaigns, save errors | PC |
| IRON WALL 1.1.0 with PaperHub 1.2.0, 29.12.2026: package check, module test, duration of the pages, computing time of the opponents (0.1 to 0.3 s per action), memory (at most 373 MB), ended ten times while an opponent was computing, everything from a test folder (values in `IRON-WALL-CAMPAIGN.md`, sections 16 and 18) | Paper Pro, without display |
| PaperHub 1.2.0, LANDMARKS 1.0.0 and IRON WALL 1.1.0, 29.12.2026: installed, `ph pruefen` with all five games passed, gesture readiness from 1.2.0 active, previous version 1.0.0 | Paper Pro, without display |
| PaperHub 1.3.0: 47 C++ tests, clean exit, 534 rule tests, check of the tablet program | PC |
| Start of PaperHub 1.3.0, power button and Marker for waking (also from deep sleep), brightness on the display | Open |
| IRON WALL 1.1.1, 29.12.2026, with PaperHub 1.3.0: kill as part of the objective in the twelve missions with a round objective, waiting alone no longer wins (0 of 1920 battles), battles from 1.1.0 continue under the old rule, all rule and interface tests | PC |
| PaperHub 1.3.0, LANDMARKS 1.0.1 and IRON WALL 1.1.1, 29.12.2026: installed, package check, module test and `ph pruefen` with all five games passed, gesture readiness from 1.3.0 active, previous version 1.2.0 | Paper Pro, without display |
| IRON WALL 1.2.0, 29.12.2026, with PaperHub 1.3.0: setting "Direct shooting" for duel and campaign, switching between main and secondary weapon with one tap, all rule and interface tests | PC |
| IRON WALL 1.2.0: package check and module test on the tablet | Open |
| IRON WALL 1.2.0: campaign on the display, colours, ghosting, finger and Marker | Open |
| IRON WALL: two-player game, colours, ghosting, finger, Marker and palm on the display | Open |
| WASTELAND 1.0.0, 29.12.2026: 507 rule tests, 69 interface test functions, 24 complete playthroughs with test players on "Normal", all pages in colour and spot-checked in greyscale, two independent reviews, findings fixed | PC |
| WASTELAND 1.0.0, delivered package, 29.12.2026: 418 views checked for faulty texts without complaint, starting, page changes, actions, saving with a full library and enemy turn with the real C++ services (values in `WASTELAND.md`, section 7) | Mock |
| WASTELAND: expedition on the display, colours, ghosting, finger, Marker and palm | Open |
| IRON WALL 1.2.0, WASTELAND 1.0.0, Solitaire 1.0.0 and Tidal Watch 1.0.0, 29.12.2026, with PaperHub 1.3.0: 1054 rule tests (PC), installed, package check, module test and `ph pruefen` with all eight games passed. Replaces the entries that list installation or package check of these games as open | Paper Pro, without display |
| Solitaire 1.1.0 and Tidal Watch 1.1.0, 29.12.2026: 1054 rule tests (PC), installed, package check, module test and `ph pruefen` passed | Paper Pro, without display |
| LANDMARKS 1.0.0, 28.12.2026: 151 rule tests, 129 interface test functions, including complete games, chronicle, map of the day, advice, undo, damaged and newer saves, save errors, pause and sleep during the computer's move, longest names | PC |
| LANDMARKS: all 94 views in colour and greyscale, four independent reviews, findings fixed | PC |
| LANDMARKS: the game tests also run from the finished packages PaperHub 1.2.0 and LANDMARKS 1.0.0. 809 checksums match | PC |
| LANDMARKS: package check, module test, duration, memory, saving and continuing with PaperHub 1.2.0 and the real C++ services (values in `LANDMARKS-STRUCTURE.md`, section 11) | Mock |
| LANDMARKS 1.0.1, 29.12.2026, aligned with the shared guidelines: 151 rule tests and 130 interface test functions. Five failed in the first run and passed on repetition: four at the advice time limit on a fully loaded PC, one at a wrong new test step. 94 views created, changed pages spot-checked in colour. Not checked on the tablet | PC |
| LANDMARKS: game on the display, colours, ghosting, finger, Marker and palm | Open |
| Turning Stones 1.0.0, 28.12.2026. All five rule tests passed, including an independent check of the moves and enclosed stones in 96 complete games | PC |
| Turning Stones. 12 cases in the shell passed, including a whole game with simulated inputs, restoring, profiles, series and layout. Pages checked in colour and greyscale as an overview, classic board at original size and library preview at 260 × 182 | PC |
| Turning Stones. Isolated run under Qt with the real storage services in a temporary folder. Board with twelve rows, move, continuing, time expiry, profile, second series game and review checked | Paper Pro, without display |
| Turning Stones. Checksum, single installation, module test and start of the library with PaperHub 1.0.0 on firmware 3.30.0.121 successful | Paper Pro |
| Turning Stones. A short test confirmed working inputs with finger and Marker and a clear image on the device. Saved game and backup were present after the test | Paper Pro |
| Turning Stones 1.1.0, 28.12.2026. Five rule tests and 13 cases in the shell passed. All five designs compared with played positions in colour and greyscale, including the contrast of the copper-coloured stones on slate | PC |
| Turning Stones 1.1.0. Module updated individually and library restarted. Checksums of the saved game, the backup and the settings identical before and after the update | Paper Pro |
| Turning Stones 1.1.0. Visual check of the new colours and ornaments on the real display | Open |
| Turning Stones. Long-term test of the colour effect and ghosting over a whole game, palm and systematic check of quick double taps on every button | Open |

## Running device tests

The scripts under `tests/device` only work in `/tmp` and `/run` and use stand-in services. Xochitl keeps running. With `PH_ORT=/home/root`, `paket.sh` additionally runs on the real storage.

Preparation, after a complete `tools\build.ps1`, on the PC in the project folder:

```powershell
$ziel = "root@10.11.99.1"
$version = [regex]::Match((Get-Content CMakeLists.txt -Raw), 'PaperHubGames VERSION ([\d.]+)').Groups[1].Value
$paket = "PaperHub-Games-$version"
ssh $ziel "mkdir -p /tmp/ph-t/neu /tmp/ph-t/echt"
scp "dist\$paket.tgz" device\ph device\sitzung.sh device\installieren.sh (Get-ChildItem tests\device\*.sh).FullName "$env:PAPERHUB_TC\build\ferrari\tests\tst_core" "${ziel}:/tmp/ph-t/neu/"
ssh $ziel "cd /tmp/ph-t/neu && tar -xzf $paket.tgz && PH_BASIS=/tmp/ph-t/echt/ziel sh $paket/installieren.sh"
```

Then on the tablet in `/tmp/ph-t/neu`, `BASIS` is `/tmp/ph-t/echt/ziel`. Finally `rm -r /tmp/ph-t`.

| Script | Checks |
| --- | --- |
| `rueckweg.sh` | return in all failure cases |
| `notnetz.sh sitzung.sh` | protection against the emergency restart |
| `paket.sh . [BASIS/current/paperhub BASIS/current/ui]` | installation, update, modules, uninstallation, optionally with the real program |
| `energie.sh` | what is switched off during sleep and that it comes back, with dummy device files; also runs on the PC |
| `betrieb.sh BASIS` | real program in the background: sleep, crash, hang, rescue |
| `geste.sh BASIS [seconds]` | five-finger gesture with real fingers, starts nothing |
| `ssh-abbruch.ps1 [-Terminal]` | hard connection loss, runs on the PC |
| `QT_QPA_PLATFORM=offscreen ./tst_core` | native services on the tablet, including power button and palm |

## Tidal Watch 1.0.0

PC: four rule tests with 300 fields in total. Qt 6.10.3 with a shell mock: six test cases passed, including a complete win by tapping, leaderboard after restart, continuing, damaged and newer save as well as save errors. Module packed. Tablet, Marker, ghosting and double-tap lock on the device open.

## Solitaire 1.0.0

Module `ch.paperhub.solitaer`, PaperHub 1.3. On the PC, five rule tests and eight cases in the Qt 6.10.3 shell with mocked services passed. These include a complete shuffled game by tapping only, continuing, undo, pause, restart, completion and save errors. The rules check 120 shuffles. The views were rendered in portrait, the banner checked at library size.

Open on the Paper Pro: installation, finger and Marker input, double-tap lock, colours, cleaning interval and achievable speed. Details in [SOLITAIRE.md](SOLITAIRE.md).

## Tidal Watch 1.1.0

Four rule tests and seven test cases in the Qt shell with mocks passed. Design selection and continuing with the compass are covered. PC previews checked in colour and greyscale. Checking colours, afterimages and input on the device is open.

## Solitaire 1.1.0

On the PC, five rule tests and nine interface cases with Qt 6.10.3 and mocked services passed. Checked among other things: the complete tap-only game, the selection of both motifs, the return from pause and keeping the selection after a restart. The pages were viewed in colour and greyscale. The contents of the unpacked module match the source files. Checking readability, input and ghosting on the Paper Pro is outstanding.

## Language selection (interface 1.4)

On the PC, 1,055 existing rule tests passed. Qt Quick 6.10.3 with mocked services checked switching between German and English, the game library, the pause menu and the start of all nine games with the same language setting. The catalog tests also cover existing saved-game displays and the placeholders of dynamic texts. All nine modules could be packed. The native build and the test on the Paper Pro are outstanding.

## English localisation and text fitting (PaperHub 1.5.1)

Qt Quick 6.10.3 with mocked services checked English descriptions and categories on all nine library cards, language switching, and starting every game in English. NORDLOT completed all four English layout scenarios with long names. The WASTELAND checks covered all six origins and the early, middle and late views. Additional checks covered the English rules, setup, calendar and results of LANDMARKS, the IRON WALL skill tree with wide names in both languages, the SUMMIT CHESS rules, and the bilingual layouts of Solitaire, Sudoku, Tidal Watch and Turning Stones.

The rule suite ran 1,065 tests. The WASTELAND item-view test that initially failed passed on rerun after the existing text field was restored alongside the data for translated set effects. The catalog regression tests cover old summaries, display-ready placeholders and non-breaking characters. The Windows native tests passed, and the ARM64 build passed the library and symbol checks. The complete 1.5.1 package and all nine module archives passed checksum verification. The Paper Pro display and Marker checks are open.

## English wording review (PaperHub 1.5.2)

Reviewed English navigation labels, workshop actions, rules and status messages in context. The Qt Quick regression test opens the IRON WALL workshop from the English garage and checks the loadout instructions and both layouts. The English library smoke test opened all nine games. The SUMMIT CHESS rules and layout checks and the Solitaire, Sudoku, Tidal Watch and Turning Stones suites passed on the PC. The ARM64 build and checksums of the application and all nine modules were verified. The Paper Pro display check is open.

## English review of the remaining eight games (PaperHub 1.5.3)

The PC review inspected rendered English setup, rules, play and result screens using the game-specific Qt Quick scenarios. Dynamic strings were checked separately in NORDLOT deployment, the LANDMARKS campaign books and chapter setup, WASTELAND research, provisions and expedition screens, and SUMMIT CHESS draw rules. Solitaire uses the same term for the stock on the board and in the rules. Sudoku explains clues and boxes, Tidal Watch names its board themes, and Turning Stones translates the time and series options. The targeted Node tests and Qt Quick scenarios passed. Paper Pro display testing is open.

## Adjustable screen refresh

Qt Quick 6.10.3 with mocked services checked the four cleaning levels, the input block when a refresh is skipped and the important cleanings when switching games and sleeping. The thorough NORDLOT cleaning is complete even with "Important only" and with interrupted switches. The scheduled LANDMARKS tile cleaning follows the selection. The settings sheet fits in German and English, even with error messages visible. LANDMARKS 1.2.1 could be packed. The effect on response time and afterimages on the Paper Pro is outstanding.

## Sudoku 1.0.0

On the PC, seven rule tests for Sudoku and the eight platform language tests passed. Checked among other things: the unique solutions of all 15 templates and 24 permutations, the easy puzzles without guessing, duplicates, undo, save validation and the recognition of single-stroke and multi-stroke digits.

Qt Quick 6.10.3 with mocked services passed 15 cases. A whole game was solved via the number pad. The tests cover simulated handwriting, unclear shapes, pause with a started digit, continuing after a new start of the shell, undo, restart, save errors, the block against a quick second tap, as well as German and English. The six views were viewed in colour and greyscale. The banner was checked at 260 × 182 px. All 14 module files in the package match their sources and checksums.

The additional project-wide rule test run was ended without a result. On the Paper Pro, installation, recognition of real handwriting, finger and Marker, palm, double-tap lock, colours and ghosting are open. Operation and structure are described in [SUDOKU.md](SUDOKU.md).
