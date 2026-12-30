#include "power.h"
#include "evdev.h"

#include <QDir>
#include <QFile>
#include <algorithm>
#include <cmath>

#ifdef Q_OS_LINUX
#include <algorithm>
#include <cerrno>
#include <chrono>
#include <csignal>
#include <fcntl.h>
#include <linux/input.h>
#include <poll.h>
#include <sys/eventfd.h>
#include <unistd.h>
#endif
namespace {
constexpr int kDrawBeforeSleep = 4000; // time for the sleep screen including display cleaning

int readNumber(const QString &path)
{
    QFile file(path);
    return file.open(QIODevice::ReadOnly) ? file.readAll().trimmed().toInt() : 0;
}

constexpr int kBatteryAge = 10000; // how old the charge level may be on input

QByteArray readLine(const QString &path)
{
    QFile file(path);
    return file.open(QIODevice::ReadOnly) ? file.read(64).trimmed() : QByteArray();
}

// The first entry of type "Battery" with a charge level. The name depends on the device.
// Batteries of accessories (scope "Device", such as a pen) do not count.
QString findBattery(const QString &root)
{
    const QDir folder(root);
    for (const QString &name : folder.entryList(QDir::Dirs | QDir::NoDotAndDotDot, QDir::Name)) {
        const QString path = folder.filePath(name);
        if (readLine(path + QStringLiteral("/type")) == "Battery" && readLine(path + QStringLiteral("/scope")) != "Device"
            && QFile::exists(path + QStringLiteral("/capacity")))
            return path;
    }
    return {};
}
}

Power::Power(QObject *parent) : QObject(parent)
{
    const int minutes = qEnvironmentVariableIntValue("PAPERHUB_RUHE_MINUTEN");
    m_idleLimit = (minutes > 0 ? minutes : 10) * 60 * 1000;
    m_lightFolder = qEnvironmentVariable("PAPERHUB_LICHT_ORDNER", QStringLiteral("/sys/class/backlight/rm_frontlight")); // different only for tests
    // Without the value from "ph" a test runs alongside Xochitl. Then the light stays untouched. Likewise
    // if "ph" could not read the previous value: an invented value is never written.
    bool known = false;
    const int before = qEnvironmentVariableIntValue("PAPERHUB_LICHT", &known);
    if (known && before >= 0) {
        m_light = before;
        m_lightMax = readNumber(m_lightFolder + QStringLiteral("/max_brightness"));
    }
    if (m_lightMax > 0 && m_light > 0)
        m_level = qBound(1, qRound(brightnessSteps() * std::sqrt(double(m_light) / m_lightMax)), brightnessSteps());
    for (QTimer *timer : {&m_idle, &m_release})
        timer->setSingleShot(true);
    m_idle.setTimerType(Qt::VeryCoarseTimer);
    m_release.setInterval(kDrawBeforeSleep);
    connect(&m_idle, &QTimer::timeout, this, &Power::checkIdle);
    connect(&m_release, &QTimer::timeout, this, [this] { lock(false); });
    m_batteryFolder = findBattery(qEnvironmentVariable("PAPERHUB_AKKU_ORDNER", QStringLiteral("/sys/class/power_supply"))); // different only for tests
    readBattery();
}

void Power::readBattery()
{
    m_sinceBattery.start();
    int level = -1;
    bool charging = false;
    if (!m_batteryFolder.isEmpty()) {
        bool number = false;
        const int value = readLine(m_batteryFolder + QStringLiteral("/capacity")).toInt(&number);
        // better no display than an invented value
        if (number && value >= 0) {
            level = std::min(value, 100);
            charging = readLine(m_batteryFolder + QStringLiteral("/status")) == "Charging";
        }
    }
    if (level == m_battery && charging == m_charging)
        return;
    m_battery = level;
    m_charging = charging;
    emit batteryChanged();
}

