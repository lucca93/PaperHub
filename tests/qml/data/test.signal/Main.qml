import QtQuick

// start() and conceal() are there, but the signals of the contract are missing.
Item {
    property var storage
    property var manifest
    property var cleaner
    property var dialog
    property var keyboard
    function start(resume) {}
    function conceal() {}
}
