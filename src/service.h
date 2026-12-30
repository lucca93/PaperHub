#pragma once
#include <QByteArray>
#include <QObject>
#include <QTimer>

// Messages to systemd: start confirmation after the first image and sign of life from the
// main loop. If the sign of life stops, systemd ends the app and starts the
// original interface. Outside a service the class has no effect.
class Service : public QObject
{
    Q_OBJECT
public:
    explicit Service(QObject *parent = nullptr);
    void ready();
    void stopping();

private:
    void send(const QByteArray &message);
    QByteArray m_socket;
    QTimer m_heartbeat;
    bool m_ready = false;
};
