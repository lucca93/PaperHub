import QtQuick
import "look.mjs" as Look

// Image of an item. A modified weapon is built from its parts, as on the workbench, everything else is a finished image.
// view: view from itemView or listView, null = nothing. large: modules as they sit on the weapon
Item {
    id: picture
    property var view: null
    property bool large: false
    readonly property bool built: view !== null && !!view.fitted
    Image {
        visible: !picture.built
        // Without anchors: they only set the size after loading, and sourceSize then loads the image twice more
        width: picture.width; height: picture.height
        source: picture.built ? "" : picture.large ? Look.big(picture.view) : Look.thing(picture.view)
        fillMode: Image.PreserveAspectFit
        smooth: true
        sourceSize: Qt.size(width, height)
    }
    WeaponArt { visible: picture.built; width: picture.width; height: picture.height; base: picture.built ? picture.view.base : ""; mods: picture.built ? picture.view.fitted : ({}) }
}
