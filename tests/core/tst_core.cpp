#include "gesture.h"
#include "input.h"
#include "modules.h"
#include "power.h"
#include "prefs.h"
#include "storage.h"

#include <QCryptographicHash>
#include <QDirIterator>
#include <QJsonDocument>
#include <QJsonObject>
#include <QRandomGenerator>
#include <QQmlComponent>
#include <QQmlEngine>
#include <QQuickItem>
#include <QQuickWindow>
#include <QTemporaryDir>
#include <QTest>
#include <QSignalSpy>
#include <QTouchEvent>

#ifdef Q_OS_LINUX
#include <atomic>
#include <csignal>
#include <fcntl.h>
#include <linux/input.h>
#include <sys/stat.h>
#include <thread>
#include <unistd.h>
#endif

namespace {
void put(const QString &path, const QByteArray &data)
{
    QDir().mkpath(QFileInfo(path).absolutePath());
    QFile file(path);
    QVERIFY(file.open(QIODevice::WriteOnly));
    file.write(data);
}
QByteArray get(const QString &path)
{
    QFile file(path);
    return file.open(QIODevice::ReadOnly) ? file.readAll() : QByteArray();
}
void sign(const QString &directory)
{
    QFile::remove(directory + "/SHA256SUMS");
    QByteArray sums;
    QDirIterator it(directory, QDir::Files, QDirIterator::Subdirectories);
    while (it.hasNext()) {
        const QString path = it.next();
        sums += QCryptographicHash::hash(get(path), QCryptographicHash::Sha256).toHex() + "  "
              + QDir(directory).relativeFilePath(path).toUtf8() + '\n';
    }
    put(directory + "/SHA256SUMS", sums);
}
QJsonObject manifest(const QString &id)
{
    return {{"manifest", 1}, {"id", id}, {"title", "Probe"}, {"version", "1.2.3"}, {"hubApi", "1.0"},
            {"entry", "Main.qml"}, {"preview", "bild.svg"}, {"players", "2"}, {"orientation", "landscape"}};
}
void makeModule(const QString &root, const QString &id, const QJsonObject &object)
{
    const QString directory = root + "/modules/" + id;
    put(directory + "/manifest.json", QJsonDocument(object).toJson());
    put(directory + "/Main.qml", "import QtQuick\nItem {}\n");
    put(directory + "/bild.svg", "<svg xmlns='http://www.w3.org/2000/svg'/>");
    sign(directory);
}
}

class CoreTest : public QObject
{
    Q_OBJECT
private slots:
    void saveAndLoad()
    {
        QTemporaryDir root;
        GameStorage storage(root.path(), "a.b", "1.0.0");
        QVERIFY(!storage.exists());
        QCOMPARE(storage.load()["status"].toString(), "leer");
        QVERIFY(storage.save("geheim äöü \"x\"", "Anna gegen Ben", 1));
        QVERIFY(storage.exists());
        GameStorage again(root.path(), "a.b", "1.0.0");
        QCOMPARE(again.summary(), "Anna gegen Ben");
        const auto loaded = again.load();
        QCOMPARE(loaded["status"].toString(), "ok");
        QCOMPARE(loaded["payload"].toString(), "geheim äöü \"x\"");
        QCOMPARE(loaded["schema"].toInt(), 1);
        QVERIFY(again.clear());
        QVERIFY(!again.exists());
    }

    // Every conceivable damage to the current file leads to the last intact backup.
    void damagedSaveFallsBack()
    {
        QTemporaryDir root;
        const QString current = root.path() + "/saves/a.b/spielstand.json";
        GameStorage storage(root.path(), "a.b", "1.0.0");
        QVERIFY(storage.save("eins", "1", 1));
        QVERIFY(storage.save("zwei", "2", 1));
        const QByteArray good = get(current);
        QRandomGenerator random(7);
        for (int i = 0; i < 300; ++i) {
            QByteArray bad = good;
            switch (i % 4) {
            case 0: bad.truncate(random.bounded(int(good.size()))); break;
            case 1: { const int at = random.bounded(int(bad.size())); bad[at] = char(bad[at] ^ (1 << random.bounded(7))); break; }
            case 2: bad.replace("zwei", "drei"); break;
            case 3: bad.replace("\"schema\":1", "\"schema\":9"); break;
            }
            if (bad == good)
                continue;
            put(current, bad);
            GameStorage reader(root.path(), "a.b", "1.0.0");
            QVERIFY(reader.exists());
            const auto loaded = reader.load();
            // A flipped bit in the timestamp format or the like is always caught by the checksum.
            QVERIFY2(loaded["payload"].toString() != "drei", "gefälschter Inhalt angenommen");
            if (loaded["status"].toString() == "sicherung")
                QCOMPARE(loaded["payload"].toString(), "eins");
            else
                QVERIFY(loaded["status"].toString() == "neuer" || loaded["payload"].toString() == "zwei");
        }
    }

