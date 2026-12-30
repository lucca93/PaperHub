#pragma once
#include <QObject>
#include <QStringList>

// Settings of the platform in settings/platform.json, independent of the games.
// IDs of games always contain a dot, so the name cannot belong to any of them.
// If the file is missing or a value is invalid, the default applies.
class Prefs : public QObject
{
    Q_OBJECT
    // Order of the library: "favoriten" (favourites first, then by name), "name" or "zuletzt"
    Q_PROPERTY(QString sort READ sort WRITE setSort NOTIFY sortChanged)
    Q_PROPERTY(QStringList favorites READ favorites NOTIFY favoritesChanged)
    // started games, the most recently started first
    Q_PROPERTY(QStringList recent READ recent NOTIFY recentChanged)
    // minutes without input until sleep: 5, 10, 15 or 30
    Q_PROPERTY(int sleepMinutes READ sleepMinutes WRITE setSleepMinutes NOTIFY sleepMinutesChanged)
    Q_PROPERTY(QString language READ language WRITE setLanguage NOTIFY languageChanged)
    // Every first, second or third normal cleaning; 0 stands for important cleanings only.
    Q_PROPERTY(int refreshEvery READ refreshEvery WRITE setRefreshEvery NOTIFY refreshEveryChanged)
    // True if the last change could not be saved. It then applies until quitting.
    Q_PROPERTY(bool saveFailed READ saveFailed NOTIFY saveFailedChanged)
public:
    explicit Prefs(const QString &root, QObject *parent = nullptr);

    QString sort() const { return m_sort; }
    void setSort(const QString &sort);
    QStringList favorites() const { return m_favorites; }
    Q_INVOKABLE void toggleFavorite(const QString &id);
    QStringList recent() const { return m_recent; }
    Q_INVOKABLE void used(const QString &id);
    int sleepMinutes() const { return m_sleepMinutes; }
    void setSleepMinutes(int minutes);
    QString language() const { return m_language; }
    void setLanguage(const QString &language);
    int refreshEvery() const { return m_refreshEvery; }
    void setRefreshEvery(int refreshEvery);
    bool saveFailed() const { return m_saveFailed; }

signals:
    void sortChanged();
    void favoritesChanged();
    void recentChanged();
    void sleepMinutesChanged();
    void languageChanged();
    void refreshEveryChanged();
    void saveFailedChanged();

private:
    void store();
    QString m_path;
    QString m_sort = QStringLiteral("favoriten");
    QString m_language = QStringLiteral("en");
    QStringList m_favorites, m_recent;
    int m_sleepMinutes = 10;
    int m_refreshEvery = 0; // only the important cleanings
    bool m_saveFailed = false;
};
