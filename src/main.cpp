#include "gesture.h"
#include "register.h"
#include "service.h"

#include <QCommandLineParser>
#include <QDir>
#include <QGuiApplication>
#include <QFileInfo>
#include <QImage>
#include <QImageReader>
#include <QQmlApplicationEngine>
#include <QQmlComponent>
#include <QQuickWindow>
#include <QRegularExpression>
#include <QTimer>
#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <thread>

#ifndef Q_OS_WIN
#include <sys/stat.h>
#endif

namespace {
constexpr int kStartFailed = 3; // no automatic restart by systemd

// Records when a start phase has been reached, in seconds since power-on as "ph" does it.
// Only for a start through "ph start" (PAPERHUB_ZEITEN), shown with "ph zeiten". Each phase counts
// once, so that a restart by systemd after a crash does not distort the values of the start.
void mark(const char *phase)
{
    const QString path = qEnvironmentVariable("PAPERHUB_ZEITEN");
    QFile uptime(QStringLiteral("/proc/uptime")), times(path);
    if (path.isEmpty() || !uptime.open(QIODevice::ReadOnly) || !times.open(QIODevice::ReadWrite | QIODevice::Append))
        return;
    const QByteArray key = QByteArray(phase) + ' ';
    times.seek(0);
    if (('\n' + times.readAll()).contains('\n' + key))
        return;
    times.write(key + uptime.readAll().split(' ').constFirst() + '\n');
}

// Output of games does not reach the log. It could contain fleet placements. This
// applies to console.log as well as to the text of an exception. Of messages from a module
// only the location is kept, so that an error can still be found.
void logMessage(QtMsgType type, const QMessageLogContext &context, const QString &text)
{
    const QLatin1String category(context.category ? context.category : "");
    if ((category == QLatin1String("qml") || category == QLatin1String("js")) && type != QtFatalMsg)
        return;
    static const char *const names[] = {"DEBUG", "WARNUNG", "FEHLER", "ABBRUCH", "INFO"};
    static const QRegularExpression place(QStringLiteral("/modules/([^:\\s]+)(?::(\\d+))?"));
    const QString file = QString::fromUtf8(context.file ? context.file : "");
    auto match = place.match(text);
    if (!match.hasMatch())
        match = place.match(file);
    if (match.hasMatch() && type != QtFatalMsg) {
        const QString line = match.captured(2).isEmpty() ? QString::number(context.line) : match.captured(2);
        std::fprintf(stderr, "%s Spiel %s, Zeile %s\n", names[type], match.captured(1).toUtf8().constData(), line.toUtf8().constData());
        std::fflush(stderr);
        return;
    }
    std::fprintf(stderr, "%s %s\n", names[type], text.toLocal8Bit().constData());
    std::fflush(stderr);
}

int inspect(const QString &directory)
{
    const QVariantMap result = inspectModule(QDir(directory).absolutePath());
    const bool ok = result.value(QStringLiteral("ok")).toBool();
    if (ok)
        std::printf("%s %s\n", qPrintable(result.value(QStringLiteral("id")).toString()),
                    qPrintable(result.value(QStringLiteral("version")).toString()));
    else
        std::printf("%s\n", result.value(QStringLiteral("problem")).toString().toUtf8().constData());
    return ok ? 0 : 4;
}

// In addition to checking the files: draw the preview image and compile the entry point.
// If one of them hangs, "ph" ends the call after a time limit.
int tryModule(QQmlEngine &engine, const QString &directory)
{
    const int code = inspect(directory);
    if (code != 0)
        return code;
    const QVariantMap module = inspectModule(QDir(directory).absolutePath());
    QImageReader preview(module.value(QStringLiteral("preview")).toUrl().toLocalFile());
    preview.setScaledSize(QSize(600, 400));
    if (preview.read().isNull()) {
        std::printf("The preview image cannot be drawn.\n");
        return 4;
    }
    QQmlComponent component(&engine, module.value(QStringLiteral("entry")).toUrl());
    if (!component.isReady()) {
        std::printf("The game cannot be compiled: %s\n", component.errorString().trimmed().toUtf8().constData());
        return 4;
    }
    return 0;
}

// Checks without a display whether the UI and all valid games can be compiled and
// whether an image is actually produced.
int selfTest(QQmlEngine &engine, QQuickWindow *window, const Modules &modules)
{
    const QImage image = window->grabWindow();
    bool painted = false;
    for (int y = 0; y < image.height() && !painted; y += 7)
        for (int x = 0; x < image.width() && !painted; x += 7)
            painted = image.pixel(x, y) != image.pixel(0, 0);
    if (!painted) {
        std::printf("FAIL   No frame was drawn.\n");
        return kStartFailed;
    }
    std::printf("OK     User interface, Qt %s, %d x %d\n", qVersion(), image.width(), image.height());
    for (const QVariant &entry : modules.list()) {
        const QVariantMap module = entry.toMap();
        const QByteArray title = module.value(QStringLiteral("title")).toString().toUtf8();
        std::printf("       checking %s\n", title.constData()); // names the game if it hangs
        std::fflush(stdout);
        if (!module.value(QStringLiteral("ok")).toBool()) {
            std::printf("BROKEN %s: %s\n", title.constData(), module.value(QStringLiteral("problem")).toString().toUtf8().constData());
            continue;
        }
        QQmlComponent component(&engine, module.value(QStringLiteral("entry")).toUrl());
        if (component.isReady())
            std::printf("OK     %s %s\n", title.constData(), qPrintable(module.value(QStringLiteral("version")).toString()));
        else
            std::printf("BROKEN %s: %s\n", title.constData(), component.errorString().toUtf8().constData());
    }
    return 0;
}

// The thread of all WorkerScripts is a child of the engine. Qt 6.10.3 only ends it when the
// engine's JavaScript machine has already been released, and processes pending events in doing so.
// A step of the garbage collection still outstanding would then access released memory.
// Children end in the order of their creation. This one is created before every worker and discards
// the step in time, on every way out of main().
void dropPendingCollection(QObject *engine)
{
    QObject::connect(new QObject(engine), &QObject::destroyed,
                     [engine] { QCoreApplication::removePostedEvents(engine, QEvent::MetaCall); });
}

// If a worker is still computing, the end of the engine waits for it. After five seconds the process
// therefore ends without further cleanup, but with its return value. Otherwise systemd would abort after
// TimeoutStopSec (sitzung.sh), treat that as a failure and restart PaperHub.
void limitShutdown(int code)
{
    std::thread([code] {
        std::this_thread::sleep_for(std::chrono::seconds(5));
        std::_Exit(code);
    }).detach();
}
}