    void damagedFileNeverReplacesBackup()
    {
        QTemporaryDir root;
        const QString folder = root.path() + "/saves/a.b/";
        { GameStorage s(root.path(), "a.b", "1.0.0"); QVERIFY(s.save("eins", "", 1)); QVERIFY(s.save("zwei", "", 1)); }
        put(folder + "spielstand.json", "kaputt");
        GameStorage storage(root.path(), "a.b", "1.0.0");
        QVERIFY(storage.save("drei", "", 1));
        put(folder + "spielstand.json", "wieder kaputt");
        GameStorage last(root.path(), "a.b", "1.0.0");
        QCOMPARE(last.load()["payload"].toString(), "eins");
        put(folder + "sicherung.json", "auch kaputt");
        put(folder + "spielstand.json", "kaputt");
        GameStorage none(root.path(), "a.b", "1.0.0");
        QVERIFY(!none.exists());
        QCOMPARE(none.load()["status"].toString(), "defekt");
        QCOMPARE(get(folder + "defekt.json"), "kaputt");
    }

    // abort between backup and rename
    void interruptedWrite()
    {
        QTemporaryDir root;
        const QString folder = root.path() + "/saves/a.b/";
        { GameStorage s(root.path(), "a.b", "1.0.0"); QVERIFY(s.save("eins", "", 1)); }
        QVERIFY(QFile::rename(folder + "spielstand.json", folder + "sicherung.json"));
        put(folder + "spielstand.json.neu", "halb");
        GameStorage storage(root.path(), "a.b", "1.0.0");
        QCOMPARE(storage.load()["payload"].toString(), "eins");
        QVERIFY(storage.save("zwei", "", 1));
        QCOMPARE(storage.load()["payload"].toString(), "zwei");
    }

    void newerFormatIsKept()
    {
        QTemporaryDir root;
        const QString current = root.path() + "/saves/a.b/spielstand.json";
        put(current, "{\"format\":2,\"game\":\"a.b\"}");
        GameStorage storage(root.path(), "a.b", "1.0.0");
        QVERIFY(storage.exists());
        QCOMPARE(storage.load()["status"].toString(), "neuer");
        QCOMPARE(get(current), "{\"format\":2,\"game\":\"a.b\"}");
    }

    void settings()
    {
        QTemporaryDir root;
        GameStorage storage(root.path(), "a.b", "1.0.0");
        QVERIFY(storage.settings().isEmpty());
        QVERIFY(storage.storeSettings({{"names", QStringList {"Zoë", "Jürg"}}}));
        QCOMPARE(storage.settings()["names"].toStringList(), QStringList({"Zoë", "Jürg"}));
        put(root.path() + "/settings/a.b.json", "{");
        QVERIFY(storage.settings().isEmpty());
    }

    void validModule()
    {
        QTemporaryDir root;
        makeModule(root.path(), "a.b", manifest("a.b"));
        const auto info = inspectModule(root.path() + "/modules/a.b");
        QVERIFY2(info["ok"].toBool(), qPrintable(info["problem"].toString()));
        QCOMPARE(info["landscape"].toBool(), true);
        Modules modules(root.path());
        QVERIFY(modules.storage("a.b"));
        QVERIFY(!modules.storage("fehlt"));
    }

    void optionalSlots_data()
    {
        QTest::addColumn<QString>("api");
        QTest::addColumn<QJsonValue>("value");
        QTest::addColumn<bool>("expected");
        QTest::newRow("ohne Angabe, 1.0") << "1.0" << QJsonValue(QJsonValue::Undefined) << false;
        QTest::newRow("ohne Angabe, 1.1") << "1.1" << QJsonValue(QJsonValue::Undefined) << false;
        QTest::newRow("ja, 1.0") << "1.0" << QJsonValue(true) << true;
        QTest::newRow("ja, 1.1") << "1.1" << QJsonValue(true) << true;
        QTest::newRow("ja, 1.2") << "1.2" << QJsonValue(true) << true;
        QTest::newRow("ja, 1.3") << "1.3" << QJsonValue(true) << true;
        QTest::newRow("nein") << "1.1" << QJsonValue(false) << false;
        QTest::newRow("Text statt Wahrheitswert") << "1.1" << QJsonValue("true") << false;
    }
    void optionalSlots()
    {
        QFETCH(QString, api);
        QFETCH(QJsonValue, value);
        QFETCH(bool, expected);
        QTemporaryDir root;
        QJsonObject object = manifest("a.b");
        object["hubApi"] = api;
        object["slots"] = value;        // undefined leaves the field out
        makeModule(root.path(), "a.b", object);
        const auto info = Modules(root.path()).module("a.b");
        QVERIFY2(info["ok"].toBool(), qPrintable(info["problem"].toString()));
        QCOMPARE(info["slots"].typeId(), int(QMetaType::Bool));
        QCOMPARE(info["slots"].toBool(), expected);
    }

