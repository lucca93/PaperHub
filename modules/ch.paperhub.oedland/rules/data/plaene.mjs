// Blueprints. A plan reveals a small group of weapons, clothing or modules that may be crafted afterwards.
// Known plans are listed in base.known. They are found in loot, at traders, in events and through research.
//   kind: "w" weapons, "g" clothing and accessories, "m" modules · opens: ids from the matching table
// Whatever is in no plan and is listed in BASICS can be made by any workshop from the start.
import { WEAPONS, weapon } from "./waffen.mjs"
import { GEAR, gear } from "./ausruestung.mjs"
import { MODS, mod } from "./module.mjs"
import { weighted } from "../kern.mjs"

export const BASICS = {
    w: ["p_kurz", "g_foerster", "n_messer", "n_brech", "i_nagel", "f_scheune", "i_rohr", "p_wespe"],
    g: ["k_muetze", "t_jacke", "b_cord", "h_fingerlos", "s_turn", "r_beutel", "z_kompass", "r_kurier"],
    m: ["o_kimme", "o_rot", "l_kurz", "l_lang", "r_gummi", "r_leder", "m_gross", "s_fest", "h_stahl", "h_beschlag", "x_riemen", "r_holz", "m_leicht", "h_dicht"]
}

const L = (id, kind, name, opens, text) => ({ id, kind, name, opens, text })
export const PLANS = [
    // Weapons
    L("pl_takt", "w", "Loses Blatt mit Takten", ["a_stotter", "a_naeh"], "Eine Nähanleitung. Erst auf der Rückseite wird klar, wofür."),
    L("pl_hebel", "w", "Hebel und Bügel", ["g_steppe", "f_pump"], "Zwei Bewegungen, zwei Zeichnungen, ein Kaffeefleck."),
    L("pl_bastel", "w", "Bastelbogen", ["i_bolzen", "i_flasche"], "«Für Kinder ab zwölf», steht darüber. Jemand hat es durchgestrichen."),
    L("pl_trommel", "w", "Sechs Kammern", ["p_doppel", "p_grenzer"], "Gezeichnet mit dem Zirkel, korrigiert mit dem Daumen."),
    L("pl_klinge", "w", "Schleiferheft", ["n_machete", "n_speer"], "Winkel, Härte, Öl. Und auf Seite neun ein Rezept für Linsen."),
    L("pl_glimm", "w", "Schaltplan einer Handlampe", ["e_glimmer", "e_bogen"], "Der rote Pfeil zeigt auf das Bauteil, das niemand weglassen sollte."),
    L("pl_dienst", "w", "Dienstvorschrift 11", ["g_wacht", "a_kolonne"], "Vierzig Seiten über das Zerlegen. Eine Zeile über das Zusammensetzen."),
    L("pl_grob", "w", "Grobes Werkzeug", ["i_saege", "n_vorschlag"], "Keine Masse, nur Pfeile und das Wort «mehr»."),
    L("pl_breit", "w", "Drei Felder breit", ["f_besen", "f_stoss"], "Auf Packpapier. Der Rand ist angesengt, das spricht für den Plan."),
    L("pl_fern", "w", "Der lange Blick", ["g_langohr", "g_nadel"], "Feine Linien, winzige Zahlen. Wer das gezeichnet hat, hatte Zeit."),
    L("pl_hand", "w", "Kleine Wut", ["p_hammer", "a_horn"], "Zwei Entwürfe für dieselbe Hand. Keiner davon fragt nach dem Handgelenk."),
    L("pl_strom", "w", "Viehwaage und Eisfach", ["n_strom", "e_kalt"], "Zwei Geräte aus demselben Schlachthof, zusammengefaltet in einem Umschlag."),
    L("pl_brenn", "w", "Linsenbuch", ["e_brenn"], "Die Seiten sind leer, bis man sie in die Sonne hält. Dann rasch lesen."),
    L("pl_versuch", "w", "Versuchsreihe R bis T", ["x_faden", "x_reson"], "Protokolle des Instituts. Die Unterschriften werden mit jeder Seite zittriger."),
    L("pl_mahl", "w", "Mühlenbau", ["a_mahl"], "Getriebe, Trichter, Lauf. Mehl kommt darin keines vor."),
    L("pl_schwere", "w", "Fall und Splitter", ["x_faust", "x_chor"], "Auf der letzten Seite fällt die Tinte nach oben."),
    L("pl_sonne", "w", "Pylon, Massstab 1 zu 400", ["e_sonne"], "Ein Modell für die Eingangshalle. Es hätte nie Strom bekommen sollen."),
    L("pl_zeit", "w", "Blatt ohne Datum", ["x_zeit"], "Du findest es, nachdem du es schon gelesen hast."),
    // Clothing and accessories
    L("pl_leder", "g", "Gerberfibel", ["t_leder", "k_schweiss"], "Riecht noch. Wahrscheinlich für immer."),
    L("pl_laeufer", "g", "Schnitt der Läufer", ["k_kapuze", "t_mantel", "b_laeufer", "h_laeufer", "s_laeufer"], "Fünf Schnittmuster auf einem Seidentuch. Man kann es verschlucken, falls nötig."),
    L("pl_tand", "g", "Kiste mit Kleinkram", ["z_flach", "z_kette", "z_geiger", "z_guertel"], "Kein Plan, eher eine Sammlung schlechter Angewohnheiten mit Massangaben."),
    L("pl_ruecken", "g", "Lastenlehre", ["r_wander", "r_wacht"], "Wo der Riemen drückt, wusste schon damals jemand."),
    L("pl_gelb", "g", "Kleiderkammer Gelbe Kolonne", ["k_maske", "t_anzug", "b_strahlen", "h_strahlen", "s_strahlen"], "Fünf Teile, sieben Nähte, eine Warnung: niemals flicken, immer kleben."),
    L("pl_werkstatt", "g", "Freie Werkstatt, Inventar", ["k_brille", "t_overall", "b_taschen", "h_mech", "s_mech"], "Jede Tasche ist einzeln begründet."),
    L("pl_glueck", "g", "Dinge, die helfen sollen", ["z_uhr", "z_wuerfel", "z_spritze"], "Eine Seite Feinmechanik, eine Seite Aberglaube. Die Handschrift ist dieselbe."),
    L("pl_wacht", "g", "Rüstkammer der Wacht", ["k_stahl", "t_platten", "b_wacht", "h_wacht", "s_wacht"], "Gestempelt, gezählt, gestohlen."),
    L("pl_schild", "g", "Strassenschilder, zweite Verwendung", ["z_schild", "r_kiepe"], "«Vorfahrt» hält am längsten, schreibt die Verfasserin."),
    L("pl_keiler", "g", "Waldhandwerk", ["k_schaedel", "t_keiler", "b_keiler", "h_keiler", "s_keiler"], "In Rinde geritzt. Den Anfang hat etwas angeknabbert."),
    L("pl_gestell", "g", "Federndes Gestell", ["r_gestell", "z_linse"], "Berechnet für zweihundert Kilo oder einen schlechten Tag."),
    L("pl_gewebe", "g", "Webstuhl, Programm 4", ["t_mesh", "z_kern"], "Lochkarten. Beim Durchblättern klingen sie ein wenig."),
    // Modules
    L("pl_glas", "m", "Glas und Fassung", ["o_breit", "o_vier", "o_jagd"], "Aus der Schublade eines Optikers, der alles kommen sah."),
    L("pl_schaft", "m", "Schreinerheft", ["s_klapp", "s_leicht", "s_polster"], "Holzarten nach Klang sortiert."),
    L("pl_tasche", "m", "Was in die Jackentasche passt", ["x_lampe", "x_bajonett", "x_talisman"], "Drei Zeichnungen auf der Rückseite einer Einkaufsliste. Milch fehlt noch."),
    L("pl_blech", "m", "Blech, gelocht", ["h_leicht", "h_glatt", "h_gravur"], "Weniger Gewicht, mehr Politur, ein Name, den niemand kennt."),
    L("pl_lader", "m", "Federn und Lippen", ["m_schnell", "m_huelse", "m_trommel"], "Alles über Magazine, was man nie wissen wollte. Und das Wichtige."),
    L("pl_lauf", "m", "Rohr und Mantel", ["l_schwer", "l_brems", "l_streu"], "Drei Arten, einem Schuss Manieren beizubringen."),
    L("pl_griff", "m", "Handabdrücke", ["r_schnell", "r_form", "r_vorder"], "Zwölf Hände, nachgezogen mit Bleistift. Eine hat nur vier Finger."),
    L("pl_zelle", "m", "Zellenkunde", ["e_zelle", "e_spar", "h_isolier"], "Mit Warnhinweisen in vier Sprachen, davon zwei erfunden."),
    L("pl_schneide", "m", "Schneide und Schwung", ["r_dorn", "r_gewicht", "h_schliff", "h_zahn"], "Für Leute, die gern in der Nähe sind."),
    L("pl_still", "m", "Leise Post", ["l_daempf", "l_fein", "l_eng"], "Beim Umblättern raschelt nichts. Kein Zufall."),
    L("pl_spitz", "m", "Vier Spitzen", ["m_split", "m_kern", "m_gift", "m_brand"], "Der Umschlag klebt. Bitte Handschuhe tragen."),
    L("pl_ruhe", "m", "Die ruhige Schulter", ["s_bein", "s_skelett", "s_tasche"], "Drei Schäfte und ein Gedicht übers Liegen."),
    L("pl_linse", "m", "Schliff aus der Vorzeit", ["l_linse", "l_gabel", "e_kalt"], "Folien, übereinandergelegt. Einzeln zeigen sie gar nichts."),
    L("pl_sinn", "m", "Sehen ohne Augen", ["o_nacht", "o_puls", "x_speicher"], "Jemand hat auf dem Rand mitgezählt, wie oft es geklappt hat. Zweimal."),
    L("pl_heiss", "m", "Heisse Rohre", ["l_kuehl", "h_feder", "e_schnell"], "Kühlen, spannen, laden. In dieser Reihenfolge, steht dreimal da."),
    L("pl_werfer", "m", "Anbauteile, nicht für Zivilpersonen", ["x_unter", "x_stoer"], "Der Stempel ist grösser als die Zeichnung."),
    L("pl_rechner", "m", "Handbuch Zielrechner", ["o_rechen", "o_fern"], "Seite 1: Einschalten. Seite 2 bis 90: Falls das nicht geholfen hat."),
    L("pl_kern", "m", "Ungesicherte Zeichnung", ["e_spule", "e_solar", "e_kern"], "Auf dem Papier ist ein Brandring. Genau in der Mitte."),
    L("pl_echo", "m", "Notenblatt der Pylone", ["x_echo"], "Keine Noten, nur Abstände. Wer sie abschreitet, hört etwas.")
]

