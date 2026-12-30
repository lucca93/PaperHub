#include "evdev.h"

#include <QDir>
#include <QFile>
#include <QSocketNotifier>

#ifdef Q_OS_LINUX
#include <cerrno>
#include <fcntl.h>
#include <linux/input.h>
#include <sys/ioctl.h>
#include <unistd.h>
#endif

EvdevDevice::EvdevDevice() = default;
EvdevDevice::~EvdevDevice() { close(); }

QString EvdevDevice::findPath(const QString &name)
{
    const QDir input(QStringLiteral("/sys/class/input"));
    const auto entries = input.entryList({QStringLiteral("event*")}, QDir::Dirs | QDir::System);
    for (const QString &entry : entries) {
        QFile file(input.filePath(entry + QStringLiteral("/device/name")));
        if (file.open(QIODevice::ReadOnly) && QString::fromUtf8(file.readAll()).trimmed() == name)
            return QStringLiteral("/dev/input/") + entry;
    }
    return {};
}

bool EvdevDevice::open(const QString &name, Handler handler)
{
    close();
#ifdef Q_OS_LINUX
    const QString path = findPath(name);
    if (path.isEmpty())
        return false;
    m_fd = ::open(QFile::encodeName(path).constData(), O_RDONLY | O_NONBLOCK | O_CLOEXEC);
    if (m_fd < 0)
        return false;
    m_handler = std::move(handler);
    m_notifier = std::make_unique<QSocketNotifier>(m_fd, QSocketNotifier::Read);
    QObject::connect(m_notifier.get(), &QSocketNotifier::activated, m_notifier.get(), [this] { drain(); });
    return true;
#else
    Q_UNUSED(name)
    Q_UNUSED(handler)
    return false;
#endif
}

EvdevDevice::Range EvdevDevice::range(int axis) const
{
#ifdef Q_OS_LINUX
    input_absinfo info {};
    if (m_fd >= 0 && ::ioctl(m_fd, EVIOCGABS(axis), &info) >= 0)
        return {info.minimum, info.maximum};
#else
    Q_UNUSED(axis)
#endif
    return {};
}

int EvdevDevice::value(int axis) const
{
#ifdef Q_OS_LINUX
    input_absinfo info {};
    if (m_fd >= 0 && ::ioctl(m_fd, EVIOCGABS(axis), &info) >= 0)
        return info.value;
#else
    Q_UNUSED(axis)
#endif
    return 0;
}

QBitArray EvdevDevice::keys() const
{
    QBitArray result(0x300);
#ifdef Q_OS_LINUX
    unsigned char bits[KEY_MAX / 8 + 1] {};
    if (m_fd >= 0 && ::ioctl(m_fd, EVIOCGKEY(sizeof(bits)), bits) >= 0)
        for (int code = 0; code <= KEY_MAX; ++code)
            result.setBit(code, bits[code / 8] & (1 << (code % 8)));
#endif
    return result;
}

void EvdevDevice::drain(){
#ifdef Q_OS_LINUX
    input_event events[64];
    while (m_fd >= 0) {
        const ssize_t bytes = ::read(m_fd, events, sizeof(events));
        if (bytes < 0 && errno == EINTR)
            continue;
        if (bytes <= 0) {
            // EAGAIN: everything read. Any other error means the device is gone.
            if (bytes == 0 || errno != EAGAIN) {
                m_notifier->setEnabled(false);
                if (m_lost)
                    m_lost();
            }
            return;
        }
        const auto count = size_t(bytes) / sizeof(input_event);
        for (size_t i = 0; i < count; ++i)
            m_handler(events[i].type, events[i].code, events[i].value);
    }
#endif
}

void EvdevDevice::close()
{
    m_notifier.reset();
#ifdef Q_OS_LINUX
    if (m_fd >= 0)
        ::close(m_fd);
#endif
    m_fd = -1;
}
