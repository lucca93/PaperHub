#!/bin/sh
# Helper script for ssh-abbruch.ps1: invisible device test with a dummy in Xochitl's place.
#   PH_BASIS=<test installation under /tmp> sh ssh-abbruch.sh vor|test|blick|nach
export PH_BASIS="${PH_BASIS:?}" PH_JA=1 PH_PLATTFORM=offscreen PH_SZENE=software
export PH_UI=ph-attrappe.service PH_UNIT=ph-abbruch.service PH_WACHE=ph-abbruch-wache.service
case ${1:-} in
vor)
    printf '[Unit]\nDescription=PaperHub Testattrappe\n[Service]\nExecStart=/bin/sleep infinity\n' > "/run/systemd/system/$PH_UI"
    systemctl daemon-reload; systemctl start "$PH_UI" ;;
test) exec sh "$PH_BASIS/ph" test ;;
blick) echo "UI $(systemctl is-active "$PH_UI"), PaperHub $(systemctl is-active "$PH_UNIT"), Wache $(systemctl list-units --no-legend 'ph-abbruch-wache*' | wc -l), USB $(systemctl list-units --no-legend 'ph-abbruch-wache*' | grep -q '/udc/.*/state' && echo ja || echo nein)" ;;
nach)
    systemctl stop "$PH_UNIT" "$PH_UI" 2>/dev/null
    rm -f "/run/systemd/system/$PH_UI" "/run/systemd/system/$PH_UNIT"
    systemctl daemon-reload ;;
esac
