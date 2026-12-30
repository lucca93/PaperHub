#!/bin/sh
# Checks installation, update, rollback and uninstallation on the tablet.
# Works only in a test folder and does not touch Xochitl. The folder is under /tmp. PH_ORT=/home/root checks
# on the real, encrypted storage. Both belong to a complete check.
#
#   sh paket.sh <folder with ph, sitzung.sh, installieren.sh> [real program] [ui folder]
#
# Without a real program a dummy stands in its place.
set -u
umask 077
quelle=$(cd "$1" && pwd -P); programm=${2:-}; oberflaeche=${3:-}
T=${PH_ORT:-/tmp}/ph-paket; rm -rf "$T"; mkdir -p "$T"
export PH_BASIS=$T/ziel PH_UNIT=ph-paket.service PH_BEREIT=ph-paket-bereit.service PH_JA=1
fehler=0; anzahl=0
pid_vorher=$(systemctl show -p MainPID --value xochitl.service)
zustand_vorher=$(systemctl is-active xochitl.service || :)

ist() { # ist <text> <command...>: the command must succeed
    text=$1; shift; anzahl=$((anzahl+1))
    if "$@" >"$T/aus" 2>&1; then echo "OK      $text"; else echo "FEHLER  $text"; sed 's/^/        /' "$T/aus" | tail -n 6; fehler=$((fehler+1)); fi
}
nicht() { ! "$@"; }
gleich() { [ "$1" = "$2" ] || { echo "erwartet «$2», erhalten «$1»"; return 1; }; }
summen() { (cd "$1" && find . -type f ! -name SHA256SUMS | sed 's|^\./||' | sort | xargs sha256sum > "$T/summen" && mv "$T/summen" SHA256SUMS); }

attrappe() { # attrappe <target> <return value of the self-test>
    cat > "$1" <<EOF
#!/bin/sh
case "\$1" in
--selbsttest) echo 'Selbsttest Attrappe'; exit $2 ;;
--modul-pruefen|--modul-testen) [ -f "\$2/manifest.json" ] && (cd "\$2" && sha256sum -c SHA256SUMS >/dev/null 2>&1) || { echo 'Modul beschädigt'; exit 1; }; basename "\$2" ;;
esac
EOF
}
modul() { # modul <archive> <ID> <version>
    m=$T/modulbau; rm -rf "$m"; mkdir -p "$m/$2"
    cat > "$m/$2/manifest.json" <<EOF
{"manifest":1,"id":"$2","title":"Test","subtitle":"","description":"Test","version":"$3","hubApi":"1.0","entry":"Main.qml","preview":"bild.svg","players":"2","orientation":"portrait"}
EOF
    printf 'import QtQuick\nimport PaperHub 1.0\nGameModule { property string v: "%s" }\n' "$3" > "$m/$2/Main.qml"
    echo '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"/>' > "$m/$2/bild.svg"
    summen "$m/$2"; tar -czf "$1" -C "$m" "$2"
}
paket() { # paket <version> <return value of the self-test>
    p=$T/paket-$1; rm -rf "$p"; mkdir -p "$p/version/ui" "$p/module"
    echo "$1" > "$p/version/VERSION"
    cp "$quelle/ph" "$quelle/sitzung.sh" "$p/version/"; cp "$quelle/installieren.sh" "$p/"
    if [ -n "$programm" ] && [ "$2" = 0 ]; then
        cp "$programm" "$p/version/paperhub"; cp -R "$oberflaeche/." "$p/version/ui/"
    else attrappe "$p/version/paperhub" "$2"; echo leer > "$p/version/ui/Shell.qml"; fi
    summen "$p/version"
    modul "$p/module/test.spiel-$1.tgz" test.spiel "$1"
    summen "$p"
}
aktiv() { cat "$PH_BASIS/current/VERSION"; }
spielversion() { sed -n 's/.*"version":"\([^"]*\)".*/\1/p' "$PH_BASIS/modules/test.spiel/manifest.json"; }
ph() { sh "$PH_BASIS/ph" "$@"; }

