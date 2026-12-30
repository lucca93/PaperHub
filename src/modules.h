#pragma once
#include "storage.h"

#include <QHash>
#include <QObject>
#include <QVariantList>

// Interface version of the hub for game modules. The major version rises with changes
// that break existing games, the minor version with pure additions.
constexpr int kHubApiMajor = 1;
constexpr int kHubApiMinor = 4;

// Checks a single module directory. On errors the result contains "problem" as an
// understandable German sentence and then "ok" = false.
QVariantMap inspectModule(const QString &directory);

// Reads the installed games. A faulty module is only reported as faulty
// and affects neither other games nor the hub.
class Modules : public QObject
{
    Q_OBJECT
    Q_PROPERTY(QVariantList list READ list NOTIFY listChanged)
public:
    explicit Modules(const QString &root, QObject *parent = nullptr);

    QVariantList list() const { return m_list; }
    Q_INVOKABLE void rescan();
    Q_INVOKABLE QVariantMap module(const QString &id) const;
    Q_INVOKABLE GameStorage *storage(const QString &id);

    // Remembers the running game. If the note is left behind after a crash, the hub shows
    // at the next start which game ended unexpectedly.
    Q_INVOKABLE void enter(const QString &id);
    Q_INVOKABLE void leave();
    Q_INVOKABLE QVariantMap takeCrash();

signals:
    void listChanged();

private:
    QString m_root;
    QVariantList m_list;
    QHash<QString, GameStorage *> m_storages;
};
