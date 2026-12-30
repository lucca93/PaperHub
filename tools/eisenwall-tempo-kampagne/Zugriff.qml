import QtQuick
import "@PARTS@/tankart/paint.mjs" as Art

QtObject {
    function open(type) { return Art.artOf(type).raster }
}
