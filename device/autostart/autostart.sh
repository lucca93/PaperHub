#!/bin/sh
# Call on the tablet: sh autostart.sh einbauen | ausbauen | zeigen
# Creates three entries in the system area (two files, one link) or removes them again.
# Existing firmware files are never changed. PROBE=/folder rehearses in a folder instead of in the system.
set -u
umask 022
hier=$(cd "$(dirname "$0")" && pwd -P)
PROBE=${PROBE:-}
ziel=$PROBE/usr/lib/systemd/system
verweis=$ziel/timers.target.wants/paperhub-autostart.timer
namen='paperhub-autostart.service paperhub-autostart.timer'

ende() { echo "$*" >&2; exit 1; }
schliessen() { [ -n "$PROBE" ] || { sync; mount -o remount,ro /; } || echo 'Warning: the system partition is still writable. Please restart the tablet.' >&2; }
oeffnen() {
    trap schliessen EXIT
    trap 'exit 1' HUP INT TERM
    [ -n "$PROBE" ] || mount -o remount,rw / || ende 'The system partition cannot be opened for writing. Nothing was changed.'
}
entfernen() { rm -f "$verweis"; for n in $namen; do rm -f "$ziel/$n"; done; }

case "${1:-}" in
einbauen)
    for n in $namen; do
        [ -s "$hier/$n" ] || ende "File missing: $n"
        [ ! -e "$ziel/$n" ] || ende 'The entry already exists. Remove it first (ausbauen).'
    done
    [ -d "$ziel/timers.target.wants" ] || ende 'Unexpected firmware layout. Nothing was changed.'
    for datei in swu_status swu_applied; do
        [ "$(cat "/sys/devices/platform/lpgpr/$datei" 2>/dev/null || echo 0)" = 0 ] || ende 'A firmware update is pending. Please restart first.'
    done
    oeffnen
    for n in $namen; do
        cp "$hier/$n" "$ziel/$n" && chmod 644 "$ziel/$n" && cmp -s "$hier/$n" "$ziel/$n" || { entfernen; ende 'Writing failed, everything was rolled back.'; }
    done
    ln -s ../paperhub-autostart.timer "$verweis" || { entfernen; ende 'Creating the link failed, everything was rolled back.'; }
    [ -n "$PROBE" ] || systemctl daemon-reload
    echo 'Installed. Takes effect from the next restart, about 90 seconds after booting.' ;;
ausbauen)
    [ -n "$PROBE" ] || systemctl stop paperhub-autostart.timer 2>/dev/null
    oeffnen
    entfernen
    [ -n "$PROBE" ] || systemctl daemon-reload
    echo 'Removed. The gesture stays active until the next restart.' ;;
zeigen)
    ls -l "$ziel"/paperhub-autostart.* "$verweis" 2>/dev/null || echo 'No entry present.' ;;
*) ende 'Usage: sh autostart.sh einbauen | ausbauen | zeigen' ;;
esac