int main(int argc, char *argv[])
{
#ifndef Q_OS_WIN
    ::umask(077);
#endif
    qInstallMessageHandler(logMessage);
    // Readiness: without display and without UI, hence before QGuiApplication.
    if (argc == 3 && std::strcmp(argv[1], "--lauschen") == 0)
        return listenForGesture(argc, argv, argv[2]);
    Input::selectTouchDevice();
    // From weight 700 Qt thickens the letters artificially, although the tablet's fonts are already bold
    // through their wght axis. They would then stick together.
    qputenv("QT_NO_SYNTHESIZED_BOLD", "1");
    QGuiApplication app(argc, argv);
    app.setApplicationName(QStringLiteral("PaperHub Games"));
    app.setApplicationVersion(QStringLiteral(PAPERHUB_VERSION));

    QCommandLineParser parser;
    const QCommandLineOption root(QStringLiteral("root"), QStringLiteral("Datenverzeichnis"), QStringLiteral("path"),
                                  QStringLiteral("/home/root/paperhub/games-platform"));
    const QCommandLineOption ui(QStringLiteral("ui"), QStringLiteral("Directory of the user interface"), QStringLiteral("path"),
                                QCoreApplication::applicationDirPath() + QStringLiteral("/ui"));
    const QCommandLineOption probe(QStringLiteral("probe"), QStringLiteral("Device test instead of the hub"));
    const QCommandLineOption test(QStringLiteral("selbsttest"), QStringLiteral("Check without the display and exit"));
    const QCommandLineOption check(QStringLiteral("modul-pruefen"), QStringLiteral("Check a module directory"), QStringLiteral("Pfad"));
    const QCommandLineOption trial(QStringLiteral("modul-testen"), QStringLiteral("Check, draw and compile a module"), QStringLiteral("Pfad"));
    parser.addOptions({root, ui, probe, test, check, trial});
    parser.addVersionOption();
    parser.process(app);
    if (parser.isSet(check))
        return inspect(parser.value(check));

    Service service;
    const bool testing = parser.isSet(test);
    if (!testing)
        mark("programm");
    Host host(testing);
    EpaperDisplay display;
    Input input;
    Power power;
    Modules modules(parser.value(root));
    if (!testing)
        mark("spiele-geprueft");
    Prefs prefs(parser.value(root));
    registerHostTypes(&host, &display, &input, &power, &modules, &prefs);
    // The sleep time from the settings. PAPERHUB_RUHE_MINUTEN takes precedence during development.
    if (!qEnvironmentVariableIsSet("PAPERHUB_RUHE_MINUTEN")) {
        power.setIdleMinutes(prefs.sleepMinutes());
        QObject::connect(&prefs, &Prefs::sleepMinutesChanged, &power, [&] { power.setIdleMinutes(prefs.sleepMinutes()); });
    }

    QQmlApplicationEngine engine;
    dropPendingCollection(&engine);
    engine.addImportPath(parser.value(ui));
    if (parser.isSet(trial))
        return tryModule(engine, parser.value(trial));
    engine.load(QUrl::fromLocalFile(QDir(parser.value(ui)).absoluteFilePath(
        parser.isSet(probe) ? QStringLiteral("Probe.qml") : QStringLiteral("Shell.qml"))));
    auto *window = engine.rootObjects().isEmpty() ? nullptr : qobject_cast<QQuickWindow *>(engine.rootObjects().constFirst());
    if (!window) {
        qCritical("The user interface could not be loaded.");
        return kStartFailed;
    }
    if (!testing)
        mark("oberflaeche-geladen");
    display.attach(window);
    input.attach(window);
    QObject::connect(&input, &Input::activity, &power, [&](bool marker) {
        if (power.activity(marker))
            input.hold(500); // The waking tap hits nothing below the sleep screen.
    });
    QObject::connect(&input, &Input::markerArrived, &power, &Power::markerArrived);
    QObject::connect(&power, &Power::exitRequested, &host, &Host::exitToRemarkable);

    if (testing) {
        int result = kStartFailed;
        // grabWindow draws by itself, no waiting time is needed before it.
        QTimer::singleShot(0, &app, [&] {
            result = selfTest(engine, window, modules);
            QCoreApplication::exit(result);
        });
        return app.exec();
    }
    if (display.epaper()) {
        power.start();
        // Without a connection to the PC the button is the way out of a hanging UI. If it is missing,
        // no start: systemd brings back the reMarkable interface.
        if (!power.keyWorks() && qEnvironmentVariableIsSet("PAPERHUB_KABELLOS")) {
            qCritical("No start without a cable while the power button is unavailable.");
            return kStartFailed;
        }
    }
    QObject::connect(window, &QQuickWindow::frameSwapped, &service, &Service::ready,
                     Qt::ConnectionType(Qt::QueuedConnection | Qt::SingleShotConnection));
    QObject::connect(window, &QQuickWindow::frameSwapped, &app, [] { mark("erstes-bild"); },
                     Qt::ConnectionType(Qt::QueuedConnection | Qt::SingleShotConnection));
    // Substitute in case the e-paper backend does not report frameSwapped: the UI is loaded
    // and the event loop is running.
    QTimer::singleShot(5000, &service, &Service::ready);
    const int code = app.exec();
    service.stopping();
    modules.leave(); // orderly end, not a crash of the game
    limitShutdown(code);
    return code;
}
