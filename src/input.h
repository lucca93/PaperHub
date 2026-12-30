#pragma once
#include "evdev.h"

#include <QElapsedTimer>
#include <QObject>
#include <QPointingDevice>
#include <QPointF>
#include <QPointer>
#include <QQuickWindow>

// Combines finger and marker into a single, debounced pointer input.
//
// Fingers arrive as touch events from the e-paper plugin. This class reads the marker
// itself and delivers it as a mouse event with its own pointing device. In QML an
// ordinary MouseArea is therefore enough for both.
//
// Rules: only one pointer ever counts. As long as the marker is in range and shortly
// afterwards, fingers are ignored (palm). If the palm rests before the marker,
// its touch is cancelled and triggers nothing more. hold() blocks new input for
// a short time, so that a quick double tap does not hit the next page.
class Input : public QObject
{
    Q_OBJECT
    Q_PROPERTY(QString device READ device NOTIFY pressed)
    Q_PROPERTY(bool markerAvailable READ markerAvailable CONSTANT)
public:
    explicit Input(QObject *parent = nullptr);

    // Call before QGuiApplication: binds the touch plugin to the right device.
    static void selectTouchDevice();
    void attach(QQuickWindow *window);

    QString device() const { return m_device; }
    bool markerAvailable() const { return m_marker.isOpen(); }

    Q_INVOKABLE void hold(int milliseconds);
    Q_INVOKABLE bool held() const;

    // Raw events of the marker. Public so that tests can feed them in without a device.
    void setMarkerRange(EvdevDevice::Range x, EvdevDevice::Range y) { m_rangeX = x; m_rangeY = y; }
    void markerEvent(int type, int code, int value);
    bool markerNear() const;

signals:
    void pressed(const QString &device, qreal x, qreal y);
    void activity(bool marker);
    void markerArrived(); // marker comes into range, without touching yet

protected:
    bool eventFilter(QObject *object, QEvent *event) override;

private:
    void markerFrame();
    void deliver(QEvent::Type type);
    void cancelTouch();

    QPointer<QQuickWindow> m_window;
    EvdevDevice m_marker;
    EvdevDevice::Range m_rangeX, m_rangeY;
    QElapsedTimer m_clock;
    qint64 m_holdUntil = 0;
    qint64 m_markerSeen = -10000;
    QString m_device;
    QPointF m_position;
    int m_rawX = 0, m_rawY = 0;
    bool m_tip = false;        // tip touches the glass (raw value)
    bool m_near = false;       // marker in range
    bool m_tipSent = false;    // press has been delivered
    bool m_dropped = false;    // kernel buffer overflowed
    bool m_delivering = false; // event originates from us
    bool m_swallowTouch = false;
    const QPointingDevice *m_touchDevice = nullptr; // set while an accepted touch is in progress
};
