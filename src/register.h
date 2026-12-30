#pragma once
#include "display.h"
#include "host.h"
#include "input.h"
#include "modules.h"
#include "power.h"
#include "prefs.h"

#include <QtQml>

// Provides the native services in QML under "import PaperHub.Host 1.0". Used by both the
// app and the UI tests.
inline void registerHostTypes(Host *host, EpaperDisplay *display, Input *input, Power *power, Modules *modules, Prefs *prefs)
{
    constexpr auto uri = "PaperHub.Host";
    qmlRegisterSingletonInstance(uri, 1, 0, "Host", host);
    qmlRegisterSingletonInstance(uri, 1, 0, "Display", display);
    qmlRegisterSingletonInstance(uri, 1, 0, "Input", input);
    qmlRegisterSingletonInstance(uri, 1, 0, "Power", power);
    qmlRegisterSingletonInstance(uri, 1, 0, "Modules", modules);
    qmlRegisterSingletonInstance(uri, 1, 0, "Prefs", prefs);
    qmlRegisterUncreatableType<GameStorage>(uri, 1, 0, "GameStorage", QStringLiteral("Nur über Modules.storage()"));
}