    void brokenModules_data()
    {
        QTest::addColumn<QString>("key");
        QTest::addColumn<QJsonValue>("value");
        QTest::newRow("format") << "manifest" << QJsonValue(2);
        QTest::newRow("andere Kennung") << "id" << QJsonValue("c.d");
        QTest::newRow("Kennung ohne Punkt") << "id" << QJsonValue("muehle");
        QTest::newRow("Pfad als Kennung") << "id" << QJsonValue("../a");
        QTest::newRow("Titel fehlt") << "title" << QJsonValue("");
        QTest::newRow("Titel zu lang") << "title" << QJsonValue(QString(40, 'x'));
        QTest::newRow("Version") << "version" << QJsonValue("1.0");
        QTest::newRow("neuere Hauptversion") << "hubApi" << QJsonValue("2.0");
        QTest::newRow("neuere Nebenversion") << "hubApi" << QJsonValue("1.99");
        QTest::newRow("nächste Nebenversion") << "hubApi" << QJsonValue("1.6");
        QTest::newRow("Einstieg fehlt") << "entry" << QJsonValue("Fehlt.qml");
        QTest::newRow("Einstieg ausserhalb") << "entry" << QJsonValue("../../geheim.qml");
        QTest::newRow("Einstieg absolut") << "entry" << QJsonValue("/etc/passwd");
        QTest::newRow("Einstieg kein QML") << "entry" << QJsonValue("bild.svg");
        QTest::newRow("Vorschaubild fehlt") << "preview" << QJsonValue("nix.svg");
    }
    void brokenModules()
    {
        QFETCH(QString, key);
        QFETCH(QJsonValue, value);
        QTemporaryDir root;
        put(root.path() + "/geheim.qml", "import QtQuick\nItem {}\n");
        QJsonObject bad = manifest("a.b");
        bad[key] = value;
        makeModule(root.path(), "a.b", bad);
        makeModule(root.path(), "gut.spiel", manifest("gut.spiel"));
        Modules modules(root.path());
        QCOMPARE(modules.list().size(), 2);
        const auto broken = modules.module("a.b");
        QVERIFY(!broken["ok"].toBool());
        QVERIFY(!broken["problem"].toString().isEmpty());
        QVERIFY(!modules.storage("a.b"));
        QVERIFY(modules.module("gut.spiel")["ok"].toBool()); // other games stay usable
    }

    void tamperedModule()
    {
        QTemporaryDir root;
        const QString folder = root.path() + "/modules/a.b";
        const auto ok = [&] { return inspectModule(folder)["ok"].toBool(); };
        makeModule(root.path(), "a.b", manifest("a.b"));
        QVERIFY(ok());
        put(folder + "/Main.qml", "import QtQuick\nItem { x: 1 }\n");
        QVERIFY(!ok());
        makeModule(root.path(), "a.b", manifest("a.b"));
        put(folder + "/zusatz.qml", "");
        QVERIFY(!ok());
        QFile::remove(folder + "/zusatz.qml");
        QVERIFY(ok());
        put(folder + "/Main.qmlc", "fremd"); // Qt would prefer it to the checked Main.qml
        QVERIFY(!ok());
        QFile::remove(folder + "/Main.qmlc");
        QVERIFY(ok());
#ifndef Q_OS_WIN
        QVERIFY(QFile::link(root.path(), folder + "/teile"));
        QVERIFY(!ok());
        QFile::remove(folder + "/teile");
        QVERIFY(ok());
#endif
        QFile::remove(folder + "/SHA256SUMS");
        QVERIFY(!ok());
        put(folder + "/manifest.json", "{");
        QVERIFY(!ok());
    }

    void crashMarker()
    {
        QTemporaryDir root;
        makeModule(root.path(), "a.b", manifest("a.b"));
        Modules modules(root.path());
        QVERIFY(modules.takeCrash().isEmpty());
        modules.enter("a.b");
        Modules restarted(root.path());
        QCOMPARE(restarted.takeCrash()["id"].toString(), "a.b");
        QVERIFY(restarted.takeCrash().isEmpty());
        restarted.enter("a.b");
        restarted.leave();
        QVERIFY(restarted.takeCrash().isEmpty());
    }

