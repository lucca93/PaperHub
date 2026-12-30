import QtQuick
import PaperHub 1.0
import "../FieldMath.mjs" as Geo

// Part of the field in the campaign: labels of all units still standing. The field computes their places.
Item {
    id: board
    property var field: null
    readonly property var shown: field.shown
    readonly property var last: shown.last
    Component.onCompleted: field.layTags()

    // [width, height] per unit, null = no label. Not all labels there yet: null
    function sizes() {
        const list = []
        for (let i = 0; i < shown.tanks.length; i++) {
            const tag = names.itemAt(i)
            if (!tag) return null
            list.push(tag.used ? [tag.width, tag.height] : null)
        }
        return list
    }
    function marksOf(tank, index) {
        const list = []
        if (tank.boss) list.push("crown")
        if (shown.goal.targets.includes(index)) list.push(shown.goal.kind === "verteidigen" ? "shield" : "flag")
        if (tank.burning > 0) list.push("flame")
        if (tank.stunned) list.push("skill")
        if (tank.lit > 0) list.push("aim")
        return list
    }

    Repeater {      // Lines to labels that do not have room right above their unit
        model: board.shown.tanks.length
        Item {
            required property int index
            readonly property var tank: board.shown.tanks[index] || null
            readonly property var stem: tank && tank.alive && !tank.incoming && board.field.tags[index] ? Geo.stemOf(board.field.tags[index], tank, board.field.playing && index === board.shown.active) : null
            objectName: "stem." + index
            visible: stem !== null
            x: stem ? stem[0] : 0; y: stem ? stem[1] : 0
            rotation: stem ? stem[3] : 0
            transformOrigin: Item.TopLeft
            Rectangle { y: -5; width: parent.stem ? parent.stem[2] : 0; height: 10; radius: 5; color: Theme.white; antialiasing: true }
            Rectangle { y: -2.5; width: parent.stem ? parent.stem[2] : 0; height: 5; color: Theme.ink; antialiasing: true }
        }
    }
    Repeater {
        id: names
        model: board.shown.tanks.length
        onItemAdded: board.field.layTags()
        UnitTag {
            required property int index
            readonly property var tank: board.shown.tanks[index] || null
            readonly property bool used: tank !== null && tank.alive && !tank.incoming
            readonly property var spot: board.field.tags[index] || [0, 0, 0, 0]
            objectName: "tag." + index
            visible: used && spot[2] > 0
            x: Math.round(spot[0]); y: Math.round(spot[1])
            name: tank ? tank.name : ""
            emblem: tank ? tank.emblem : ""
            foe: tank !== null && tank.side === 1
            hp: tank ? tank.hp : 0
            maxHp: tank ? tank.maxHp : 1
            active: board.field.playing && board.shown.active === index
            marks: tank ? board.marksOf(tank, index).join() : ""
            arrived: board.last !== null && board.last.arrived.includes(index)
            onWidthChanged: board.field.layTags()
        }
    }
}
