#include "storage.h"

#include <QCryptographicHash>
#include <QDateTime>
#include <QDir>
#include <QFile>
#include <QJsonDocument>
#include <QJsonObject>
#include <filesystem>

#ifdef Q_OS_WIN
#include <io.h>
#else
#include <fcntl.h>
#include <unistd.h>
#endif

namespace {
std::filesystem::path native(const QString &path) { return std::filesystem::path(path.toStdU16String()); }

bool replaceFile(const QString &from, const QString &to)
{
    std::error_code error;
    std::filesystem::rename(native(from), native(to), error);
    return !error;
}

bool flushToDisk(QFile &file)
{
    if (!file.flush())
        return false;
#ifdef Q_OS_WIN
    return ::_commit(file.handle()) == 0;
#else
    return ::fsync(file.handle()) == 0;
#endif
}

void flushDirectory(const QString &directory)
{
#ifndef Q_OS_WIN
    const int fd = ::open(QFile::encodeName(directory).constData(), O_RDONLY | O_DIRECTORY | O_CLOEXEC);
    if (fd >= 0) {
        ::fsync(fd);
        ::close(fd);
    }
#else
    Q_UNUSED(directory)
#endif
}

QString checksum(const QJsonObject &object)
{
    QCryptographicHash hash(QCryptographicHash::Sha256);
    for (const char *key : {"format", "game", "gameVersion", "schema", "savedAt", "summary", "payload"}) {
        const QByteArray value = object.value(QLatin1String(key)).toVariant().toString().toUtf8();
        hash.addData(QByteArray::number(value.size()) + ':'); // the length prevents ambiguous concatenation
        hash.addData(value);
    }
    return QString::fromLatin1(hash.result().toHex());
}
}

bool writeAtomic(const QString &path, const QByteArray &data, const QString &backup)
{
    const QString directory = QFileInfo(path).absolutePath();
    if (!QDir().mkpath(directory))
        return false;
    const QString temporary = path + QStringLiteral(".neu");
    QFile file(temporary);
    if (!file.open(QIODevice::WriteOnly | QIODevice::Truncate)
        || !file.setPermissions(QFileDevice::ReadOwner | QFileDevice::WriteOwner)
        || file.write(data) != data.size() || !flushToDisk(file)) {
        file.close();
        file.remove();
        return false;
    }
    file.close();
    if (!backup.isEmpty() && QFile::exists(path) && !replaceFile(path, backup))
        return false;
    if (!replaceFile(temporary, path))
        return false;
    flushDirectory(directory);
    return true;
}

GameStorage::GameStorage(const QString &root, const QString &id, const QString &gameVersion, QObject *parent)
    : QObject(parent), m_id(id), m_version(gameVersion),
      m_directory(root + QStringLiteral("/saves/") + id),
      m_current(m_directory + QStringLiteral("/spielstand.json")),
      m_backup(m_directory + QStringLiteral("/sicherung.json")),
      m_broken(m_directory + QStringLiteral("/defekt.json")),
      m_settings(root + QStringLiteral("/settings/") + id + QStringLiteral(".json"))
{
}

GameStorage::Envelope GameStorage::read(const QString &path) const
{
    Envelope result;
    QFile file(path);
    if (!file.exists())
        return result;
    result.state = State::Broken;
    if (file.size() > kMaximum || !file.open(QIODevice::ReadOnly))
        return result;
    const QJsonObject object = QJsonDocument::fromJson(file.readAll()).object();
    const int format = object.value(QLatin1String("format")).toInt(0);
    if (format > kFormat) {
        result.state = State::Newer;
        return result;
    }
    if (format != kFormat || object.value(QLatin1String("game")).toString() != m_id
        || !object.value(QLatin1String("payload")).isString()
        || object.value(QLatin1String("sha256")).toString() != checksum(object))
        return result;
    result.state = State::Valid;
    result.payload = object.value(QLatin1String("payload")).toString();
    result.summary = object.value(QLatin1String("summary")).toString();
    result.version = object.value(QLatin1String("gameVersion")).toString();
    result.savedAt = object.value(QLatin1String("savedAt")).toString();
    result.schema = object.value(QLatin1String("schema")).toInt();
    return result;
}

void GameStorage::inspect()
{
    if (m_inspected)
        return;
    m_inspected = true;
    const Envelope current = read(m_current);
    m_currentValid = current.state == State::Valid;
    m_newer = current.state == State::Newer;
    const Envelope usable = m_currentValid || m_newer ? current : read(m_backup);
    m_exists = usable.state == State::Valid || usable.state == State::Newer;
    m_summary = usable.summary;
}

bool GameStorage::exists()
{
    inspect();
    return m_exists;
}

QString GameStorage::summary()
{
    inspect();
    return m_summary;
}

QVariantMap GameStorage::load()
{
    m_inspected = false;
    inspect();
    const auto answer = [](const char *status, const Envelope &e) {
        return QVariantMap {{QStringLiteral("status"), QLatin1String(status)}, {QStringLiteral("payload"), e.payload},
                            {QStringLiteral("summary"), e.summary}, {QStringLiteral("schema"), e.schema},
                            {QStringLiteral("gameVersion"), e.version}, {QStringLiteral("savedAt"), e.savedAt}};
    };
    const Envelope current = read(m_current);
    if (current.state == State::Valid)
        return answer("ok", current);
    if (current.state == State::Newer)
        return answer("neuer", {});
    if (current.state == State::Broken)
        replaceFile(m_current, m_broken);
    const Envelope backup = read(m_backup);
    if (backup.state == State::Valid)
        return answer("sicherung", backup);
    if (backup.state == State::Newer)
        return answer("neuer", {});
    return answer(current.state == State::Missing && backup.state == State::Missing ? "leer" : "defekt", {});
}

bool GameStorage::save(const QString &payload, const QString &summary, int schema)
{
    inspect();
    QJsonObject object {{QStringLiteral("format"), kFormat},
                        {QStringLiteral("game"), m_id},
                        {QStringLiteral("gameVersion"), m_version},
                        {QStringLiteral("schema"), schema},
                        {QStringLiteral("savedAt"), QDateTime::currentDateTimeUtc().toString(Qt::ISODate)},
                        {QStringLiteral("summary"), summary.left(120)},
                        {QStringLiteral("payload"), payload}};
    object.insert(QStringLiteral("sha256"), checksum(object));
    const QByteArray data = QJsonDocument(object).toJson(QJsonDocument::Compact);
    // A damaged file must not displace the last intact backup.
    if (data.size() > kMaximum || !writeAtomic(m_current, data, m_currentValid ? m_backup : QString()))
        return false;
    m_currentValid = true;
    m_newer = false;
    if (!m_exists || m_summary != summary.left(120)) {
        m_exists = true;
        m_summary = summary.left(120);
        emit changed();
    }
    return true;
}

bool GameStorage::clear()
{
    bool ok = true;
    for (const QString &path : {m_current, m_backup, m_broken, m_current + QStringLiteral(".neu")})
        ok = (!QFile::exists(path) || QFile::remove(path)) && ok;
    m_inspected = false;
    emit changed();
    return ok;
}

QVariantMap GameStorage::settings() const
{
    QFile file(m_settings);
    if (file.size() > kMaximum || !file.open(QIODevice::ReadOnly))
        return {};
    return QJsonDocument::fromJson(file.readAll()).object().toVariantMap();
}

bool GameStorage::storeSettings(const QVariantMap &values)
{
    return writeAtomic(m_settings, QJsonDocument(QJsonObject::fromVariantMap(values)).toJson(QJsonDocument::Compact));
}