    void restGesture_data()
    {
        QTest::addColumn<int>("fingers");
        QTest::addColumn<int>("distance");   // distance between two fingers
        QTest::addColumn<int>("drift");      // movement while holding
        QTest::addColumn<int>("held");       // ms
        QTest::addColumn<int>("markerAgo");  // ms, -1: marker never used
        QTest::addColumn<bool>("expected");
        QTest::newRow("fünf ruhige Finger") << 5 << 250 << 5 << 2600 << -1 << true;
        QTest::newRow("Marker lange her") << 5 << 250 << 5 << 2600 << 6000 << true;
        QTest::newRow("zu kurz") << 5 << 250 << 5 << 2000 << -1 << false;
        QTest::newRow("vier Finger") << 4 << 250 << 5 << 9000 << -1 << false;
        QTest::newRow("sechs Berührungen") << 6 << 250 << 5 << 9000 << -1 << false;
        QTest::newRow("Handballen, eng") << 5 << 60 << 5 << 9000 << -1 << false;
        QTest::newRow("in Bewegung") << 5 << 250 << 400 << 2600 << -1 << false;
        QTest::newRow("beim Schreiben") << 5 << 250 << 5 << 2600 << 1000 << false;
    }
    void restGesture()
    {
        QFETCH(int, fingers); QFETCH(int, distance); QFETCH(int, drift); QFETCH(int, held); QFETCH(int, markerAgo); QFETCH(bool, expected);
        RestGesture gesture;
        const qint64 start = 20000;
        if (markerAgo >= 0)
            gesture.marker(start - markerAgo);
        const auto frame = [&](int shift, qint64 now, bool first) {
            for (int i = 0; i < fingers; ++i) {
                gesture.touch(3, 47, i, now);
                if (first)
                    gesture.touch(3, 57, 100 + i, now);
                gesture.touch(3, 53, 300 + i * distance + shift, now);
                gesture.touch(3, 54, 900, now);
            }
            gesture.touch(0, 0, 0, now);
        };
        frame(0, start, true);
        for (int part = 1; part <= 4; ++part) {
            const qint64 now = start + held * part / 4;
            frame(drift * part / 4, now, false);
            if (part < 4 && held < 9000)
                QVERIFY(!gesture.fired(now));
        }
        QCOMPARE(gesture.fired(start + held), expected);
        QVERIFY(!gesture.fired(start + held + 10)); // never twice
        for (int i = 0; i < fingers; ++i) {
            gesture.touch(3, 47, i, start + held + 20);
            gesture.touch(3, 57, -1, start + held + 20);
        }
        gesture.touch(0, 0, 0, start + held + 20);
        QVERIFY(!gesture.fired(start + held + 9000)); // never after lifting
    }

    // Resting hand: no further events. A timer that is too early asks for the remaining time,
    // and each of the 30 gestures in a row counts exactly once.
    void restGestureWaits()
    {
        RestGesture gesture;
        QCOMPARE(gesture.wait(0), qint64(-1));
        const auto hand = [&](qint64 now, int tracking) {
            for (int i = 0; i < 5; ++i) {
                gesture.touch(3, 47, i, now);
                gesture.touch(3, 57, tracking < 0 ? -1 : tracking + i, now);
                if (tracking >= 0) {
                    gesture.touch(3, 53, 300 + i * 250, now);
                    gesture.touch(3, 54, 900, now);
                }
            }
            gesture.touch(0, 0, 0, now);
        };
        int fired = 0;
        for (int round = 0; round < 30; ++round) {
            const qint64 start = 20000 + round * 10000;
            hand(start, 1000 + round * 10);
            const qint64 early = start + RestGesture::kHold - 130; // up to 5 % ahead of time
            QVERIFY(!gesture.fired(early));
            QCOMPARE(gesture.wait(early), qint64(130));
            fired += gesture.fired(early + gesture.wait(early));
            QCOMPARE(gesture.wait(start + 3000), qint64(-1));
            fired += gesture.fired(start + 9000);
            hand(start + 9100, -1);
        }
        QCOMPARE(fired, 30);
    }

    void holdSwallowsPresses()
    {
        QQuickWindow window;
        window.resize(200, 200);
        Input input;
        input.attach(&window);
        window.show();
        int presses = 0;
        connect(&input, &Input::pressed, this, [&] { ++presses; });
        QTest::mouseClick(&window, Qt::LeftButton, {}, QPoint(20, 20));
        QCOMPARE(presses, 1);
        input.hold(150);
        QVERIFY(input.held());
        QTest::mouseClick(&window, Qt::LeftButton, {}, QPoint(20, 20));
        QCOMPARE(presses, 1);
        QTRY_VERIFY(!input.held());
        QTest::mouseClick(&window, Qt::LeftButton, {}, QPoint(20, 20));
        QCOMPARE(presses, 2);
    }

