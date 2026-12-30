import QtQuick
import PaperHub 1.4
import PaperHub.Host 1.0
import "../../parts"
import "../../parts/campaign"
import "../../parts/campaign/style.mjs" as Style
import "../../parts/campaign/einsatz.mjs" as Einsatz
import "../../parts/campaign/workbench.mjs" as Bench
import "../../rules/campaign/perks.mjs" as Perks
import "../../rules/campaign/profile.mjs" as Profile
import "../../rules/campaign/vehicles.mjs" as Vehicles

// Workshop. On the left the drawing sheet with all slots and the three budgets, on the right the parts of the
// selected slot or the saved loadouts, below it always the comparison with the current state.
// given: { uid, slot, id }. Reports einbauen, ausbauen, kaufen, setSpeichern, setLaden and setLoeschen via act().
Item {
    id: page
    property var profile
    property var given: ({})
    property string message
    property string alarm               // save error, stays as long as it applies
    property string mood: "info"
    property var gained: null
    property bool locked: false
    property var keyboard
    property var dialog
    signal act(var action)
    signal go(string page, var given)
    signal back()
    signal pauseRequested()

    width: 2160; height: 1620

    // Own selection, persists across act()
    // One object, so that a switch happens in one go and half states are never calculated.
    // slot empty = from given, id null = the installed one, sheet "teile" or "sets", set = selected save slot
    property var picked: ({ slot: "", index: 0, id: null, sheet: "teile", set: -1 })
    readonly property string scene: picked.sheet
    property string style: "plan"
    property bool buying: false         // the confirmation question with price and comparison is open
    property bool heard: true           // message belongs to the last action and is shown

    readonly property var own: profile ? Profile.vehicleOf(profile, given && given.uid ? given.uid : profile.active) || Profile.vehicleOf(profile, profile.active) : null
    readonly property string slot: picked.slot !== "" ? picked.slot : given && Bench.isSlot(given.slot) ? given.slot : "kanone"
    readonly property int slotIndex: picked.index
    readonly property bool sets: picked.sheet === "sets"
    readonly property int pickedSet: picked.set
    readonly property bool bare: sets && pickedSet < 0      // no save slot selected, only the current values are shown
    readonly property string block: own ? Bench.blockOf(profile, own.uid, locked) : ""
    readonly property var shelf: ({})       // parts list calculated last, is only written and reports nothing
    // Everything calculated in one go from profile and selection
    readonly property var view: {
        const now = picked, result = { candidate: "", choices: [], setPlans: [], plan: null }
        if (!own) return result
        if (now.sheet === "sets") {
            result.setPlans = [0, 1, 2, 3].map(n => Bench.planSet(profile, own, n))
            result.plan = now.set >= 0 ? result.setPlans[now.set] : Bench.planPart(profile, own, "kanone", 0, own.loadout.kanone)
            return result
        }
        const place = now.slot || (given && Bench.isSlot(given.slot) ? given.slot : "kanone"), mounted = Bench.idAt(own.loadout, place, now.index)
        // When looking at a part the list stays the same, it is recalculated only for another profile, tank or slot
        if (shelf.profile !== profile || shelf.own !== own || shelf.slot !== place || shelf.index !== now.index)
            Object.assign(shelf, { profile: profile, own: own, slot: place, index: now.index, list: Bench.partChoices(profile, own, place, now.index) })
        result.choices = shelf.list
        result.candidate = now.id !== null && result.choices.some(choice => choice.id === now.id) ? now.id : mounted
        result.plan = Bench.planPart(profile, own, place, now.index, result.candidate)
        return result
    }
    readonly property string candidate: view.candidate
    readonly property var choices: view.choices
    readonly property var setPlans: view.setPlans
    readonly property var plan: view.plan
    readonly property var noChoice: ({ id: "", name: "", look: "", slot: "kanone", grade: 0, rarity: "normal", trait: "", blocked: false, stored: 0, price: 0, why: "", state: "leer" })
    readonly property var noSet: ({ state: "frei", name: "", note: "" })
    readonly property bool differs: plan !== null && plan.changes.length > 0 && plan.state !== "drin"
    readonly property var vehicle: own ? Vehicles.vehicleById(own.type) : null
    readonly property var slotPlace: {
        for (const place of sheetView.places) if (place.slot === slot && place.index === slotIndex) return place
        return null
    }
    readonly property bool none: slotPlace !== null && slotPlace.none

    readonly property string deed: {        // what the main button does, empty = nothing
        if (!plan || block !== "" || plan.reasons.length > 0 && plan.state !== "leeren") return ""
        if (sets) return pickedSet < 0 ? "" : plan.state === "frei" ? "speichern" : plan.state === "lager" ? "laden" : ""
        return plan.state === "leeren" ? (plan.reasons.length > 0 ? "" : "ausbauen") : plan.state === "lager" ? "einbauen" : plan.state === "kaufen" ? "kaufen" : ""
    }
    readonly property var stamp: {          // sign in place of the main button
        if (!plan || deed !== "") return null
        if (sets && pickedSet < 0) return null
        if (plan.state === "drin") return { text: sets ? "Jetzt eingebaut" : "Eingebaut", sign: "check", tone: "oliv" }
        if (plan.state === "leer") return { text: "Platz ist frei", sign: "", tone: "hell" }
        if (plan.state === "gesperrt") return { text: plan.why.replace(".", ""), sign: "lock", tone: "stahl" }
        if (block !== "") return { text: "Zurzeit gesperrt", sign: "lock", tone: "stahl" }
        if (plan.reasons.length > 0) return { text: plan.state === "fehlt" ? "Nicht möglich" : "Passt so nicht", sign: "warn", tone: "gelb" }
        return { text: "Geld reicht nicht", sign: "warn", tone: "gelb" }
    }
    readonly property var notes: {
        if (!plan) return []
        const list = bare ? [] : plan.notes.slice()
        if (!sets && plan.state === "teuer") list.unshift({ kind: "warn", text: "Dafür fehlen dir " + Style.money(plan.price - profile.money) + " Kronen." })
        if (block !== "") list.unshift({ kind: "warn", text: block })
        return list
    }

    function turn(changes) { picked = Object.assign({}, picked, changes) }
    function choose(slotName, index) {
        turn({ slot: slotName, index: index, id: null, sheet: "teile", set: -1 })
        heard = false
    }
    function look(id) {
        turn({ id: id })
        heard = false
    }
    function lookSet(index) {
        turn({ set: setPlans[index].state === "frei" ? own.sets.length : index })     // free is always the first free slot
        heard = false
    }
    function open(name) {
        turn({ id: null, sheet: name, set: -1 })
        heard = false
        Input.hold(300)
    }
    function send(action) {
        act(action)
        heard = true
    }
    // After the refit the installed part is selected. If a list slot became free, the others move up.
    function done() {
        turn({ slot: slot, id: null })
        Input.hold(600)
    }
    function perform() {
        const job = deed, id = candidate
        if (job === "kaufen") buying = true
        else if (job === "einbauen") { mount(id); done() }
        else if (job === "ausbauen") { send({ type: "ausbauen", uid: own.uid, slot: slot, index: slotIndex }); done() }
        else if (job === "laden") { send({ type: "setLaden", uid: own.uid, index: pickedSet }); Input.hold(600) }
        else if (job === "speichern") {
            const uid = own.uid
            keyboard.open({ title: "Name der Ausstattung", value: "", placeholder: "Ausstattung " + (own.sets.length + 1), maximum: Profile.NAME_LIMIT }, name => {
                if (name === null) return
                send({ type: "setSpeichern", uid: uid, name: name })
                turn({ set: own.sets.length > 0 ? own.sets.length - 1 : -1 })
                Input.hold(600)
            })
        }
    }
    function mount(id) { send({ type: "einbauen", uid: own.uid, slot: slot, id: id, index: slotIndex }) }
    function buy() {
        const id = candidate, before = profile.parts[id] || 0
        buying = false
        send({ type: "kaufen", kind: "part", id: id, count: 1 })
        // Only what has really arrived in the store is installed
        if ((profile.parts[id] || 0) > before) { mount(id); done() }
        Input.hold(600)
    }
    function replaceSet() {
        const index = pickedSet, uid = own.uid, name = own.sets[index].name
        dialog.open({
            title: "Ausstattung ersetzen?",
            text: "Unter «" + Theme.unbroken(name) + "» steht danach, was jetzt eingebaut ist. Die alte Zusammenstellung geht verloren.",
            actions: [{ id: "nein", label: "Behalten" }, { id: "ja", label: "Ersetzen", kind: "danger" }]
        }, choice => { if (choice === "ja") page.send({ type: "setSpeichern", uid: uid, name: name, index: index }) })
    }
    function deleteSet() {
        const index = pickedSet, uid = own.uid
        dialog.open({
            title: "Ausstattung löschen?",
            text: "«" + Theme.unbroken(own.sets[index].name) + "» wird vergessen. Die Teile selbst behältst du.",
            actions: [{ id: "nein", label: "Behalten" }, { id: "ja", label: "Löschen", kind: "danger" }]
        }, choice => {
            if (choice !== "ja") return
            page.turn({ set: -1 })
            page.send({ type: "setLoeschen", uid: uid, index: index })
        })
    }
    // Coming from the trader, the chosen part is ready for comparison right away, with several slots on the first free one.
    Component.onCompleted: {
        if (!own || !given || !given.id || !given.slot) return
        const places = sheetView.places.filter(place => place.slot === given.slot && !place.none)
        const free = places.filter(place => Bench.idAt(own.loadout, given.slot, place.index) === "")[0]
        turn({ slot: given.slot, index: free ? free.index : 0, id: given.id })
    }
    onMessageChanged: heard = true

    Rectangle { anchors.fill: parent; color: Style.C.plan }
    // The drawing sheet is 1100 high. A second strip extends it by a grid spacing of 200.
    Item {
        y: 148; width: 1202; height: 700; clip: true
        Image { source: Qt.resolvedUrl("../../art/campaign/scene-werkstatt.png") }
    }
    Item {
        y: 848; width: 1202; height: 600; clip: true
        Image { y: -500; source: Qt.resolvedUrl("../../art/campaign/scene-werkstatt.png") }
    }
    TopBar {
        title: "Werkstatt"
        note: page.own ? page.own.name : ""
        areas: page.profile ? Einsatz.areasOf(page.profile) : []
        money: page.profile ? page.profile.money : -1
        rank: page.profile ? Perks.rankProgress(page.profile.xp) : null
        onBack: page.back()
        onPauseRequested: page.pauseRequested()
        onGo: target => page.go(target, target === "garage" ? { uid: page.own.uid } : target !== "haendler" || page.sets ? {} : { slot: page.slot, uid: page.own.uid })
    }
    Blueprint {
        id: sheetView
        objectName: "blueprint"
        x: 40; y: 212
        own: page.own
        loadout: page.differs ? page.plan.loadout : null
        caption: !page.differs ? "" : "Vorschau: " + (page.plan.state === "leeren" ? "ohne " + page.plan.oldName : Theme.unbroken(page.plan.name))
        slot: page.sets ? "" : page.slot
        index: page.slotIndex
        style: page.style
        onPicked: (slot, index) => page.choose(slot, index)
        onStyled: style => page.style = style
    }
    Repeater {
        model: 3
        BudgetCard {
            required property int index
            objectName: "budget." + index
            x: 40 + index * 387; y: 1440
            budget: page.plan ? page.plan.budgets[index] : null
            before: page.plan ? page.plan.budgetsBefore[index] : null
        }
    }

    Rectangle {
        id: panel
        x: 1200; y: 172; width: 920; height: 1432
        radius: 12
        color: Style.C.sandLight
        border.color: Style.C.ink
        border.width: 4

        Rectangle {
            width: parent.width; height: 124
            topLeftRadius: 12; topRightRadius: 12
            color: Style.C.steelDark
            border.color: Style.C.ink
            border.width: 4
            Title {
                objectName: "panel.title"
                x: 24; y: page.sets ? 34 : 4; width: 420; height: 54
                size: 38
                color: Style.C.white
                text: I18n.tr(page.sets ? "Ausstattungen" : page.slotPlace ? page.slotPlace.name : "")
            }
            Label {
                visible: !page.sets
                x: 24; y: 52; width: 444; height: 66
                verticalAlignment: Text.AlignTop
                wrapMode: Text.WordWrap
                font.pixelSize: 28
                lineHeight: 0.8
                font.variableAxes: ({ wght: 500, wdth: 70 })
                color: Style.C.sand
                text: I18n.tr(Bench.slotNote(page.slot))
            }
            Repeater {
                model: [{ id: "teile", text: "Teile", width: 160 }, { id: "sets", text: "Ausstattungen", width: 250 }]
                Rectangle {
                    id: choice
                    required property var modelData
                    required property int index
                    readonly property bool chosen: page.picked.sheet === modelData.id
                    objectName: "sheet." + modelData.id
                    x: index === 0 ? 478 : 650; y: 13; width: modelData.width; height: 98
                    radius: 10
                    color: chosen ? Style.C.sand : touch.pressed ? Style.C.white : Style.C.oliveDark
                    border.color: chosen ? Style.C.yellow : Style.C.sandLight
                    border.width: chosen ? 7 : 3
                    Label {
                        anchors.fill: parent
                        horizontalAlignment: Text.AlignHCenter
                        font.pixelSize: 32
                        font.variableAxes: ({ wght: 700, wdth: 76 })
                        color: choice.chosen || touch.pressed ? Style.C.ink : Style.C.sandLight
                        text: I18n.tr(choice.modelData.text)
                    }
                    MouseArea { id: touch; objectName: "tap"; anchors.fill: parent; enabled: !choice.chosen; onClicked: page.open(choice.modelData.id) }
                }
            }
        }

        // --- Parts of the slot or save slots ---
        Item {
            id: list
            x: 14; y: 134; width: 892; height: 528
            readonly property int gap: 12
            readonly property int rows: Math.max(3, Math.ceil(page.choices.length / 3))
            Repeater {
                model: page.sets || page.none ? 0 : page.choices.length
                PartCell {
                    required property int index
                    choice: page.choices[index] || page.noChoice
                    objectName: "part." + (choice.id || "leer")
                    x: index % 3 * 302; y: Math.floor(index / 3) * (height + list.gap)
                    height: Math.floor((list.height + list.gap) / list.rows) - list.gap
                    chosen: choice.id === page.candidate
                    onClicked: page.look(choice.id)
                }
            }
            Repeater {
                model: page.sets ? 4 : 0
                SetCell {
                    required property int index
                    objectName: "set." + index
                    x: index % 2 * 454; y: Math.floor(index / 2) * 272
                    number: index + 1
                    plan: page.setPlans[index] || page.noSet
                    chosen: page.pickedSet === index
                    onClicked: page.lookSet(index)
                }
            }
            Label {
                visible: page.none && !page.sets
                x: 40; width: parent.width - 80; height: parent.height
                wrapMode: Text.WordWrap
                horizontalAlignment: Text.AlignHCenter
                text: I18n.tr(page.vehicle ? "Der " + page.vehicle.name + " hat keinen Platz für diese Ausrüstung. Andere Fahrzeuge bringen mehr freie Plätze mit." : "")
            }
        }

        // --- Selected part and main button ---
        Rectangle { x: 14; y: 670; width: 892; height: 4; color: Style.C.ink }
        Item {
            id: detail
            x: 24; y: 678; width: 872; height: 124
            Row {
                id: heading
                height: 50
                spacing: 16
                NameLabel {
                    width: Math.min(500, Math.ceil(gauge.advanceWidth) + 2); height: 50
                    size: 38
                    strength: 800
                    text: I18n.tr(gauge.text)
                }
                Pips { visible: count > 0; anchors.verticalCenter: parent.verticalCenter; shape: "stufe"; size: 32; total: 4; count: page.plan && !page.none && !page.bare ? page.plan.grade : 0 }
            }
            TextMetrics {
                id: gauge
                font.family: Theme.sans; font.pixelSize: 38; font.weight: 800; font.variableAxes: ({ wght: 800, wdth: 85 })
                text: !page.plan ? "" : page.none ? "Kein Platz" : page.bare ? "Jetzige Werte" : Theme.unbroken(page.plan.name)
            }
            Label {
                objectName: "detail.note"
                y: 50; width: 500; height: 72
                verticalAlignment: Text.AlignTop
                wrapMode: Text.WordWrap
                font.pixelSize: 28
                lineHeight: 0.88
                font.variableAxes: ({ wght: 500, wdth: 76 })
                text: I18n.tr(!page.plan ? "" : page.none ? "Hier lässt sich nichts einbauen." : !page.bare ? page.plan.note : page.own.sets.length === 0 ? "Sichere hier deine jetzige Ausstattung: Tippe auf einen freien Platz." : "Tippe auf einen Speicherplatz, um zu vergleichen.")
            }
            Key {
                objectName: "deed"
                visible: page.deed !== ""
                x: 520; y: 8; width: 352; height: 108
                onDark: false
                tone: page.deed === "ausbauen" ? "hell" : "gold"
                textSize: page.deed === "kaufen" ? 32 : 38
                text: ({ einbauen: "Einbauen", kaufen: "Kaufen und einbauen", ausbauen: "Teil ausbauen", laden: "Einbauen", speichern: "Speichern" })[page.deed] || ""
                onClicked: page.perform()
            }
            Badge {
                objectName: "stamp"
                visible: page.stamp !== null && !page.none
                x: parent.width - width; y: 40
                tone: page.stamp ? page.stamp.tone : "hell"; sign: page.stamp ? page.stamp.sign : ""; text: page.stamp ? page.stamp.text : ""
            }
        }

        // --- Comparison ---
        ValueTable { id: values; objectName: "values"; x: 14; y: 810; line: 36; rows: page.plan ? page.plan.rows : [] }
        Item {
            id: comments
            x: 24; y: 1250; width: 872; height: page.sets && page.pickedSet >= 0 && page.plan.state !== "frei" ? 70 : 172
            Notice {
                id: answer
                objectName: "answer"
                width: parent.width
                text: page.heard && page.message !== "" ? page.message : page.alarm
                kind: page.mood === "gut" ? "gut" : page.mood === "warnung" || page.alarm !== "" ? "warnung" : "hinweis"
            }
            Column {
                id: remarks
                objectName: "remarks"
                y: answer.visible ? answer.height + 8 : 0
                width: parent.width
                spacing: 2
                Repeater {
                    model: page.none ? [] : page.notes
                    Item {
                        id: remark
                        required property var modelData
                        width: remarks.width; height: words.height
                        visible: y + height + remarks.y <= comments.height + 2
                        Sign {
                            y: 4; width: 28; height: 28
                            name: ({ warn: "warn", plus: "up", minus: "down", tausch: "swap", info: "info" })[remark.modelData.kind]
                            tint: ({ plus: Style.C.green, minus: Style.C.red })[remark.modelData.kind] || Style.C.ink
                        }
                        Label {
                            id: words
                            x: 40; width: parent.width - x
                            wrapMode: Text.WordWrap
                            font.pixelSize: 28
                            lineHeight: 0.86
                            font.variableAxes: ({ wght: remark.modelData.kind === "warn" ? 750 : 550, wdth: 76 })
                            text: I18n.tr(remark.modelData.text)
                        }
                    }
                }
            }
        }
        Row {
            visible: page.sets && page.pickedSet >= 0 && page.plan.state !== "frei"
            x: 24; y: 1326
            spacing: 24
            Key { objectName: "set.delete"; width: 424; height: 96; onDark: false; enabled: !page.locked; tone: "rot"; textSize: 32; text: "Löschen"; onClicked: page.deleteSet() }
            Key { objectName: "set.replace"; width: 424; height: 96; onDark: false; enabled: !page.locked && page.plan !== null && page.plan.state !== "drin"; textSize: 32; text: "Mit Jetzigem ersetzen"; onClicked: page.replaceSet() }
        }
    }

    Loader {
        anchors.fill: parent
        active: page.buying
        sourceComponent: ConfirmSheet {
            readonly property var plan: page.plan
            title: "Kaufen und einbauen"
            text: plan.name + (plan.old ? " ersetzt " + plan.oldName + ". Das alte Teil kommt ins Lager." : " kommt auf den freien Platz.") + (plan.discount ? " Nachlass: " + plan.discount + "." : "")
            confirmText: "Kaufen und einbauen"
            cost: plan.price
            money: page.profile.money
            side: "links"
            Repeater {
                model: Style.deltaRows(page.plan.changes, [], [], false).filter(row => row.key !== "ratio" && row.key !== "spare" && row.key !== "kick")
                DeltaRow {
                    required property var modelData
                    width: 920
                    label: modelData.label; from: modelData.from; to: modelData.to; better: modelData.better
                    text: /^(weapon|calibres|ability)/.test(modelData.key) ? modelData.text : ""
                }
            }
            onConfirmed: page.buy()
            onCanceled: { page.buying = false; Input.hold(500) }
        }
    }
}