paket 1.0.0 0; paket 1.0.1 0; paket 1.0.2 1; paket 1.0.3 0
echo beschaedigt >> "$T/paket-1.0.3/version/ph"

ist 'Erstinstallation' sh "$T/paket-1.0.0/installieren.sh"
ist 'Version 1.0.0 aktiv' gleich "$(aktiv)" 1.0.0
ist 'Spiel mitinstalliert' gleich "$(spielversion)" 1.0.0
ist 'Programmdateien nur für root lesbar' gleich "$(ls -ld "$PH_BASIS/current/paperhub" | cut -c1-10)" -rwx------
mkdir -p "$PH_BASIS/saves/test.spiel"; echo stand > "$PH_BASIS/saves/test.spiel/spielstand.json"; echo 1 > "$PH_BASIS/settings/firmware"

ist 'Beschädigtes Paket wird abgelehnt' nicht sh "$T/paket-1.0.3/installieren.sh"
ist 'danach weiterhin 1.0.0' gleich "$(aktiv)" 1.0.0
ist 'Aktualisierung auf 1.0.1' sh "$T/paket-1.0.1/installieren.sh"
ist 'Version 1.0.1 aktiv' gleich "$(aktiv)" 1.0.1
ist 'Vorversion 1.0.0 vorhanden' gleich "$(cat "$PH_BASIS/previous/VERSION")" 1.0.0
ist 'Spiel aktualisiert' gleich "$(spielversion)" 1.0.1
ist 'Spielstand unverändert' gleich "$(cat "$PH_BASIS/saves/test.spiel/spielstand.json")" stand
ist 'Fehlgeschlagener Selbsttest verhindert den Wechsel' nicht sh "$T/paket-1.0.2/installieren.sh"
ist 'danach weiterhin 1.0.1' gleich "$(aktiv)" 1.0.1
ist 'keine Reste der abgebrochenen Installation' nicht ls -d "$PH_BASIS"/versions/.neu-*
ist 'Dieselbe Version nochmals installieren' sh "$T/paket-1.0.1/installieren.sh"
ist 'frühere Spielversion bleibt dabei 1.0.0' grep -q '"version":"1.0.0"' "$PH_BASIS/modules/.vorher-test.spiel/manifest.json"
ist 'Vorversion bleibt dabei 1.0.0' gleich "$(cat "$PH_BASIS/previous/VERSION")" 1.0.0

ist 'Zurück zur Vorversion' ph zurueck
ist 'Version 1.0.0 aktiv' gleich "$(aktiv)" 1.0.0
ist 'und wieder nach vorn' ph zurueck
ist 'Version 1.0.1 aktiv' gleich "$(aktiv)" 1.0.1
echo x >> "$PH_BASIS/previous/VERSION"
ist 'Beschädigte Vorversion wird nicht aktiviert' nicht ph zurueck
ist 'danach weiterhin 1.0.1' gleich "$(aktiv)" 1.0.1

