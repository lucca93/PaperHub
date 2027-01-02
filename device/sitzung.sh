#!/bin/sh
# PaperHub Games: session service. Sourced by "ph" or called by systemd.
#
# The way back to the original interface lies entirely with systemd (PID 1):
#   Conflicts=  stops the interface when the session starts,
#   OnSuccess=  and OnFailure= start it again after every end.
# This makes the return independent of the game, the start script and the SSH connection.
# Starting the interface by hand automatically ends the session.

PH_UI=${PH_UI:-xochitl.service}
PH_UNIT=${PH_UNIT:-paperhub-platform.service}
PH_WACHE=${PH_WACHE:-paperhub-wache.service}
PH_BEREIT=${PH_BEREIT:-paperhub-bereit.service}
# Start by gesture. While this service is running, systemd does not accept a second one under that name.
PH_START=${PH_START:-paperhub-start.service}

zustand() { systemctl is-active "$1" 2>/dev/null || :; }

# The firmware's emergency net: if the interface is considered failed, the tablet reboots
# (OnFailure=emergency.target). But Xochitl can also crash while being stopped properly, and
# then the reboot would hit the takeover. Dependencies cannot be removed in systemd with a drop-in
# file. So, only for the duration of the stop, a copy of the definition without OnFailure applies.
# It lives under /run, the originals stay untouched, a reboot removes it in any case.
NETZ_MARKE='# PaperHub: flüchtige Kopie ohne OnFailure'
notnetz_an() {
    # While the interface is still stopping, the protection has to stay in place.
    n=0
    while [ "$(zustand "$PH_UI")" = deactivating ] && [ "$n" -lt 600 ]; do n=$((n+1)); sleep 0.2; done
    weg=0
    for datei in "/run/systemd/system/$PH_UI" "/run/systemd/system/$PH_UI.d"/*.conf; do
        [ "$(head -n 1 "$datei" 2>/dev/null)" = "$NETZ_MARKE" ] || continue
        rm -f "$datei"; weg=1
    done
    rmdir "/run/systemd/system/$PH_UI.d" 2>/dev/null || :
    [ "$weg" = 0 ] || systemctl daemon-reload
}
notnetz_aus() {
    [ -n "$(systemctl show "$PH_UI" -p OnFailure --value)" ] || return 0
    for datei in $(systemctl show "$PH_UI" -p FragmentPath --value) $(systemctl show "$PH_UI" -p DropInPaths --value); do
        case "$datei" in
            */"$PH_UI") ziel=/run/systemd/system/$PH_UI ;;
            *) ziel=/run/systemd/system/$PH_UI.d/$(basename "$datei") ;;
        esac
        # A foreign file at this location is never overwritten.
        [ ! -e "$ziel" ] || { notnetz_an; return 1; }
        mkdir -p -m 755 "$(dirname "$ziel")"
        { echo "$NETZ_MARKE"; sed '/^[[:space:]]*OnFailure[[:space:]]*=/d' "$datei"; } > "$ziel" || { notnetz_an; return 1; }
        chmod 644 "$ziel"
    done
    systemctl daemon-reload
    [ -z "$(systemctl show "$PH_UI" -p OnFailure --value)" ] && [ "$(zustand "$PH_UI")" = active ] || { notnetz_an; return 1; }
}

# Without Xochitl the tablet falls asleep at once on battery (autosleep), even in the middle of the switch.
# This lock bridges the gaps between Xochitl and PaperHub in both directions and expires
# by itself. On start, PaperHub turns it into a permanent lock of the same name.
wach_bleiben() {
    [ "$PH_UI" = xochitl.service ] || return 0
    echo 'paperhub 120000000000' > /sys/power/wake_lock 2>/dev/null || :
}

# While PaperHub rests, Xochitl is stopped and nobody else switches anything off. Wi-Fi, touch and
# marker would stay powered and drain the battery. Every change is noted in a state file before it is
# made, so that waking up, every end of the session and the next start can undo it.
PH_SYS=${PH_SYS:-/sys}   # both different only for tests
PH_CSL=${PH_CSL:-csl}

sparwert() { # sparwert <state file> <sysfs file> <value while resting>
    alt=$(cat "$2" 2>/dev/null) || return 0
    [ -n "$alt" ] && [ "$alt" != "$3" ] || return 0
    echo "wert $2 $alt" >> "$1" || return 0
    echo "$3" 2>/dev/null > "$2" || :
}

