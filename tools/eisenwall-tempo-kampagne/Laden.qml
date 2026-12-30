import QtQuick

// Time from importing the painter to the drawings having been read
Item {
    id: probe
    property var kept
    Component.onCompleted: {
        const steps = [Date.now()]
        const component = Qt.createComponent("Zugriff.qml")
        steps.push(Date.now())
        const access = component.createObject(probe)
        steps.push(Date.now())
        access.open(@TYPES@[0])
        steps.push(Date.now())
        for (const type of @TYPES@) access.open(type)
        steps.push(Date.now())
        kept = access
        console.log("compile", steps[1] - steps[0], "ms, execute", steps[2] - steps[1], "ms, first vehicle", steps[3] - steps[2], "ms, others", steps[4] - steps[3], "ms")
        end.start()
    }
    Timer { id: end; interval: @WAIT@; onTriggered: Qt.exit(0) }
}
