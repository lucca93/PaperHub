import QtQuick
import PaperHub 1.4
import "look.mjs" as Look

// verdict compared with what is worn: arrow above the word, narrower than Delta
Column {
    id: verdict
    property int better: 0
    property string text
    readonly property color tone: better > 0 ? Look.C.good : better < 0 ? Look.C.bad : Look.C.soft
    Txt { anchors.horizontalCenter: parent.horizontalCenter; height: 38; role: "strong"; size: 30; color: verdict.tone; text: I18n.tr(verdict.better > 0 ? "▲" : verdict.better < 0 ? "▼" : "–"); wrapMode: Text.NoWrap }
    Txt { role: "strong"; height: 38; size: 28; color: verdict.tone; text: I18n.tr(verdict.text); wrapMode: Text.NoWrap }
}
