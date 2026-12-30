#pragma once
#include <QObject>
#include <QVariantMap>

// Writes a file such that after a crash either the old or the new content is
// present in full. With backup the previous file is moved there first.
bool writeAtomic(const QString &path, const QByteArray &data, const QString &backup = {});

// Saves and settings of a single game.
//
// saves/<id>/spielstand.json       latest save
// saves/<id>/sicherung.json        previous intact save
// saves/<id>/defekt.json           damaged file set aside
// settings/<id>.json               settings
//
// The content (payload) is opaque to the hub and may contain secrets. It is
// never logged. summary is a public line for the game card.
class GameStorage : public QObject
{
    Q_OBJECT
    Q_PROPERTY(bool exists READ exists NOTIFY changed)
    Q_PROPERTY(QString summary READ summary NOTIFY changed)
public:
    static constexpr int kFormat = 1;
    static constexpr qint64 kMaximum = 4 * 1024 * 1024;

    GameStorage(const QString &root, const QString &id, const QString &gameVersion, QObject *parent = nullptr);

    bool exists();
    QString summary();

    // status: "ok", "sicherung" (rescued from the backup), "leer", "defekt" or
    // "neuer" (written by a newer version, stays untouched).
    Q_INVOKABLE QVariantMap load();
    Q_INVOKABLE bool save(const QString &payload, const QString &summary, int schema);
    Q_INVOKABLE bool clear();

    Q_INVOKABLE QVariantMap settings() const;
    Q_INVOKABLE bool storeSettings(const QVariantMap &values);

signals:
    void changed();

private:
    enum class State { Missing, Valid, Broken, Newer };
    struct Envelope { State state = State::Missing; QString payload, summary, version, savedAt; int schema = 0; };
    Envelope read(const QString &path) const;
    void inspect();

    QString m_id, m_version, m_directory, m_current, m_backup, m_broken, m_settings;
    bool m_inspected = false;
    bool m_exists = false;
    bool m_currentValid = false;
    bool m_newer = false;
    QString m_summary;
};
