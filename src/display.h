#pragma once
#include <QObject>
#include <QPointer>
#include <QQuickItem>
#include <QQuickWindow>
#include <QVariantMap>

// Access to the native refresh control of reMarkable's e-paper backend.
//
// The interface is not documented. That is why it is looked up at runtime and
// addressed only through its Qt meta object. If it is missing or named differently,
// "available" stays false and the UI only uses the black and white wash.
class EpaperDisplay : public QObject
{
    Q_OBJECT
    Q_PROPERTY(bool available READ available NOTIFY probed)
    Q_PROPERTY(bool epaper READ epaper CONSTANT)
    Q_PROPERTY(QVariantMap details READ details NOTIFY probed)
public:
    explicit EpaperDisplay(QObject *parent = nullptr);

    void attach(QQuickWindow *window);
    bool available() const { return m_ghostControl; }
    bool epaper() const { return m_epaper; }
    QVariantMap details() const { return m_details; }

    // Physical blink refresh of the whole display. Returns false if the backend does not
    // offer it. mode: "BlinkNow", "BlinkLater" or "BleachNow".
    Q_INVOKABLE bool ghostControl(const QString &mode);

    // Sets the display mode ("UI", "Content", "Mono", "Animation", "Pen") for the
    // area of item. Without support nothing happens.
    Q_INVOKABLE bool setMode(QQuickItem *item, const QString &mode);

signals:
    void probed();

private:
    void probe();
    QObject *framebuffer() const;

    bool m_epaper = false;
    bool m_ghostControl = false;
    QVariantMap m_details;
    QPointer<QQuickWindow> m_window;
};
