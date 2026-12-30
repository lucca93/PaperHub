#include "modules.h"

#include <QCryptographicHash>
#include <QDir>
#include <QDirIterator>
#include <QFile>
#include <QJsonDocument>
#include <QJsonObject>
#include <QQmlEngine>
#include <QRegularExpression>
#include <QUrl>

namespace {
const QString kSums = QStringLiteral("SHA256SUMS");

// Returns the full path if name points to a file inside directory.
QString fileInside(const QString &directory, const QString &name)
{
    if (name.isEmpty() || name.size() > 120 || QDir::isAbsolutePath(name) || name.contains(QLatin1Char('\\')))
        return {};
    const QFileInfo info(directory + QLatin1Char('/') + name);
    const QString base = QFileInfo(directory).canonicalFilePath();
    const QString path = info.canonicalFilePath();
    return info.isFile() && path.startsWith(base + QLatin1Char('/')) ? path : QString();
}

QString verifySums(const QString &directory)
{
    const QFileInfo index(directory + QLatin1Char('/') + kSums);
    QFile sums(index.filePath());
    if (index.isSymLink() || !index.isFile() || index.size() > 2 * 1024 * 1024 || !sums.open(QIODevice::ReadOnly))
        return QStringLiteral("Die Prüfsummendatei fehlt.");
    QHash<QString, QByteArray> expected;
    const auto lines = QString::fromUtf8(sums.readAll()).split(QLatin1Char('\n'), Qt::SkipEmptyParts);
    static const QRegularExpression form(QStringLiteral("^([0-9a-f]{64}) [ *](?:\\./)?(.+)$"));
    for (const QString &line : lines) {
        const auto match = form.match(line.trimmed());
        if (!match.hasMatch())
            return QStringLiteral("Die Prüfsummendatei ist beschädigt.");
        expected.insert(match.captured(2), match.captured(1).toLatin1());
    }
    const QDir base(directory);
    if (QFileInfo(directory).isSymLink())
        return QStringLiteral("Verweise auf andere Dateien sind nicht erlaubt.");
    QDirIterator files(directory, QDir::AllEntries | QDir::NoDotAndDotDot | QDir::Hidden | QDir::System, QDirIterator::Subdirectories);
    while (files.hasNext()) {
        const QString path = files.next();
        const QString name = base.relativeFilePath(path);
        const QFileInfo info(path);
        if (info.isSymLink())
            return QStringLiteral("Verweise auf andere Dateien sind nicht erlaubt.");
        // Precompiled files (.qmlc) must be listed too: Qt would prefer them to the checked ones.
        if (name == kSums || info.isDir())
            continue;
        if (!info.isFile())
            return QStringLiteral("Das Modul enthält eine Spezialdatei.");
        QFile file(path);
        QCryptographicHash hash(QCryptographicHash::Sha256);
        if (!expected.contains(name))
            return QStringLiteral("Das Modul enthält eine nicht aufgeführte Datei.");
        if (!file.open(QIODevice::ReadOnly) || !hash.addData(&file) || hash.result().toHex() != expected.take(name))
            return QStringLiteral("Eine Datei des Moduls ist beschädigt.");
    }
    return expected.isEmpty() ? QString() : QStringLiteral("Eine Datei des Moduls fehlt.");
}
}

