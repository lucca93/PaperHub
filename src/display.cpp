#include "display.h"

#include <QGuiApplication>
#include <QLibrary>
#include <QMetaEnum>
#include <QMetaMethod>
#include <QTimer>
#include <cstring>
#include <typeinfo>
#include <new>

namespace {
// Symbols exported by the backend (libqsgepaper.so, firmware 3.30.0.121).
constexpr auto kInstance = "_ZN13EPFramebuffer8instanceEv";
constexpr auto kModeItemConstructor = "_ZN16EPScreenModeItemC1EP10QQuickItem";
constexpr auto kModeItemMeta = "_ZN16EPScreenModeItem16staticMetaObjectE";
// The exact object size is unknown. QQuickItem occupies 24 bytes plus a few fields.
constexpr size_t kModeItemReserve = 512;

QLibrary &backend()
{
    // The same file name as when loading it as a scene graph plugin: dlopen returns the already
    // loaded library and no second copy.
    static QLibrary library(QStringLiteral("/usr/lib/plugins/scenegraph/libqsgepaper.so"));
    return library;
}

QFunctionPointer symbol(const char *name)
{
    return backend().isLoaded() || backend().load() ? backend().resolve(name) : nullptr;
}
}

EpaperDisplay::EpaperDisplay(QObject *parent)
    : QObject(parent), m_epaper(QGuiApplication::platformName() == QLatin1String("epaper"))
{
}

void EpaperDisplay::attach(QQuickWindow *window)
{
    m_window = window;
    if (!m_epaper)
        return;
    connect(window, &QQuickWindow::frameSwapped, this, &EpaperDisplay::probe,
            Qt::ConnectionType(Qt::QueuedConnection | Qt::SingleShotConnection));
    QTimer::singleShot(3000, this, &EpaperDisplay::probe); // in case frameSwapped does not arrive
}

QObject *EpaperDisplay::framebuffer() const
{
    if (!m_epaper)
        return nullptr;
    const auto instance = reinterpret_cast<QObject *(*)()>(symbol(kInstance));
    return instance ? instance() : nullptr;
}

void EpaperDisplay::probe()
{
    if (!m_details.isEmpty())
        return;
    QObject *fb = framebuffer();
    m_details.insert(QStringLiteral("framebuffer"), fb ? QString::fromLatin1(fb->metaObject()->className()) : QString());
    if (fb) {
        const QMetaObject *meta = fb->metaObject();
        QStringList methods;
        for (int i = QObject::staticMetaObject.methodCount(); i < meta->methodCount(); ++i)
            methods << QString::fromLatin1(meta->method(i).methodSignature());
        m_details.insert(QStringLiteral("methods"), methods);
        const int index = meta->indexOfEnumerator("GhostControlMode");
        if (index >= 0) {
            const QMetaEnum modes = meta->enumerator(index);
            QStringList keys;
            for (int i = 0; i < modes.keyCount(); ++i)
                keys << QStringLiteral("%1=%2").arg(QLatin1String(modes.key(i))).arg(modes.value(i));
            m_details.insert(QStringLiteral("ghostModes"), keys);
        }
        m_ghostControl = meta->indexOfMethod("clearGhosting()") >= 0;
    }
    if (const auto meta = reinterpret_cast<const QMetaObject *>(symbol(kModeItemMeta))) {
        const int index = meta->indexOfEnumerator("Mode");
        QStringList keys;
        for (int i = 0; index >= 0 && i < meta->enumerator(index).keyCount(); ++i)
            keys << QString::fromLatin1(meta->enumerator(index).key(i));
        m_details.insert(QStringLiteral("screenModes"), keys);
    }
    emit probed();
}

bool EpaperDisplay::ghostControl(const QString &mode)
{
    QObject *fb = framebuffer();
    if (!fb)
        return false;
    const QMetaObject *meta = fb->metaObject();
    const int enumIndex = meta->indexOfEnumerator("GhostControlMode");
    if (enumIndex < 0)
        return false;
    bool known = false;
    const int value = meta->enumerator(enumIndex).keyToValue(mode.toLatin1().constData(), &known);
    // FactoryReset is reserved for the manufacturer and is never triggered.
    if (!known || mode == QLatin1String("FactoryReset"))
        return false;
    for (int i = QObject::staticMetaObject.methodCount(); i < meta->methodCount(); ++i) {
        const QMetaMethod method = meta->method(i);
        if (method.name() == "clearGhosting" && method.parameterCount() == 0 && mode == QLatin1String("BlinkNow"))
            return method.invoke(fb, Qt::DirectConnection);
        if (method.name() == "scheduleGhostRemoval" && method.parameterCount() == 0 && mode == QLatin1String("BlinkLater"))
            return method.invoke(fb, Qt::DirectConnection);
    }
    using Control = void (*)(QObject *, int);
    // The method is virtual. The bleach mode exists only in the class of the colour display.
    const bool colour = qstrcmp(typeid(*fb).name(), "18EPFramebufferAcep2") == 0;
    const auto control = reinterpret_cast<Control>(symbol(colour
        ? "_ZN18EPFramebufferAcep212ghostControlEN13EPFramebuffer16GhostControlModeE"
        : "_ZN13EPFramebuffer12ghostControlENS_16GhostControlModeE"));
    if (!control)
        return false;
    control(fb, value);
    return true;
}

bool EpaperDisplay::setMode(QQuickItem *item, const QString &mode)
{
    if (!m_epaper || !item)
        return false;
    auto modeItem = item->findChild<QQuickItem *>(QStringLiteral("paperhub.mode"), Qt::FindDirectChildrenOnly);
    if (!modeItem) {
        using Constructor = void (*)(void *, QQuickItem *);
        const auto construct = reinterpret_cast<Constructor>(symbol(kModeItemConstructor));
        if (!construct)
            return false;
        void *memory = ::operator new(kModeItemReserve);
        std::memset(memory, 0, kModeItemReserve);
        construct(memory, item);
        modeItem = static_cast<QQuickItem *>(memory);
        modeItem->setObjectName(QStringLiteral("paperhub.mode"));
        modeItem->setParent(item);
        const auto resize = [item, modeItem] { modeItem->setSize(item->size()); };
        connect(item, &QQuickItem::widthChanged, modeItem, resize);
        connect(item, &QQuickItem::heightChanged, modeItem, resize);
        resize();
    }
    const QMetaObject *meta = modeItem->metaObject();
    const int index = meta->indexOfEnumerator("Mode");
    if (index < 0)
        return false;
    bool known = false;
    const int value = meta->enumerator(index).keyToValue(mode.toLatin1().constData(), &known);
    return known && modeItem->setProperty("mode", value);
}
