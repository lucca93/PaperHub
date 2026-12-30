import QtQuick
import PaperHub 1.4
import "terrainpaint.mjs" as Paint
import "FieldTexture.mjs" as Texture
import "FieldMath.mjs" as Geo

// Field: landscape, terrain, tanks, smoke and the traces of the last shot. Accepts dragging.
//
// As long as a shot appears in steps (stage 1 and 2), the state before it stays. The rules
// change the terrain columns in place, so no tile repaints until then.
// Input: drag on your own tank = drive, drag anywhere else = point the barrel at the finger.
// Touching alone changes nothing, it only counts from REST pixels on. Back to the start or into the console undoes it.
// No drag begins in the soil below the turret, that is where the hand rests.
//
// The campaign shows up to eight units in it, recognizable by tanks[].look. Weather, tanks, structures and labels
// are then drawn by UnitsLayer and TagsLayer from campaign/. They are only loaded when the time comes.
Item {
    id: field
    property var view: null
    property var terrain: null
    property real ghostX: -1        // x of a planned drive target, -1 = none
    property int toll: 0            // Hit points that the drive target costs through falling, lava or water
    property var preview: []        // Points of the preview
    property bool aiming: true      // Show a guide line from the barrel to the pointer
    property int stage: 0           // 0 = done, 1 = trajectory, 2 = impact
    property bool locked: false
    property string fare: ""        // Cost of the drive that someone is dragging, such as "1 AP". Empty = no information
    property var range: null        // { from, to } from match.reachable(); without it estimated from fuel and range
    signal aimed(int angle)
    signal aimFinished(int angle)
    signal driveAimed(real x)
    signal driveFinished(real x)
    signal driveCanceled()          // aborted drag on the tank, ghostX no longer applies
    signal unitTapped(int index)    // short tap on a unit or its label, only in the campaign

    property bool built: false      // tiles exist, nothing can be painted before that
    property var shown: null        // displayed state, during a shot the previous one
    property var shot: null
    property var act: null
    property var read: null         // report whose damage numbers should no longer be in the way
    property string pose: ""        // turn, angle and power of the active tank, plus
    property var columns: null      // columns that origin belongs to
    property var origin: null       // surface at the start of the round: whatever deviates from it is a fresh crater
    property var keys: []           // checksum per tile, so that only changed ones repaint
    property var sheet: null        // terrain object and
    property string dress: ""       // decorations that keys belongs to
    readonly property int rest: 16
    readonly property int idle: 0
    readonly property int aim: 1
    readonly property int drive: 2
    property int gesture: idle
    property bool engaged: false    // The finger has left the dead zone
    property point origo: Qt.point(0, 0)    // Start of the drag
    property int startAngle: 0
    property int liveAngle: 0
    property real goal: -1          // Drive target under the finger
    property point pointer: Qt.point(0, 0)
    property bool stale: false      // ghostX is still from the aborted drag

    readonly property bool ready: shown !== null
    property bool rich: false       // Campaign. Fixed before shown, so that no duel tank is created
    readonly property var tank: ready ? shown.tanks[shown.active] : null
    readonly property bool playing: ready && shown.phase === "zug" && stage === 0
    readonly property real target: gesture === drive ? goal : stale ? -1 : ghostX
    readonly property var span: reachOf(tank)
    readonly property string tagKey: ready ? [shown.active, playing].concat(shown.tanks.map(t => [t.x, t.y, t.alive, t.name, t.incoming].join())).join(";") : ""
    property var tags: [[0, 0, 0, 0], [0, 0, 0, 0]]
    property var seats: []          // Campaign: positions that tags belongs to
    property bool laid: false
    readonly property var dots: playing ? Geo.beads(preview, 32, 36) : []      // Preview of the trajectory
    readonly property bool aside: dots.length > 0
    readonly property var arrow: tank ? Geo.arrowBox(tank, aside) : [0, 0, 48, 34]
    // Impacts that stay in the result
    readonly property var spots: shot ? shot.bursts.filter(b => b.kind !== "leer" && b.kind !== "rauch" && b.r > 0).map(b => [2 * b.x - 48, 2 * b.y - 48, 96, 96]) : []

    width: Geo.WIDTH
    height: Geo.HEIGHT
    clip: true

    onViewChanged: settle()
    onTerrainChanged: settle()
    onStageChanged: settle()
    onLockedChanged: if (locked) abandon()
    onGhostXChanged: stale = false
    onTagKeyChanged: layTags()
    onSpotsChanged: layTags()
    onDotsChanged: if (ready && (rich ? tags : [tags[shown.active]]).some(tag => Geo.covered(tag, Geo.dotBoxes(dots, 12)))) layTags()
    Component.onCompleted: { Texture.useStock(stock); built = true; settle(); layTags() }
    Component.onDestruction: Texture.dropStock(stock)

    function settle() {
        if (!built || !view || !terrain) return
        // The report appears immediately, the new state only at the end. Reports are a separate object per action.
        const last = view.last || null, fired = view.shot || (last && last.kind === "schuss" ? last : null)
        if (stage !== 0 && ready) {
            if (fired !== shot) shot = fired
            return
        }
        const t = view.tanks[view.active], now = [view.turn, t.angle, t.power].join()
        if (last === act && now !== pose) read = act        // whoever aims with the buttons has seen the damage too
        pose = now
        if (gesture !== idle && ready && (view.turn !== shown.turn || view.phase !== "zug")) abandon()
        if (terrain.columns !== columns) {
            columns = terrain.columns
            origin = terrain.origin || Paint.surfaceOf(columns)
        }
        rich = !!view.tanks[0].look
        shown = view
        if (rich && !troop.item) {
            troop.setSource("campaign/UnitsLayer.qml", { field: field })
            signs.setSource("campaign/TagsLayer.qml", { field: field })
        }
        if (fired !== shot) shot = fired
        if (last !== act) act = last
        repaint()
    }
    function repaint() {
        // view and terrain arrive separately. Every new match starts with revision 1, so the object itself counts.
        const text = [terrain.revision, shown.land, shown.hazard ? shown.hazard.level : "", Paint.decorText(shown.decor)].join()
        if (terrain === sheet && text === dress) return
        sheet = terrain
        dress = text
        const scene = { columns: columns, land: shown.land, hazard: shown.hazard, decor: shown.decor, origin: origin }, next = []
        const look = [shown.land, shown.hazard ? shown.hazard.level : ""].join()
        for (let i = 0; i < Paint.TILES; i++) {
            next.push([look, Paint.tileKey(columns, i), Paint.decorKey(shown.decor, i)].join())
            if (next[i] !== keys[i]) tiles.itemAt(i).refresh(scene)
        }
        keys = next
    }
    function layTags() {
        if (rich) { spreadTags(); return }
        if (!ready || !names.itemAt(1) || (stage !== 0 && laid)) return
        laid = true
        const sizes = [0, 1].map(i => [names.itemAt(i).width, names.itemAt(i).height])
        const lifts = [0, 1].map(i => shown.tanks[i].alive ? (playing && i === shown.active ? 176 : 138) : 96)
        tags = Geo.placeTags(shown.tanks, shown.active, sizes, lifts, dots, spots, shot ? shot.paths : [])
    }
    function spreadTags() {
        const sizes = signs.item ? signs.item.sizes() : null
        if (!sizes || (stage !== 0 && laid)) return
        const places = shown.tanks.map(t => [t.x, t.y, t.alive].join())
        laid = true
        tags = Geo.spreadTags(shown.tanks, shown.active, sizes, dots, spots, shot ? shot.paths : [], tags, places.map((place, i) => place === seats[i]))
        seats = places
    }
    // Unit under a point or -1, labels first
    function unitAt(x, y) {
        const over = box => x >= box[0] && x <= box[0] + box[2] && y >= box[1] && y <= box[1] + box[3]
        const byTag = tags.findIndex(over)
        return byTag >= 0 ? byTag : shown.tanks.findIndex(tank => !tank.incoming && over(Geo.tankBox(tank)))
    }
    function reachOf(tank) {
        if (!tank) return { from: 0, to: 0 }
        if (range) return range
        const far = Math.min(tank.reach, tank.fuel), other = shown.tanks[1 - shown.active].x
        return { from: Math.max(36, tank.x - far, other < tank.x ? other + 74 : 36), to: Math.min(1044, tank.x + far, other > tank.x ? other - 74 : 1044) }
    }

    // --- Input ---

    // -> false if the press is not meant for the field
    function begin(x, y) {
        if (locked || !playing || !tank.alive) return false
        const grip = Geo.grabs(tank, x, y)
        if (!grip && !(rich && unitAt(x, y) >= 0) && Geo.buried(columns, tank, shown.hazard ? shown.hazard.level : 1e6, x, y)) return false
        origo = pointer = Qt.point(x, y)
        startAngle = liveAngle = tank.angle
        goal = tank.x
        engaged = false
        gesture = grip ? drive : aim
        return true
    }
    function move(x, y) {
        if (gesture === idle) return
        const dx = x - origo.x, dy = y - origo.y, away = y > height
        if (gesture === drive) {
            const next = away || Math.abs(dx) < rest ? tank.x : Math.max(span.from, Math.min(span.to, Math.round(tank.x + dx / 2)))
            if (next === goal) return
            // One meter is two pixels. Only whoever pulls back or reaches the edge needs the exact point immediately.
            if (rich && engaged && next !== tank.x && next !== span.from && next !== span.to && Math.abs(x - pointer.x) < 5) return
            engage()
            pointer = Qt.point(x, y)
            goal = next
            if (goal === tank.x) driveCanceled()
            else driveAimed(goal)
            return
        }
        // Back at the start only counts a bit further in, otherwise the barrel jumps back and forth at the edge of the dead zone
        const near = engaged ? rest - 6 : rest, home = away || dx * dx + dy * dy < near * near
        if (!engaged && (home || y > Geo.turretOf(tank).y)) return
        if (engaged && Math.abs(x - pointer.x) + Math.abs(y - pointer.y) < 5) return      // saves screen changes
        engage()
        pointer = Qt.point(x, y)
        turnTo(home ? startAngle : angleAt(x, y))
    }
    function engage() {
        engaged = true
        read = act      // Whoever is already aiming or driving has seen the damage
    }
    function angleAt(x, y) {
        const t = Geo.turretOf(tank)
        return Math.abs(x - t.x) + Math.abs(y - t.y) < 24 ? liveAngle : Geo.angleTo(tank, x, y)     // too close for a direction
    }
    function turnTo(angle) {
        if (angle === liveAngle) return
        liveAngle = angle
        aimed(angle)
    }
    function finish() {
        if (gesture === idle) return
        const was = gesture, angle = liveAngle, x = goal, turned = engaged && angle !== startAngle, moved = x !== tank.x
        const met = rich && !engaged ? unitAt(origo.x, origo.y) : -1
        rewind()
        if (met >= 0) { unitTapped(met); return }
        if (was === aim && turned) aimFinished(angle)
        else if (was === drive && moved) driveFinished(x)
    }
    // Discards the drag: the barrel is back as it was before the press.
    function abandon() {
        const was = gesture, angle = liveAngle
        rewind()
        if (was === aim && angle !== startAngle) aimed(startAngle)
        if (was === drive) { stale = true; driveCanceled() }
    }
    function rewind() {
        gesture = idle
        engaged = false
        goal = -1
    }

    // --- Picture ---

    // Auxiliary surface for the terrain patterns, never visible
    Canvas { id: stock; width: Texture.STOCK_WIDTH; height: Texture.STOCK_HEIGHT; visible: false; renderStrategy: Canvas.Immediate; renderTarget: Canvas.Image }

    Backdrop { anchors.fill: parent; land: field.ready ? field.shown.land : "" }
    Repeater {
        id: tiles
        model: Paint.TILES
        TerrainTile { index: model.index; objectName: "tile." + index }
    }

    // Drive range while the tank is being dragged
    FieldDots {
        most: 48
        size: 14
        tone: Theme.gold
        visible: field.gesture === field.drive
        points: {
            if (!visible || !field.columns) return []
            const t = field.tank, left = Geo.groundPath(field.columns, t.x, t.y, Math.round(field.span.from), 4), right = Geo.groundPath(field.columns, t.x, t.y, Math.round(field.span.to), 4)
            const gap = Math.max(28, (field.span.to - field.span.from) * 2 / 40)
            return Geo.beads(left, gap, 24).concat(Geo.beads(right, gap, 24))
        }
    }
    Loader { id: troop }        // Campaign: weather, tanks and structures
    TankView {
        objectName: "ghost"
        readonly property bool wanted: field.playing && !field.rich && field.tank !== null && field.target >= 0 && Math.abs(field.target - field.tank.x) >= 1
        readonly property var pose: wanted ? Geo.poseAt(field.columns, field.tank, Math.round(field.target)) : { y: 0, tilt: 0 }
        visible: wanted
        ghost: true
        x: 2 * Math.round(field.target); y: Math.round(2 * pose.y) + 2
        tilt: pose.tilt
        angle: field.tank ? field.tank.angle : 0
        type: field.tank && !field.rich ? field.tank.type : "keiler"
        tint: field.tank && !field.rich ? field.tank.color : "rot"
    }
    Repeater {
        model: field.rich ? 0 : 2
        TankView {
            required property int index
            readonly property var tank: field.ready ? field.shown.tanks[index] : null
            readonly property bool own: field.gesture === field.aim && field.shown.active === index
            objectName: "tank." + index
            visible: !!tank
            x: tank ? Math.round(2 * tank.x) : 0; y: tank ? Math.round(2 * tank.y) + 2 : 0
            tilt: tank ? tank.tilt : 0
            angle: own ? field.liveAngle : tank ? tank.angle : 0
            type: tank ? tank.type : "keiler"
            tint: tank ? tank.color : "rot"
            emblem: tank ? tank.emblem : ""
            alive: tank ? tank.alive : true
            shield: tank ? tank.shield === true : false
        }
    }
    Repeater {      // Posts at both ends
        model: field.gesture === field.drive ? [field.span.from, field.span.to].filter(x => Math.abs(x - field.tank.x) > 8) : []
        Rectangle {
            required property real modelData
            readonly property var path: Geo.groundPath(field.columns, field.tank.x, field.tank.y, Math.round(modelData), 1e6)
            x: 2 * modelData - 6; y: 2 * path[path.length - 1] - 66
            width: 12; height: 66
            color: Theme.gold
            border.color: Theme.ink
            border.width: 3
        }
    }
    Repeater {
        model: field.ready && field.shown.clouds ? field.shown.clouds.length : 0
        FieldCloud {
            required property int index
            readonly property var cloud: field.ready && field.shown.clouds[index] || { x: 0, y: 0, r: 70, left: 2 }
            objectName: "cloud." + index
            x: Math.round(2 * cloud.x); y: Math.round(2 * cloud.y)
            reach: 2 * cloud.r
            turns: cloud.left
            gaps: field.sheet && field.columns ? Geo.clearings(cloud, field.shown.tanks, field.columns, Paint.WALL) : []     // sheet: new after every change to the terrain
        }
    }

    ShotLayer {
        id: trail
        objectName: "shotLayer"
        z: field.stage === 2 && !field.rich ? 1 : 0     // the large impact lies over the labels for one step, unless there are many
        shot: field.shot
        act: field.act
        stage: field.stage
        told: field.read === field.act
        columns: field.columns
        hazard: field.ready && field.shown.hazard ? field.shown.hazard.kind : ""
        tanks: field.ready ? field.shown.tanks : []
        taken: field.ready ? field.tags.concat(field.shown.tanks.filter(tank => !tank.incoming).map(tank => Geo.tankBox(tank)), [field.arrow], Geo.dotBoxes(field.dots, 12)) : []
    }
    FieldDots {     // Preview of the trajectory, light with a dark edge: not to be confused with the dashes of the last trajectory
        objectName: "preview"
        most: 36
        size: 18
        tone: Theme.gold
        rim: Theme.ink
        visible: field.playing && !field.locked
        points: visible ? field.dots : []
    }
    Repeater {
        id: names
        model: field.rich ? 0 : 2
        FieldTag {
            required property int index
            readonly property var tank: field.ready ? field.shown.tanks[index] : null
            objectName: "tag." + index
            visible: !!tank
            x: Math.round(field.tags[index][0]); y: Math.round(field.tags[index][1])
            name: tank ? tank.name : ""
            emblem: tank ? tank.emblem : ""
            tint: tank ? tank.color : "rot"
            hp: tank ? tank.hp : 0
            maxHp: tank ? tank.maxHp : 1
            active: field.playing && field.shown.active === index
            onWidthChanged: field.layTags()
        }
    }
    Loader { id: signs }        // Campaign: labels
    Canvas {        // Arrow above the active tank
        objectName: "activeArrow"
        visible: field.playing && field.tank !== null && field.tank.alive
        x: Math.round(field.arrow[0]); y: Math.round(field.arrow[1])
        width: 48; height: 34
        renderStrategy: Canvas.Immediate
        renderTarget: Canvas.Image
        onPaint: {
            const ctx = getContext("2d")
            ctx.reset()
            ctx.lineJoin = "round"
            ctx.beginPath()
            ctx.moveTo(6, 5); ctx.lineTo(42, 5); ctx.lineTo(24, 29); ctx.closePath()
            ctx.fillStyle = Theme.gold
            ctx.fill()
            ctx.strokeStyle = Theme.ink
            ctx.lineWidth = 5
            ctx.stroke()
        }
    }

    // --- Pointer ---

    FieldDots {     // Guide line from the barrel to the finger
        objectName: "guide"
        most: 18
        size: 13
        tone: Theme.red
        visible: field.aiming && field.engaged && field.gesture === field.aim
        points: {
            if (!visible) return []
            const t = Geo.turretOf(field.tank), a = field.liveAngle * Math.PI / 180, list = [], end = field.dots.length
            // Starts only behind the preview, otherwise both rows of dots would lie on top of each other
            const start = end ? Math.max(90, (field.dots[end - 2] - t.x) * Math.cos(a) - (field.dots[end - 1] - t.y) * Math.sin(a) + 40) : 90
            const far = Math.max(0, (field.pointer.x - t.x) * Math.cos(a) - (field.pointer.y - t.y) * Math.sin(a)), gap = Math.max(34, (far - start) / 17)
            for (let d = start; d <= far + 1; d += gap) {
                list.push(t.x + d * Math.cos(a), t.y - d * Math.sin(a))
            }
            return list
        }
    }
    Rectangle {     // Number at the finger: barrel angle or drive distance
        objectName: "reading"
        readonly property bool driving: field.gesture === field.drive
        visible: field.engaged && (driving || field.aiming)
        readonly property bool costly: driving && field.toll > 0
        readonly property bool priced: driving && field.fare !== ""
        width: priced ? 290 : costly ? 210 : 168; height: 92 + (costly ? 46 : 0) + (priced ? 46 : 0)
        x: Math.round(Math.max(10, Math.min(field.width - width - 10, field.pointer.x - width / 2)))
        // While driving above your own label, so that name and arrow stay clear
        readonly property real above: driving ? field.tags[field.shown.active][1] - height - 10 : field.pointer.y - 176
        y: Math.round(above > 10 ? above : field.pointer.y + 84)
        radius: 12
        color: Theme.ink
        border.color: costly ? Theme.gold : Theme.white
        border.width: costly ? 8 : 4
        Label {
            width: parent.width; height: 92
            role: "title"
            font.pixelSize: text.length > 4 ? 50 : 60
            color: Theme.white
            horizontalAlignment: Text.AlignHCenter
            // Elevation as on the console: 0 to 90, the barrel shows the direction
            text: I18n.tr(parent.driving ? (field.goal === field.tank.x ? "steht" : Math.abs(Math.round(field.goal - field.tank.x)) + " m") : (field.liveAngle > 90 ? 180 - field.liveAngle : field.liveAngle) + "°")
        }
        Label {
            objectName: "toll"
            visible: parent.costly
            y: 84; width: parent.width; height: 42
            font.pixelSize: 32
            font.variableAxes: ({ wght: 750, wdth: 80 })
            color: Theme.gold
            horizontalAlignment: Text.AlignHCenter
            text: I18n.tr(field.toll + " Schaden")
        }
        Label {
            objectName: "fare"
            visible: parent.priced
            y: parent.costly ? 130 : 84; width: parent.width; height: 42
            font.pixelSize: 32
            font.variableAxes: ({ wght: 700, wdth: 78 })
            color: Theme.white
            horizontalAlignment: Text.AlignHCenter
            text: I18n.tr(field.fare)
        }
    }
    MouseArea {
        objectName: "fieldTouch"
        anchors.fill: parent
        preventStealing: true
        onPressed: event => event.accepted = field.begin(event.x, event.y)      // When rejected, the hand does not block any button
        onPositionChanged: event => field.move(event.x, event.y)
        onReleased: field.finish()
        onCanceled: field.abandon()
    }
}
