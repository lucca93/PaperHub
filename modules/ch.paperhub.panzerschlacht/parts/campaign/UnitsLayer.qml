import QtQuick
import "../FieldMath.mjs" as Geo

// Part of the field in the campaign: weather, drive target and all units. field is the Field that loads it.
Item {
    id: troop
    property var field: null
    readonly property var shown: field.shown
    readonly property var tank: field.tank

    WeatherLayer {
        // Order as required there: land and surface before the weather
        land: troop.shown.land
        surface: troop.field.origin
        wind: troop.shown.wind
        weather: troop.shown.weather.id
    }
    FieldUnit {
        id: goal
        objectName: "ghostUnit"
        readonly property bool wanted: troop.field.playing && troop.tank !== null && troop.field.target >= 0 && Math.abs(troop.field.target - troop.tank.x) >= 1
        readonly property var pose: wanted ? Geo.poseAt(troop.field.columns, troop.tank, Math.round(troop.field.target)) : { y: 0, tilt: 0 }
        visible: wanted
        ghost: true
        unit: wanted ? troop.tank : null
        x: 2 * Math.round(troop.field.target); y: Math.round(2 * pose.y) + 2
        tilt: pose.tilt
    }
    Repeater {
        model: troop.shown.tanks.length
        FieldUnit {
            required property int index
            readonly property bool own: troop.field.gesture === troop.field.aim && troop.shown.active === index
            objectName: "tank." + index
            unit: troop.shown.tanks[index] || null
            visible: unit !== null && !unit.incoming
            z: unit !== null && unit.alive ? 1 : 0      // Wrecks lie behind all those still driving
            x: unit ? Math.round(2 * unit.x) : 0; y: unit ? Math.round(2 * unit.y) + 2 : 0
            angle: own ? troop.field.liveAngle : unit ? unit.angle : 0
        }
    }
}