    // Area with two fields. Counts which field received a click.
    void palmBeforeMarker()
    {
        QQmlEngine engine;
        QQmlComponent component(&engine);
        component.setData("import QtQuick\nWindow { width: 400; height: 400; visible: true; property int left: 0; property int right: 0\n"
                          "MouseArea { width: 200; height: 400; onClicked: parent.Window.window.left++ }\n"
                          "MouseArea { x: 200; width: 200; height: 400; onClicked: parent.Window.window.right++ } }", QUrl());
        QScopedPointer<QObject> root(component.create());
        QVERIFY2(root, qPrintable(component.errorString()));
        auto *window = qobject_cast<QQuickWindow *>(root.data());
        QVERIFY(QTest::qWaitForWindowExposed(window));
        Input input;
        input.attach(window);
        input.setMarkerRange({0, 400}, {0, 400});
        QStringList devices;
        connect(&input, &Input::pressed, this, [&](const QString &device) { devices << device; });
        const auto marker = [&](bool near, bool tip, int x, int y) {
            input.markerEvent(1, 320, near);
            input.markerEvent(3, 0, x);
            input.markerEvent(3, 1, y);
            input.markerEvent(1, 330, tip);
            input.markerEvent(0, 0, 0);
        };
        QScopedPointer<QPointingDevice> touch(QTest::createTouchDevice());

        QTest::touchEvent(window, touch.data()).press(0, QPoint(300, 300), window);
        marker(true, false, 100, 100);
        marker(true, true, 100, 100);
        marker(true, false, 100, 100);
        QTest::touchEvent(window, touch.data()).move(0, QPoint(305, 300), window);
        QTest::touchEvent(window, touch.data()).release(0, QPoint(305, 300), window);
        QCOMPARE(root->property("left").toInt(), 1);   // marker hits
        QCOMPARE(root->property("right").toInt(), 0);  // palm triggers nothing
        QCOMPARE(devices, QStringList({"Finger", "Marker"}));

        marker(false, false, 100, 100);
        QTRY_VERIFY(!input.markerNear());
        QTest::touchEvent(window, touch.data()).press(1, QPoint(300, 300), window);
        QTest::touchEvent(window, touch.data()).release(1, QPoint(300, 300), window);
        QCOMPARE(root->property("right").toInt(), 1);  // fingers work again afterwards
        QCOMPARE(root->property("left").toInt(), 1);
    }

    // In sleep only the button and the marker wake. Connected as in main.cpp.
    void wakeByMarkerOnly()
    {
        QQmlEngine engine;
        QQmlComponent component(&engine);
        component.setData("import QtQuick\nWindow { width: 400; height: 400; visible: true; property int clicks: 0\n"
                          "MouseArea { anchors.fill: parent; onClicked: parent.Window.window.clicks++ } }", QUrl());
        QScopedPointer<QObject> root(component.create());
        QVERIFY2(root, qPrintable(component.errorString()));
        auto *window = qobject_cast<QQuickWindow *>(root.data());
        QVERIFY(QTest::qWaitForWindowExposed(window));
        Input input;
        qputenv("PAPERHUB_TASTE", "/keine");
        const auto done = qScopeGuard([] { qunsetenv("PAPERHUB_TASTE"); });
        Power power;
        power.start(); // only that way does the wake lock on the tablet expire after the test
        input.attach(window);
        input.setMarkerRange({0, 400}, {0, 400});
        connect(&input, &Input::activity, &power, [&](bool marker) {
            if (power.activity(marker))
                input.hold(500);
        });
        connect(&input, &Input::markerArrived, &power, &Power::markerArrived);
        const auto marker = [&](bool near, bool tip) {
            input.markerEvent(1, 320, near);
            input.markerEvent(3, 0, 100);
            input.markerEvent(3, 1, 100);
            input.markerEvent(1, 330, tip);
            input.markerEvent(0, 0, 0);
        };
        QScopedPointer<QPointingDevice> touch(QTest::createTouchDevice());
        const auto finger = [&] {
            QTest::touchEvent(window, touch.data()).press(0, QPoint(200, 200), window);
            QTest::touchEvent(window, touch.data()).release(0, QPoint(200, 200), window);
        };

        finger();
        QCOMPARE(root->property("clicks").toInt(), 1);
        power.sleep();
        finger();
        QTest::touchEvent(window, touch.data()).press(0, QPoint(50, 50), window).press(1, QPoint(90, 50), window).press(2, QPoint(130, 50), window);
        QTest::touchEvent(window, touch.data()).release(0, QPoint(50, 50), window).release(1, QPoint(90, 50), window).release(2, QPoint(130, 50), window);
        QVERIFY(power.asleep());                        // neither one finger nor several
        const int before = root->property("clicks").toInt();

        marker(true, false);
        QVERIFY(power.asleep());                        // approaching alone is not enough
        marker(true, true);
        QVERIFY(!power.asleep());
        marker(true, false);
        QCOMPARE(root->property("clicks").toInt(), before); // the waking tap triggers nothing
        QTRY_VERIFY(!input.held());
        marker(true, true);
        marker(true, false);
        QCOMPARE(root->property("clicks").toInt(), before + 1);
        marker(false, false);
        QTRY_VERIFY(!input.markerNear());
        finger();
        QCOMPARE(root->property("clicks").toInt(), before + 2); // when awake, fingers work as usual
    }

