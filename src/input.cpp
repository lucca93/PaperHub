#include "input.h"

#include <QCoreApplication>
#include <QMouseEvent>
#include <QPointingDevice>
#include <QTouchEvent>

namespace {
constexpr int kEvSyn = 0, kEvKey = 1, kEvAbs = 3;
constexpr int kSynReport = 0, kSynDropped = 3;
constexpr int kAbsX = 0, kAbsY = 1;
constexpr int kToolPen = 320, kToolRubber = 321, kTouch = 330;
constexpr qint64 kPalmGuard = 500; // ms during which fingers are ignored after the marker

const QPointingDevice *markerDevice()
{
    static const QPointingDevice device(QStringLiteral("PaperHub Marker"), 0x5048, QInputDevice::DeviceType::Stylus,
                                        QPointingDevice::PointerType::Pen,
                                        QInputDevice::Capability::Position | QInputDevice::Capability::Hover, 1, 1);
    return &device;
}
}

Input::Input(QObject *parent) : QObject(parent)
{
    m_clock.start();
}

void Input::selectTouchDevice()
{
    if (qEnvironmentVariableIsSet("QT_QPA_EVDEV_TOUCHSCREEN_PARAMETERS"))
        return;
    const QString path = EvdevDevice::findPath(qEnvironmentVariable("PAPERHUB_TOUCH", QStringLiteral("Elan touch input")));
    if (!path.isEmpty())
        qputenv("QT_QPA_EVDEV_TOUCHSCREEN_PARAMETERS", path.toUtf8());
}

void Input::attach(QQuickWindow *window)
{
    m_window = window;
    window->installEventFilter(this);
    const QString name = qEnvironmentVariable("PAPERHUB_MARKER", QStringLiteral("Elan marker input"));
    if (m_marker.open(name, [this](int type, int code, int value) { markerEvent(type, code, value); })) {
        m_rangeX = m_marker.range(kAbsX);
        m_rangeY = m_marker.range(kAbsY);
    }
}

void Input::hold(int milliseconds)
{
    m_holdUntil = qMax(m_holdUntil, m_clock.elapsed() + qBound(0, milliseconds, 5000));
}

bool Input::held() const
{
    return m_clock.elapsed() < m_holdUntil;
}

bool Input::markerNear() const
{
    return m_near || m_tip || m_clock.elapsed() - m_markerSeen < kPalmGuard;
}

void Input::markerEvent(int type, int code, int value)
{
    if (type == kEvSyn) {
        if (code == kSynDropped) {
            m_dropped = true;
        } else if (code == kSynReport) {
            if (m_dropped) { // events were lost: query the real state from the kernel
                m_dropped = false;
                const QBitArray keys = m_marker.keys();
                m_near = keys.testBit(kToolPen) || keys.testBit(kToolRubber);
                m_tip = keys.testBit(kTouch);
                m_rawX = m_marker.value(kAbsX);
                m_rawY = m_marker.value(kAbsY);
            }
            markerFrame();
        }
        return;
    }
    if (m_dropped) // Until the next SYN_REPORT the information is incomplete.
        return;
    if (type == kEvAbs && code == kAbsX)
        m_rawX = value;
    else if (type == kEvAbs && code == kAbsY)
        m_rawY = value;
    else if (type == kEvKey && (code == kToolPen || code == kToolRubber)) {
        if (value && !m_near)
            emit markerArrived();
        m_near = value != 0;
    } else if (type == kEvKey && code == kTouch)
        m_tip = value != 0;
}

void Input::markerFrame()
{
    m_markerSeen = m_clock.elapsed();
    if (m_near || m_tip)
        cancelTouch();
    if (!m_window || m_rangeX.maximum <= m_rangeX.minimum || m_rangeY.maximum <= m_rangeY.minimum)
        return;
    const QPointF position(qreal(m_rawX - m_rangeX.minimum) / (m_rangeX.maximum - m_rangeX.minimum) * m_window->width(),
                           qreal(m_rawY - m_rangeY.minimum) / (m_rangeY.maximum - m_rangeY.minimum) * m_window->height());
    if (m_tip && !m_tipSent) {
        m_position = position;
        m_tipSent = true;
        deliver(QEvent::MouseButtonPress);
    } else if (m_tip) {
        if ((position - m_position).manhattanLength() < 2)
            return;
        m_position = position;
        deliver(QEvent::MouseMove);
    } else if (m_tipSent) {
        m_tipSent = false;
        deliver(QEvent::MouseButtonRelease);
    }
}

// The palm was already resting before the marker came into range.
void Input::cancelTouch()
{
    if (!m_touchDevice || !m_window)
        return;
    QTouchEvent event(QEvent::TouchCancel, m_touchDevice);
    m_touchDevice = nullptr;
    QCoreApplication::sendEvent(m_window, &event);
    m_swallowTouch = true;
}

void Input::deliver(QEvent::Type type){
    const bool release = type == QEvent::MouseButtonRelease;
    QMouseEvent event(type, m_position, m_position, m_position,
                      type == QEvent::MouseMove ? Qt::NoButton : Qt::LeftButton,
                      release ? Qt::NoButton : Qt::LeftButton, Qt::NoModifier, markerDevice());
    event.setTimestamp(quint64(m_clock.elapsed()));
    m_delivering = true;
    QCoreApplication::sendEvent(m_window, &event);
    m_delivering = false;
}

bool Input::eventFilter(QObject *object, QEvent *event)
{
    switch (event->type()) {
    case QEvent::MouseButtonPress:
    case QEvent::MouseButtonDblClick: {
        const auto *mouse = static_cast<QMouseEvent *>(event);
        emit activity(m_delivering);
        if (held())
            return true; // a release without a press has no effect on a MouseArea
        m_device = m_delivering ? QStringLiteral("Marker") : QStringLiteral("Maus");
        emit pressed(m_device, mouse->position().x(), mouse->position().y());
        break;
    }
    case QEvent::TouchBegin: {
        const auto *touch = static_cast<QTouchEvent *>(event);
        emit activity(false);
        m_swallowTouch = held() || markerNear();
        if (m_swallowTouch) {
            event->accept();
            return true;
        }
        m_device = QStringLiteral("Finger");
        m_touchDevice = touch->pointingDevice();
        if (!touch->points().isEmpty())
            emit pressed(m_device, touch->points().first().position().x(), touch->points().first().position().y());
        break;
    }
    case QEvent::TouchUpdate:
    case QEvent::TouchEnd:
    case QEvent::TouchCancel:
        if (m_swallowTouch) {
            event->accept();
            return true;
        }
        if (event->type() != QEvent::TouchUpdate)
            m_touchDevice = nullptr;
        break;
    default:
        break;
    }
    return QObject::eventFilter(object, event);
}
