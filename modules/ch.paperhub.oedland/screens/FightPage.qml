import QtQuick
import PaperHub 1.4
import "../parts"
import "../parts/look.mjs" as Look
import "../rules/gegenstand.mjs" as Things
import "../rules/kampf.mjs" as Fight

// Fight: field, status, what is happening, actions. One tap selects and shows the preview, a second one or the main button executes.
Frame {
    id: page
    property var args: ({})
    property var b: null                    // the current fight. Stays on screen until the next page is there
    title: board.item && board.item.over ? "Kampf vorbei" : board.item ? board.item.view.round + ". Runde: " + board.item.view.goal.text.replace(/\.$/, "") : "Kampf"
    purse: null
    wave: false
    help: true
    notice: ""                              // Messages are shown here in the "What is happening" field
    objectName: "kampf"
    function take() { if (life && life.battle) b = life.battle }
    onLifeChanged: take()
    Component.onCompleted: take()

    Loader { id: board; anchors.fill: parent; active: page.b !== null; sourceComponent: desk }

    Component {
        id: desk
        Item {
            id: fight
            readonly property var game: page.game
            readonly property var view: Fight.battleView(page.b)
            readonly property bool mine: view.turn === "held" && !view.result && !game.busy
            readonly property bool over: view.result !== null && view.result !== undefined && view.result !== ""
            readonly property var closing: view.result === "sieg" ? { sign: "haken", head: "Gewonnen", text: "Nach " + view.round + (view.round === 1 ? " Runde" : " Runden") + " gehört das Feld dir. Jetzt siehst du nach, was sie dabeihatten." } : view.result === "flucht" ? { sign: "tat-flucht", head: "Entkommen", text: "Hinter dir wird es leiser. Was hier zu holen gewesen wäre, bleibt liegen." } : { sign: "kaputt", head: "Zu Boden gegangen", text: "Der Himmel ist sehr gross von hier unten. Mehr geht heute nicht." }
            property var mode: null         // { kind: "mittel", at } | { kind: "faehigkeit", id }: waiting for a target
            property string tray            // open drawer: wechsel | mittel | faehigkeit
            property var spot: null         // tapped tile
            property int aim: 0             // last attacked enemy
            property int card: 0            // open reference card
            property bool fresh: true       // The last deed is still shown
            property string hint            // Answer to a disabled button
            readonly property var blows: mine ? Fight.attackOptions(page.b) : []
            readonly property var moves: mine && mode === null ? Fight.moveOptions(page.b) : []
            readonly property var means: !mine || mode === null ? null : mode.kind === "mittel" ? Fight.useOptions(page.b, mode.at) : Fight.abilityOptions(page.b, mode.id)
            readonly property var chosen: choose()
            readonly property var other: chosen && chosen.what !== "zug" ? Fight.unitView(page.b, chosen.t.uid > 0 ? chosen.t.uid : 0) : spot ? Fight.unitView(page.b, uidAt(spot)) : null
            readonly property var effects: fresh || game.busy ? traces(game.last) : ({ cells: [], trail: [], actor: 0 })
            // The save warning stays as long as it applies: with a sign and a frame, on every preview and every answer
            readonly property string warning: game.saveFailed ? "Der Spielstand konnte nicht gesichert werden. Die Partie läuft weiter." : ""
            readonly property bool previewing: hint === "" && mine && !(fresh && news !== "")
            // First what the storage has to report, then the deeds
            readonly property string news: [warning !== "" ? warning : game.grave ? game.notice : ""].concat(game.last.filter(one => one.text && one.kind !== "ende" && one.kind !== "runde").map(one => one.text)).filter(one => one !== "").join(" ")
            readonly property int pips: Math.max(1, view.hero.ap, view.hero.apMax)          // Dots of the AP row
            readonly property int pip: Math.min(48, Math.floor(490 / pips))
            readonly property int threat: { let n = 0; for (const m of view.marks) if (m.x === view.hero.x && m.y === view.hero.y) n += m.dmg[1]; return n }

            function same(a, c) { return a !== null && c !== null && a.x === c.x && a.y === c.y }
            function uidAt(c) { if (same(view.hero, c)) return 1; const u = view.units.filter(one => same(one, c))[0]; return u ? u.uid : 0 }
            // Suggestion: first whoever is likely to fall, otherwise where the most gets through
            function worth(t) { return t.expect + (t.kills >= 30 ? 1000 + t.kills * 10 : 0) }
            // What the main button would do: { what, t } or null
            function choose() {
                if (!mine) return null
                if (means !== null) {
                    const list = means.targets
                    if (means.aim === "selbst") return list.length ? { what: "mittel", t: list[0] } : null
                    const at = spot ? list.filter(t => same(t, spot))[0] : list.length === 1 ? list[0] : null
                    return at ? { what: "mittel", t: at } : null
                }
                if (spot !== null) {
                    const blow = blows.filter(t => same(t, spot))[0]
                    if (blow) return { what: "angriff", t: blow }
                    const step = moves.filter(t => same(t, spot))[0]
                    return step ? { what: "zug", t: step } : null
                }
                const can = blows.filter(t => t.uid > 0 && !t.reason), before = can.filter(t => t.uid === aim)[0]
                if (!can.length) return null
                return { what: "angriff", t: before || can.slice().sort((p, q) => worth(q) - worth(p))[0] }
            }
            // Nobody can be hit from here: a dash is shown instead of the chance, and here the reason for the nearest enemy
            readonly property string shut: {
                const all = means === null ? blows.filter(t => t.uid > 0) : []
                return all.length && all.every(t => t.reason) ? "Von hier triffst du niemanden, darum steht statt der Chance ein Strich. " + all.slice().sort((p, q) => p.dist - q.dist)[0].reason : ""
            }
            // Traces of the last deed: hits per tile, path, who acted
            function traces(items) {
                const map = {}, trail = []
                let actor = 0
                const cell = c => { const key = c.x + "," + c.y; if (!map[key]) map[key] = { x: c.x, y: c.y, dmg: 0, heal: 0, miss: false, burst: false }; return map[key] }
                for (const one of items) {
                    if (one.by > 1) actor = one.by
                    if (one.kind === "zug" && one.path) { trail.push(one.from); for (const c of one.path.slice(0, -1)) trail.push(c) }
                    if (one.kind === "explosion") {
                        for (const c of one.cells) cell(c).burst = true
                        continue
                    }
                    if (one.kind === "gross") { for (const c of one.cells) cell(c).burst = true; continue }
                    if (!one.cells || !one.cells.length) continue
                    if (one.dmg > 0) { const c = cell(one.cells[0]); c.dmg += one.dmg; c.burst = true }
                    else if (one.kind === "angriff" && !one.hits) cell(one.cells[0]).miss = true
                    if (one.heal > 0) cell(one.cells[0]).heal += one.heal
                }
                return { trail: trail, actor: actor, cells: Object.keys(map).map(key => { const c = map[key]; return { x: c.x, y: c.y, burst: c.burst, good: c.heal > 0 && !c.dmg, text: c.dmg ? "−" + Math.round(c.dmg) : c.heal ? "+" + Math.round(c.heal) : c.miss ? "daneben" : "" } }) }
            }
            readonly property var odds: {
                const out = {}
                if (mine) for (const t of means !== null && means.aim === "gegner" ? means.targets : means === null ? blows : []) if (t.uid > 0) out[t.uid] = t.reason ? "–" : t.chance + " %"
                return out
            }
            // Under the reference card lies the field with the chosen target: a double tap should only close it
            function closeCard() { card = 0; game.renew() }
            function clear() { mode = null; tray = ""; spot = null; hint = "" }
            function touch(cx, cy) {
                if (card) { closeCard(); return }
                if (tray !== "") { tray = ""; return }
                const c = { x: cx, y: cy }
                if (!mine) return
                if (!fresh && same(spot, c) && chosen !== null && !chosen.t.reason && !(means && means.reason)) { run(); return }
                fresh = false; hint = ""; spot = c
            }
            function send(action, target) {
                const to = game
                if (!to.act({ type: "tour.zug", action: action })) { fresh = false; hint = to.notice; return }
                clear()
                if (target > 0) aim = target
                fresh = true
            }
            function run() {
                const t = chosen.t
                if (chosen.what === "angriff") send({ type: "angriff", uid: t.uid }, t.uid)
                else if (chosen.what === "zug") send({ type: "zug", x: t.x, y: t.y }, 0)
                else if (mode.kind === "mittel") send({ type: "mittel", at: mode.at, x: t.x, y: t.y }, 0)
                else send({ type: "faehigkeit", id: mode.id, uid: t.uid, x: t.x, y: t.y }, t.uid > 1 ? t.uid : 0)
            }
            function open(which) { fresh = false; hint = ""; spot = null; mode = null; tray = tray === which ? "" : which; game.still() }
            function ready(what) { fresh = false; tray = ""; spot = null; hint = ""; mode = what; game.still() }

            // ---- Sentences of the preview
            function range(t) { return t.min === t.max ? String(t.min) : t.min + " bis " + t.max }
            readonly property string head: {
                if (chosen === null) {
                    if (means !== null) return means.name
                    if (spot === null) return view.groundName
                    const thing = view.objects.filter(o => same(o, spot))[0], zone = view.zones.filter(z => same(z, spot))[0]
                    return other ? other.title : thing ? thing.name : zone ? zone.name : "Freies Feld"
                }
                if (chosen.what === "zug") return "Dorthin gehen" + (chosen.t.ap ? "" : ", kostet nichts")
                if (chosen.what === "mittel") return means.name + (chosen.t.name && chosen.t.uid > 1 ? " auf " + chosen.t.name : "")
                return chosen.t.name + (other ? ", Stufe " + other.lv + " · " + Math.ceil(other.hp) + " von " + other.hpMax + " Leben" : "")
            }
            readonly property string body: {
                if (chosen === null) {
                    if (means !== null) return means.reason !== "" ? means.reason : means.text + " " + (means.aim === "gegner" ? "Wähle einen Gegner." : "Wähle ein Feld mit Punkt.")
                    if (spot === null) return view.alarm !== "" ? view.alarm : shut !== "" ? shut : "Tippe auf einen Gegner oder ein Feld. Punkte zeigen, wohin deine Aktionspunkte reichen."
                    if (same(view.hero, spot)) return view.here.note + (view.hero.hidden ? " Verborgen: In dieser Runde entdecken sie dich zu " + view.hero.spot + " %." : "") + (view.hero.states.length ? " " + view.hero.states.map(s => s.name + " (" + s.short + ")").join(", ") + "." : "")
                    if (other) return other.intent ? "Hat vor: " + other.intent.text : other.text
                    const thing = view.objects.filter(o => same(o, spot))[0]
                    return thing ? (thing.cover === 2 ? "Volle Deckung und versperrt die Sicht." : thing.cover === 1 ? "Halbe Deckung für alle, die direkt dahinter stehen." : "Bietet keine Deckung.") : "Dorthin kommst du in dieser Runde nicht."
                }
                const t = chosen.t
                if (chosen.what === "zug") {
                    const best = Fight.attackOptions(page.b, t).filter(o => o.uid > 0 && !o.reason).sort((p, q) => q.chance - p.chance)[0]
                    return t.note + (t.seen ? " " + (t.seen === 1 ? "Ein Gegner sieht dich dort." : t.seen + " Gegner sehen dich dort.") : "") + (best ? " Danach triffst du " + best.name + " zu " + best.chance + " %." : " Danach kannst du niemanden angreifen.")
                }
                if (chosen.what === "mittel") {
                    if (means.reason !== "" || t.reason) return means.reason || t.reason
                    if (t.hits && t.hits.length && means.aim !== "gegner") return "Trifft " + t.hits.map(o => o.name + (o.max ? " (" + range(o) + ")" : "")).join(", ") + (t.chance < 100 ? " zu " + t.chance + " %" : "") + "."
                    if (t.heal) return "Bringt " + t.heal + " Leben zurück. " + means.text
                    if (t.max && means.aim === "gegner") return blowText(t)
                    return means.text + (t.money ? " Kostet " + t.money + " Marken." : means.money ? " Kostet " + means.money + " Marken." : "")
                }
                return t.reason ? t.reason : t.uid < 0 ? "Trifft zu " + t.chance + " %. " + (t.hits.length ? "Die Explosion trifft " + t.hits.map(o => o.name + " (" + range(o) + ")").join(", ") + "." : "Die Explosion trifft niemanden.") : blowText(t)
            }
            function blowText(t) {
                return "Trifft zu " + t.chance + " %" + (t.crit > 0 ? ", davon " + t.crit + " % kritisch" : "") + ". " + (t.shots > 1 ? t.shots + " Mal " : "") + range(t) + " Schaden" + (t.kills > 0 ? ", besiegt zu " + t.kills + " %" : "") + "." + (t.cover ? " Steht hinter " + (t.cover === 2 ? "voller" : "halber") + " Deckung." : "")
                    + (t.fx && t.fx.length ? " " + t.fx.slice(0, 2).map(f => f.name + " zu " + f.chance + " %").join(", ") + "." : "")
            }
            readonly property int cost: !chosen ? 0 : chosen.what === "mittel" ? means.ap : chosen.t.ap

            FightField {
                id: field
                x: 6; y: -26
                view: fight.view
                odds: fight.odds
                spare: fight.view.hero.ap - fight.view.weapon.ap
                effects: fight.effects
                dots: fight.means !== null ? (fight.means.aim === "feld" ? fight.means.targets : []) : fight.moves
                area: fight.chosen !== null && fight.chosen.what !== "zug" && fight.chosen.t.cells && fight.chosen.t.cells.length > 1 ? fight.chosen.t.cells : []
                path: fight.chosen !== null && fight.chosen.what === "zug" && fight.spot !== null ? fight.chosen.t.path.slice(0, -1) : []
                spot: fight.spot !== null ? fight.spot : fight.chosen !== null && fight.chosen.what === "angriff" ? ({ x: fight.chosen.t.x, y: fight.chosen.t.y }) : null
                onTouched: (cx, cy) => fight.touch(cx, cy)
            }

            // ---- State
            Item {
                y: 1496; width: parent.width; height: 84
                Sign { y: 14; size: 56; name: "leben" }
                Meter { x: 64; y: 6; width: 330; height: 70; value: fight.view.hero.hp; maximum: fight.view.hero.hpMax; ghost: Math.min(fight.threat, fight.view.hero.hp); tone: Look.C.good; text: Math.ceil(fight.view.hero.hp) + " / " + fight.view.hero.hpMax }
                Row {
                    x: 416; y: 42 - height / 2; spacing: 6
                    Repeater {
                        model: fight.pips
                        // full = left over, ring with core = the chosen deed costs it, empty = used up
                        Rectangle {
                            required property int index
                            readonly property bool open: index < fight.view.hero.ap
                            readonly property bool goes: open && index >= fight.view.hero.ap - fight.cost
                            width: fight.pip - 6; height: width; radius: width / 2; color: open && !goes ? Look.C.ochre : Look.C.card; border.width: 4; border.color: open ? Look.C.ink : Look.C.line
                            Rectangle { visible: parent.goes; anchors.centerIn: parent; width: parent.width / 2 - 1; height: width; radius: width / 2; color: Look.C.ochre; border.width: 2; border.color: Look.C.ink }
                        }
                    }
                }
                Txt { x: 416 + fight.pip * fight.pips + 4; y: 18; height: 46; role: "strong"; size: 32; text: I18n.tr(fight.view.hero.ap + " AP"); wrapMode: Text.NoWrap }
                ThingArt { x: 1000; y: 2; width: 170; height: 80; view: fight.view.weapon.base ? { base: fight.view.weapon.base, art: "waffen/k/" + fight.view.weapon.base + ".png", fitted: page.life ? Things.fittedOf(page.life.hero.equip[fight.view.weapon.slot]) : null } : { art: "zeichen/hand.png" } }
                Txt { x: 1184; y: 0; width: 340; height: 42; role: "strong"; size: 30; text: I18n.tr(fight.view.weapon.short); wrapMode: Text.NoWrap; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; elide: Text.ElideRight }
                Txt { x: 1184; y: 42; width: 340; height: 40; size: 29; color: fight.view.weapon.mag && fight.view.weapon.rounds < fight.view.weapon.use ? Look.C.bad : Look.C.soft; text: I18n.tr(fight.view.weapon.broken ? "Kaputt" : fight.view.weapon.mag ? "Schuss " + fight.view.weapon.rounds + "/" + fight.view.weapon.mag + " · " + fight.view.weapon.reserve + " dazu" : "Nahkampf"); wrapMode: Text.NoWrap; elide: Text.ElideRight }
            }

            // ---- What is happening
            Rectangle {
                id: telling
                readonly property bool warned: fight.warning !== ""
                readonly property int inset: warned ? 92 : 24
                y: 1584; width: parent.width; height: 140; color: fight.hint !== "" || warned ? "#F3D0C2" : Look.C.card; border.width: warned ? 6 : 4; border.color: warned ? Look.C.bad : Look.C.ink
                Sign { objectName: "kampf.warnzeichen"; visible: telling.warned; x: 20; anchors.verticalCenter: parent.verticalCenter; size: 56; name: "warnung" }
                Txt {
                    objectName: "kampf.satz"
                    visible: !fight.previewing
                    x: telling.inset; width: 1354 - x; height: parent.height; verticalAlignment: Text.AlignVCenter; size: 32
                    text: I18n.tr(fight.hint !== "" ? (telling.warned ? fight.warning + " " : "") + fight.hint : fight.news !== "" ? fight.news : fight.over ? "Es ist vorbei." : "Sie sind am Zug.")
                    maximumLineCount: 3; elide: Text.ElideRight; fontSizeMode: Text.VerticalFit; minimumPixelSize: 28
                }
                Txt { objectName: "kampf.warnung"; visible: fight.previewing && telling.warned; x: telling.inset; y: 6; width: 1354 - x; height: 42; size: 28; role: "strong"; text: I18n.tr(fight.warning); wrapMode: Text.NoWrap; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; elide: Text.ElideRight }
                Txt { visible: fight.previewing && !telling.warned; x: 24; y: 5; width: 1330; height: 44; role: "strong"; text: I18n.tr(fight.head); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                // With a warning, the preview's heading moves up in front of the sentence below it
                Txt { objectName: "kampf.vorschau"; visible: fight.previewing; x: telling.inset; y: 48; width: 1354 - x; height: 88; verticalAlignment: Text.AlignTop; size: telling.warned ? 29 : 30; text: I18n.tr(telling.warned ? fight.head + ": " + fight.body : fight.body); maximumLineCount: 2; elide: Text.ElideRight }
                Key { objectName: "kampf.merkblatt"; anchors { right: parent.right; rightMargin: 14; verticalCenter: parent.verticalCenter } width: 124; height: 112; sign: "info"; onClicked: { fight.tray = ""; fight.card = fight.card ? 0 : fight.other ? fight.other.uid : 1; fight.game.renew() } }
            }
            // ---- Actions. A disabled button states its reason when tapped.
            component Tool: Key {
                id: tool
                property string why
                width: 244; height: 104; size: 32
                enabled: fight.mine && why === ""
                MouseArea { anchors.fill: parent; enabled: fight.mine && tool.why !== ""; onClicked: { fight.fresh = false; fight.hint = tool.why } }
            }
            Row {
                visible: !fight.over && fight.tray === ""; y: 1736; spacing: 12
                Tool { objectName: "kampf.nachladen"; sign: "tat-nachladen"; text: "Laden"; sub: fight.view.reload.ap + " AP"; why: fight.view.reload.reason; onClicked: fight.send({ type: "nachladen" }, 0) }
                Tool { objectName: "kampf.deckung"; sign: "tat-deckung"; text: "Ducken"; sub: fight.view.duck.ap + " AP"; why: fight.view.duck.reason; onClicked: fight.send({ type: "deckung" }, 0) }
                Tool { objectName: "kampf.wechsel"; sign: "tat-wechsel"; text: "Waffe"; sub: "wechseln"; chosen: fight.tray === "wechsel"; onClicked: fight.open("wechsel") }
                Tool { objectName: "kampf.mittel"; sign: "tat-mittel"; text: "Gürtel"; sub: fight.view.belt.reduce((n, one) => n + one.n, 0) + " Stück"; why: fight.view.belt.every(one => !one.n) ? "Dein Gürtel ist leer. Vor der nächsten Expedition kannst du ihn füllen." : ""; chosen: fight.tray === "mittel" || fight.mode !== null && fight.mode.kind === "mittel"; onClicked: fight.open("mittel") }
                Tool { objectName: "kampf.faehigkeit"; sign: "tat-faehigkeit"; text: "Können"; sub: fight.view.abilities.filter(one => !one.reason).length + " bereit"; why: fight.view.abilities.length ? "" : "Du hast noch keine Fähigkeit gelernt. Die Talente bringen sie dir bei."; chosen: fight.tray === "faehigkeit" || fight.mode !== null && fight.mode.kind === "faehigkeit"; onClicked: fight.open("faehigkeit") }
                Tool { objectName: "kampf.flucht"; sign: "tat-flucht"; text: "Fliehen"; sub: fight.view.flee.ap + " AP"; why: fight.view.flee.reason; onClicked: page.game.confirm({ title: "Fliehen?", text: "Du verlässt den Kampf. Was hier zu holen gewesen wäre, bleibt liegen.", yes: "Fliehen", no: "Bleiben", danger: true }, () => fight.send({ type: "flucht" }, 0)) }
            }
            Key {
                objectName: "kampf.ende"; visible: !fight.over && fight.tray === ""; y: 1852; width: 400; height: 104; size: 34; sign: "tat-ende"; text: "Runde beenden"
                sub: fight.mine && fight.view.hero.ap > 0 ? "noch " + fight.view.hero.ap + " AP" : ""; enabled: fight.mine; onClicked: fight.send({ type: "ende" }, 0)
            }
            Key {
                objectName: "kampf.tun"; visible: !fight.over && fight.tray === ""; x: 420; y: 1852; width: 1104; height: 104; kind: "main"; size: 38
                readonly property var it: fight.chosen
                enabled: fight.mine && it !== null && !it.t.reason && !(fight.means !== null && fight.means.reason !== "")
                text: !fight.mine ? "Die anderen sind am Zug" : it === null ? (fight.means !== null ? "Ziel wählen" : "Ziel oder Feld wählen") : it.what === "zug" ? "Gehen" : it.what === "angriff" ? "Angreifen: " + it.t.name : fight.means.name
                sub: it === null || !fight.mine ? "" : fight.cost + " AP" + (it.what === "angriff" ? " · " + it.t.chance + " %" + (it.t.max ? " · " + fight.range(it.t) + " Schaden" : "") : "")
                reason: it !== null ? it.t.reason || (fight.means !== null ? fight.means.reason : "") : ""
                onClicked: fight.run()
            }

            // ---- The fight is decided. The field stays until you move on
            Rectangle {
                objectName: "kampf.ergebnis"
                visible: fight.over; y: 1738; width: 1100; height: 218; color: Look.C.card; border.width: 4; border.color: fight.view.result === "niederlage" ? Look.C.bad : Look.C.ink
                Sign { x: 24; anchors.verticalCenter: parent.verticalCenter; size: 120; name: fight.closing.sign }
                Txt { x: 170; y: 20; width: 900; role: "head"; size: 52; color: fight.view.result === "niederlage" ? Look.C.bad : Look.C.ink; text: I18n.tr(fight.closing.head); wrapMode: Text.NoWrap }
                Txt { x: 170; y: 92; width: 900; height: 110; size: 33; text: I18n.tr(fight.closing.text); maximumLineCount: 2; elide: Text.ElideRight }
            }
            Key { objectName: "kampf.weiter"; visible: fight.over; x: 1120; y: 1738; width: 404; height: 218; kind: "main"; size: 46; text: "Weiter"; onClicked: fight.game.act({ type: "tour.weiter" }) }

            // ---- Drawers: they lie on top of the buttons so that the field stays clear
            Rectangle {
                id: drawer
                readonly property var goods: fight.tray === "wechsel" ? fight.view.weapons.filter(one => !one.active) : fight.tray === "mittel" ? fight.view.belt.filter(one => one.n > 0) : fight.tray === "faehigkeit" ? fight.view.abilities : []
                // "Back" lies where the finger was just now on "Weapon", "Belt" or "Skills"
                readonly property int col: fight.tray === "faehigkeit" ? 2 : 1
                readonly property int rows: Math.max(1, Math.ceil((goods.length + 1) / 3))
                readonly property int shut: Math.max(0, rows - 2) * 3 + col
                function px(i) { return 16 + i % 3 * 502 }
                function py(i) { return 12 + Math.floor(i / 3) * (tall + 12) }
                readonly property int tall: rows === 1 ? 194 : rows === 2 ? 96 : rows === 3 ? 109 : 104
                visible: fight.tray !== ""
                width: parent.width; height: 12 + rows * (tall + 12); y: parent.height - height; color: Look.C.page; border.width: 6; border.color: Look.C.ink
                MouseArea { anchors.fill: parent }
                Repeater {
                        model: drawer.goods
                        Tool {
                            id: good
                            required property var modelData
                            required property int index
                            readonly property int at: index < drawer.shut ? index : index + 1
                            x: drawer.px(at); y: drawer.py(at)
                            objectName: "kampf.wahl." + (fight.tray === "wechsel" ? modelData.slot : fight.tray === "mittel" ? modelData.at : modelData.id)
                            width: 488; height: drawer.tall; size: 32
                            why: fight.tray === "wechsel" ? modelData.swap.reason : modelData.reason
                            sign: fight.tray === "faehigkeit" ? modelData.sign : fight.tray === "wechsel" ? "platz-" + modelData.slot : "tat-mittel"
                            text: modelData.name + (fight.tray === "mittel" ? " × " + modelData.n : "")
                            sub: fight.tray === "wechsel" ? modelData.swap.ap + " AP · " + fight.range(modelData) + " Schaden" + (modelData.mag ? " · " + modelData.rounds + " von " + modelData.mag : "") : modelData.ap + " AP" + (modelData.uses > 0 ? " · noch " + modelData.uses + " Mal" : "")
                            reason: why
                            onClicked: { if (fight.tray === "wechsel") fight.send({ type: "wechsel", to: modelData.slot }, 0); else fight.ready(fight.tray === "mittel" ? { kind: "mittel", at: modelData.at } : { kind: "faehigkeit", id: modelData.id }) }
                        }
                }
                Key { objectName: "kampf.wahl.zu"; x: drawer.px(drawer.shut); y: drawer.py(drawer.shut); width: 488; height: drawer.tall; size: 32; sign: "zurueck"; text: "Schliessen"; sub: "noch " + fight.view.hero.ap + " AP"; onClicked: { fight.tray = ""; fight.game.still() } }
            }
            Loader { x: 6; y: 60; active: fight.card > 0; sourceComponent: Component { FightCard { one: Fight.unitView(page.b, fight.card, true) || Fight.unitView(page.b, 1); face: page.life ? page.life.hero.face : ""; log: fight.view.log; onClosed: fight.closeCard() } } }
        }
    }
}