    // Here the front light is a folder with two files.
    void frontlight()
    {
        QTemporaryDir folder;
        const QString file = folder.path() + "/brightness";
        put(folder.path() + "/max_brightness", "2000\n");
        put(file, "320\n");
        qputenv("PAPERHUB_LICHT_ORDNER", QFile::encodeName(folder.path()));
        qputenv("PAPERHUB_TASTE", QFile::encodeName(folder.path() + "/keine"));
        const auto done = qScopeGuard([] { for (const char *name : {"PAPERHUB_LICHT_ORDNER", "PAPERHUB_TASTE", "PAPERHUB_LICHT"}) qunsetenv(name); });
        {
            Power power; // without PAPERHUB_LICHT: test alongside Xochitl
            QVERIFY(!power.dimmable());
            power.setBrightness(5);
            power.sleep();
            QCOMPARE(get(file), QByteArray("320\n"));
        }
        qputenv("PAPERHUB_LICHT", "320");
        Power power;
        QSignalSpy changed(&power, &Power::brightnessChanged);
        power.start();
        QVERIFY(!power.keyWorks());     // button not readable: do not announce it as a way out
        QVERIFY(power.dimmable());
        QCOMPARE(power.brightness(), 4);
        QCOMPARE(get(file), QByteArray("320"));
        int last = 0;
        for (int level = 1; level <= power.brightnessSteps(); ++level) { // every step is brighter than the previous one
            power.setBrightness(level);
            QCOMPARE(power.brightness(), level);
            QVERIFY(get(file).toInt() > last);
            last = get(file).toInt();
        }
        QCOMPARE(last, 2000);
        power.setBrightness(99);
        QCOMPARE(changed.count(), 10);
        power.setBrightness(5);
        power.sleep();
        QCOMPARE(get(file), QByteArray("0"));
        QCOMPARE(power.brightness(), 5);
        power.wake();
        QCOMPARE(get(file), QByteArray("500"));
        power.setBrightness(-1);
        QCOMPARE(power.brightness(), 0);
        QCOMPARE(get(file), QByteArray("0"));
        power.sleep();
        power.wake(); // switched off stays off
        QCOMPARE(get(file), QByteArray("0"));
        QVERIFY(!power.lightFailed());
        QVERIFY(folder.remove());
        power.setBrightness(3); // not writable: the display promises nothing
        QCOMPARE(power.brightness(), 0);
        QVERIFY(power.lightFailed());
    }

    // "ph" could not read the previous value: the variable is empty, the light stays untouched.
    void frontlightWithoutStartValue()
    {
        QTemporaryDir folder;
        const QString file = folder.path() + "/brightness";
        put(folder.path() + "/max_brightness", "2000\n");
        put(file, "320\n");
        qputenv("PAPERHUB_LICHT_ORDNER", QFile::encodeName(folder.path()));
        qputenv("PAPERHUB_LICHT", "");
        const auto done = qScopeGuard([] { qunsetenv("PAPERHUB_LICHT_ORDNER"); qunsetenv("PAPERHUB_LICHT"); });
        Power power;
        QVERIFY(!power.dimmable());
        power.setBrightness(5);
        power.sleep();
        power.wake();
        QCOMPARE(get(file), QByteArray("320\n"));
    }

