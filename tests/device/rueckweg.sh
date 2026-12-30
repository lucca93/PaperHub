#!/bin/sh
# Checks the way back on the tablet with a dummy service instead of Xochitl.
# Uses exactly the same session service as the real start (sitzung.sh).
# Only creates temporary files under /run and /tmp and removes them again.
set -u
hier=$(cd "$(dirname "$0")" && pwd -P)
SITZUNG=${SITZUNG:-$hier/sitzung.sh}
arbeit=$(mktemp -d /tmp/ph-rueckweg.XXXXXX)
export PH_UI=ph-attrappe.service PH_UNIT=ph-probe-sitzung.service PH_WACHE=ph-probe-wache.service
. "$SITZUNG"
xochitl_pid=$(systemctl show xochitl.service -p MainPID --value)
fehler=0

aufraeumen() {
    systemctl stop "$PH_WACHE" "$PH_UNIT" 2>/dev/null
    systemctl stop "$PH_UI" 2>/dev/null
    rm -f "/run/systemd/system/$PH_UI" "/run/systemd/system/$PH_UNIT"
    systemctl daemon-reload
    systemctl reset-failed "$PH_UI" "$PH_UNIT" 2>/dev/null
    rm -rf "$arbeit"
}
trap aufraeumen EXIT

# Same start limit as xochitl.service, but without its emergency action.
cat > "/run/systemd/system/$PH_UI" <<'EOF'
[Unit]
Description=PaperHub Testattrappe
StartLimitIntervalSec=600
StartLimitBurst=4
[Service]
ExecStart=/bin/sleep infinity
Restart=on-failure
RestartMode=direct
EOF
systemctl daemon-reload

cat > "$arbeit/app.sh" <<'EOF'
#!/bin/bash
# Minimale Ersatz-App. bash meldet sich über systemd-notify als gestartet.
case $1 in
    normal)  systemd-notify --ready --pid=$$; sleep 0.5; exit 0 ;;
    fehler)  exit 3 ;;
    absturz) echo x >> "$2"; systemd-notify --ready --pid=$$; sleep 0.3; kill -KILL $$ ;;
    einmal)  echo x >> "$2"; systemd-notify --ready --pid=$$; [ "$(wc -l < "$2")" -gt 1 ] || kill -KILL $$; exec sleep 60 ;;
    haengt)  systemd-notify --ready --pid=$$; exec sleep 60 ;;
    stumm)   exec sleep 60 ;;
    laeuft)  systemd-notify --ready --pid=$$; while :; do systemd-notify WATCHDOG=1 --pid=$$; sleep 0.5; done ;;
esac
EOF
chmod 700 "$arbeit/app.sh"

warte() { # warte <service> <state> <tenths of a second>
    n=0
    while [ "$(zustand "$1")" != "$2" ]; do
        n=$((n+1)); [ "$n" -lt "$3" ] || return 1
        sleep 0.1
    done
}
melde() { if [ "$1" = 0 ]; then echo "OK      $2"; else echo "FEHLER  $2"; fehler=$((fehler+1)); fi; }
zurueck() { # the dummy is running again and the session is gone
    warte "$PH_UI" active "${2:-80}"; a=$?
    # New InvocationID = the dummy was stopped and restarted.
    n=0
    while [ "$(systemctl show "$PH_UI" -p InvocationID --value)" = "$vorher" ]; do
        n=$((n+1)); if [ "$n" -ge "${2:-80}" ]; then a=1; break; fi
        sleep 0.1
    done
    warte "$PH_UI" active 50 || a=1
    s=$(zustand "$PH_UNIT"); case "$s" in inactive|failed|unknown) ;; *) a=1 ;; esac
    melde "$a" "$1"
}
bereit() { [ "$(zustand "$PH_UI")" = active ] || { systemctl reset-failed "$PH_UI"; systemctl start "$PH_UI"; }; }
starte() { # Starts and remembers whether the dummy was really stopped for it
    vorher=$(systemctl show "$PH_UI" -p InvocationID --value)
    sitzung_starten "$SITZUNG" "$arbeit/log" "$@"
}

