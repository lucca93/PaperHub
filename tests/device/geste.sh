#!/bin/sh
# Checks the five-finger gesture with real fingers, without taking over the display.
# The real program listens as with "ph bereit". Instead of PaperHub only a note is started, Xochitl keeps running.
#
#   sh geste.sh <installation folder> [seconds]
set -u
programm=$1/current/paperhub; dauer=${2:-60}; dienst=ph-geste.service
[ -x "$programm" ] || { echo "Programm nicht gefunden: $programm" >&2; exit 1; }
[ "$(systemctl is-active paperhub-platform.service)" != active ] || { echo 'PaperHub läuft gerade.' >&2; exit 1; }
[ "$(systemctl is-active paperhub-bereit.service)" != active ] || { echo 'Bitte zuerst: ph bereit aus' >&2; exit 1; }
xochitl_pid=$(systemctl show xochitl.service -p MainPID --value)
arbeit=$(mktemp -d /tmp/ph-geste.XXXXXX)
trap 'systemctl stop "$dienst" 2>/dev/null; rm -rf "$arbeit"' EXIT
trap 'exit 1' HUP INT TERM

: > "$arbeit/vermerk"
echo "echo \"\$(date +%H:%M:%S) \$*\" >> '$arbeit/vermerk'" > "$arbeit/ph"
systemd-run --quiet --collect --unit="$dienst" --service-type=notify -p TimeoutStartSec=15s \
    -E PH_START=ph-geste-start.service "$programm" --lauschen "$arbeit/ph" \
    || { echo 'FEHLER  Touch oder Marker nicht lesbar, keine Bereitschaft' >&2; exit 1; }
echo "Lausche $dauer Sekunden. Fünf gespreizte Finger drei Sekunden ruhig auflegen."
n=0
while [ "$n" -lt "$dauer" ] && [ "$(systemctl is-active "$dienst")" = active ]; do sleep 1; n=$((n+1)); done

fehler=0
melde() { if [ "$1" = 0 ]; then echo "OK      $2"; else echo "FEHLER  $2"; fehler=1; fi; }
[ "$(systemctl is-active "$dienst")" = active ]; melde $? 'Bereitschaft lief bis zum Schluss'
echo "Erkannt: $(wc -l < "$arbeit/vermerk")"; cat "$arbeit/vermerk"
[ "$(systemctl show xochitl.service -p MainPID --value)" = "$xochitl_pid" ]; melde $? 'Xochitl blieb unberührt'
exit "$fehler"
