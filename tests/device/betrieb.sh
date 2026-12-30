#!/bin/sh
# Checks the real program in the real session service on the tablet, but invisibly:
# Qt draws into memory, a dummy stands in Xochitl's place.
#
#   sh betrieb.sh <installation folder of a test installation under /tmp>
set -u
export PH_BASIS=$1 PH_JA=1 PH_PLATTFORM=offscreen PH_SZENE=software PH_HERZSCHLAG=6
export PH_UI=ph-betrieb-ui.service PH_UNIT=ph-betrieb.service PH_WACHE=ph-betrieb-wache.service PH_BEREIT=ph-betrieb-bereit.service
case "$PH_BASIS" in /tmp/*) ;; *) echo 'Nur für Testinstallationen unter /tmp.' >&2; exit 1 ;; esac
xochitl_pid=$(systemctl show xochitl.service -p MainPID --value)
fehler=0; anzahl=0

zustand() { systemctl is-active "$1" 2>/dev/null || :; }
toete() { [ "$2" -gt 1 ] 2>/dev/null && kill "-$1" "$2"; }   # never the own process group (0)
hauptprozess() { systemctl show "$PH_UNIT" -p MainPID --value; }
ph() { sh "$PH_BASIS/ph" "$@"; }
melde() { anzahl=$((anzahl+1)); if [ "$1" = 0 ]; then echo "OK      $2"; else echo "FEHLER  $2"; fehler=$((fehler+1)); fi; }
bis() { # bis <tenths of a second> <command...>: waits until the command succeeds
    n=$1; shift
    while ! "$@"; do n=$((n-1)); [ "$n" -gt 0 ] || return 1; sleep 0.1; done
}
ist() { [ "$(zustand "$1")" = "$2" ]; }
neu() { p=$(hauptprozess); [ "$p" != 0 ] && [ "$p" != "$1" ] && ist "$PH_UNIT" active; }
wieder_da() { ist "$PH_UI" active && ! ist "$PH_UNIT" active; }
takte() { awk '{print $14+$15}' "/proc/$1/stat"; }
wechsel() { awk '/voluntary_ctxt_switches/ {s+=$2} END {print s}' /proc/"$1"/task/*/status; }

aufraeumen() {
    systemctl stop "$PH_UNIT" "$PH_UI" 2>/dev/null
    rm -f "/run/systemd/system/$PH_UI" "/run/systemd/system/$PH_UNIT"
    systemctl daemon-reload
    systemctl reset-failed "$PH_UI" "$PH_UNIT" 2>/dev/null
}
trap aufraeumen EXIT
printf '[Unit]\nDescription=PaperHub Testattrappe\n[Service]\nExecStart=/bin/sleep infinity\n' > "/run/systemd/system/$PH_UI"
systemctl daemon-reload; systemctl start "$PH_UI"

mkdir -p "$PH_BASIS/settings"; rm -f "$PH_BASIS/settings/firmware"
ph start kabellos >/dev/null 2>&1; [ $? != 0 ] && ist "$PH_UI" active; melde $? 'ohne Gerätetest kein Start, Oberfläche bleibt'
sed -n 's/^IMG_VERSION="\{0,1\}\([^"]*\)"\{0,1\}$/\1/p' /etc/os-release > "$PH_BASIS/settings/firmware"

cp "$PH_BASIS/current/ui/Shell.qml" "$PH_BASIS/shell.sicher"
echo '# manipuliert' >> "$PH_BASIS/current/ui/Shell.qml"
ph start kabellos >/dev/null 2>&1; [ $? != 0 ] && ist "$PH_UI" active; melde $? 'beschädigte Programmdatei: kein Start, Oberfläche bleibt'
mv "$PH_BASIS/shell.sicher" "$PH_BASIS/current/ui/Shell.qml"

ph start kabellos > "$PH_BASIS/start.aus" 2>&1; melde $? 'Start'
# Without a running program all following process numbers would be 0 and kill would hit this session.
ist "$PH_UNIT" active || { cat "$PH_BASIS/start.aus"; echo 'Abbruch: Das Programm läuft nicht.'; exit 1; }
ist "$PH_UNIT" active && ist "$PH_UI" inactive; melde $? 'Programm meldet sich bereit, Oberfläche ist angehalten'
ph start kabellos >/dev/null 2>&1; [ $? != 0 ] && ist "$PH_UNIT" active; melde $? 'zweiter Start wird abgelehnt'

p=$(hauptprozess); sleep 3
t1=$(takte "$p"); w1=$(wechsel "$p"); sleep 10; t2=$(takte "$p"); w2=$(wechsel "$p")
echo "        Ruhe über 10 s: $(( (t2-t1) * 10 )) ms Rechenzeit, $((w2-w1)) Prozesswechsel, $(awk '/VmRSS/ {print int($2/1024)}' "/proc/$p/status") MB Speicher"
[ $((t2-t1)) -le 5 ]; melde $? 'in Ruhe praktisch keine Rechenzeit'

toete KILL "$p"; bis 100 neu "$p"; melde $? 'Absturz: PaperHub startet neu'
p=$(hauptprozess); toete STOP "$p"; bis 200 neu "$p"; melde $? 'eingefroren: Watchdog startet neu'
p=$(hauptprozess); toete KILL "$p"; bis 150 wieder_da; melde $? 'dritter Ausfall: Oberfläche kehrt zurück'

systemctl reset-failed "$PH_UNIT" 2>/dev/null
ph start kabellos >/dev/null 2>&1; ph stop >/dev/null 2>&1; bis 100 wieder_da; melde $? 'ph stop'
ph start kabellos >/dev/null 2>&1; ph rettung >/dev/null 2>&1; bis 100 wieder_da; melde $? 'ph rettung'
ph start kabellos >/dev/null 2>&1; mv "$PH_BASIS/current/ph" "$PH_BASIS/ph.weg"; ph rettung >/dev/null 2>&1; bis 100 wieder_da; melde $? 'ph rettung bei beschädigter Installation'
mv "$PH_BASIS/ph.weg" "$PH_BASIS/current/ph"
[ "$(systemctl show xochitl.service -p MainPID --value)" = "$xochitl_pid" ]; melde $? 'echtes Xochitl blieb unberührt'
echo "Prüfungen: $anzahl, Fehler: $fehler"
[ "$fehler" = 0 ]
