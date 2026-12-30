import QtQuick
import PaperHub 1.4
import "../parts"
import "../parts/look.mjs" as Look
import "../rules/handel.mjs" as Trade
import "../rules/kern.mjs" as Kern
import "../rules/data/fraktionen.mjs" as Folk

// A trader: greeting, standing and prices, below that buy, sell and get back
Frame {
    id: page
    property var args: ({})
    readonly property string who: args.id || "oda"
    property string part: args.part || "kaufen"         // kaufen | verkaufen | zurueck
    property int leaf: args.leaf || 0
    property int at: 0                                  // chosen ware
    property int count: 1
    property bool versus: true                          // Comparison instead of values
    property int slotAt: -1                             // −1: the slot where the ware is worthwhile
    property string kind: "w"                           // Sale: w | g | m | waren
    property var marked: ({})
    property var good: null                             // Sale of supplies: { kind, id }
    property int amount: 1
    readonly property var view: life ? Trade.traderView(life, who) : null
    readonly property int per: 8
    readonly property var offers: view ? view.offers : []
    readonly property int leaves: Math.max(1, Math.ceil(offers.length / per))
    readonly property int page0: Math.min(leaf, leaves - 1)
    readonly property int chosen: Math.min(at, offers.length - 1)
    readonly property var offer: life && part === "kaufen" && view && view.open && chosen >= 0 ? Trade.offerView(life, who, chosen, count) : null
    readonly property int seat: !offer || !offer.against.length ? 0 : slotAt >= 0 ? Math.min(slotAt, offer.against.length - 1) : Math.max(0, offer.against.findIndex(one => one.rows.length > 0 && one.rows[0].better > 0))
    readonly property var rival: offer && offer.against.length ? offer.against[seat] : null
    // If you sell the last piece of a sheet, the list moves to the previous one
    readonly property int saleAt: life ? Math.min(leaf, Math.max(0, Math.ceil(life.stash.items.filter(one => one.k === kind && !one.fav).length / 16) - 1)) : 0
    readonly property int goodsAt: sale ? Math.min(leaf, Math.max(0, Math.ceil(sale.goods.length / 24) - 1)) : 0
    readonly property var sale: life && part === "verkaufen" && view && view.open ? Trade.sellView(life, who, { kind: kind === "waren" ? "w" : kind, from: saleAt * 16, n: 16 }) : null
    readonly property var ids: life ? life.stash.items.filter(one => marked[one.id] && !one.fav).map(one => one.id) : []
    readonly property var stock: sale && good ? sale.goods.filter(one => one.id === good.id && one.kind === good.kind)[0] || null : null
    readonly property var quote: !life || part !== "verkaufen" || !view || !view.open ? null : kind === "waren" ? (stock ? Trade.sellQuote(life, who, wish()) : null) : Trade.sellQuote(life, who, { ids: ids })
    title: view ? view.name : "Händler"
    backText: "Zurück"
    objectName: "haendler"

    function wish() { const out = { n: Math.min(amount, stock.have) }; out[good.kind] = good.id; return out }
    function turn(id) { part = id; leaf = 0; at = 0; count = 1; marked = ({}); good = null; game.remember({ id: who, part: id }) }
    function lack(money) { return view ? money - view.money : 0 }
    // What the trade has brought. Messages from the rules take precedence
    function told(text) { if (game.notice === "") game.say(text, false) }
    function buy() {
        const one = offer, gone = one.n >= one.max
        if (!game.act(one.action)) return
        count = 1
        if (gone) at = -1               // nothing moves up under the main button
        told("Gekauft: " + (one.n > 1 ? one.n + " × " : "") + one.row.title + ", " + Kern.thousands(one.money) + " Marken." + (one.view ? " Liegt im Lager." : ""))
    }
    // As a function of the page: the row with the button no longer exists after getting it back, its call would break off there
    function fetch(one) {
        if (game.act(one.action)) told("Zurückgeholt: " + one.title + ", " + Kern.thousands(one.money) + " Marken.")
    }
    function sell() {
        const one = quote, what = kind === "waren" ? one.n + " × " + stock.title : Kern.plural(one.n, "Stück", "Stücke")
        if (!game.act(one.action)) return
        marked = ({})
        good = null
        told("Verkauft: " + what + ", " + Kern.thousands(one.money) + " Marken.")
    }
    function pick(n) { at = n; count = 1; slotAt = -1 }
    function flip(id) { const next = Object.assign({}, marked); if (next[id]) delete next[id]; else next[id] = true; marked = next }

    Portrait { width: 284; height: 352; face: page.view ? "n_" + page.who : "" }
    Txt { x: 316; y: 0; width: 1200; height: 116; role: "quote"; size: 40; text: I18n.tr(!page.view ? "" : page.view.greeting !== "" ? page.view.greeting : page.view.about); maximumLineCount: 2; elide: Text.ElideRight; verticalAlignment: Text.AlignTop }
    Txt { x: 316; y: 118; width: 1200; height: 92; role: "quote"; size: 34; color: Look.C.tone; text: I18n.tr(!page.view ? "" : page.view.story !== "" ? page.view.story : page.view.greeting !== "" ? page.view.about : ""); maximumLineCount: 2; elide: Text.ElideRight; verticalAlignment: Text.AlignTop }
    Row {
        x: 316; y: 212; spacing: 14
        Sign { visible: page.view !== null && !!page.view.faction; size: 56; name: page.view && page.view.faction ? "fraktion-" + page.view.faction : "" }
        Txt { height: 56; verticalAlignment: Text.AlignVCenter; role: "strong"; text: I18n.tr(page.view ? (page.view.faction ? Folk.faction(page.view.faction).name + ": " : "") + "«" + page.view.rank.name + "»" : ""); wrapMode: Text.NoWrap }
        Txt { height: 56; verticalAlignment: Text.AlignVCenter; size: 30; color: Look.C.soft; text: I18n.tr(page.view ? page.view.rank.text : ""); wrapMode: Text.NoWrap }
    }
    Txt { x: 316; y: 270; width: 1200; height: 84; verticalAlignment: Text.AlignTop; size: 29; maximumLineCount: 2; text: I18n.tr(!page.view ? "" : [page.view.prices.text + (page.view.prices.lines.length ? " (" + page.view.prices.lines.join(", ") + ")" : ""), (page.view.here ? [page.view.visit] : []).concat(page.view.purse ? [page.view.purse.text] : []).join(" · ")].join("\n")); elide: Text.ElideRight }

    // Not here or not well disposed towards you
    Panel {
        visible: page.view !== null && !page.view.open
        y: 380; width: parent.width; height: 380; title: "Kein Handel"
        Column { width: parent.width; spacing: 16; Txt { width: parent.width; role: "quote"; text: I18n.tr(page.view ? page.view.reason : "") } Txt { width: parent.width; text: I18n.tr(page.view ? [page.view.likes, page.view.wont].filter(one => one !== "").join(" ") : "") } Txt { visible: page.view !== null && !page.view.here; width: parent.width; color: Look.C.soft; text: I18n.tr("Wer da ist, steht auf der Basis. Alle Bekannten findest du im Handelsraum.") } }
    }

    Choice {
        visible: page.view !== null && page.view.open
        y: 376; width: parent.width; current: page.part; leafs: true
        options: [{ id: "kaufen", name: "Kaufen" }, { id: "verkaufen", name: "Verkaufen" }, { id: "zurueck", name: "Zurückholen", count: page.view && page.view.back.length ? page.view.back.length : undefined }]
        onPicked: id => page.turn(id)
    }

    // ---- Buying
    Item {
        visible: page.part === "kaufen" && page.view !== null && page.view.open
        y: 492; width: parent.width; height: parent.height - y
        Txt { visible: page.offers.length === 0; width: 752; color: Look.C.soft; text: I18n.tr("Der Tisch ist leer. " + (page.view ? page.view.visit + "." : "")) }
        Column {
            width: 752; spacing: 12
            Repeater {
                model: page.part === "kaufen" ? page.offers.slice(page.page0 * page.per, (page.page0 + 1) * page.per) : []
                Rectangle {
                    id: line
                    required property var modelData
                    readonly property bool on: page.chosen === modelData.at
                    objectName: "haendler.ware." + modelData.at
                    width: 752; height: 134; color: on ? "#F6DDB8" : tap.pressed ? Look.C.dim : Look.C.card; border.width: on ? 6 : 2; border.color: on ? Look.C.ochre : Look.C.ink
                    Rectangle { x: 10; y: 12; width: 110; height: 110; color: line.modelData.rarity ? Look.RARITY[line.modelData.rarity.id].tint : "transparent"; border.width: line.modelData.rarity ? 4 : 2; border.color: line.modelData.rarity ? Look.RARITY[line.modelData.rarity.id].colour : Look.C.line; Image { x: 8; y: 8; width: parent.width - 16; height: parent.height - 16; source: Look.art(line.modelData.art); fillMode: Image.PreserveAspectFit; smooth: true; sourceSize: Qt.size(width, height) } }
                    Caption { x: 136; width: line.modelData.amount !== "" || page.lack(line.modelData.money) > 0 ? 372 : 430; anchors.verticalCenter: parent.verticalCenter; title: line.modelData.title; facts: line.modelData.sub; tone: line.modelData.rarity && line.modelData.rarity.id ? Look.RARITY[line.modelData.rarity.id].colour : Look.C.ink }
                    Row { anchors { right: parent.right; rightMargin: 18 } y: 16; spacing: 8; Txt { visible: line.modelData.trend === 1 || line.modelData.trend === -1; height: 44; role: "strong"; size: 30; color: line.modelData.trend > 0 ? Look.C.good : Look.C.bad; text: I18n.tr(line.modelData.trend > 0 ? "▲" : "▼"); wrapMode: Text.NoWrap } Txt { height: 44; role: "num"; size: 32; color: line.modelData.can ? Look.C.ink : Look.C.bad; text: I18n.tr(line.modelData.priceText); wrapMode: Text.NoWrap } Image { width: 40; height: 40; source: Look.sign("marken"); fillMode: Image.PreserveAspectFit } }
                    Txt { readonly property int lack: page.lack(line.modelData.money); visible: lack > 0 || line.modelData.best || line.modelData.amount !== ""; anchors { right: parent.right; rightMargin: 18 } y: 76; role: "strong"; size: 28; color: lack > 0 ? Look.C.bad : line.modelData.best ? Look.C.rust : Look.C.soft; text: I18n.tr(lack > 0 ? "fehlen " + Kern.thousands(lack) : line.modelData.best ? "exklusiv" : line.modelData.amount); wrapMode: Text.NoWrap }
                    MouseArea { id: tap; anchors.fill: parent; onClicked: page.pick(line.modelData.at) }
                }
            }
        }
        Pager { visible: page.leaves > 1; y: 1346; page: page.page0; pages: page.leaves; onTurned: to => { page.leaf = to; page.pick(to * page.per) } }

        Txt { visible: page.offer === null && page.offers.length > 0; x: 812; y: 40; width: 672; color: Look.C.soft; text: I18n.tr("Tippe links auf eine Ware.") }
        Rectangle { visible: page.offer !== null; x: 772; width: 752; height: 1300; color: Look.C.card; border.width: 4; border.color: Look.C.ink }
        Item {
            visible: page.offer !== null
            x: 796; y: 22; width: 704; height: 1256
            Rectangle { width: 704; height: 230; color: page.offer && page.offer.row.rarity ? Look.RARITY[page.offer.row.rarity.id].tint : Look.C.page; border.width: 3; border.color: Look.C.ink; ThingArt { x: 12; y: 12; width: parent.width - 24; height: parent.height - 24; large: true; view: !page.offer ? null : page.offer.view || page.offer.row } }
            Txt { id: called; y: 240; width: 704; role: "head"; size: page.offer && page.offer.view ? 38 : 40; text: I18n.tr(page.offer ? page.offer.row.title : ""); wrapMode: page.offer && page.offer.view ? Text.NoWrap : Text.WordWrap; fontSizeMode: page.offer && page.offer.view ? Text.HorizontalFit : Text.FixedSize; minimumPixelSize: 28; maximumLineCount: page.offer && page.offer.view ? 1 : 3; elide: Text.ElideRight; lineHeight: 0.92 }
            Txt { objectName: page.offer && page.offer.view ? "kurz" : ""; y: called.y + called.height + 4; width: 704; size: 30; color: Look.C.soft; text: I18n.tr(!page.offer ? "" : page.offer.view ? page.offer.row.sub : page.offer.text); maximumLineCount: page.offer && page.offer.view ? 1 : 5; elide: Text.ElideRight }
            Txt { visible: page.offer !== null && page.offer.opens.length > 0; y: 470; width: 704; text: I18n.tr(page.offer && page.offer.opens.length ? "Damit lässt sich herstellen: " + page.offer.opens.join(", ") + "." : "") }
            Choice { id: mode; visible: page.rival !== null; y: 344; width: 704; size: 30; current: page.versus ? "gegen" : "werte"; options: [{ id: "gegen", name: "Vergleich" }, { id: "werte", name: "Werte" }]; onPicked: id => page.versus = id === "gegen" }
            Choice { id: slots; visible: page.versus && page.offer !== null && page.offer.against.length > 1; y: 454; width: 704; height: visible ? 98 : 0; size: 30; current: String(page.seat); options: page.offer ? page.offer.against.map((one, i) => ({ id: String(i), name: one.name })) : []; onPicked: id => page.slotAt = Number(id) }
            Column {
                visible: page.rival !== null && page.versus
                y: slots.visible ? 564 : 454; width: 704; spacing: 4
                Txt { width: 704; role: "strong"; size: 30; text: I18n.tr(page.rival ? "Statt: " + page.rival.title : ""); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                Compare { width: 704; rows: page.rival ? page.rival.rows : []; most: slots.visible ? 13 : 15; line: 44; beforeName: "jetzt"; nowName: "neu" }
            }
            Mount { visible: page.offer !== null && page.offer.view !== null && page.offer.view.k === "m"; y: worth.y + worth.height + 24; width: 704; height: parent.height - y - 60; mounts: page.offer ? page.offer.mounts : []; fits: page.offer && page.offer.view ? page.offer.view.fits + "." : "" }
            Column {
                id: worth
                visible: page.offer !== null && page.offer.view !== null && (page.rival === null || !page.versus)
                y: page.rival ? 454 : 350; width: 704
                Facts { width: 704; tall: page.offer && page.offer.view && page.offer.view.k === "m" ? 340 : 1200 - worth.y; lines: page.offer && page.offer.view ? page.offer.view.lines : []; traits: page.offer && page.offer.view ? page.offer.view.traits : [] }
            }
            // Quantity
            Row {
                visible: page.offer !== null && page.offer.max > 1
                y: 700; spacing: 12
                Key { objectName: "haendler.weniger"; width: 130; height: 110; sign: "minus"; enabled: page.offer !== null && page.offer.n > 1; onClicked: page.count = Math.max(1, page.offer.n - (page.offer.max > 20 ? 10 : 1)) }
                Txt { width: 200; height: 110; horizontalAlignment: Text.AlignHCenter; verticalAlignment: Text.AlignVCenter; role: "big"; size: 64; text: I18n.tr(page.offer ? page.offer.n : ""); wrapMode: Text.NoWrap }
                Key { objectName: "haendler.mehr"; width: 130; height: 110; sign: "plus"; enabled: page.offer !== null && page.offer.n < page.offer.max; onClicked: page.count = Math.min(page.offer.max, page.offer.n === 1 && page.offer.max > 20 ? 10 : page.offer.n + (page.offer.max > 20 ? 10 : 1)) }
                Key { objectName: "haendler.alles"; width: 190; height: 110; text: "Alles"; enabled: page.offer !== null && page.offer.most > page.offer.n; onClicked: page.count = page.offer.most }
            }
            Txt { visible: page.offer !== null && page.offer.max > 1; y: 830; width: 704; size: 30; color: Look.C.soft; text: I18n.tr(page.offer ? "Du hast " + Kern.thousands(page.offer.row.have) + "." : "") }
            Txt { anchors.bottom: parent.bottom; width: 704; horizontalAlignment: Text.AlignRight; size: 30; color: Look.C.soft; text: I18n.tr(page.offer && page.offer.can ? "Danach bleiben dir " + Kern.thousands(page.offer.after) + " Marken." : ""); wrapMode: Text.NoWrap }
        }
        Key {
            objectName: "haendler.kaufen"; visible: page.offer !== null; x: 772; y: 1322; width: 752; height: 124; kind: "main"; text: "Kaufen"; sub: page.offer ? Kern.thousands(page.offer.money) + " Marken" : ""; enabled: page.offer !== null && page.offer.can; reason: page.offer ? page.offer.reason : ""
            onClicked: page.buy()
        }
    }

    // ---- Selling
    Item {
        visible: page.part === "verkaufen" && page.sale !== null
        y: 492; width: parent.width; height: parent.height - y
        Choice {
            width: parent.width; current: page.kind; size: 31; leafs: true
            options: [{ id: "w", name: "Waffen" }, { id: "g", name: "Kleidung" }, { id: "m", name: "Module" }, { id: "waren", name: "Vorräte" }]
            onPicked: id => { page.kind = id; page.leaf = 0; page.good = null }
        }
        Txt { y: 104; width: parent.width; height: 48; verticalAlignment: Text.AlignVCenter; size: 29; color: Look.C.soft; text: I18n.tr(page.sale ? page.sale.wont !== "" ? page.sale.wont : page.sale.likes : ""); wrapMode: Text.NoWrap; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; elide: Text.ElideRight }
        Txt { visible: page.sale !== null && page.kind !== "waren" && page.sale.total === 0; y: 170; width: parent.width; color: Look.C.soft; text: I18n.tr("Davon liegt nichts im Lager. Getragenes und Lieblinge stehen nicht zum Verkauf.") }
        Grid {
            visible: page.kind !== "waren"
            y: 160; columns: 2; columnSpacing: 20; rowSpacing: 12
            Repeater {
                model: page.sale && page.kind !== "waren" ? page.sale.items : []
                Rectangle {
                    id: ware
                    required property var modelData
                    readonly property bool on: page.marked[modelData.id] === true
                    objectName: "haendler.verkauf." + modelData.id
                    width: 752; height: 112; color: on ? "#F6DDB8" : modelData.can ? Look.C.card : "transparent"; border.width: on ? 5 : 2; border.color: modelData.can ? Look.C.ink : Look.C.line
                    Rectangle { x: 14; anchors.verticalCenter: parent.verticalCenter; width: 54; height: 54; color: "transparent"; border.width: 4; border.color: ware.modelData.can ? Look.C.ink : Look.C.line; Sign { visible: ware.on; anchors.centerIn: parent; size: 48; name: "haken" } }
                    Rectangle { x: 82; y: 8; width: 96; height: 96; color: Look.RARITY[ware.modelData.rarity.id].tint; border.width: 4; border.color: Look.RARITY[ware.modelData.rarity.id].colour; Image { x: 6; y: 6; width: parent.width - 12; height: parent.height - 12; source: Look.art(ware.modelData.art); fillMode: Image.PreserveAspectFit; smooth: true; sourceSize: Qt.size(width, height) } }
                    Caption { x: 192; width: 392; anchors.verticalCenter: parent.verticalCenter; size: 30; title: ware.modelData.title; facts: ware.modelData.can ? ware.modelData.sub : ware.modelData.reason }
                    Row { anchors { right: parent.right; rightMargin: 14 } y: 12; spacing: 8; Txt { height: 42; role: "num"; size: 31; text: I18n.tr(ware.modelData.can ? Kern.thousands(ware.modelData.money) : "–"); wrapMode: Text.NoWrap } Image { width: 38; height: 38; source: Look.sign("marken"); fillMode: Image.PreserveAspectFit } }
                    Txt { anchors { right: parent.right; rightMargin: 14 } y: 62; role: "strong"; size: 28; color: ware.modelData.trend > 0 ? Look.C.good : Look.C.soft; text: I18n.tr(ware.modelData.trend > 0 ? "▲ besser" : ware.modelData.liked ? "gefragt" : ""); wrapMode: Text.NoWrap }
                    MouseArea { anchors.fill: parent; enabled: ware.modelData.can; onClicked: page.flip(ware.modelData.id) }
                }
            }
        }
        Pager { visible: page.kind !== "waren" && page.sale !== null && page.sale.total > 16; y: 1152; page: page.saleAt; pages: page.sale ? Math.ceil(page.sale.total / 16) : 1; onTurned: to => page.leaf = to }
        // Supplies
        Grid {
            visible: page.kind === "waren"
            y: 160; columns: 4; spacing: 12
            Repeater {
                model: page.sale && page.kind === "waren" ? page.sale.goods.slice(page.goodsAt * 24, page.goodsAt * 24 + 24) : []
                Rectangle {
                    id: pile
                    required property var modelData
                    readonly property bool on: page.stock !== null && page.stock.id === modelData.id && page.stock.kind === modelData.kind
                    objectName: "haendler.vorrat." + modelData.id
                    width: 372; height: 140; color: on ? "#F6DDB8" : Look.C.card; border.width: on ? 6 : 2; border.color: on ? Look.C.ochre : Look.C.ink
                    Image { x: 10; y: 22; width: 96; height: 96; source: Look.art(pile.modelData.art); fillMode: Image.PreserveAspectFit; smooth: true; sourceSize: Qt.size(width, height) }
                    Txt { x: 116; y: 10; width: 250; role: "strong"; size: 29; text: I18n.tr(pile.modelData.title); wrapMode: Text.NoWrap; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; elide: Text.ElideRight }
                    Txt { x: 116; y: 54; width: 246; size: 28; text: I18n.tr("Vorrat " + Kern.thousands(pile.modelData.have)); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                    Txt { x: 116; y: 94; width: 246; size: 28; color: Look.C.soft; text: I18n.tr(Kern.comma(pile.modelData.each) + " je Stück" + (pile.modelData.liked ? " ▲" : "")); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                    MouseArea { anchors.fill: parent; onClicked: { page.good = { kind: pile.modelData.kind, id: pile.modelData.id }; page.amount = Math.min(pile.modelData.have, 10) } }
                }
            }
        }
        Pager { visible: page.kind === "waren" && page.sale !== null && page.sale.goods.length > 24; x: 1002; y: 1130; page: page.goodsAt; pages: page.sale ? Math.ceil(page.sale.goods.length / 24) : 1; onTurned: to => { page.leaf = to; page.good = null } }
        Row {
            visible: page.kind === "waren" && page.stock !== null
            y: 1126; spacing: 12
            Key { objectName: "haendler.verkauf.weniger"; width: 130; height: 104; sign: "minus"; enabled: page.amount > 1; onClicked: page.amount = Math.max(1, page.amount - (page.amount > 10 ? 10 : 1)) }
            Txt { width: 260; height: 104; horizontalAlignment: Text.AlignHCenter; verticalAlignment: Text.AlignVCenter; role: "big"; size: 60; text: I18n.tr(page.stock ? Math.min(page.amount, page.stock.have) : ""); wrapMode: Text.NoWrap }
            Key { objectName: "haendler.verkauf.mehr"; width: 130; height: 104; sign: "plus"; enabled: page.stock !== null && page.amount < page.stock.have; onClicked: page.amount = Math.min(page.stock.have, page.amount + (page.amount >= 10 ? 10 : 1)) }
            Key { objectName: "haendler.verkauf.alles"; width: 200; height: 104; text: "Alles"; onClicked: page.amount = page.stock.have }
        }
        Panel {
            y: 1256; width: 900; height: 190; pad: 20
            Txt { width: parent.width; role: "strong"; text: I18n.tr(!page.quote || !page.quote.n ? "Wähle aus, was weg kann." : page.kind === "waren" ? page.quote.n + " × " + page.stock.title + " für " + Kern.thousands(page.quote.money) + " Marken" : Kern.plural(page.quote.n, "Stück", "Stücke") + " für " + Kern.thousands(page.quote.money) + " Marken"); wrapMode: Text.NoWrap; elide: Text.ElideRight }
            Txt { anchors.bottom: parent.bottom; width: parent.width; size: 28; color: page.quote && page.quote.short ? Look.C.bad : Look.C.soft; text: I18n.tr(page.quote && page.quote.note !== "" ? page.quote.note : page.view && page.view.purse ? page.view.purse.text + ". Zurückholen geht, bis die Ware wechselt." : ""); maximumLineCount: 2; elide: Text.ElideRight }
        }
        Key {
            objectName: "haendler.verkaufen"; x: 920; y: 1286; width: 604; height: 130; kind: "main"; text: "Verkaufen"; sub: page.quote && page.quote.n ? Kern.thousands(page.quote.money) + " Marken" : ""; enabled: page.quote !== null && page.quote.can; reason: page.quote ? page.quote.reason : "Wähle zuerst etwas aus."
            onClicked: { if (page.quote.short) page.game.confirm({ title: "Unter Wert verkaufen?", text: "Es ist " + Kern.thousands(page.quote.asked) + " Marken wert, in der Kasse liegen " + Kern.thousands(page.quote.money) + ".", yes: "Verkaufen", no: "Behalten" }, () => page.sell()); else page.sell() }
        }
    }

    // ---- Getting back
    Column {
        visible: page.part === "zurueck" && page.view !== null && page.view.open
        y: 500; width: parent.width; spacing: 10
        Txt { width: parent.width; size: 30; color: Look.C.soft; text: I18n.tr(page.view && page.view.back.length ? "Zuletzt verkauft. Zum selben Preis bekommst du es zurück, bis die Ware wechselt. " + page.view.visit + "." : "Hier liegt, was du zuletzt verkauft hast. Im Moment ist das nichts.") }
        Repeater {
            model: page.part === "zurueck" && page.view ? page.view.back.slice(0, 10) : []
            Rectangle {
                id: back
                required property var modelData
                width: 1524; height: 124; color: Look.C.card; border.width: 2; border.color: Look.C.ink
                Rectangle { x: 10; y: 8; width: 108; height: 108; color: back.modelData.rarity ? Look.RARITY[back.modelData.rarity.id].tint : "transparent"; Image { x: 6; y: 6; width: parent.width - 12; height: parent.height - 12; source: Look.art(back.modelData.art); fillMode: Image.PreserveAspectFit; smooth: true; sourceSize: Qt.size(width, height) } }
                Txt { x: 140; y: 14; width: 900; role: "strong"; text: I18n.tr(back.modelData.title); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                Rarity { visible: back.modelData.rarity !== null; x: 140; y: 68; level: back.modelData.rarity ? back.modelData.rarity.id : 0; size: 36 }
                Key { objectName: "haendler.zurueck." + back.modelData.at; x: 1100; y: 12; width: 410; height: 100; size: 32; text: "Zurückholen"; sub: Kern.thousands(back.modelData.money) + " Marken"; enabled: back.modelData.can; reason: page.lack(back.modelData.money) > 0 ? "Dir fehlen " + Kern.thousands(page.lack(back.modelData.money)) + " Marken" : "Dein Lager ist voll"; onClicked: page.fetch(back.modelData) }
            }
        }
    }
}
