import QtQuick

// Text with a fixed typographic role.
Text {
    property string role: "body"
    readonly property var styles: ({
        display: [104, 800, 75], title: [68, 750, 80], heading: [46, 700, 85],
        body: [36, 450, 95], caption: [28, 550, 90], chart: [44, 500, 100], mono: [34, 600, 100]
    })
    readonly property var chosen: styles[role] || styles.body
    color: Theme.ink
    textFormat: Text.PlainText
    renderType: Text.NativeRendering
    font.family: role === "chart" ? Theme.serif : role === "mono" ? Theme.mono : Theme.sans
    font.italic: role === "chart"
    font.pixelSize: chosen[0]
    font.weight: chosen[1]
    font.variableAxes: role === "chart" ? ({ wght: chosen[1] }) : ({ wght: chosen[1], wdth: chosen[2] })
    verticalAlignment: Text.AlignVCenter
}