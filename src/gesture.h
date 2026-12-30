#pragma once
#include <QPoint>
#include <QtGlobal>
#include <algorithm>
#include <array>

// Detects five fingers resting still as the start gesture (readiness, "ph bereit").
//
// A writing palm must never trigger it. That is why the fingers have to be spread wide,
// hold still, and the marker must not have been used shortly before.
// Dimensions in device units of the Elan touch panel: about 11.5 units per millimetre.
class RestGesture
{
public:
    static constexpr int kFingers = 5;
    static constexpr int kHold = 2500;       // ms
    static constexpr int kStill = 80;        // at most about 7 mm of movement
    static constexpr int kSpread = 700;      // at least about 6 cm apart
    static constexpr int kMarkerPause = 5000; // ms

    void touch(int type, int code, int value, qint64 now);
    void marker(qint64 now) { m_marker = now; m_since = -1; }

    // true exactly once per gesture. Must also be polled without new events, because
    // fingers lying still no longer produce events.
    bool fired(qint64 now);
    // Point in time at which fired() can become true, or -1.
    qint64 due() const { return m_since < 0 || m_done ? -1 : m_since + kHold; }
    // Milliseconds until then, or -1. A timer can fire earlier than requested. Then
    // ask here again: fingers lying still bring no new opportunity.
    qint64 wait(qint64 now) const { return due() < 0 ? -1 : std::max<qint64>(0, due() - now); }

private:
    struct Contact { bool down = false; QPoint position, origin; };
    void frame(qint64 now);
    std::array<Contact, 16> m_contacts;
    size_t m_slot = 0;
    qint64 m_since = -1;
    qint64 m_marker = -kMarkerPause;
    bool m_done = false;
};

// Runs without a UI alongside Xochitl and calls "<ph> start kabellos" after the gesture.
// Only reports ready once touch and marker are readable, and ends when one of them fails.
int listenForGesture(int &argc, char **argv, const char *command);
