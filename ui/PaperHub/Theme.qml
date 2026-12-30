pragma Singleton
import QtQuick

// Shared design. Dimensions in display pixels: 228 ppi, 9 pixels are about 1 mm.
QtObject {
    id: theme
    readonly property color ink: "#0B2436"      // Navy: text, frames, consoles
    readonly property color petrol: "#00696B"   // Water, second level
    readonly property color paper: "#FBF6E9"    // Map paper
    readonly property color white: "#FFFFFF"
    readonly property color gold: "#FFC21A"     // Target marker
    readonly property color red: "#C8201A"      // Hits, consequential actions
    readonly property color mist: "#DCE8E4"     // resting areas
    readonly property color line: "#7F9299"     // fine lines
    readonly property color muted: "#46606C"    // Secondary text

    // Roles of the controls, the same names as in GameColors
    readonly property color accent: ink         // Area of the primary button
    readonly property color second: petrol      // Outline and lettering of the secondary button
    readonly property color face: "transparent" // Area of the buttons other than the primary button
    readonly property color danger: red
    readonly property color faint: line         // disabled

    readonly property string sans: "Noto Sans"
    readonly property string serif: "EB Garamond"
    readonly property string mono: "Noto Sans Mono"

    readonly property int touch: 116            // smallest height of a button, 13 mm
    readonly property int gap: 24
    readonly property int margin: 60
    readonly property int radius: 10

    // Non-breaking hyphens, so that a name is not torn apart at the end of a line
    function unbroken(text) { return text.replace(/-/g, "\u2011") }

    // Colours for a control: those of the next element above with gameColors, otherwise those of the platform
    function colorsFor(item) {
        for (let at = item; at; at = at.parent) if (at.gameColors) return at.gameColors
        return theme
    }
    // Contrast according to WCAG, 1 to 21. Text needs at least 4.5
    function contrast(one, other) {
        const light = color => {
            const part = value => value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4)
            return 0.2126 * part(color.r) + 0.7152 * part(color.g) + 0.0722 * part(color.b)
        }
        const a = light(one), b = light(other)
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
    }
    // Readable lettering on an area: white or the darker base tone of the colours
    function textOn(fill, colors) {
        const dark = contrast(colors.ink, white) > contrast(colors.paper, white) ? colors.ink : colors.paper
        return contrast(fill, white) >= contrast(fill, dark) ? white : dark
    }
}