QVariantMap inspectModule(const QString &directory)
{
    const QString folder = QFileInfo(directory).fileName();
    QVariantMap out {{QStringLiteral("id"), folder}, {QStringLiteral("title"), folder}, {QStringLiteral("ok"), false}};
    const auto fail = [&out](const QString &problem) {
        out.insert(QStringLiteral("problem"), problem);
        return out;
    };

    const QFileInfo info(directory + QStringLiteral("/manifest.json"));
    QFile file(info.filePath());
    if (QFileInfo(directory).isSymLink() || info.isSymLink() || !info.isFile()
        || info.size() > 64 * 1024 || !file.open(QIODevice::ReadOnly))
        return fail(QStringLiteral("Das Manifest fehlt oder ist nicht lesbar."));
    QJsonParseError error {};
    const QJsonDocument document = QJsonDocument::fromJson(file.readAll(), &error);
    if (error.error != QJsonParseError::NoError || !document.isObject())
        return fail(QStringLiteral("Das Manifest ist kein gültiges JSON."));
    const QJsonObject manifest = document.object();
    const auto text = [&manifest](const char *key) { return manifest.value(QLatin1String(key)).toString().trimmed(); };

    static const QRegularExpression idForm(QStringLiteral("^[a-z0-9]+(\\.[a-z0-9][a-z0-9-]*)+$"));
    static const QRegularExpression versionForm(QStringLiteral("^\\d{1,4}\\.\\d{1,4}\\.\\d{1,4}$"));
    static const QRegularExpression apiForm(QStringLiteral("^(\\d{1,3})\\.(\\d{1,3})$"));

    if (manifest.value(QLatin1String("manifest")).toInt() != 1)
        return fail(QStringLiteral("Das Format des Manifests wird nicht unterstützt."));
    const QString id = text("id");
    if (id.size() > 64 || !idForm.match(id).hasMatch())
        return fail(QStringLiteral("Die Kennung ist ungültig. Beispiel: ch.verein.muehle"));
    if (id != folder)
        return fail(QStringLiteral("Kennung und Ordnername stimmen nicht überein."));
    const QString title = text("title");
    if (title.isEmpty() || title.size() > 24)
        return fail(QStringLiteral("Der Titel fehlt oder ist zu lang."));
    out.insert(QStringLiteral("title"), title);
    const QString version = text("version");
    if (!versionForm.match(version).hasMatch())
        return fail(QStringLiteral("Die Versionsangabe ist ungültig."));
    out.insert(QStringLiteral("version"), version);

    const auto api = apiForm.match(text("hubApi"));
    if (!api.hasMatch())
        return fail(QStringLiteral("Die benötigte Hub-Version fehlt."));
    if (api.captured(1).toInt() != kHubApiMajor || api.captured(2).toInt() > kHubApiMinor)
        return fail(QStringLiteral("Das Spiel benötigt PaperHub-Schnittstelle %1. Vorhanden ist %2.%3.")
                        .arg(api.captured(0)).arg(kHubApiMajor).arg(kHubApiMinor));

    const QString sums = verifySums(directory);
    if (!sums.isEmpty())
        return fail(sums);
    const QString entry = fileInside(directory, text("entry"));
    if (entry.isEmpty() || !entry.endsWith(QLatin1String(".qml")))
        return fail(QStringLiteral("Der Einstiegspunkt fehlt."));
    const QString preview = fileInside(directory, text("preview"));
    if (preview.isEmpty())
        return fail(QStringLiteral("Das Vorschaubild fehlt."));

    out.insert(QStringLiteral("entry"), QUrl::fromLocalFile(entry));
    out.insert(QStringLiteral("preview"), QUrl::fromLocalFile(preview));
    out.insert(QStringLiteral("subtitle"), text("subtitle").left(40));
    out.insert(QStringLiteral("description"), text("description").left(200));
    out.insert(QStringLiteral("players"), text("players").left(12));
    out.insert(QStringLiteral("landscape"), text("orientation") == QLatin1String("landscape"));
    out.insert(QStringLiteral("slots"), manifest.value(QLatin1String("slots")).toBool());
    out.insert(QStringLiteral("problem"), QString());
    out.insert(QStringLiteral("ok"), true);
    return out;
}

Modules::Modules(const QString &root, QObject *parent) : QObject(parent), m_root(root)
{
    rescan();
}

void Modules::rescan()
{
    m_list.clear();
    const QDir folder(m_root + QStringLiteral("/modules"));
    // Hidden folders belong to running installations and are ignored.
    const auto names = folder.entryList(QDir::Dirs | QDir::NoDotAndDotDot, QDir::Name);
    for (const QString &name : names)
        m_list.append(inspectModule(folder.filePath(name)));
    emit listChanged();
}

QVariantMap Modules::module(const QString &id) const
{
    for (const QVariant &entry : m_list) {
        const QVariantMap map = entry.toMap();
        if (map.value(QStringLiteral("id")) == id)
            return map;
    }
    return {};
}

GameStorage *Modules::storage(const QString &id)
{
    const QVariantMap entry = module(id);
    if (!entry.value(QStringLiteral("ok")).toBool())
        return nullptr;
    GameStorage *&storage = m_storages[id];
    if (!storage) {
        storage = new GameStorage(m_root, id, entry.value(QStringLiteral("version")).toString(), this);
        QQmlEngine::setObjectOwnership(storage, QQmlEngine::CppOwnership);
    }
    return storage;
}

void Modules::enter(const QString &id)
{
    writeAtomic(m_root + QStringLiteral("/run/aktiv"), id.toUtf8());
}

void Modules::leave()
{
    QFile::remove(m_root + QStringLiteral("/run/aktiv"));
}

QVariantMap Modules::takeCrash()
{
    QFile file(m_root + QStringLiteral("/run/aktiv"));
    if (!file.open(QIODevice::ReadOnly))
        return {};
    const QString id = QString::fromUtf8(file.read(100)).trimmed();
    file.close();
    leave();
    return module(id);
}
