#!/bin/sh
# Checks on the tablet that a crash of the UI while stopping does not trigger an emergency restart.
# The dummy is built like xochitl.service including the drop-in file, fails when stopping and
# only writes an alarm file instead of restarting. Xochitl and emergency.target stay untouched.
#   sh notnetz.sh <sitzung.sh>
set -u
SITZUNG=$(readlink -f "$1")     # systemd requires the full path
arbeit=$(mktemp -d /tmp/ph-notnetz.XXXXXX)
lager=/run/systemd/system.attached     # lower priority than /run/systemd/system, like /usr/lib
export PH_UI=ph-absturz.service PH_UNIT=ph-notnetz.service PH_WACHE=ph-notnetz-wache.service
. "$SITZUNG"
# Sorted word by word: systemd orders OnFailure differently after every reload.
original() { systemctl show xochitl.service -p MainPID -p NRestarts -p InvocationID -p OnFailure -p FragmentPath -p DropInPaths | tr ' =' '\n\n' | sort; }
original_vorher=$(original)
fehler=0; anzahl=0
melde() { anzahl=$((anzahl+1)); if [ "$1" = 0 ]; then echo "OK      $2"; else echo "FEHLER  $2"; fehler=$((fehler+1)); fi; }
bis() { n=$1; shift; while ! "$@"; do n=$((n-1)); [ "$n" -gt 0 ] || return 1; sleep 0.1; done; }
ist() { [ "$(zustand "$1")" = "$2" ]; }
alarme() { wc -l < "$arbeit/alarm"; }
netz() { systemctl show "$PH_UI" -p OnFailure --value; }
sauber() { [ ! -e "/run/systemd/system/$PH_UI" ] && [ ! -e "/run/systemd/system/$PH_UI.d" ] && [ "$(netz)" = ph-alarm.service ]; }
aufraeumen() {
    systemctl stop "$PH_UNIT" 2>/dev/null; sleep 1     # the end of the session starts the dummy once more
    systemctl stop "$PH_UI" 2>/dev/null
    rm -rf "$lager/$PH_UI" "$lager/$PH_UI.d" "$lager/ph-alarm.service" "/run/systemd/system/$PH_UI" "/run/systemd/system/$PH_UI.d" "/run/systemd/system/$PH_UNIT"
    rmdir "$lager" 2>/dev/null
    systemctl daemon-reload
    systemctl reset-failed "$PH_UI" "$PH_UNIT" 2>/dev/null
    rm -rf "$arbeit"
}
trap aufraeumen EXIT

: > "$arbeit/alarm"; echo 0 > "$arbeit/dauer"
cat > "$arbeit/ui.sh" <<'EOF'
#!/bin/bash
trap 'sleep "$(cat "$1")"; exit 1' TERM
while :; do sleep 0.2; done
EOF
cat > "$arbeit/app.sh" <<'EOF'
#!/bin/bash
systemd-notify --ready --pid=$$
exec sleep 60
EOF
mkdir -p "$lager/$PH_UI.d"
printf '[Unit]\nDescription=PaperHub Testattrappe\nStartLimitIntervalSec=600\nStartLimitBurst=4\n[Service]\nExecStart=/bin/bash %s %s\nRestart=on-failure\n' "$arbeit/ui.sh" "$arbeit/dauer" > "$lager/$PH_UI"
printf '[Unit]\nOnFailure=ph-alarm.service\n[Service]\nRestartMode=direct\n' > "$lager/$PH_UI.d/zusatz.conf"
printf '[Unit]\nDescription=PaperHub Testalarm\n[Service]\nType=oneshot\nExecStart=/bin/sh -c "echo alarm >> %s"\n' "$arbeit/alarm" > "$lager/ph-alarm.service"
systemctl daemon-reload

systemctl start "$PH_UI"; sleep 0.5
[ "$(netz)" = ph-alarm.service ]; melde $? 'Attrappe trägt ein Notfallnetz wie das Original'
systemctl stop "$PH_UI"; bis 30 test "$(alarme)" != 0; sleep 0.5
[ "$(alarme)" = 1 ]; melde $? 'Gegenprobe: ohne Schutz löst der Absturz beim Anhalten den Alarm aus'