Power::~Power()
{
#ifdef Q_OS_LINUX
    if (m_keyThread.joinable()) {
        const quint64 one = 1;
        [[maybe_unused]] const auto written = ::write(m_keyStop, &one, sizeof(one));
        m_keyThread.join();
    }
    for (int file : {m_keyFile, m_keyStop})
        if (file >= 0)
            ::close(file);
    // Do not release: until Xochitl is running, the tablet without a cable would fall asleep at once.
    // The lock expires on its own (see wach_bleiben in sitzung.sh).
    if (m_started) {
        QFile file(QStringLiteral("/sys/power/wake_lock"));
        if (file.open(QIODevice::WriteOnly | QIODevice::Unbuffered))
            file.write("paperhub 120000000000");
    }
#endif
}

void Power::start()
{
    m_started = true;
    lock(true);
    light(true);
    m_sinceActivity.start();
    m_idle.start(m_idleLimit);
#ifdef Q_OS_LINUX
    QString path = qEnvironmentVariable("PAPERHUB_TASTE"); // for tests only
    if (path.isEmpty())
        path = EvdevDevice::findPath(QStringLiteral("30370000.snvs:snvs-powerkey"));
    if (!path.isEmpty())
        m_keyFile = ::open(QFile::encodeName(path).constData(), O_RDONLY | O_NONBLOCK | O_CLOEXEC);
    m_keyStop = ::eventfd(0, EFD_CLOEXEC);
    if (m_keyFile >= 0 && m_keyStop >= 0) {
        m_keyThread = std::thread([this] { watchKey(); });
        setKeyWorks(true);
    } else {
        qWarning("Cannot read the power button.");
    }
#endif
}

void Power::setKeyWorks(bool works)
{
    if (works == m_keyWorks)
        return;
    m_keyWorks = works;
    emit keyWorksChanged();
}

void Power::keyDown()
{
    m_wokeByPress = m_asleep;
    wake();
}

void Power::keyUp()
{
    if (!m_wokeByPress)
        sleep();
}

// Runs in its own thread and waits without a time limit while the button is at rest.
void Power::watchKey()
{
#ifdef Q_OS_LINUX
    constexpr int kLongPress = 3000;
    constexpr int kAnswerTime = 2000; // how long the UI may take to quit
    constexpr int kTermTime = 3000;   // after that the process ends without regard for the display
    using Clock = std::chrono::steady_clock;
    enum Stage { Idle, Held, Asked, Terminated } stage = Idle;
    Clock::time_point due;
    const auto next = [&](Stage to, int milliseconds) {
        stage = to;
        due = Clock::now() + std::chrono::milliseconds(milliseconds);
    };
    pollfd files[2] = {{m_keyFile, POLLIN, 0}, {m_keyStop, POLLIN, 0}};
    for (;;) {
        int timeout = -1;
        if (stage != Idle)
            timeout = int(std::max<long long>(0, std::chrono::ceil<std::chrono::milliseconds>(due - Clock::now()).count()));
        const int count = ::poll(files, 2, timeout);
        if (count < 0 && errno == EINTR)
            continue;
        const auto lost = [this] {
            QMetaObject::invokeMethod(this, [this] {
                qWarning("The power button is no longer readable.");
                setKeyWorks(false);
            }, Qt::QueuedConnection);
        };
        if (count < 0)
            lost();
        if (count < 0 || files[1].revents)
            return;
        if (count == 0) {
            if (stage == Held) {
                QMetaObject::invokeMethod(this, &Power::exitRequested, Qt::QueuedConnection);
                next(Asked, kAnswerTime);
            } else if (stage == Asked) { // SIGTERM counts as an orderly end for systemd
                ::kill(::getpid(), SIGTERM);
                next(Terminated, kTermTime);
            } else {
                ::_exit(0);
            }
            continue;
        }
        input_event event;
        ssize_t bytes;
        while ((bytes = ::read(m_keyFile, &event, sizeof(event))) == ssize_t(sizeof(event))) {
            if (event.type != EV_KEY || event.code != KEY_POWER)
                continue;
            if (event.value == 1 && stage == Idle) {
                // The button press only wakes the tablet briefly. This lock holds until the UI takes over.
                QFile file(QStringLiteral("/sys/power/wake_lock"));
                if (file.open(QIODevice::WriteOnly | QIODevice::Unbuffered))
                    file.write("paperhub-taste 10000000000");
                next(Held, kLongPress);
                QMetaObject::invokeMethod(this, &Power::keyDown, Qt::QueuedConnection);
            } else if (event.value == 0 && stage == Held) {
                stage = Idle;
                QMetaObject::invokeMethod(this, &Power::keyUp, Qt::QueuedConnection);
            }
        }
        if (bytes == 0 || (bytes < 0 && errno != EAGAIN && errno != EINTR)) {
            files[0].fd = -1; // Device gone. A shutdown in progress continues.
            lost();
        }
    }
#endif
}

