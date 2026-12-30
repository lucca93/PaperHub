#include "gesture.h"
#include "evdev.h"
#include "service.h"

#include <QCoreApplication>
#include <QElapsedTimer>
#include <QFile>
#include <QProcess>
#include <QTimer>
#include <algorithm>
#include <climits>
#include <cstdio>

namespace {
constexpr int kEvSyn = 0, kEvAbs = 3, kSynReport = 0, kSynDropped = 3;
constexpr int kMtSlot = 47, kMtX = 53, kMtY = 54, kMtTracking = 57;
}

void RestGesture::touch(int type, int code, int value, qint64 now)
{
    if (type == kEvSyn && code == kSynDropped) {
        m_contacts.fill({});
        m_since = -1;
    } else if (type == kEvSyn && code == kSynReport) {
        frame(now);
    } else if (type == kEvAbs) {
        if (code == kMtSlot) {
            m_slot = size_t(std::clamp(value, 0, int(m_contacts.size()) - 1));
            return;
        }
        Contact &contact = m_contacts[m_slot];
        if (code == kMtTracking) {
            contact.down = value >= 0;
            m_since = -1; // Every new or lifted touch restarts the measurement.
        } else if (code == kMtX) {
            contact.position.setX(value);
        } else if (code == kMtY) {
            contact.position.setY(value);
        }
    }
}

void RestGesture::frame(qint64 now)
{
    int count = 0, moved = 0;
    int left = INT_MAX, right = INT_MIN, top = INT_MAX, bottom = INT_MIN;
    for (Contact &contact : m_contacts) {
        if (!contact.down)
            continue;
        ++count;
        if (m_since < 0)
            contact.origin = contact.position;
        moved = std::max(moved, (contact.position - contact.origin).manhattanLength());
        left = std::min(left, contact.position.x());
        right = std::max(right, contact.position.x());
        top = std::min(top, contact.position.y());
        bottom = std::max(bottom, contact.position.y());
    }
    if (count == 0)
        m_done = false;
    const bool ready = count == kFingers && moved <= kStill
        && std::max(right - left, bottom - top) >= kSpread && now - m_marker >= kMarkerPause;
    if (!ready)
        m_since = -1;
    else if (m_since < 0)
        m_since = now;
}

bool RestGesture::fired(qint64 now)
{
    if (m_since < 0 || m_done || now - m_since < kHold)
        return false;
    m_done = true;
    return true;
}

int listenForGesture(int &argc, char **argv, const char *command)
{
    QCoreApplication app(argc, argv);
    Service service; // tells systemd that it is ready, "ph bereit" waits for this
    QElapsedTimer clock;
    clock.start();
    RestGesture gesture;
    EvdevDevice touch, marker;
    QTimer check;
    check.setSingleShot(true);
    check.setTimerType(Qt::PreciseTimer);
    // The fixed name ensures that systemd accepts no second start while one is running.
    const QString start = qEnvironmentVariable("PH_START", QStringLiteral("paperhub-start.service"));
    // A service of its own: the start stops Xochitl and must not depend on this process.
    QObject::connect(&check, &QTimer::timeout, &app, [&] {
        const qint64 now = clock.elapsed();
        if (gesture.fired(now)) {
            // first point in time for "ph zeiten", in seconds since power-on
            QFile uptime(QStringLiteral("/proc/uptime"));
            const QString seen = uptime.open(QIODevice::ReadOnly) ? QString::fromLatin1(uptime.readAll().split(' ').constFirst()) : QString();
            QProcess::startDetached(QStringLiteral("systemd-run"),
                                    {QStringLiteral("--quiet"), QStringLiteral("--collect"), QStringLiteral("--unit=") + start,
                                     QStringLiteral("-E"), QStringLiteral("PH_JA=1"), QStringLiteral("-E"), QStringLiteral("PH_GESTE=1"),
                                     QStringLiteral("-E"), QStringLiteral("PH_GESTE_ZEIT=") + seen,
                                     QStringLiteral("/bin/sh"), QString::fromLocal8Bit(command), QStringLiteral("start"), QStringLiteral("kabellos")});
        } else if (const qint64 rest = gesture.wait(now); rest >= 0) {
            check.start(int(rest) + 20);
        }
    });
    // Without this line readiness would only appear to exist, "ph status" shows it.
    const auto fail = [](const char *reason) {
        std::fprintf(stderr, "Bereitschaft: %s\n", reason);
        std::fflush(stderr);
        return 3;
    };
    // Without the marker the protection from the writing hand would be missing, so it is mandatory too.
    if (!marker.open(QStringLiteral("Elan marker input"), [&](int, int, int) { gesture.marker(clock.elapsed()); }))
        return fail("Cannot read pen input (Elan marker input).");
    const bool open = touch.open(QStringLiteral("Elan touch input"), [&](int type, int code, int value) {
        gesture.touch(type, code, value, clock.elapsed());
        if (type != kEvSyn)
            return;
        const qint64 rest = gesture.wait(clock.elapsed());
        if (rest < 0)
            check.stop();
        else if (!check.isActive())
            check.start(int(rest) + 20);
    });
    if (!open)
        return fail("Cannot read touch input (Elan touch input).");
    // The kernel only names the current slot when it changes.
    gesture.touch(kEvAbs, kMtSlot, touch.value(kMtSlot), 0);
    marker.onLost([&] { app.exit(fail("Lost pen input (Elan marker input).")); });
    touch.onLost([&] { app.exit(fail("Lost touch input (Elan touch input).")); });
    service.ready();
    return app.exec();
}
