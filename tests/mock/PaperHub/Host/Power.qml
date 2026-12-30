pragma Singleton
import QtQuick
QtObject {
    property bool asleep: false
    property bool dimmable: true        // front light present
    property int brightness: 4
    readonly property int brightnessSteps: 10
    property bool keyWorks: true        // power button is monitored
    property bool lightFailed: false    // last write attempt for the light
    property int battery: 76            // charge level in percent, -1: not readable
    property bool charging: false
}