systemctl reset-failed "$PH_UI"; systemctl start "$PH_UI"; sleep 0.5; : > "$arbeit/alarm"
sitzung_starten "$SITZUNG" "$arbeit/log" 0 1 /bin/bash "$arbeit/app.sh"; melde $? 'Start trotz Absturz der Oberfläche'
ist "$PH_UNIT" active && [ "$(alarme)" = 0 ]; melde $? 'mit Schutz: kein Alarm, PaperHub läuft'
sauber; melde $? 'Schutz ist nach dem Anhalten wieder vollständig entfernt'
systemctl stop "$PH_UNIT"; bis 80 ist "$PH_UI" active; sleep 0.5
ist "$PH_UI" active && [ "$(alarme)" = 0 ] && sauber; melde $? 'Rückkehr ohne Alarm, ursprüngliche Definition gilt'

kill -KILL "$(systemctl show "$PH_UI" -p MainPID --value)"; sleep 1
ist "$PH_UI" active; melde $? 'Absturz im Betrieb: Oberfläche startet wie gewohnt neu'

mkdir -p "/run/systemd/system/$PH_UI.d"; printf '[Unit]\nOnFailure=ph-alarm.service\n' > "/run/systemd/system/$PH_UI.d/zusatz.conf"; cp "/run/systemd/system/$PH_UI.d/zusatz.conf" "$arbeit/fremd"; systemctl daemon-reload
sitzung_starten "$SITZUNG" "$arbeit/log" 0 1 /bin/bash "$arbeit/app.sh" 2>/dev/null; [ $? != 0 ] && ist "$PH_UI" active; melde $? 'fremde Datei im Weg: kein Start, Oberfläche läuft weiter'
cmp -s "/run/systemd/system/$PH_UI.d/zusatz.conf" "$arbeit/fremd" && [ ! -e "/run/systemd/system/$PH_UI" ]; melde $? 'fremde Datei bleibt unverändert'
rm -rf "/run/systemd/system/$PH_UI.d"; systemctl daemon-reload; : > "$arbeit/alarm"

# The connection drops while the UI is still stopping: all processes of the start are gone,
# only the watchdog lives. The session has not even begun.
echo 4 > "$arbeit/dauer"; sleep 300 & leine=$!
systemd-run --quiet --collect --unit="$PH_WACHE" -E PH_UI="$PH_UI" -E PH_UNIT="$PH_UNIT" \
    /bin/sh "$SITZUNG" wache "$leine" "$(awk '{print $22}' "/proc/$leine/stat")" - 30
setsid /bin/sh -c '. "$1"; sitzung_starten "$1" "$2" 0 3 /bin/bash "$3"' - "$SITZUNG" "$arbeit/log" "$arbeit/app.sh" & start=$!
bis 30 ist "$PH_UI" deactivating; melde $? 'Oberfläche hält noch an'
kill -KILL -- -"$start"; kill -KILL "$leine"; wait 2>/dev/null
bis 100 ist "$PH_UI" active; sleep 0.7
ist "$PH_UI" active && ! ist "$PH_UNIT" active && [ "$(alarme)" = 0 ]; melde $? 'Abbruch während des Anhaltens: Oberfläche kommt zurück, kein Alarm'
bis 50 sauber; melde $? 'und das ursprüngliche Notfallnetz gilt wieder'
echo 0 > "$arbeit/dauer"

# Abort brought forward: protection set, then the caller fails. The next call cleans up.
notnetz_aus; [ -z "$(netz)" ]; melde $? 'Schutz lässt sich setzen'
notnetz_an; sauber && ist "$PH_UI" active; melde $? 'und ohne Übernahme wieder entfernen'
[ "$(original)" = "$original_vorher" ] || { original | tr '\n' ' '; echo; false; }; melde $? 'echtes Xochitl blieb unberührt'
echo "Prüfungen: $anzahl, Fehler: $fehler"
[ "$fehler" = 0 ]
