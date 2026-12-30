#pragma once
#include "modules.h"

#include <QCoreApplication>
#include <QFile>
#include <QObject>
#include <QRegularExpression>
#include <QtGlobal>

// Information about the hub and the return to the original interface.
class Host : public QObject
{
    Q_OBJECT
    Q_PROPERTY(QString version READ version CONSTANT)
    Q_PROPERTY(QString api READ api CONSTANT)
    Q_PROPERTY(QString qtVersion READ qtVersion CONSTANT)
    Q_PROPERTY(bool selfTest READ selfTest CONSTANT)
    Q_PROPERTY(QString firmware READ firmware CONSTANT)
    // Whether the start gesture was ready when PaperHub started (PAPERHUB_GESTE from "ph")
    Q_PROPERTY(bool gestureReady READ gestureReady CONSTANT)
public:
    Host(bool selfTest, QObject *parent = nullptr) : QObject(parent), m_selfTest(selfTest) {}

    QString version() const { return QStringLiteral(PAPERHUB_VERSION); }
    QString api() const { return QStringLiteral("%1.%2").arg(kHubApiMajor).arg(kHubApiMinor); }
    QString qtVersion() const { return QString::fromLatin1(qVersion()); }
    bool selfTest() const { return m_selfTest; }
    QString firmware() const
    {
        QFile file(QStringLiteral("/etc/os-release"));
        if (file.open(QIODevice::ReadOnly)) {
            static const QRegularExpression version(QStringLiteral("^IMG_VERSION=\"?([^\"\\n]*)\"?$"), QRegularExpression::MultilineOption);
            return version.match(QString::fromUtf8(file.read(8192))).captured(1);
        }
        return {};
    }
    bool gestureReady() const { return qEnvironmentVariable("PAPERHUB_GESTE") == QLatin1String("active"); }

    // Ends the app in an orderly way. systemd then starts the original interface.
    Q_INVOKABLE void exitToRemarkable() { QCoreApplication::exit(0); }

    // Short technical note in the log, for example a check result. Free text and
    // game content do not belong here, which is why only simple characters are allowed.
    Q_INVOKABLE void note(const QString &key, const QString &value)
    {
        static const QRegularExpression unsafe(QStringLiteral("[^A-Za-z0-9 .,:;=+()/_-]"));
        qInfo("NOTIZ %s=%s", qPrintable(QString(key).remove(unsafe).left(40)), qPrintable(QString(value).remove(unsafe).left(400)));
    }

private:
    bool m_selfTest;
};
