# Measurements

As of 30.12.2026. "Old" is the platform before the changes (1.3.0), "new" is 1.4.0. **On the Paper Pro there is so far only one measured complete start, otherwise only measurements without the display.** PC values only show the difference between the two states, not the behaviour of the tablet.

## Start time

| Measurement | Where | Result |
| --- | --- | --- |
| Gesture to library, before 1.4.0 | Paper Pro | about ten seconds, two starts, observed by hand |
| Gesture to library, 1.4.0 | Paper Pro | 10.24 s, **one** start on 30.12., read with `ph zeiten`, self-test carried over |
| Self-test without display, eight games, ten runs each, alternating | Paper Pro | old 3.57 s (3.55 to 3.59), new 3.28 s (3.27 to 3.53), median |
| The same self-test, first run without cache | Paper Pro | old 5.88 s, new 5.61 s |
| Self-test of the program, unpacked modules without checksums, eight runs each | PC | old 2.29 s, new 1.69 s (median) |
| Self-test with packed modules, ten runs each | PC | old 17.7 s, new 18.2 s (median), range 12 to 38 s: no difference discernible, the PC varies too much |

What 1.4.0 saves at start:

1. The self-test ends without the fixed wait of 0.4 s.
2. On a repeated start of the same state the self-test is skipped entirely. `ph` still checks the firmware and checksums, the program the files of the games. `PH_PRUEFEN=voll` forces the full test. On the tablet this is about 3.3 s less on a repeated start than with the full test, and about 3.6 s less than with 1.3.0.

The goal of the action plan, a median 30 % shorter, has **not been reached, as far as can be measured**: the one measured start with 1.4.0 took 10.24 s, as long as the roughly ten seconds previously observed by hand. One start is not a median, and the comparison figure is an estimate. Where the time went in this start:

| Phase | Duration |
| --- | --- |
| Gesture detected until handover to the session service | 0.39 s |
| Stop the reMarkable interface | 2.49 s |
| Start the program | 1.19 s |
| Check the games | 1.80 s |
| Load the interface | 2.05 s |
| First image on the E Ink | 2.24 s |
| Ready | 0.08 s |

This is how to measure on the tablet, at least ten times per state, with the first start after powering on separate from the repeated ones:

```sh
/home/root/paperhub/games-platform/ph start
/home/root/paperhub/games-platform/ph zeiten
```

`ph zeiten` only exists from 1.4.0. The figures before the change can therefore only be approximated on the tablet with `PH_PRUEFEN=voll`.

## Memory and idle

On the PC without display, software renderer, library with the same eight games. Four runs per state, median. The first run is not counted because the program was still loading during measurement.

| Value | old | new |
| --- | --- | --- |
| Working set | 48.3 MB | 50.2 MB |
| Private memory | 36.4 MB | 38.2 MB |
| CPU time in ten seconds of idle | 0 ms | 0 ms |

1.4.0 needs about 2 MB more, among other things for the settings page and the new images. It does not compute while idle. On the Paper Pro, 69 MB were measured with an earlier version without the display; for 1.4.0 this is open.

The waiting gesture service of 1.4.0 occupies 21.3 MB in two threads on the Paper Pro and used no measurable clock ticks in 30 seconds without a touch. There is no comparison value for 1.3.0.

## Size

| File | 1.3.0 | 1.4.0 |
| --- | --- | --- |
| Program for ARM64 | 228,400 bytes | 257,064 bytes |
| Installation package | 158,257 bytes | 175,314 bytes |
