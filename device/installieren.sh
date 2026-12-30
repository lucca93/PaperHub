#!/bin/sh
# Installs or updates PaperHub Games. Starts nothing and does not change Xochitl.
# The previous version is kept as the prior version, saved games remain untouched.
set -u
umask 077
quelle=$(cd "$(dirname "$0")" && pwd -P)
BASIS=${PH_BASIS:-/home/root/paperhub/games-platform}
ende() { echo "$*" >&2; exit 1; }

[ "$(uname -m)" = aarch64 ] || ende 'This package is only for the reMarkable Paper Pro.'
modell=$(
    for datei in /proc/device-tree/model /proc/device-tree/compatible; do
        [ ! -r "$datei" ] || tr '\000' '\n' < "$datei"
    done
)
printf '%s\n' "$modell" | grep -Eiq '(^|[ ,_-])ferrari($|[ ,_-])|^reMarkable Paper Pro$' ||
    ende 'This device was not recognised as a reMarkable Paper Pro (Ferrari).'
[ "$(id -u)" = 0 ] || ende 'Please log in to the tablet as root.'
(cd "$quelle" && sha256sum -c SHA256SUMS >/dev/null 2>&1) || ende 'Package is damaged or was transferred incompletely. Nothing was changed.'
bereit=${PH_BEREIT:-paperhub-bereit.service}
case "$(systemctl is-active "${PH_UNIT:-paperhub-platform.service}" 2>/dev/null)" in active|activating|deactivating) ende 'Please quit PaperHub first.' ;; esac
version=$(cat "$quelle/version/VERSION")
case "$version" in ''|*[!0-9.]*) ende 'Invalid version string.' ;; esac
printf '%s\n' "$version" | grep -Eq '^[0-9]{1,4}(\.[0-9]{1,4}){2}$' || ende 'Invalid version string.'

mkdir -p "$BASIS/versions" "$BASIS/modules" "$BASIS/saves" "$BASIS/settings" "$BASIS/logs" "$BASIS/run" || ende 'Target folder is not writable.'
neu=
trap 'if [ -n "$neu" ]; then rm -rf "$neu"; fi' EXIT
trap 'exit 1' HUP INT TERM
frei=$(df -kP "$BASIS" | awk 'END {print $4}')
[ "$frei" -gt 102400 ] || ende 'Less than 100 MB free.'

neu=$(mktemp -d "$BASIS/versions/.neu-XXXXXX") || ende 'Temporary folder is missing.'
cp -R "$quelle/version/." "$neu/" || ende 'Copying failed.'
chmod 700 "$neu/paperhub" "$neu/ph" || ende 'File permissions could not be set.'
(cd "$neu" && sha256sum -c SHA256SUMS >/dev/null 2>&1) || ende 'Copy is faulty. Nothing was changed.'
rm -rf "$BASIS/run/cache"
QT_QPA_PLATFORM=offscreen QT_QUICK_BACKEND=software QT_PLUGIN_PATH=/usr/lib/plugins QML_IMPORT_PATH=/usr/lib/qml \
    XDG_CACHE_HOME="$BASIS/run/cache" timeout 60 "$neu/paperhub" --selbsttest --root "$BASIS" \
    || ende 'Self-test on this device failed. The previous version stays active.'

war_bereit=$(systemctl is-active "$bereit" 2>/dev/null)
[ "$war_bereit" != active ] || systemctl stop "$bereit" || ende 'Standby could not be ended.'
case "$(systemctl is-active "${PH_UNIT:-paperhub-platform.service}" 2>/dev/null)" in active|activating|deactivating) ende 'Please quit PaperHub first.' ;; esac
# The same version number is replaced, a different one remains as the prior version.
ziel=versions/$version
bisher=$(readlink "$BASIS/current" 2>/dev/null || :)
rm -rf "$BASIS/versions/.alt" || ende 'The old installation copy could not be removed.'
[ ! -d "$BASIS/$ziel" ] || mv "$BASIS/$ziel" "$BASIS/versions/.alt" || ende 'The previous version could not be backed up.'
mv "$neu" "$BASIS/$ziel" || { [ ! -d "$BASIS/versions/.alt" ] || mv "$BASIS/versions/.alt" "$BASIS/$ziel"; ende 'Switch failed. The previous version stays active.'; }
rm -rf "$BASIS/versions/.alt"
rm -f "$BASIS/.current.neu" "$BASIS/.previous.neu"
ln -s "$ziel" "$BASIS/.current.neu" && mv -T "$BASIS/.current.neu" "$BASIS/current" || ende 'Activation failed.'
if [ -n "$bisher" ] && [ "$bisher" != "$ziel" ]; then
    ln -s "$bisher" "$BASIS/.previous.neu" && mv -T "$BASIS/.previous.neu" "$BASIS/previous"
fi
# Versions older than the prior version are no longer needed.
for ordner in "$BASIS"/versions/*/; do
    name=versions/$(basename "$ordner")
    [ "$name" = "$ziel" ] || [ "$name" = "$(readlink "$BASIS/previous" 2>/dev/null)" ] || rm -rf "$BASIS/$name"
done

cat > "$BASIS/ph" <<'EOF'
#!/bin/sh
# Entry point. Recovery works even when the installed version is damaged.
ordner=$(cd "$(dirname "$0")" && pwd -P)
if [ "${1:-}" = rettung ] || [ ! -r "$ordner/current/ph" ]; then
    systemctl stop "${PH_UNIT:-paperhub-platform.service}" 2>/dev/null
    systemctl reset-failed "${PH_UI:-xochitl.service}" 2>/dev/null
    systemctl start "${PH_UI:-xochitl.service}" && echo 'reMarkable interface started.'
    exit
fi
exec /bin/sh "$ordner/current/ph" "$@"
EOF
chmod 700 "$BASIS/ph"

fehlende_module=0
for archiv in "$quelle"/module/*.tgz; do
    [ -f "$archiv" ] || continue
    PH_PAKET=1 PH_BASIS="$BASIS" /bin/sh "$BASIS/current/ph" modul-installieren "$archiv" || {
        echo "$(basename "$archiv") was not installed." >&2
        fehlende_module=1
    }
done
[ "$fehlende_module" = 0 ] || ende 'The platform was installed. At least one game is missing. Run the installation again after fixing the problem.'
echo
echo "PaperHub Games $version is installed. Nothing was started."
[ "$war_bereit" != active ] || echo "Standby was ended. To turn it on again: $BASIS/ph bereit"
echo "Next step: $BASIS/ph pruefen"
