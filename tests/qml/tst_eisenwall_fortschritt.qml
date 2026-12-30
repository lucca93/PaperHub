import QtQuick
import QtTest
import PaperHub 1.4
import PaperHub.Host 1.0
import "../../modules/ch.paperhub.panzerschlacht/screens/campaign"
import "../../modules/ch.paperhub.panzerschlacht/parts/campaign"
import "../../modules/ch.paperhub.panzerschlacht/parts/campaign/perkview.mjs" as PerkView
import "../../modules/ch.paperhub.panzerschlacht/parts/campaign/recordview.mjs" as RecordView
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/missions.mjs" as Missions
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/paints.mjs" as Paints
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/perks.mjs" as Perks
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/profile.mjs" as Rules
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/shop.mjs" as Shop
import "data/eisenwall-fortschritt.mjs" as Profiles
import "data/eisenwall-abstand.mjs" as Gaps

// Skills and the record file with real profiles: fresh, mid-campaign, late, wide names, installation relying on skills.
Item {
    id: stage
    width: 2160; height: 1620

    Component { id: spies; SignalSpy {} }
    Component { id: perksPage; PerksScreen { anchors.fill: parent } }
    Component { id: tiles; RecordTile { icon: "item-stern" } }
    Component { id: recordsPage; RecordsScreen { anchors.fill: parent } }

    TestCase {
        name: "EisenwallFortschritt"
        when: windowShown

        readonly property var kinds: ["fresh", "midway", "late", "wide", "leaning"]

        function init() { Prefs.language = "de"; failOnWarning(/.*/) }
        function cleanupTestCase() { gc(); wait(300) }
        function make(kind, values) {
            const item = createTemporaryObject(kind, stage, values)
            verify(item)
            waitForRendering(item, 500)
            return item
        }
        function spy(target, name) { return createTemporaryObject(spies, stage, { target: target, signalName: name }) }
        function find(item, name) {
            if (!item.visible) return null
            if (item.objectName === name) return item
            for (const child of item.children) { const hit = find(child, name); if (hit) return hit }
            return null
        }
        function press(item, name) {
            wait(40)                                // grids only arrange new cards on the next frame
            const key = find(item, name)
            verify(key, name + " fehlt")
            mouseClick(findChild(key, "tap"))
        }
        /** Like the wrapper: apply rules, return new profile and message. */
        function answer(page, action) {
            const result = Rules.act(page.profile, action)
            page.message = result.message; page.mood = result.ok ? "gut" : "warnung"; page.gained = result.gained || null
            page.profile = result.profile
            return result
        }

        // texts large enough, not truncated, within the block and without overlap, tap areas large enough and separated
        function look(root, where, settled) {
            if (!settled) wait(40)
            const texts = [], taps = []
            const visit = (item, clip) => {
                if (!item.visible || item.opacity === 0) return
                const box = root.mapFromItem(item, 0, 0, item.width, item.height)
                if (item.containsPress !== undefined && item.enabled) {
                    if (item.objectName === "tap") taps.push(box)
                    verify(item.width >= 96 && item.height >= 96, where + ": Tippfläche " + item.width + " × " + item.height)
                }
                if (item.contentWidth !== undefined && item.text) {
                    const quote = where + ": «" + item.text + "» "
                    verify(item.fontInfo.pixelSize >= 28, quote + "ist nur " + item.fontInfo.pixelSize + " hoch")
                    verify(!item.truncated, quote + "ist gekürzt")
                    verify(item.contentWidth <= item.width + 1, quote + "braucht " + Math.round(item.contentWidth) + ", Platz " + Math.round(item.width))
                    verify(item.contentHeight <= item.height + 14, quote + "ist höher als sein Feld")
                    verify(box.x >= 0 && box.x + box.width <= root.width && box.y >= 0 && box.y + box.height <= root.height + 1, quote + "ragt aus der Seite")
                    verify(!/[ß!]|undefined|NaN|null/.test(item.text), quote + "enthält ein verbotenes Zeichen")
                    const left = item.horizontalAlignment === Text.AlignRight ? box.x + box.width - item.contentWidth : item.horizontalAlignment === Text.AlignHCenter ? box.x + (box.width - item.contentWidth) / 2 : box.x
                    const top = item.verticalAlignment === Text.AlignTop ? box.y : box.y + (box.height - item.contentHeight) / 2
                    const line = item.contentHeight / item.lineCount
                    texts.push({ text: item.text, x: left, y: top + line * 0.2, r: left + item.contentWidth, b: top + item.contentHeight - line * 0.2 })
                }
                for (const child of item.children) visit(child)
            }
            visit(root)
            for (let i = 0; i < texts.length; i++) for (let k = i + 1; k < texts.length; k++) {
                const a = texts[i], b = texts[k]
                verify(a.r <= b.x + 1 || b.r <= a.x + 1 || a.b <= b.y + 1 || b.b <= a.y + 1, where + ": «" + a.text + "» liegt auf «" + b.text + "»")
            }
            for (let i = 0; i < taps.length; i++) for (let k = i + 1; k < taps.length; k++) {
                const a = taps[i], b = taps[k]
                verify(a.x + a.width <= b.x + 1 || b.x + b.width <= a.x + 1 || a.y + a.height <= b.y + 1 || b.y + b.height <= a.y + 1, where + ": Tippflächen überlappen bei " + a.x + ", " + a.y)
            }
            compare(Gaps.tightPairs(root, 12).join(" | "), "", where + ": Ziele zu nah beisammen")
            verify(texts.length > 0, where + " ist leer")
            return texts.map(entry => entry.text).join("|")
        }

        // ----------------------------------------------------------- Skills

        function test_perksShowEveryState_data() {
            return ["de", "en"].reduce((rows, language) =>
                rows.concat(kinds.map(kind => ({ tag: kind + "." + language, kind, language }))), [])
        }
        function test_perksShowEveryState(row) {
            Prefs.language = row.language
            // with a message above it the room for the details is tightest
            const page = make(perksPage, { profile: Profiles[row.kind](), message: "Gelernt: Ausweichmanöver. Auszeichnung: Meisterstück.", mood: "gut" })
            look(find(page, "purse"), row.tag + " Punkte")         // per box, so that nothing runs over its edge
            const seen = {}
            for (const perk of Perks.PERKS) {
                press(page, "perk." + perk.id)
                compare(page.chosen, perk.id)
                // the whole page once per state, otherwise only what changes
                const text = look(seen[page.status] ? find(page, "detail") : page, row.tag + " " + perk.name)
                seen[page.status] = true
                const note = I18n.tr(perk.note)
                if (row.language === "en") verify(note !== perk.note, perk.name + ": missing English effect")
                verify(text.indexOf(note) >= 0, perk.name + ": Wirkung fehlt")
                verify(!/(^|\|)-\d/.test(text), perk.name + ": Bindestrich statt Minuszeichen")
                compare(find(page, "badge").text, PerkView.STATES[PerkView.perkState(page.profile, perk)].text)
                fits(page, perk.name)
            }
        }
        // the content of the details ends above the edge of the plate
        function fits(page, where) {
            const plate = find(page, "detail"), limit = plate.y + plate.height - 8
            const visit = item => {
                if (!item.visible) return
                if (item.text && item.contentHeight !== undefined) {
                    const box = page.mapFromItem(item, 0, 0, item.width, item.height)
                    verify(box.y + box.height <= limit, where + ": «" + item.text + "» ragt aus den Einzelheiten")
                }
                for (const child of item.children) visit(child)
            }
            visit(plate)
        }
        // The legend shows both states of a dot the way they appear on the skills.
        function test_perkLegend() {
            const page = make(perksPage, { profile: Profiles.midway() })
            compare(find(page, "legend.offen").count, 0); compare(find(page, "legend.offen").total, 1)
            compare(find(page, "legend.bezahlt").count, 1)
        }
        function test_learnInTwoSteps() {
            const page = make(perksPage, { profile: Profiles.midway() }), acts = spy(page, "act")
            page.pick("ballistik")
            Input.holds = []
            const place = find(page, "learn"), x = place.x + 180, y = place.y + 50
            mouseClick(page, x, y)
            verify(page.armed)
            verify(Input.holds.length > 0, "Doppeltipp ist nicht gesperrt")
            look(page, "Bestätigung"); look(find(page, "purse"), "Bestätigung")
            mouseClick(page, x, y); mouseClick(page, x, y)         // a second tap at the same spot does not learn
            compare(acts.count, 0)
            press(page, "learn.no")
            verify(!page.armed); compare(acts.count, 0)
            press(page, "learn")
            const yes = find(page, "learn.yes"), box = page.mapFromItem(yes, 0, 0, yes.width, yes.height)
            verify(box.y + box.height < y, "Bestätigen liegt auf Lernen")
            Input.holds = []
            press(page, "learn.yes")
            verify(Input.holds.length > 0)
            compare(acts.count, 1)
            compare(acts.signalArguments[0][0].type, "fertigkeit"); compare(acts.signalArguments[0][0].id, "ballistik")
            mouseClick(page, box.x + 100, box.y + 50)              // there is nothing there any more now
            compare(acts.count, 1)
            const result = answer(page, acts.signalArguments[0][0])
            verify(result.ok, result.message)
            compare(page.chosen, "ballistik")
            compare(page.status, "erworben")
            compare(page.points.free, 0)
            verify(!find(page, "learn").enabled)
            verify(look(page, "gelernt").indexOf(result.message) >= 0)
        }
        function test_choosingDisarms() {
            const page = make(perksPage, { profile: Profiles.midway() })
            press(page, "perk.ballistik"); press(page, "learn")
            verify(page.armed)
            press(page, "perk.abgehaertet")
            verify(!page.armed)
        }
        function test_noPointsNoLearning() {
            const page = make(perksPage, { profile: Profiles.midway() })
            answer(page, { type: "fertigkeit", id: "ballistik" })
            page.pick("stauraum"); compare(page.status, "punkte")
            const acts = spy(page, "act")
            press(page, "learn"); verify(!page.armed); compare(acts.count, 0)
            verify(find(page, "why").text !== "")
        }
        function test_lockedOnlyShows() {
            const page = make(perksPage, { profile: Profiles.midway(), locked: true }), acts = spy(page, "act")
            press(page, "perk.ballistik"); press(page, "learn"); press(page, "reset")
            verify(!page.armed && !page.asking); compare(acts.count, 0)
            verify(find(page, "notice").text !== "")
            look(page, "gesperrt")
        }
        function test_reset() {
            const page = make(perksPage, { profile: Profiles.midway() }), acts = spy(page, "act")
            const key = find(page, "reset"), x = key.x + 130, y = key.y + 50
            mouseClick(page, x, y); verify(page.asking)
            const text = look(find(page, "confirm.plate"), "Zurücksetzen")
            verify(text.indexOf("verloren") >= 0)
            mouseClick(page, x, y); compare(acts.count, 0)
            press(page, "confirm.no"); verify(!page.asking); compare(acts.count, 0)
            press(page, "reset"); press(page, "confirm.yes")
            compare(acts.count, 1); verify(!page.asking)
            const money = page.profile.money, price = Rules.resetPrice(page.profile)
            verify(answer(page, acts.signalArguments[0][0]).ok)
            compare(page.profile.money, money - price); compare(page.profile.perks.length, 0)
            verify(!find(page, "reset").enabled)
            look(page, "zurückgesetzt")
        }
        function test_resetTooDear() {
            const poor = Profiles.midway()
            poor.money = 10
            const page = make(perksPage, { profile: poor }), acts = spy(page, "act")
            press(page, "reset"); press(page, "confirm.yes")
            compare(acts.count, 0)
            look(find(page, "confirm.plate"), "zu teuer")
        }
        function test_resetBlocked_data() { return ["leaning", "late", "wide"].map(kind => ({ tag: kind })) }
        function test_resetBlocked(row) {
            const page = make(perksPage, { profile: Profiles[row.tag]() }), acts = spy(page, "act"), go = spy(page, "go")
            press(page, "reset")
            look(find(page, "confirm.plate"), row.tag)
            const first = page.trouble.blocked[0].uid
            press(page, "confirm.yes")
            compare(acts.count, 0); compare(go.count, 1)
            compare(go.signalArguments[0][0], "werkstatt"); compare(go.signalArguments[0][1].uid, first)
        }
        function test_topKeys_data() { return [{ tag: "perks" }, { tag: "records" }] }
        function test_topKeys(row) {
            const page = make(row.tag === "perks" ? perksPage : recordsPage, { profile: Profiles.midway() })
            const back = spy(page, "back"), pause = spy(page, "pauseRequested")
            press(page, "top.back"); press(page, "top.pause")
            compare(back.count, 1); compare(pause.count, 1)
        }

        // ----------------------------------------------------------- Record file

        readonly property var views: [["auszeichnungen", ["alle", "feldzug", "gefecht", "kompanie"]], ["rekorde", ["rekorde", "missionen"]],
            ["statistik", ["gesamt", "fahrzeuge", "geschosse"]], ["sammlung", ["fahrzeuge", "teile"]], ["raenge", [""]]]

        function test_recordsShowEverything_data() { return kinds.map(kind => ({ tag: kind })) }
        function test_recordsShowEverything(row) {
            const page = make(recordsPage, { profile: Profiles[row.tag]() })
            for (const [tab, parts] of views) {
                press(page, "tab." + tab)
                compare(page.tab, tab)
                for (const part of parts) {
                    if (part !== "") press(page, "part." + part)
                    compare(page.part, part)
                    const seen = {}
                    for (let n = 0; n < page.sheetCount; n++) {
                        compare(page.sheetNumber, n)
                        look(page, row.tag + " " + tab + " " + part + " " + (n + 1))
                        boxed(page)
                        const texts = JSON.stringify(page.view.rows)
                        verify(!seen[texts], "Blatt doppelt"); seen[texts] = true
                        if (n < page.sheetCount - 1) press(page, "pager.next")
                    }
                    if (page.sheetCount > 1) { press(page, "pager.next"); compare(page.sheetNumber, page.sheetCount - 1) }
                }
            }
        }
        /** Every card and row of the record file keeps its content to itself. */
        function boxed(page) {
            const visit = item => {
                if (!item.visible) return
                if (/^(award|record|mission|headline|vehicle|shell|piece|rank)\./.test(item.objectName)) look(item, item.objectName, true)
                else for (const child of item.children) visit(child)
            }
            visit(find(page, "stage"))
        }
        function test_recordTileHoldsEveryName() {
            const tile = make(tiles, { label: "Schnellster Sieg", note: "Züge bis zum Sieg, ohne Halten und Verteidigen", value: "25 Züge" })
            for (const mission of Missions.MISSIONS) { tile.place = [mission.name, "WWWWWWWWWWWWWW"]; look(tile, mission.name) }
            tile.label = "Bester Zahltag"; tile.note = "Kronen aus einem Gefecht"; tile.value = ""; tile.crowns = 99999
            look(tile, "Kronen")
        }
        function test_recordsKeepPlace() {
            const page = make(recordsPage, { profile: Profiles.late() })
            press(page, "pager.next"); compare(page.sheetNumber, 1)
            press(page, "tab.sammlung"); compare(page.sheetNumber, 0)
            press(page, "part.teile")
            press(page, "tab.auszeichnungen"); compare(page.sheetNumber, 1)
            press(page, "pager.back"); compare(page.sheetNumber, 0)
            press(page, "tab.sammlung"); compare(page.part, "teile")
        }
        function test_wishedTab() {
            compare(make(recordsPage, { profile: Profiles.midway(), given: { tab: "raenge" } }).tab, "raenge")
            compare(make(recordsPage, { profile: Profiles.midway(), given: { tab: "gibtesnicht" } }).tab, "auszeichnungen")
            const page = make(recordsPage, { profile: Profiles.midway() })
            page.given = { tab: "statistik" }
            compare(page.tab, "statistik")
        }
        // number and bar of the rank ladder name the same share.
        function test_rankWay() {
            const page = make(recordsPage, { profile: Profiles.midway(), given: { tab: "raenge" } })
            const parts = find(page, "rank.way").text.split(" von ").map(text => Number(text.replace(/\D/g, "")))
            fuzzyCompare(parts[0] / parts[1], page.rank.share, 0.001)
        }
        // A rank without new goods says so too, and every rank with goods names them.
        function test_ranksNameGoods() {
            const wares = Paints.PAINTS.concat(Paints.CAMOS).filter(look => look.source !== "gegner" && look.source !== "beute" && look.price > 0)
            for (const row of RecordView.rankRows(Profiles.midway())) {
                const count = wares.filter(look => look.rank === row.rank).length
                compare(/Lackierung/.test(row.gain), count > 0, "Rang " + row.rank + ": " + row.gain)
            }
        }
        function test_countsAgree() {
            for (const kind of kinds) {
                const profile = Profiles[kind](), tally = RecordView.awardTally(profile)
                compare(RecordView.awardList(profile, "alle").filter(entry => entry.done).length, tally.now, kind)
                compare(RecordView.awardList(profile, "alle").length, tally.total)
                const types = {}
                for (const own of profile.vehicles) types[own.type] = true
                compare(RecordView.vehicleCards(profile).filter(entry => entry.owned).length, Object.keys(types).length)
                compare(RecordView.rankRows(profile).filter(entry => entry.state === "hier").length, 1)
            }
        }
        function test_collectionLeadsOn() {
            const page = make(recordsPage, { profile: Profiles.midway(), given: { tab: "sammlung" } }), go = spy(page, "go")
            Input.holds = []
            press(page, "piece.keiler")
            compare(go.signalArguments[0][0], "garage"); compare(go.signalArguments[0][1].uid, 1)
            verify(Input.holds.length > 0, "Doppeltipp ist nicht gesperrt")
            press(page, "piece.hermelin")
            compare(go.signalArguments[1][0], "haendler"); compare(go.signalArguments[1][1].area, "panzer"); compare(go.signalArguments[1][1].id, "hermelin")
            const loot = find(page, "piece.nachtfalter")
            mouseClick(loot)
            compare(go.count, 2)                    // loot leads nowhere and shows no arrow
            press(page, "part.teile")
            press(page, "piece.bolzenwerfer")
            compare(go.signalArguments[2][0], "werkstatt"); compare(go.signalArguments[2][1].slot, "neben")
            press(page, "piece.ladeautomat")
            compare(go.signalArguments[3][0], "haendler")
            verify(Shop.slotsOf(go.signalArguments[3][1].area).some(slot => slot.id === go.signalArguments[3][1].slot))
        }
    }
}
