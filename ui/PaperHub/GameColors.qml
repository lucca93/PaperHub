import QtQuick

// Colours of a game for header and buttons (since interface 1.3, import PaperHub 1.3).
// Whatever is missing comes from the platform. Dimensions, shapes and states stay the same everywhere.
// Theme.textOn() chooses the lettering on filled buttons itself, it is always readable.
QtObject {
    property color ink: Theme.ink           // Title, line, frame of the primary button, quiet button
    property color paper: Theme.paper       // Background on which header and buttons lie. The game paints it itself
    property color accent: ink              // Area of the primary button
    property color second: Theme.second     // Outline and lettering of the secondary button
    property color face: Theme.face         // Area of the buttons other than the primary button
    property color danger: Theme.danger     // consequential actions, always a red
    property color faint: Theme.faint       // disabled buttons
}