bereit
echo '-- Hinweis: Meldungen zu fehlgeschlagenen Starts sind bei Startfehlern erwartet'
starte 0 1 "$arbeit/app.sh" normal;                       zurueck 'normales Ende'
starte 0 1 "$arbeit/app.sh" fehler 2>/dev/null;           zurueck 'Startfehler der App'
starte 0 1 "$arbeit/gibt-es-nicht" 2>/dev/null;           zurueck 'Programmdatei fehlt'
starte 0 2 "$arbeit/app.sh" absturz "$arbeit/n1";         zurueck 'wiederholter Absturz' 120
[ "$(wc -l < "$arbeit/n1")" = 2 ];                        melde $? 'höchstens ein Neustart nach Absturz'
starte 0 3 "$arbeit/app.sh" einmal "$arbeit/n2"
warte "$PH_UNIT" active 40; sleep 1.5
[ "$(zustand "$PH_UNIT")" = active ] && [ "$(zustand "$PH_UI")" = inactive ]; melde $? 'einzelner Absturz: Hub startet neu, Display bleibt bei PaperHub'
systemctl stop "$PH_UNIT";                                zurueck 'Stop von aussen'
starte 0 1 "$arbeit/app.sh" laeuft
sleep 0.5; systemctl kill --kill-whom=all -s KILL "$PH_UNIT"; zurueck 'SIGKILL auf alle Prozesse'
starte 0 1 "$arbeit/app.sh" laeuft
sitzung_starten "$SITZUNG" "$arbeit/log" 0 1 "$arbeit/app.sh" laeuft 2>/dev/null; [ $? != 0 ] && [ "$(zustand "$PH_UNIT")" = active ]; melde $? 'Doppelstart wird abgelehnt'
systemctl start "$PH_UI"; [ "$(zustand "$PH_UI")" = active ]; melde $? 'Rettungsbefehl: Oberfläche direkt starten'
warte "$PH_UNIT" inactive 60;                             zurueck 'Sitzung endet nach Rettungsbefehl'
PH_HERZSCHLAG=2; starte 0 1 "$arbeit/app.sh" haengt;      zurueck 'App hängt (Watchdog)' 100
PH_HERZSCHLAG=45; PH_STARTZEIT=2; starte 0 1 "$arbeit/app.sh" stumm 2>/dev/null; zurueck 'App meldet sich nie (Startzeit)' 100
# Start window shorter than three start attempts: previously the count then always started over.
PH_FENSTER=3; starte 0 3 "$arbeit/app.sh" stumm 2>/dev/null; zurueck 'App meldet sich nie, drei Versuche erlaubt' 60
# Time limit longer than the start window: the session must not start over.
PH_STARTZEIT=60; PH_FENSTER=1; starte 3 1 "$arbeit/app.sh" laeuft 2>/dev/null; zurueck 'Zeitgrenze der Prüfsitzung' 100
sleep 1.5; [ "$(zustand "$PH_UNIT")" != active ] && [ "$(zustand "$PH_UI")" = active ]; melde $? 'Sitzung beginnt nach der Zeitgrenze nicht von vorn'
PH_FENSTER=900
# SSH drop: bind the watchdog to a process and kill it hard.
sleep 300 & opfer=$!
geboren=$(awk '{print $22}' "/proc/$opfer/stat")
starte 0 1 "$arbeit/app.sh" laeuft
systemd-run --quiet --collect --unit="$PH_WACHE" -E PH_UI="$PH_UI" -E PH_UNIT="$PH_UNIT" /bin/sh "$SITZUNG" wache "$opfer" "$geboren" -
kill -KILL "$opfer"; wait "$opfer" 2>/dev/null;           zurueck 'SSH-Abbruch (Prozess der Sitzung weg)' 100
echo configured > "$arbeit/usb"
starte 0 1 "$arbeit/app.sh" laeuft
systemd-run --quiet --collect --unit="$PH_WACHE" -E PH_UI="$PH_UI" -E PH_UNIT="$PH_UNIT" /bin/sh "$SITZUNG" wache $$ "$(awk '{print $22}' /proc/$$/stat)" "$arbeit/usb"
echo 'not attached' > "$arbeit/usb";                      zurueck 'USB-Trennung (nachgestellt)' 100
[ "$(systemctl show xochitl.service -p MainPID --value)" = "$xochitl_pid" ]; melde $? 'echtes Xochitl blieb unberührt'
echo "Fehler: $fehler"
exit "$fehler"