modul "$T/neu.tgz" test.spiel 2.0.0
ist 'Spiel einzeln aktualisieren' ph modul-installieren "$T/neu.tgz"
ist 'Spiel in Version 2.0.0' gleich "$(spielversion)" 2.0.0
echo '// beschädigt' >> "$PH_BASIS/modules/test.spiel/Main.qml"
ist 'Beschädigtes Spiel neu installieren' ph modul-installieren "$T/neu.tgz"
ist 'frühere Version 1.0.1 bleibt dabei erhalten' grep -q '"version":"1.0.1"' "$PH_BASIS/modules/.vorher-test.spiel/manifest.json"
ist 'Paket 1.0.1 nochmals installieren' sh "$T/paket-1.0.1/installieren.sh"
ist 'neueres Spiel wird nicht zurückgestuft' gleich "$(spielversion)" 2.0.0
ist 'Vorige Spielversion' ph modul-zurueck test.spiel
ist 'Spiel in Version 1.0.1' gleich "$(spielversion)" 1.0.1
mv "$PH_BASIS/modules/test.spiel" "$PH_BASIS/modules/.tausch-test.spiel"     # power failure in the middle of the switch
ist 'Unterbrochener Wechsel lässt sich nachholen' ph modul-zurueck test.spiel
ist 'danach Version 2.0.0' gleich "$(spielversion)" 2.0.0
ist 'und zurück' ph modul-zurueck test.spiel
ist 'wieder Version 1.0.1' gleich "$(spielversion)" 1.0.1
modul "$T/defekt.tgz" test.spiel 3.0.0; echo '// verändert' >> "$T/modulbau/test.spiel/Main.qml"; tar -czf "$T/defekt.tgz" -C "$T/modulbau" test.spiel
ist 'Verändertes Spielmodul wird abgelehnt' nicht ph modul-installieren "$T/defekt.tgz"
ist 'bisheriges Spiel bleibt' gleich "$(spielversion)" 1.0.1
# archive with an entry that leads out of the module folder
echo 'H4sIAAAAAAACCu2WSwrCMBCGs/YUPUGcvM9TMIWITSUZQRDvXtqNUqGiNBXpfJvJa/cl8wd9Rp7PwZ/2rBQAAA5grPBax7HQRmrnQA/rQljnWGXYClwy1okBpK7DuXPv9v8UfPhv6xiaYXrMXVzav531ryb+tXKKVUD+i3O77xixXZ7eP+eFIuDz/i+FkNT/1/df5gp84V9JQ/5/4r9Jvj1wvOKy/ufz30zzX1ig/F+D6EOkHwBBEMT26AF1wUp3ABIAAA==' | base64 -d > "$T/sprung.tgz"
ist 'Archiv mit Pfadsprung wird abgelehnt' nicht ph modul-installieren "$T/sprung.tgz"
ist 'nichts davon geschrieben' gleich "$(find "$PH_BASIS" -name fremd.txt)" ''
ln "$T/modulbau/test.spiel/bild.svg" "$T/modulbau/test.spiel/bild-kopie.svg"
tar -czf "$T/hardlink.tgz" -C "$T/modulbau" test.spiel
hardlink_abgewiesen() {
    ! ph modul-installieren "$T/hardlink.tgz" > "$T/hardlink.log" 2>&1 || return 1
    grep -F 'The archive contains disallowed file types.' "$T/hardlink.log"
}
ist 'Archiv mit Hardlink wird vor dem Modultest abgelehnt' hardlink_abgewiesen
modul "$T/zwei.tgz" test.zwei 1.0.0
ist 'Zweites Spiel hinzufügen' ph modul-installieren "$T/zwei.tgz"
ist 'Ungültige Kennung wird abgelehnt' nicht ph modul-entfernen ../saves
ist 'Spiel entfernen' ph modul-entfernen test.spiel
ist 'Spielstand bleibt' test -f "$PH_BASIS/saves/test.spiel/spielstand.json"
ist 'Status' ph status

ist 'Deinstallieren' ph deinstallieren
ist 'Programm entfernt' nicht ls -d "$PH_BASIS/versions" "$PH_BASIS/modules" "$PH_BASIS/ph"
ist 'Spielstand erhalten' gleich "$(cat "$PH_BASIS/saves/test.spiel/spielstand.json")" stand
ist 'Neuinstallation' sh "$T/paket-1.0.1/installieren.sh"
ist 'findet alten Spielstand' gleich "$(cat "$PH_BASIS/saves/test.spiel/spielstand.json")" stand
ist 'Vollständig löschen' ph deinstallieren alles
ist 'nichts übrig' nicht test -e "$PH_BASIS"
ist 'Xochitl unberührt' gleich "$(systemctl is-active xochitl.service) $(systemctl show -p MainPID --value xochitl.service)" "$zustand_vorher $pid_vorher"

rm -rf "$T"
echo "Prüfungen: $anzahl, Fehler: $fehler"
[ "$fehler" = 0 ]
