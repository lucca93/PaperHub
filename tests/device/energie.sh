#!/bin/sh
# Checks what sitzung.sh switches off while resting and that it all comes back. Runs on a PC or on
# the tablet: the device files are a folder, Wi-Fi is a dummy. Nothing real is touched.
#
#   sh tests/device/energie.sh
set -u
hier=$(cd "$(dirname "$0")/../.." && pwd -P)
ordner=$(mktemp -d) || exit 1
trap 'rm -rf "$ordner"' EXIT
fehler=0; anzahl=0
melde() { anzahl=$((anzahl+1)); if [ "$1" = 0 ]; then echo "OK      $2"; else echo "FEHLER  $2"; fehler=$((fehler+1)); fi; }

geraet() { # geraet <number> <name>
    mkdir -p "$ordner/sys/class/input/input$1/device/power"
    echo "$2" > "$ordner/sys/class/input/input$1/name"
    echo 0 > "$ordner/sys/class/input/input$1/inhibited"
    echo enabled > "$ordner/sys/class/input/input$1/device/power/wakeup"
}
geraet 0 '30370000.snvs:snvs-powerkey'
geraet 2 'Elan marker input'
geraet 3 'Elan touch input'
mkdir -p "$ordner/sys/class/rfkill/rfkill0" "$ordner/bin" "$ordner/lauf"
echo wlan > "$ordner/sys/class/rfkill/rfkill0/type"
echo 0 > "$ordner/sys/class/rfkill/rfkill0/soft"

wert() { cat "$ordner/sys/class/$1"; }
alles() { # alles <inhibited> <wakeup> <input number>
    [ "$(wert "input/input$3/inhibited")" = "$1" ] && [ "$(wert "input/input$3/device/power/wakeup")" = "$2" ]
}
ruf() { PH_SYS=$ordner/sys PH_CSL=$csl PAPERHUB_LAUF=$ordner/lauf PATH=$ordner/bin:$PATH sh "$hier/device/sitzung.sh" "$@"; }

# Without the firmware's Wi-Fi tool: rfkill
csl=$ordner/bin/kein-csl
ruf ruhe
alles 1 disabled 2 && alles 1 disabled 3; melde $? 'Ruhe: Touch und Marker aus'
alles 0 enabled 0; melde $? 'die Ein-/Aus-Taste bleibt unberührt'
[ "$(wert rfkill/rfkill0/soft)" = 1 ]; melde $? 'Ruhe ohne csl: WLAN per rfkill aus'
ruf ruhe   # a second call must not overwrite the noted values
ruf wach
alles 0 enabled 2 && alles 0 enabled 3 && [ "$(wert rfkill/rfkill0/soft)" = 0 ]; melde $? 'Aufwachen: alles wieder wie vorher'
[ ! -e "$ordner/lauf/energie" ]; melde $? 'nichts bleibt vorgemerkt'

ruf ruhe marker
alles 0 enabled 2 && alles 1 disabled 3; melde $? 'ohne Taste bleibt der Marker an'
ruf wach

echo 1 > "$ordner/sys/class/rfkill/rfkill0/soft"
ruf ruhe; ruf wach
[ "$(wert rfkill/rfkill0/soft)" = 1 ]; melde $? 'ausgeschaltetes WLAN bleibt aus'

# With csl and wpa_supplicant as dummies
csl=$ordner/bin/csl
printf '#!/bin/sh\n[ ! -e "%s/csl-kaputt" ] && echo "$*" >> "%s/csl"\n' "$ordner" "$ordner" > "$ordner/bin/csl"
printf '#!/bin/sh\n[ -e "%s/wlan-an" ]\n' "$ordner" > "$ordner/bin/systemctl"
chmod +x "$ordner/bin/csl" "$ordner/bin/systemctl"
ruf ruhe; ruf wach
[ ! -e "$ordner/csl" ]; melde $? 'WLAN war aus: csl wird nicht aufgerufen'
: > "$ordner/wlan-an"
ruf ruhe
[ "$(cat "$ordner/csl")" = 'wifi -p off' ]; melde $? 'Ruhe mit csl: WLAN aus'
: > "$ordner/csl-kaputt"; ruf wach
[ "$(cat "$ordner/lauf/energie")" = wlan ] && alles 0 enabled 3; melde $? 'WLAN lässt sich nicht einschalten: bleibt vorgemerkt'
rm "$ordner/csl-kaputt"; ruf wach
[ "$(tail -n 1 "$ordner/csl")" = 'wifi -p on' ] && [ ! -e "$ordner/lauf/energie" ]; melde $? 'nächster Versuch schaltet es ein'

# The end of the session restores, also after a crash while resting
ruf ruhe
SERVICE_RESULT=signal PAPERHUB_LICHT= ruf danach ph-energie-attrappe.service >/dev/null 2>&1
alles 0 enabled 2 && alles 0 enabled 3 && [ "$(tail -n 1 "$ordner/csl")" = 'wifi -p on' ]; melde $? 'Ende der Sitzung stellt wieder her'

echo "Prüfungen: $anzahl, Fehler: $fehler"
[ "$fehler" = 0 ]