# energie_sparen <state file> [marker]   "marker": the marker stays on and can wake the tablet
energie_sparen() {
    if command -v "$PH_CSL" >/dev/null 2>&1; then
        # The firmware's own tool. Only if Wi-Fi is on, so that waking never switches it on by itself.
        if systemctl is-active --quiet wpa_supplicant; then
            echo wlan >> "$1" && timeout 5 "$PH_CSL" wifi -p off >/dev/null 2>&1 || :
        fi
    else
        for funk in "$PH_SYS"/class/rfkill/rfkill*; do
            [ "$(cat "$funk/type" 2>/dev/null)" != wlan ] || sparwert "$1" "$funk/soft" 1
        done
    fi
    for geraet in "$PH_SYS"/class/input/input*; do
        case "$(cat "$geraet/name" 2>/dev/null)" in
            'Elan touch input') ;;
            'Elan marker input') [ "${2:-}" != marker ] || continue ;;
            *) continue ;;
        esac
        sparwert "$1" "$geraet/device/power/wakeup" disabled
        sparwert "$1" "$geraet/inhibited" 1
    done
}

energie_wecken() { # energie_wecken <state file>
    [ -f "$1" ] || return 0
    offen=
    while read -r art ziel alt; do
        case "$art" in
            wert) echo "$alt" 2>/dev/null > "$ziel" || : ;;
            wlan) timeout 5 "$PH_CSL" wifi -p on >/dev/null 2>&1 || offen=wlan ;;
        esac
    done < "$1"
    # Wi-Fi that could not be switched on stays noted for the next attempt.
    if [ -n "$offen" ]; then echo "$offen" > "$1"; else rm -f "$1"; fi
}

# sitzung_starten <script path> <log> <seconds until forced end or 0> <start attempts> <command> [arguments]
# The unit file lives under /run and disappears at the next reboot of the tablet.
sitzung_starten() {
    skript=$1; log=$2; grenze=$3; versuche=$4; shift 4
    case "$(zustand "$PH_UNIT")" in inactive|failed|unknown) ;; *) echo 'PaperHub is already running.' >&2; return 1 ;; esac
    dauer=infinity
    [ "$grenze" = 0 ] || dauer=${grenze}s
    # With a time limit or only one attempt, systemd must not restart. Otherwise the session
    # would start over after the time ran out instead of returning to reMarkable.
    neustart=on-failure
    if [ "$grenze" != 0 ] || [ "$versuche" = 1 ]; then neustart=no; fi
    befehl=
    for teil in "$@"; do befehl="$befehl \"$teil\""; done
    mkdir -p /run/systemd/system
    cat > "/run/systemd/system/$PH_UNIT" <<EOF
[Unit]
Description=PaperHub Games
Conflicts=$PH_UI
After=$PH_UI
OnSuccess=$PH_UI
OnFailure=$PH_UI
StartLimitIntervalSec=${PH_FENSTER:-900}s
StartLimitBurst=$versuche

[Service]
Type=notify
NotifyAccess=main
ExecStartPre=/bin/sh $skript notnetz $PH_UI
ExecStart=$befehl
ExecStopPost=/bin/sh $skript danach $PH_UI
EnvironmentFile=-${PH_UMGEBUNG:-/dev/null}
TimeoutStartSec=${PH_STARTZEIT:-60}s
TimeoutStopSec=10s
WatchdogSec=${PH_HERZSCHLAG:-45}s
RuntimeMaxSec=$dauer
Restart=$neustart
RestartMode=direct
RestartSec=1s
RestartPreventExitStatus=3 SIGTERM
KillMode=control-group
LimitCORE=0
UMask=0077
StandardOutput=append:$log
StandardError=append:$log
EOF
    chmod 644 "/run/systemd/system/$PH_UNIT"
    systemctl daemon-reload || return 1
    # The start-limit counter has to be empty before every takeover. Otherwise
    # the fourth start within ten minutes triggers the tablet's emergency reboot.
    systemctl reset-failed "$PH_UI" "$PH_UNIT" 2>/dev/null || :
    notnetz_aus || { echo 'The interface cannot be stopped safely. Nothing was started.' >&2; return 1; }
    # Ctrl+C or a dropped connection up to here: do not stop anything in the first place.
    [ "${abbruch:-0}" = 0 ] || { notnetz_an; return 1; }
    wach_bleiben
    systemctl start "$PH_UNIT"; ergebnis=$?
    notnetz_an      # Normal case: already done by ExecStartPre
    return $ergebnis
}