// Only one timestamp per input. The timer expires at most once per sleep time.
bool Power::activity(bool marker)
{
    if (m_asleep && !marker)
        return false;
    m_sinceActivity.restart();
    if (!m_asleep) {
        if (m_sinceBattery.elapsed() >= kBatteryAge)
            readBattery();
        return false;
    }
    wake();
    return true;
}

// The approaching marker only wakes the processor. Without a lock it would fall asleep again before touching down.
void Power::markerArrived()
{
    if (!m_asleep)
        return;
    QFile file(QStringLiteral("/sys/power/wake_lock"));
    if (file.open(QIODevice::WriteOnly | QIODevice::ExistingOnly | QIODevice::Unbuffered))
        file.write("paperhub-marker 5000000000");
}

void Power::checkIdle()
{
    const qint64 remaining = m_idleLimit - m_sinceActivity.elapsed();
    if (remaining > 0)
        m_idle.start(int(remaining));
    else
        sleep();
}

void Power::sleep()
{
    if (m_asleep)
        return;
    m_asleep = true;
    light(false);
    m_idle.stop();
    readBattery(); // the sleep screen shows the state at the time of falling asleep
    emit asleepChanged();
    m_release.start();
}

void Power::wake()
{
    m_release.stop();
    lock(true);
    m_sinceActivity.restart();
    if (!m_idle.isActive())
        m_idle.start(m_idleLimit);
    if (!m_asleep)
        return;
    m_asleep = false;
    light(true);
    readBattery();
    emit asleepChanged();
}

// The steps rise quadratically, because in the dark small differences are more noticeable.
// The value applies until the end of the session. After that sitzung.sh restores reMarkable's value.
void Power::setBrightness(int level)
{
    level = qBound(0, level, brightnessSteps());
    if (!dimmable() || level == m_level)
        return;
    const double share = double(level) / brightnessSteps();
    const int value = level == 0 ? 0 : qMax(1, qRound(m_lightMax * share * share));
    if (!m_asleep && !writeLight(value))
        return; // display and light stay at the previous value, lightFailed reports it
    m_light = value;
    m_level = level;
    emit brightnessChanged();
}

// If the light is switched off, it stays untouched.
void Power::light(bool on)
{
    if (m_light > 0)
        writeLight(on ? m_light : 0);
}

bool Power::writeLight(int value)
{
    QFile file(m_lightFolder + QStringLiteral("/brightness"));
    const bool written = file.open(QIODevice::WriteOnly | QIODevice::ExistingOnly | QIODevice::Unbuffered) && file.write(QByteArray::number(value)) > 0;
    if (written == m_lightFailed) {
        m_lightFailed = !written;
        emit lightFailedChanged();
    }
    return written;
}

void Power::setIdleMinutes(int minutes)
{
    const int limit = std::max(1, minutes) * 60 * 1000;
    if (limit == m_idleLimit)
        return;
    m_idleLimit = limit;
    if (m_idle.isActive())
        m_idle.start(int(std::max<qint64>(0, m_idleLimit - m_sinceActivity.elapsed())));
}

void Power::lock(bool on)
{
#ifdef Q_OS_LINUX
    if (on == m_locked)
        return;
    QFile file(on ? QStringLiteral("/sys/power/wake_lock") : QStringLiteral("/sys/power/wake_unlock"));
    if (file.open(QIODevice::WriteOnly | QIODevice::Unbuffered) && file.write("paperhub") > 0)
        m_locked = on;
#else
    m_locked = on;
#endif
}