    // Charge level from the device file: only the battery among the entries, never an invented value
    void batteryLevel()
    {
        QTemporaryDir folder;
        QVERIFY(QDir(folder.path()).mkpath("a_usb"));
        QVERIFY(QDir(folder.path()).mkpath("b_akku"));
        put(folder.path() + "/a_usb/type", "USB\n");
        put(folder.path() + "/a_usb/capacity", "5\n");
        const QString battery = folder.path() + "/b_akku";
        put(battery + "/type", "Battery\n");
        put(battery + "/capacity", "53\n");
        put(battery + "/status", "Discharging\n");
        qputenv("PAPERHUB_AKKU_ORDNER", QFile::encodeName(folder.path()));
        const auto done = qScopeGuard([] { qunsetenv("PAPERHUB_AKKU_ORDNER"); });
        Power power;
        QCOMPARE(power.battery(), 53);
        QVERIFY(!power.charging());
        QSignalSpy changed(&power, &Power::batteryChanged);
        power.readBattery(); // unchanged: no redraw
        QCOMPARE(changed.count(), 0);
        put(battery + "/capacity", "104\n");
        put(battery + "/status", "Charging\n");
        power.sleep(); // reads before the sleep screen
        QCOMPARE(power.battery(), 100);
        QVERIFY(power.charging());
        QCOMPARE(changed.count(), 1);
        put(battery + "/capacity", "61\n");
        power.wake(); // reads on waking up
        QCOMPARE(power.battery(), 61);
        put(battery + "/capacity", "60\n");
        power.activity(false); // only just read: an input does not read again right away
        QCOMPARE(power.battery(), 61);
        QTest::qWait(10100);
        power.activity(false);
        QCOMPARE(power.battery(), 60);
        // The battery of a pen does not count, even if it comes first
        QVERIFY(QDir(folder.path()).mkpath("a_stift"));
        put(folder.path() + "/a_stift/type", "Battery\n");
        put(folder.path() + "/a_stift/scope", "Device\n");
        put(folder.path() + "/a_stift/capacity", "100\n");
        QCOMPARE(Power().battery(), 60);
        for (const char *broken : {"", "voll\n", "-3\n"}) {
            put(battery + "/capacity", broken);
            power.readBattery();
            QCOMPARE(power.battery(), -1);
            QVERIFY(!power.charging());
        }
        qputenv("PAPERHUB_AKKU_ORDNER", QFile::encodeName(folder.path() + "/fehlt"));
        QCOMPARE(Power().battery(), -1);
    }

#ifdef Q_OS_LINUX
    // The script only records here how it was called. The real one is tested by tests/device/energie.sh.
    void powerSaving()
    {
        QTemporaryDir folder;
        const QString log = folder.path() + "/aufrufe";
        const QString script = folder.path() + "/energie.sh";
        put(script, "echo \"$*\" >> '" + QFile::encodeName(log) + "'\n");
        qputenv("PAPERHUB_ENERGIE", QFile::encodeName(script));
        qputenv("PAPERHUB_TASTE", QFile::encodeName(folder.path() + "/keine"));
        const auto done = qScopeGuard([] { qunsetenv("PAPERHUB_ENERGIE"); qunsetenv("PAPERHUB_TASTE"); });
        Power power;
        power.sleep();
        QTest::qWait(1000);
        QCOMPARE(get(log), QByteArray()); // first the sleep screen has to be drawn
        // Without a readable button the marker stays on, otherwise nothing could wake the tablet.
        QTRY_COMPARE_WITH_TIMEOUT(get(log), QByteArray("ruhe marker\n"), 10000);
        power.wake();
        QTRY_COMPARE(get(log), QByteArray("ruhe marker\nwach\n"));
        power.sleep();
        power.wake(); // woken before anything was switched off: the script is not called at all
        QTest::qWait(4500);
        QCOMPARE(get(log), QByteArray("ruhe marker\nwach\n"));
    }
#endif

    void idleTimeFromSettings()
    {
        Power power;
        QCOMPARE(power.idleLimit(), 10 * 60 * 1000);
        power.setIdleMinutes(5);
        QCOMPARE(power.idleLimit(), 5 * 60 * 1000);
    }

