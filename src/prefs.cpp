#include "prefs.h"
#include "storage.h"

#include <QFile>
#include <QJsonArray>
#include <QJsonDocument>
#include <QJsonObject>

namespace {
constexpr int kEntries = 200; // upper limit for favourites and recently started games

bool knownSort(const QString &sort)
{
    return sort == QLatin1String("favoriten") || sort == QLatin1String("name") || sort == QLatin1String("zuletzt");
}

bool knownMinutes(int minutes) { return minutes == 5 || minutes == 10 || minutes == 15 || minutes == 30; }
bool knownLanguage(const QString &language)
{
    return language == QLatin1String("de") || language == QLatin1String("en");
}

bool knownRefreshEvery(int refreshEvery) { return refreshEvery >= 0 && refreshEvery <= 3; }

QStringList ids(const QJsonValue &value)
{
    QStringList out;
    const QJsonArray array = value.toArray();
    for (const QJsonValue &entry : array) {
        const QString id = entry.toString();
        if (!id.isEmpty() && id.size() <= 64 && out.size() < kEntries && !out.contains(id))
            out.append(id);
    }
    return out;
}
}

Prefs::Prefs(const QString &root, QObject *parent)
    : QObject(parent), m_path(root + QStringLiteral("/settings/platform.json"))
{
    QFile file(m_path);
    if (file.size() > 64 * 1024 || !file.open(QIODevice::ReadOnly))
        return;
    const QJsonObject object = QJsonDocument::fromJson(file.readAll()).object();
    const QString sort = object.value(QLatin1String("sort")).toString();
    if (knownSort(sort))
        m_sort = sort;
    const int minutes = object.value(QLatin1String("sleepMinutes")).toInt();
    if (knownMinutes(minutes))
        m_sleepMinutes = minutes;
    const QString language = object.value(QLatin1String("language")).toString();
    if (knownLanguage(language))
        m_language = language;
    const int refreshEvery = object.value(QLatin1String("refreshEvery")).toInt(-1);
    if (knownRefreshEvery(refreshEvery))
        m_refreshEvery = refreshEvery;
    m_favorites = ids(object.value(QLatin1String("favorites")));
    m_recent = ids(object.value(QLatin1String("recent")));
}

void Prefs::setSort(const QString &sort)
{
    if (sort == m_sort || !knownSort(sort))
        return;
    m_sort = sort;
    store();
    emit sortChanged();
}

void Prefs::toggleFavorite(const QString &id)
{
    if (id.isEmpty())
        return;
    if (!m_favorites.removeOne(id))
        m_favorites.append(id);
    store();
    emit favoritesChanged();
}

void Prefs::used(const QString &id)
{
    if (id.isEmpty() || m_recent.value(0) == id)
        return;
    m_recent.removeOne(id);
    m_recent.prepend(id);
    if (m_recent.size() > kEntries)
        m_recent.removeLast();
    store();
    emit recentChanged();
}

void Prefs::setSleepMinutes(int minutes)
{
    if (minutes == m_sleepMinutes || !knownMinutes(minutes))
        return;
    m_sleepMinutes = minutes;
    store();
    emit sleepMinutesChanged();
}

void Prefs::setLanguage(const QString &language)
{
    if (language == m_language || !knownLanguage(language))
        return;
    m_language = language;
    store();
    emit languageChanged();
}

void Prefs::setRefreshEvery(int refreshEvery)
{
    if (refreshEvery == m_refreshEvery || !knownRefreshEvery(refreshEvery))
        return;
    m_refreshEvery = refreshEvery;
    store();
    emit refreshEveryChanged();
}

void Prefs::store()
{
    const QJsonObject object {{QStringLiteral("sort"), m_sort},
                              {QStringLiteral("sleepMinutes"), m_sleepMinutes},
                              {QStringLiteral("language"), m_language},
                              {QStringLiteral("refreshEvery"), m_refreshEvery},
                              {QStringLiteral("favorites"), QJsonArray::fromStringList(m_favorites)},
                              {QStringLiteral("recent"), QJsonArray::fromStringList(m_recent)}};
    const bool failed = !writeAtomic(m_path, QJsonDocument(object).toJson(QJsonDocument::Compact));
    if (failed != m_saveFailed) {
        m_saveFailed = failed;
        emit saveFailedChanged();
    }
}
