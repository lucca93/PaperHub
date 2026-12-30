import QtQuick
import PaperHub 1.0

// Deliberately faulty: the closing brace of start() is missing.
GameModule {
    function start(resume) { if (resume) {
}