# Watches a session bound to SSH. Runs as its own service.
# wache <PID of the SSH shell> <start time of the PID> <state file of the USB controller or -> [waiting time]
# With a waiting time (seconds), the watchdog may start before the session.
wache() {
    # Incomplete arguments must never end a running session.
    [ $# -ge 3 ] && [ "$1" -gt 1 ] && [ "$2" -gt 0 ] && { [ "$3" = - ] || [ -r "$3" ]; } || { echo 'Monitor: invalid arguments.' >&2; return 1; }
    pid=$1; geboren=$2; usb=$3; gesehen=0; ende=$(($(cut -d. -f1 /proc/uptime) + ${4:-0}))
    while :; do
        case "$(zustand "$PH_UNIT")" in
            inactive|failed|unknown) [ "$gesehen" = 0 ] && [ "$(cut -d. -f1 /proc/uptime)" -lt "$ende" ] || break ;;
            *) gesehen=1 ;;
        esac
        jetzt=$(awk '{print $22}' "/proc/$pid/stat" 2>/dev/null || :)
        if [ "$jetzt" != "$geboren" ]; then grund='SSH session ended'; break; fi
        if [ "$usb" != - ] && [ "$(cat "$usb" 2>/dev/null)" != configured ]; then grund='USB disconnected'; break; fi
        sleep 2
    done
    [ -n "${grund:-}" ] || return 0
    echo "$grund, returning to reMarkable."
    # Start the interface instead of stopping the session: this also works while the interface is
    # still being stopped for the start and the session has not begun yet.
    systemctl start "$PH_UI"
    notnetz_an
}

case "${1:-}" in
    notnetz)
        # ExecStartPre: the interface is stopped, the firmware's net applies again.
        PH_UI=$2; wach_bleiben
        # Time mark only on "ph start", and not again when systemd restarts after a crash.
        [ -z "${PAPERHUB_ZEITEN:-}" ] || grep -q '^oberflaeche-angehalten ' "$PAPERHUB_ZEITEN" 2>/dev/null \
            || echo "oberflaeche-angehalten $(cut -d' ' -f1 /proc/uptime)" >> "$PAPERHUB_ZEITEN" 2>/dev/null || :
        notnetz_an; exit 0 ;;
    danach)
        # ExecStopPost: also runs after SIGKILL and start errors. Starts nothing itself,
        # but clears the way for OnSuccess/OnFailure.
        PH_UI=$2; wach_bleiben; notnetz_an
        systemctl reset-failed "$2" 2>/dev/null || :
        # Ended or crashed while resting: Wi-Fi, touch and marker back on for reMarkable.
        [ -z "${PAPERHUB_LAUF:-}" ] || energie_wecken "$PAPERHUB_LAUF/energie"
        # Brightness from before the start, even if it was changed in the hub or the light is off while resting.
        case "${PAPERHUB_LICHT:-}" in ''|*[!0-9]*) ;; *) echo "$PAPERHUB_LICHT" 2>/dev/null > /sys/class/backlight/rm_frontlight/brightness || : ;; esac
        # Proper end: delete the note of the running game. After a crash it stays.
        [ "${SERVICE_RESULT:-}" != success ] || [ -z "${PAPERHUB_LAUF:-}" ] || rm -f "$PAPERHUB_LAUF/aktiv"
        # After a failure, the next start checks everything again.
        [ "${SERVICE_RESULT:-success}" = success ] || [ -z "${PAPERHUB_LAUF:-}" ] || rm -f "$PAPERHUB_LAUF/geprueft"
        exit 0 ;;
    ruhe)
        # Called by the program while it rests, see Power.
        energie_sparen "${PAPERHUB_LAUF:?}/energie" "${2:-}"; exit 0 ;;
    wach) energie_wecken "${PAPERHUB_LAUF:?}/energie"; exit 0 ;;
    wache) shift; wache "$@"; exit ;;
esac