const TABLE = { w: weapon, g: gear, m: mod }, LISTS = { w: WEAPONS, g: GEAR, m: MODS }
const BY_ID = {}, OPENED_BY = {}, FREE = {}
for (const one of PLANS) {
    // Level of the plan: the earliest piece in it
    one.from = one.opens.reduce((low, id) => Math.min(low, TABLE[one.kind](id).from), 99)
    BY_ID[one.id] = one
    for (const id of one.opens) OPENED_BY[one.kind + ":" + id] = one.id
}
for (const kind of ["w", "g", "m"]) for (const id of BASICS[kind]) FREE[kind + ":" + id] = true

export const plan = id => Object.prototype.hasOwnProperty.call(BY_ID, id) ? BY_ID[id] : null
export const planOf = (kind, base) => OPENED_BY[kind + ":" + base] || null          // Plan that reveals this piece
export const isBasic = (kind, base) => FREE[kind + ":" + base] === true
export const opensNames = one => one.opens.map(id => TABLE[one.kind](id).name)
// "" = may be crafted, otherwise the reason
export function planReason(known, kind, base) {
    if (isBasic(kind, base)) return ""
    const id = planOf(kind, base)
    if (!id) return "Dafür gibt es keinen Bauplan. Man findet es, oder man findet es nicht."
    return known.indexOf(id) >= 0 ? "" : "Dazu fehlt der Bauplan «" + BY_ID[id].name + "»."
}
// Craftable pieces of one kind in the order of the data table
export const makeable = kind => LISTS[kind].filter(one => isBasic(kind, one.id) || planOf(kind, one.id))
// Drops a still unknown plan that fits the level. Nothing left: null. d supplies the randomness, known is base.known, kind restricts to one kind.
export function rollPlan(d, options) {
    const lv = options.lv, known = options.known || []
    const open = PLANS.filter(one => known.indexOf(one.id) < 0 && one.from <= lv + 1 && (!options.kind || one.kind === options.kind))
    // Closer to your own level is more likely, leftovers still turn up
    const one = weighted(d, open, entry => 1 + Math.max(0, 8 - (lv - entry.from)))
    return one ? one.id : null
}
