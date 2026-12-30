// All weapon modules. Each has advantages (plus) that grow with quality, and drawbacks (minus) that stay the same.
// Quality 1 to 5: ../balance/grund.mjs MOD_QUALITY. Keys of the values: ../werte.mjs (STATS).

export const SLOTS = [
    { id: "optik", name: "Zieloptik" }, { id: "lauf", name: "Laufmodul" }, { id: "griff", name: "Griff" }, { id: "magazin", name: "Magazin" },
    { id: "schaft", name: "Schaft" }, { id: "gehaeuse", name: "Gehäuse" }, { id: "energie", name: "Energieversorgung" }, { id: "spezial", name: "Spezialmodul" }
]
export const QUALITIES = ["Abgenutzt", "Solide", "Fein", "Meisterlich", "Vorzeit"]      // Quality 1 to 5

const LONG = ["gewehr", "flinte", "auto"], GUN = ["pistole", "gewehr", "flinte", "auto"], SHOT = ["pistole", "gewehr", "flinte", "auto", "energie", "improv", "exper"]
// for: suitable weapon classes · from: from this region level · fx: special ability from quality 1 (MOD_FX), grows with quality
const M = (id, name, slot, fits, from, plus, minus, fx, text) => ({ id, name, slot, fits, from, plus, minus, fx: fx || null, text })