    void platformSettings()
    {
        QTemporaryDir root;
        const QString file = root.path() + "/settings/platform.json";
        {
            Prefs prefs(root.path());
            QCOMPARE(prefs.sort(), QStringLiteral("favoriten"));
            QCOMPARE(prefs.sleepMinutes(), 10);
            QCOMPARE(prefs.language(), QStringLiteral("en"));
            QCOMPARE(prefs.refreshEvery(), 0);
            prefs.setSleepMinutes(30);
            prefs.setLanguage(QStringLiteral("en"));
            prefs.setRefreshEvery(3);
            prefs.setSort("zuletzt");
            prefs.toggleFavorite("a.b");
            prefs.toggleFavorite("c.d");
            prefs.toggleFavorite("a.b");
            prefs.used("x.y");
            prefs.used("a.b");
            prefs.used("x.y");
            QVERIFY(!prefs.saveFailed());
            prefs.setSleepMinutes(7);   // unknown values have no effect
            prefs.setSort("zufall");
            prefs.setLanguage(QStringLiteral("fr"));
            prefs.setRefreshEvery(4);
            QCOMPARE(prefs.sleepMinutes(), 30);
            QCOMPARE(prefs.language(), QStringLiteral("en"));
            QCOMPARE(prefs.refreshEvery(), 3);
        }
        {
            Prefs prefs(root.path());   // restart
            QCOMPARE(prefs.sort(), QStringLiteral("zuletzt"));
            QCOMPARE(prefs.sleepMinutes(), 30);
            QCOMPARE(prefs.language(), QStringLiteral("en"));
            QCOMPARE(prefs.refreshEvery(), 3);
            QCOMPARE(prefs.favorites(), QStringList({"c.d"}));
            QCOMPARE(prefs.recent(), QStringList({"x.y", "a.b"}));
        }
        for (const char *broken : {"{", "[1]", "{\"sort\":5,\"sleepMinutes\":\"viel\",\"language\":\"fr\",\"refreshEvery\":-1,\"favorites\":{},\"recent\":[1,null]}"}) {
            put(file, broken);
            Prefs prefs(root.path());
            QCOMPARE(prefs.sort(), QStringLiteral("favoriten"));
            QCOMPARE(prefs.sleepMinutes(), 10);
            QCOMPARE(prefs.language(), QStringLiteral("en"));
            QCOMPARE(prefs.refreshEvery(), 0);
            QVERIFY(prefs.favorites().isEmpty());
            QVERIFY(prefs.recent().isEmpty());
        }
        // The folder cannot be created: the choice applies anyway, the error is reported.
        put(root.path() + "/belegt", "");
        Prefs prefs(root.path() + "/belegt");
        prefs.setSleepMinutes(5);
        QCOMPARE(prefs.sleepMinutes(), 5);
        QVERIFY(prefs.saveFailed());
    }

#ifdef Q_OS_LINUX
    // Key presses come from a FIFO instead of the real button.
    void powerKey()
    {
        QTemporaryDir folder;
        const QByteArray fifo = QFile::encodeName(folder.path() + "/taste");
        QCOMPARE(::mkfifo(fifo.constData(), 0600), 0);
        const int file = ::open(fifo.constData(), O_RDWR | O_CLOEXEC);
        QVERIFY(file >= 0);
        const auto key = [file](int value) {
            input_event event {};
            event.type = EV_KEY;
            event.code = KEY_POWER;
            event.value = value;
            QCOMPARE(::write(file, &event, sizeof(event)), ssize_t(sizeof(event)));
        };
        qputenv("PAPERHUB_TASTE", fifo);
        static std::atomic<bool> terminated;
        terminated = false;
        const auto before = std::signal(SIGTERM, [](int) { terminated = true; });
        {
            Power power;
            QSignalSpy leave(&power, &Power::exitRequested);
            power.start();
            QVERIFY(power.keyWorks());
            key(1); key(0);
            QTRY_VERIFY(power.asleep());
            key(1); key(0);
            QTRY_VERIFY(!power.asleep());
            QTest::qWait(100);
            QVERIFY(!power.asleep()); // releasing after waking does not put it straight back to sleep
            QCOMPARE(leave.count(), 0);

            // UI hangs: the main loop stands still longer than three plus two seconds.
            key(1);
            std::this_thread::sleep_for(std::chrono::milliseconds(2700));
            QVERIFY(!terminated);
            std::this_thread::sleep_for(std::chrono::milliseconds(2700));
            QVERIFY(terminated);
            QCoreApplication::processEvents();
            QCOMPARE(leave.count(), 1);
            key(0);
        } // The thread must be able to end immediately.
        std::signal(SIGTERM, before);
        qunsetenv("PAPERHUB_TASTE");
        ::close(file);
    }
#endif

    // If the kernel buffer overflows, the queried state counts afterwards. Without a device it means
    // "marker gone": fingers must not stay blocked and the tip must not stay pressed.
    void droppedMarkerEvents()
    {
        QQuickWindow window;
        window.resize(400, 400);
        Input input;
        input.attach(&window);
        input.setMarkerRange({0, 400}, {0, 400});
        window.show();
        int presses = 0;
        connect(&input, &Input::pressed, this, [&] { ++presses; });
        input.markerEvent(1, 320, 1);
        input.markerEvent(1, 330, 1);
        input.markerEvent(0, 0, 0);
        QCOMPARE(presses, 1);
        QVERIFY(input.markerNear());
        input.markerEvent(0, 3, 0);
        input.markerEvent(1, 320, 1); // incomplete remainder up to the next SYN_REPORT
        input.markerEvent(0, 0, 0);
        QTRY_VERIFY(!input.markerNear());
        QCOMPARE(presses, 1);
    }
};

QTEST_MAIN(CoreTest)
#include "tst_core.moc"
