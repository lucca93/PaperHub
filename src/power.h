#pragma once
#include <QElapsedTimer>
#include <QObject>
#include <QProcess>
#include <QTimer>
#include <thread>

// Power management. Without a lock the tablet falls asleep at once as soon as Xochitl is not
// running and no charging cable is plugged in (autosleep). That is why the app holds a
// wake lock during use and releases it again after an idle time or by the power button.
//
//   short press             sleep / wake up
//   tap with the marker     only if the power button cannot be read: wake up
//   hold for three seconds  back to reMarkable, even if the UI does not respond
//
// While asleep, the script in PAPERHUB_ENERGIE (sitzung.sh) switches off Wi-Fi, touch and marker.
//
// The button is read by a thread of its own. If a game hangs, the way out stays effective.
class Power : public QObject
{
    Q_OBJECT
    Q_PROPERTY(bool asleep READ asleep NOTIFY asleepChanged)
    // Front light in steps from 0 (off) to brightnessSteps. Adjustable only in the hub.
    Q_PROPERTY(bool dimmable READ dimmable CONSTANT)
    Q_PROPERTY(int brightness READ brightness WRITE setBrightness NOTIFY brightnessChanged)
    Q_PROPERTY(int brightnessSteps READ brightnessSteps CONSTANT)
    // True while the power button is being monitored. Only then is it a way out.
    Q_PROPERTY(bool keyWorks READ keyWorks NOTIFY keyWorksChanged)
public:
    explicit Power(QObject *parent = nullptr);
    ~Power() override;

    void start();
    bool asleep() const { return m_asleep; }
    bool dimmable() const { return m_lightMax > 0; }
    int brightness() const { return m_level; }
    int brightnessSteps() const { return 10; }
    void setBrightness(int level);
    bool keyWorks() const { return m_keyWorks; }
    void setIdleMinutes(int minutes);
    int idleLimit() const { return m_idleLimit; } // ms
    Q_PROPERTY(bool lightFailed READ lightFailed NOTIFY lightFailedChanged)
    bool lightFailed() const { return m_lightFailed; }

    // Charge level in percent, -1 if it cannot be read. Read only on occasion
    // (input, falling asleep, waking up), without a timer of its own: nothing runs for it while idle.
    Q_PROPERTY(int battery READ battery NOTIFY batteryChanged)
    Q_PROPERTY(bool charging READ charging NOTIFY batteryChanged)
    int battery() const { return m_battery; }
    bool charging() const { return m_charging; }
    void readBattery();

public slots:
    // Reports an input. True if it woke the tablet: then it must not trigger anything underneath.
    bool activity(bool marker);
    void markerArrived();
    void sleep();
    void wake();

signals:
    void asleepChanged();
    void brightnessChanged();
    void keyWorksChanged();
    void lightFailedChanged();
    void batteryChanged();
    void exitRequested();

private:
    void setKeyWorks(bool works);
    void lock(bool on);
    void keyDown();
    void keyUp();
    void watchKey();
    void light(bool on);
    bool writeLight(int value);
    void releaseForSleep();
    void applySaving();
    void reportSleep();
    void checkIdle();
    std::thread m_keyThread;
    int m_keyFile = -1, m_keyStop = -1;
    QTimer m_idle, m_release, m_saverLimit;
    QString m_saverScript;  // empty: nothing to switch off
    QProcess m_saver;
    bool m_saveWanted = false;
    bool m_saved = false;   // state the script was last called with
    qint64 m_sleptBoot = 0, m_sleptAwake = 0; // clocks when falling asleep, ms
    int m_sleptBattery = -1, m_sleptSuspends = -1;
    QElapsedTimer m_sinceActivity;
    int m_idleLimit = 0;
    QString m_lightFolder;
    int m_lightMax = 0;     // 0: front light not adjustable
    int m_light = 0;        // value of the front light while awake, initially that of reMarkable
    int m_level = 0;        // step shown for it
    bool m_asleep = false;
    bool m_locked = false;
    bool m_started = false;
    bool m_wokeByPress = false;
    bool m_keyWorks = false;
    bool m_lightFailed = false;
    QString m_batteryFolder;        // empty: no battery found
    QElapsedTimer m_sinceBattery;
    int m_battery = -1;
    bool m_charging = false;
};