export const MODS = [
    // Sight
    M("o_kimme", "Offene Kimme", "optik", SHOT, 1, { acc: 4 }, { crit: -1 }, null, "Zwei Kerben und ein ruhiges Auge."),
    M("o_rot", "Rotpunkt", "optik", SHOT, 3, { acc: 6 }, { kg: 0.2 }, null, "Ein Punkt genügt."),
    M("o_vier", "Vierfachglas", "optik", ["gewehr", "auto", "energie", "exper"], 6, { acc: 5, range: 1 }, { kg: 0.5, near: -10 }, null, "Holt die Ferne heran und stolpert über die Nähe."),
    M("o_jagd", "Jagdglas", "optik", ["pistole", "gewehr", "energie", "improv"], 8, { crit: 8, critd: 10 }, { kg: 0.4 }, null, "Zeigt, wo es wehtut."),
    M("o_breit", "Breitglas", "optik", ["flinte", "auto", "improv", "exper"], 5, { acc: 3, near: 5 }, { range: -1 }, null, "Weiter Blick, kurze Wege."),
    M("o_nacht", "Nachtauge", "optik", SHOT, 14, { covpen: 12 }, { kg: 0.5, dur: -8 }, null, "Sieht um die Ecke der Dunkelheit."),
    M("o_puls", "Pulssucher", "optik", ["gewehr", "auto", "energie", "exper"], 18, { acc: 3 }, { kg: 0.6 }, "markiert", "Findet, was schlägt."),
    M("o_fern", "Adlerhorst", "optik", ["gewehr"], 20, { acc: 4, range: 2, crit: 5 }, { near: -20, kg: 1.1 }, null, "Ein Fernrohr, an dem ein Gewehr hängt."),
    M("o_rechen", "Zielrechner", "optik", ["auto", "energie", "exper"], 24, { acc: 5 }, { dur: -10, kg: 0.4 }, "nachfuehren", "Rechnet mit jedem Fehlschuss besser."),
    // Barrel module
    M("l_kurz", "Stummellauf", "lauf", GUN, 2, { dmg: 5, near: 6 }, { range: -1, acc: -3 }, "schnellerste", "Abgesägt, entgratet, verschwiegen."),
    M("l_lang", "Langlauf", "lauf", GUN, 3, { acc: 3, range: 1 }, { kg: 0.7 }, null, "Zeit, sich gerade zu machen."),
    M("l_schwer", "Schwerer Lauf", "lauf", GUN, 7, { dmg: 11 }, { kg: 1.4, acc: -2 }, null, "Mehr Stahl, mehr Meinung."),
    M("l_fein", "Feinzug-Lauf", "lauf", ["pistole", "gewehr"], 11, { acc: 4, crit: 4 }, { dur: -15 }, null, "Gezogen von jemandem mit ruhigen Händen."),
    M("l_brems", "Rückstossbremse", "lauf", ["pistole", "gewehr", "auto"], 9, { acc: 7 }, { dmg: -4 }, null, "Nimmt dem Schuss den Übermut."),
    M("l_daempf", "Schalldämpfer", "lauf", ["pistole", "gewehr", "auto"], 10, { crit: 6 }, { dmg: -4, kg: 0.4 }, "leise", "Aus einem Ölfilter. Hustet nur noch."),
    M("l_streu", "Streukrone", "lauf", ["flinte"], 8, { dmg: 4, near: 5 }, { range: -1 }, null, "Macht den Trichter weiter."),
    M("l_eng", "Engkrone", "lauf", ["flinte"], 12, { acc: 6, range: 1 }, { near: -6 }, null, "Hält die Schar beisammen."),
    M("l_kuehl", "Kühlmantel", "lauf", ["auto"], 15, { acc: 4, wear: -20 }, { kg: 1.1 }, null, "Wasser, Blech, Dampf."),
    M("l_linse", "Bündellinse", "lauf", ["energie"], 12, { dmg: 8, range: 1 }, { dur: -8 }, null, "Schliff aus der Vorzeit."),
    M("l_gabel", "Gabelspule", "lauf", ["energie"], 20, { dmg: 4 }, { acc: -3 }, "gabel", "Teilt den Strahl. Und das Glück."),
    // Grip
    M("r_gummi", "Gummigriff", "griff", SHOT.concat("nah"), 1, { acc: 3, wear: -8 }, { kg: 0.2 }, null, "Fahrradlenker, sagt man."),
    M("r_holz", "Nussholzgriff", "griff", GUN.concat("nah"), 4, { acc: 3, crit: 2 }, { kg: 0.2 }, null, "Warm, auch im Winter."),
    M("r_schnell", "Schnellzuggriff", "griff", ["pistole", "flinte", "auto", "energie", "improv"], 7, { crit: 4 }, { acc: -2 }, "schnellerste", "Schon draussen."),
    M("r_form", "Formgriff", "griff", SHOT, 10, { acc: 5 }, { kg: 0.3 }, null, "Passt einer Hand. Hoffentlich deiner."),
    M("r_leder", "Lederwicklung", "griff", ["nah", "improv", "pistole"], 3, { acc: 2, ausw: 2 }, { dur: -4 }, null, "Riecht nach Pferd. Es gibt keine Pferde."),
    M("r_vorder", "Vordergriff", "griff", ["gewehr", "flinte", "auto", "exper"], 9, { acc: 3, dmg: 3 }, { kg: 0.4 }, null, "Zwei Hände wissen mehr."),
    M("r_dorn", "Dornengriff", "griff", ["nah"], 11, { dmg: 7 }, { dur: -6 }, "dornen", "Wer dich packt, bereut es."),
    M("r_gewicht", "Gegengewicht", "griff", ["nah", "gewehr"], 13, { dmg: 5, crit: 3 }, { kg: 0.8 }, null, "Schwung ist auch eine Rechnung."),
    // Magazine
    M("m_gross", "Erweitertes Magazin", "magazin", GUN.concat("improv"), 2, { mag: 40 }, { kg: 0.3 }, null, "Ein paar Antworten mehr."),
    M("m_trommel", "Trommelmagazin", "magazin", ["pistole", "flinte", "auto"], 10, { mag: 100 }, { kg: 1.4, acc: -1 }, null, "Dreht sich, bis alle gegangen sind."),
    M("m_schnell", "Schnellmagazin", "magazin", GUN.concat("improv"), 6, { acc: 3 }, { mag: -10, reload: -1 }, null, "Klick, schon drin."),
    M("m_leicht", "Leichtmagazin", "magazin", GUN, 4, { crit: 7 }, { mag: -15, kg: -0.4 }, null, "Weniger dabei, schneller weg."),
    M("m_kern", "Stahlkernlader", "magazin", GUN, 13, { pierce: 16 }, { crit: -2, wear: 15 }, null, "Fragt nicht nach Rüstung."),
    M("m_brand", "Brandsatzlader", "magazin", GUN, 16, { brand: 14 }, { dmg: -5, wear: 10 }, null, "Leuchtet auf dem Weg."),
    M("m_gift", "Giftspitzenlader", "magazin", GUN.concat("improv"), 14, { giftc: 15 }, { dmg: -6 }, null, "Wirkt nach, wie ein guter Rat."),
    M("m_split", "Splitterkopflader", "magazin", GUN.concat("improv"), 11, { blut: 10, critd: 8 }, { pierce: -8 }, null, "Hinein geht es einfach."),
    M("m_huelse", "Hülsenfänger", "magazin", GUN, 8, { sparen: 18 }, { kg: 0.2, acc: -1 }, null, "Nichts wegwerfen. Regel eins im Ödland."),
    // Stock
    M("s_fest", "Festschaft", "schaft", LONG.concat("energie"), 1, { acc: 4 }, { kg: 0.6 }, null, "Eiche. Bleibt Eiche."),
    M("s_klapp", "Klappschaft", "schaft", LONG.concat("energie"), 5, { near: 9 }, { acc: -2, kg: -0.4 }, null, "Macht sich klein, wenn es eng wird."),
    M("s_leicht", "Leichtschaft", "schaft", LONG.concat("energie"), 7, { crit: 3 }, { kg: -0.9, acc: -1 }, null, "Aluminium aus einem Flugzeugflügel."),
    M("s_polster", "Polsterschaft", "schaft", LONG, 9, { acc: 2, dmg: 3 }, { kg: 0.5 }, null, "Alte Autositze haben ein zweites Leben."),
    M("s_bein", "Zweibein", "schaft", ["gewehr", "auto", "energie"], 14, { acc: 1 }, { kg: 0.8 }, "aufgelegt", "Setzt sich lieber hin."),
    M("s_skelett", "Skelettschaft", "schaft", LONG.concat("energie"), 16, { crit: 7 }, { kg: -0.5, dur: -10 }, null, "Nur, was es braucht."),
    M("s_tasche", "Taschenschaft", "schaft", LONG, 12, { mag: 25, sparen: 8 }, { kg: 0.5 }, null, "Mit Fach für Kleinigkeiten und Glücksbringer."),
    // Housing
    M("h_stahl", "Stahlgehäuse", "gehaeuse", SHOT, 2, { dur: 20, wear: -10 }, { kg: 0.8 }, null, "Überlebt dich."),
    M("h_leicht", "Leichtgehäuse", "gehaeuse", SHOT, 5, { crit: 3 }, { kg: -0.8, dur: -8 }, null, "Gelocht, wo es ging. Und wo nicht."),
    M("h_dicht", "Staubdichtung", "gehaeuse", SHOT, 4, { wear: -25 }, { kg: 0.3 }, null, "Sand bleibt draussen."),
    M("h_glatt", "Polierter Verschluss", "gehaeuse", GUN, 10, { acc: 3, crit: 1 }, { wear: 8 }, null, "Läuft wie ein Versprechen."),
    M("h_feder", "Harte Feder", "gehaeuse", GUN.concat("improv"), 17, { dmg: -18 }, { ap: -1, dur: -15, wear: 20 }, null, "Schneller, solange sie hält. Mit der Güte schrumpft der Schadensverlust."),
    M("h_gravur", "Gravurplatte", "gehaeuse", SHOT.concat("nah"), 12, { fund: 8, acc: 1 }, { kg: 0.3 }, null, "«Für Ilse». Bringt Glück, niemand weiss warum."),
    M("h_beschlag", "Stahlbeschlag", "gehaeuse", ["nah"], 3, { dmg: 8, dur: 10 }, { kg: 0.6 }, null, "Mehr dran, mehr drin."),
    M("h_schliff", "Hohlschliff", "gehaeuse", ["nah"], 8, { crit: 7, blut: 8 }, { dur: -8 }, null, "So scharf, dass man es erst später merkt."),
    M("h_zahn", "Zahnkranz", "gehaeuse", ["nah"], 15, { dmg: 5, pierce: 14 }, { kg: 0.5, acc: -2 }, null, "Aus dem Getriebe eines Traktors."),
    M("h_isolier", "Isolierkammer", "gehaeuse", ["energie", "exper"], 16, { dmg: 2, wear: -20 }, { kg: 0.6 }, null, "Hält drinnen, was drinnen bleiben soll."),
    // Power supply
    M("e_zelle", "Doppelzelle", "energie", ["energie", "exper"], 8, { mag: 40 }, { kg: 0.7 }, null, "Zwei ist besser als dunkel."),
    M("e_spar", "Sparregler", "energie", ["energie", "exper"], 10, { sparen: 20 }, { dmg: -2 }, null, "Dreht herunter, was niemand merkt."),
    M("e_schnell", "Schnelllader", "energie", ["energie", "exper"], 14, { acc: 1 }, { reload: -1, dur: -6 }, null, "Zieht an der Zelle wie an einem Strohhalm."),
    M("e_spule", "Überladespule", "energie", ["energie", "exper"], 17, { dmg: 10 }, { wear: 25, mag: -10 }, null, "Die Skala endet vor der Nadel."),
    M("e_kalt", "Kältekreis", "energie", ["energie"], 19, { frostc: 20 }, { kg: 0.5 }, null, "Beschlägt schon beim Ansehen."),
    M("e_solar", "Solarfolie", "energie", ["energie", "exper"], 22, { sparen: 8 }, { dur: -8 }, "sonnig", "Trinkt Licht, auch das graue."),
    M("e_kern", "Instabiler Kern", "energie", ["energie", "exper"], 26, { dmg: 15, crit: 4 }, { wear: 40, acc: -6 }, "rueckschlag", "Summt. Das sollte er nicht."),
    // Special module
    M("x_riemen", "Trageriemen", "spezial", SHOT.concat("nah"), 1, { acc: 1 }, { kg: -0.8, crit: -1 }, null, "Gurt aus einem Schulbus."),
    M("x_lampe", "Blendlampe", "spezial", SHOT, 6, { near: 4 }, { kg: 0.3 }, "blenden", "Guten Morgen."),
    M("x_bajonett", "Bajonett", "spezial", LONG.concat("improv"), 9, { crit: 1 }, { kg: 0.5 }, "bajonett", "Für das letzte Feld Abstand."),
    M("x_talisman", "Hasenpfote", "spezial", SHOT.concat("nah"), 5, { crit: 5, fund: 3 }, { dur: -4 }, null, "Der Hase hatte vier davon."),
    M("x_speicher", "Zielspeicher", "spezial", ["gewehr", "auto", "energie", "exper"], 16, { critd: 24 }, { kg: 0.3 }, null, "Vergisst kein Gesicht."),
    M("x_stoer", "Störsender", "spezial", SHOT.concat("nah"), 19, { acc: 2 }, { kg: 0.5 }, "stoeren", "Maschinen bekommen Kopfweh davon."),
    M("x_unter", "Unterlaufwerfer", "spezial", ["gewehr", "auto"], 21, {}, { kg: 1.5, acc: -4 }, "werfer", "Einmal je Kampf. Meistens genug."),
    M("x_echo", "Echokammer", "spezial", ["energie", "exper"], 27, { dmg: 2 }, { wear: 20, acc: -3 }, "echo", "Antwortet, bevor man fragt.")
]

