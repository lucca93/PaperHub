#pragma once
#include <QBitArray>
#include <QString>
#include <functional>
#include <memory>

class QSocketNotifier;

// Small wrapper around a Linux input device. Devices are looked up by their name, because
// the numbers in /dev/input can change. On other systems it stays empty.
class EvdevDevice
{
public:
    struct Range { int minimum = 0; int maximum = 0; };
    using Handler = std::function<void(int type, int code, int value)>;

    EvdevDevice();
    ~EvdevDevice();
    EvdevDevice(const EvdevDevice &) = delete;
    EvdevDevice &operator=(const EvdevDevice &) = delete;

    static QString findPath(const QString &name);
    bool open(const QString &name, Handler handler);
    bool isOpen() const { return m_fd >= 0; }
    // Is called once when the opened device can no longer be read.
    void onLost(std::function<void()> handler) { m_lost = std::move(handler); }
    Range range(int axis) const;
    // actual state according to the kernel, independent of the events read
    int value(int axis) const;
    QBitArray keys() const; // all keys in one query, otherwise changes in between would be lost

private:
    void drain();
    void close();
    int m_fd = -1;
    Handler m_handler;
    std::function<void()> m_lost;
    std::unique_ptr<QSocketNotifier> m_notifier;
};
