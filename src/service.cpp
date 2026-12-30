#include "service.h"

#include <algorithm>

#ifdef Q_OS_LINUX
#include <cstddef>
#include <cstring>
#include <sys/socket.h>
#include <sys/un.h>
#include <unistd.h>
#endif

Service::Service(QObject *parent)
    : QObject(parent), m_socket(qgetenv("NOTIFY_SOCKET"))
{
    // Child processes should not be able to report in the name of the app.
    qunsetenv("NOTIFY_SOCKET");
    const qint64 limit = qEnvironmentVariable("WATCHDOG_USEC").toLongLong();
    if (m_socket.isEmpty() || limit <= 0)
        return;
    m_heartbeat.setTimerType(Qt::VeryCoarseTimer);
    m_heartbeat.setInterval(int(std::clamp<qint64>(limit / 3000, 500, 20000)));
    connect(&m_heartbeat, &QTimer::timeout, this, [this] { send("WATCHDOG=1"); });
    m_heartbeat.start();
}

void Service::ready()
{
    if (m_ready)
        return;
    m_ready = true;
    send("READY=1");
}

void Service::stopping()
{
    send("STOPPING=1");
}

void Service::send(const QByteArray &message)
{
#ifdef Q_OS_LINUX
    if (m_socket.isEmpty())
        return;
    sockaddr_un address {};
    address.sun_family = AF_UNIX;
    if (size_t(m_socket.size()) >= sizeof(address.sun_path))
        return;
    std::memcpy(address.sun_path, m_socket.constData(), size_t(m_socket.size()));
    if (address.sun_path[0] == '@')
        address.sun_path[0] = 0;
    const int fd = ::socket(AF_UNIX, SOCK_DGRAM | SOCK_CLOEXEC, 0);
    if (fd < 0)
        return;
    const auto length = socklen_t(offsetof(sockaddr_un, sun_path) + size_t(m_socket.size()));
    [[maybe_unused]] const auto sent = ::sendto(fd, message.constData(), size_t(message.size()), MSG_NOSIGNAL,
                                                reinterpret_cast<const sockaddr *>(&address), length);
    ::close(fd);
#else
    Q_UNUSED(message)
#endif
}
