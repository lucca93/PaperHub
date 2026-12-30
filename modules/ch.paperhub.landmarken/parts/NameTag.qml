import QtQuick

// Name of a player. Very wide names wrap onto two lines instead of being truncated.
// The height may be enough for two lines at most, because it determines the font size.
Script {
    wrapMode: Text.WrapAtWordBoundaryOrAnywhere
    maximumLineCount: 2
    lineHeight: 0.72
    fontSizeMode: Text.Fit
    minimumPixelSize: 28
}