// Special abilities of modules. Numbers in ../balance/gegenstand.mjs under MOD_FX.
export const MOD_FX = {
    markiert: { name: "Markieren", text: "Treffer können das Ziel markieren. Markierte Ziele trifft man leichter und kritischer." },
    nachfuehren: { name: "Nachführen", text: "Jeder weitere Angriff auf dasselbe Ziel in derselben Runde trifft besser." },
    schnellerste: { name: "Schneller Zug", text: "Der erste Angriff in einem Kampf kostet einen Aktionspunkt weniger." },
    leise: { name: "Gedämpft", text: "Aus dem Verborgenen verrät dich der erste Schuss nicht." },
    gabel: { name: "Gegabelt", text: "Kann einen zweiten Gegner neben dem Ziel mit halbem Schaden treffen." },
    dornen: { name: "Dornen", text: "Wer dich im Nahkampf trifft, nimmt selbst etwas Schaden." },
    aufgelegt: { name: "Aufgelegt", text: "Deutlich mehr Präzision, wenn du dich in dieser Runde nicht bewegt hast." },
    sonnig: { name: "Tageslicht", text: "Am Anfang jeder Runde lädt sich eine Zelle von selbst nach." },
    rueckschlag: { name: "Rückschlag", text: "Bei einem Fehlschuss bekommst du selbst etwas ab." },
    blenden: { name: "Blenden", text: "Treffer in der Nähe können das Ziel blenden. Geblendete Gegner treffen schlechter." },
    bajonett: { name: "Aufgepflanzt", text: "Auf dem Nachbarfeld fügt diese Waffe zusätzlich Schaden zu." },
    stoeren: { name: "Stören", text: "Treffer auf Maschinen kosten sie Aktionspunkte." },
    werfer: { name: "Unterlaufwerfer", text: "Einmal je Kampf eine Sprengladung mit Umkreis." },
    echo: { name: "Echo", text: "Treffer können ein zweites Mal mit halbem Schaden nachhallen." }
}

const BY_ID = {}
for (const one of MODS) BY_ID[one.id] = one
const own = (table, id) => Object.prototype.hasOwnProperty.call(table, id) ? table[id] : null
export const mod = id => own(BY_ID, id)
