// Seven talent trees with ten talents each, plus the named rules (RULES) and the directions of mastery.
// Effect: stats (keys from ../werte.mjs, per rank), rule (named rule, numbers per rank), grants (ability from kampf.mjs from rank 1).
// All numbers: ../balance/held.mjs. held.mjs generates the effect texts from them.
import { TALENT_RULES, TALENT_STATS } from "../balance/held.mjs"

export const TREES = [
    { id: "fernkampf", name: "Fernkampf", text: "Abstand ist die höflichste Form von Gewalt." },
    { id: "nahkampf", name: "Nahkampf", text: "Alles unter zwei Schritten gehört dir." },
    { id: "ueberleben", name: "Überleben", text: "Andere zählen Siege. Du zählst Winter." },
    { id: "technik", name: "Technik", text: "Kaputt ist nur ein Zwischenstand." },
    { id: "medizin", name: "Medizin", text: "Wer flicken kann, darf sich mehr erlauben." },
    { id: "handel", name: "Handel", text: "Alles hat einen Preis. Du kennst auch den zweiten." },
    { id: "heimlichkeit", name: "Heimlichkeit", text: "Am besten ist ein Kampf, von dem nur du weisst." }
]

// row 0–4 (row), col 0–2 (column), ranks: highest rank, needs: predecessors with at least one rank, key: capstone
const T = (tree, id, name, row, col, ranks, needs, extra, text) => ({
    id, tree, name, row, col, ranks, needs, stats: TALENT_STATS[id] || {}, rule: extra.rule || null, grants: extra.grants || null, key: row === 4, text
})

export const TALENTS = [
    // ---- Ranged combat
    T("fernkampf", "fe_hand", "Ruhige Hand", 0, 0, 3, [], {}, "Ausatmen, warten, abdrücken. In dieser Reihenfolge."),
    T("fernkampf", "fe_griff", "Blinder Griff", 0, 2, 3, [], {}, "Die Finger finden das Magazin auch, wenn die Augen gerade zu tun haben."),
    T("fernkampf", "fe_gezielt", "Gezielter Schuss", 1, 0, 1, ["fe_hand"], { grants: "gezielt" }, "Nicht irgendwohin. Genau dorthin."),
    T("fernkampf", "fe_mass", "Augenmass", 1, 1, 3, [], {}, "Du misst Entfernungen in Baumlängen und liegst selten daneben."),
    T("fernkampf", "fe_gasse", "Enge Gassen", 1, 2, 2, ["fe_griff"], {}, "Wo niemand ausweichen kann, ist Zielen eine Formsache."),
    T("fernkampf", "fe_kopf", "Kopf unten", 2, 0, 1, [], { rule: "kopfunten" }, "Man wird alt, indem man sich klein macht."),
    T("fernkampf", "fe_dauer", "Dauerfeuer", 2, 2, 3, ["fe_griff"], { grants: "dauerfeuer" }, "Irgendwann trifft auch der Lärm."),
    T("fernkampf", "fe_bereit", "Feuerbereitschaft", 3, 0, 2, ["fe_gezielt"], { grants: "bereit" }, "Wer sich zuerst rührt, hat die Frage schon beantwortet."),
    T("fernkampf", "fe_korrektur", "Korrektur", 3, 2, 3, [], { rule: "nachsetzen" }, "Daneben ist auch eine Angabe."),
    T("fernkampf", "fe_standbein", "Standbein", 4, 1, 1, ["fe_bereit"], { rule: "standbein" }, "Es gibt einen Punkt, an dem du aufhörst zu gehen und die anderen anfangen zu fallen."),
    // ---- Melee
    T("nahkampf", "na_eisen", "Eisenarm", 0, 0, 3, [], {}, "Zehn Jahre Kisten geschleppt. Irgendwann gaben die Kisten nach."),
    T("nahkampf", "na_wege", "Kurze Wege", 0, 2, 3, [], {}, "Nie dort stehen, wo die Faust gleich ankommt."),
    T("nahkampf", "na_wucht", "Wuchtschlag", 1, 0, 2, ["na_eisen"], { grants: "wuchtschlag" }, "Das Ausholen ist die Warnung. Eine zweite gibt es nicht."),
    T("nahkampf", "na_haut", "Narbenhaut", 1, 1, 3, [], {}, "Wo es schon einmal wehgetan hat, tut es seltener weh."),
    T("nahkampf", "na_ansturm", "Ansturm", 1, 2, 1, ["na_wege"], { grants: "ansturm" }, "Zwischen dir und dem Problem liegen ein paar Meter. Noch."),
    T("nahkampf", "na_wunden", "Offene Wunden", 2, 0, 3, ["na_wucht"], {}, "Sauber geführt, hört die Klinge nicht auf, wenn du es tust."),
    T("nahkampf", "na_rundum", "Rundumschlag", 2, 2, 2, [], { grants: "rundum" }, "Platz schaffen ist auch ein Handwerk."),
    T("nahkampf", "na_antwort", "Antwort", 3, 0, 2, [], { rule: "konter" }, "Jede Frage verdient eine."),
    T("nahkampf", "na_weiter", "Weiter, weiter", 3, 2, 2, ["na_ansturm"], { rule: "nachlauf" }, "Stehen bleiben kannst du, wenn niemand mehr steht."),
    T("nahkampf", "na_schritt", "Kein Schritt zurück", 4, 1, 1, ["na_antwort"], { rule: "handgemenge" }, "Je dichter das Gedränge, desto ruhiger wirst du."),
    // ---- Survival
    T("ueberleben", "ue_fleisch", "Zähes Fleisch", 0, 0, 3, [], {}, "Du bist schwerer umzubringen, als du aussiehst."),
    T("ueberleben", "ue_packesel", "Packesel", 0, 2, 3, [], {}, "Alles kann man noch brauchen. Genau das ist das Problem."),
    T("ueberleben", "ue_zaehne", "Zähne zusammenbeissen", 1, 0, 1, ["ue_fleisch"], { grants: "zaehne" }, "Schreien kostet Luft."),
    T("ueberleben", "ue_kost", "Magere Kost", 1, 1, 2, [], { rule: "genuegsam" }, "Drei Löffel sind eine Mahlzeit, wenn man sie langsam isst."),
    T("ueberleben", "ue_faehrte", "Fährte lesen", 1, 2, 2, [], { grants: "faehrte" }, "Der Boden erzählt alles. Er hat nur eine leise Stimme."),
    T("ueberleben", "ue_blei", "Bleierne Geduld", 2, 0, 3, [], {}, "Du gehst langsam durch Gegenden, durch die andere rennen, und kommst öfter an."),
    T("ueberleben", "ue_fallen", "Fallenbau", 2, 2, 2, ["ue_faehrte"], { grants: "mine" }, "Die halbe Jagd ist Warten. Die andere Hälfte erledigt der Draht."),
    T("ueberleben", "ue_schritt", "Trittsicher", 3, 0, 2, [], { rule: "fusssicher" }, "Der Fuss weiss es vor dir."),
    T("ueberleben", "ue_schlaf", "Leichter Schlaf", 3, 2, 2, ["ue_faehrte"], { rule: "wachsam" }, "Ein Auge bleibt offen. Du wechselst ab."),
    T("ueberleben", "ue_winter", "Noch ein Winter", 4, 1, 1, ["ue_zaehne"], { rule: "zweiteluft" }, "Es war oft fast vorbei. «Fast» ist ein gutes Wort."),
    // ---- Technology
    T("technik", "te_schrauben", "Schraubergehör", 0, 0, 3, [], {}, "Du hörst, welche Mutter fehlt."),
    T("technik", "te_draht", "Blanker Draht", 0, 2, 3, [], {}, "Strom sucht den kürzesten Weg. Du zeigst ihn ihm."),
    T("technik", "te_geschuetz", "Geschützbau", 1, 0, 2, ["te_schrauben"], { grants: "geschuetz" }, "Drei Beine, ein Lauf, keine Widerworte."),
    T("technik", "te_nichts", "Aus dem Nichts", 1, 1, 2, [], {}, "Eine Gabel, ein Fahrradschlauch, eine Idee."),
    T("technik", "te_stoer", "Störimpuls", 1, 2, 1, ["te_draht"], { grants: "stoerimpuls" }, "Für einen Augenblick glauben die Maschinen, es sei Sonntag."),
    T("technik", "te_ausbau", "Ausschlachten", 2, 0, 2, [], { rule: "ausschlachten" }, "Das Herz sitzt links hinter dem Kühler."),
    T("technik", "te_strich", "Roter Strich", 2, 2, 2, ["te_draht"], { grants: "ueberladen" }, "Die Markierung auf der Anzeige ist eine Empfehlung."),
    T("technik", "te_nacht", "Nachtschicht", 3, 0, 2, [], { rule: "nachtschicht" }, "Die besten Einfälle kommen, wenn der Kaffeeersatz geht."),
    T("technik", "te_rest", "Restspannung", 3, 2, 3, ["te_strich"], {}, "In jeder leeren Zelle steckt noch ein Schuss. Man muss ihn überreden."),
    T("technik", "te_zwilling", "Zwillingsbau", 4, 1, 1, ["te_geschuetz"], { rule: "zwilling" }, "Eines allein wirkte einsam."),
    // ---- Medicine
    T("medizin", "me_haende", "Saubere Hände", 0, 0, 3, [], {}, "Seife ist die am meisten unterschätzte Waffe im Ödland."),
    T("medizin", "me_anatomie", "Anatomie", 0, 2, 3, [], {}, "Wer weiss, wo es heilt, weiss auch, wo es schmerzt."),
    T("medizin", "me_notverband", "Notverband", 1, 0, 1, ["me_haende"], { grants: "notverband" }, "Ein Hemdsärmel, zwei Zähne, ein Knoten."),
    T("medizin", "me_nachsorge", "Nachsorge", 1, 1, 3, [], { rule: "nachsorge" }, "Nach dem Lärm beginnt die eigentliche Arbeit."),
    T("medizin", "me_gift", "Giftküche", 1, 2, 2, ["me_anatomie"], {}, "Dieselben Zutaten wie im Hustensaft. Andere Mengen."),
    T("medizin", "me_griffe", "Eingespielte Griffe", 2, 0, 1, ["me_haende"], { rule: "schnellverband" }, "Dein Gürtel ist gepackt wie ein Satz, den man auswendig kann."),
    T("medizin", "me_stimulans", "Stimulans", 2, 2, 3, [], { grants: "stimulans" }, "Das Herz rast, die Hand ruht. Umgekehrt wäre es schlecht."),
    T("medizin", "me_abwehr", "Abgehärtet", 3, 0, 2, [], { rule: "abwehr" }, "Dein Körper kennt das alles schon und ist nicht beeindruckt."),
    T("medizin", "me_bett", "Krankenwache", 3, 2, 2, [], { rule: "bettruhe" }, "Schlaf ist Arznei. Du achtest darauf, dass sie eingenommen wird."),
    T("medizin", "me_dosis", "Die Dosis", 4, 1, 1, ["me_griffe"], { rule: "dosis" }, "Auf dem Etikett stand eine Warnung. Du hast sie als Rezept gelesen."),
    // ---- Trading
    T("handel", "ha_feilschen", "Feilschen", 0, 0, 3, [], {}, "Zuerst den Kopf schütteln. Dann nach dem Preis fragen."),
    T("handel", "ha_nase", "Gute Nase", 0, 2, 3, [], {}, "Brauchbares riecht nach altem Öl. Wertvolles riecht nach gar nichts."),
    T("handel", "ha_gefallen", "Kleine Gefälligkeit", 1, 0, 1, ["ha_feilschen"], { grants: "bestechen" }, "Die meisten Leute haben Grundsätze. Und einen Wechselkurs."),
    T("handel", "ha_taschen", "Gründliche Taschen", 1, 1, 2, [], { rule: "taschen" }, "Die Toten brauchen kein Wechselgeld."),
    T("handel", "ha_auftritt", "Sicheres Auftreten", 1, 2, 3, [], { rule: "auftritt" }, "Schultern gerade. Sie sollen glauben, hinter dir kämen noch zehn."),
    T("handel", "ha_adressen", "Gute Adressen", 2, 0, 2, [], { rule: "kasse" }, "Du kennst die, die wirklich zahlen, und den Tag, an dem sie können."),
    T("handel", "ha_mut", "Gemieteter Mut", 2, 2, 2, ["ha_auftritt"], { grants: "anheuern" }, "Von Leuten, die man bezahlt, lernt man am meisten."),
    T("handel", "ha_handschlag", "Handschlag", 3, 0, 2, [], { rule: "bauherr" }, "Der Ziegelbund rechnet in Steinen. Du rechnest in Gefallen."),
    T("handel", "ha_theke", "Unter der Theke", 3, 2, 2, ["ha_adressen"], { rule: "vorrang" }, "Das Beste steht nie im Fenster."),
    T("handel", "ha_gefolge", "Gefolgschaft", 4, 1, 1, ["ha_mut"], { rule: "gefolge" }, "Sie kamen wegen der Marken. Geblieben sind sie aus einem Grund, den niemand ausspricht."),
    // ---- Stealth
    T("heimlichkeit", "he_sohlen", "Leise Sohlen", 0, 0, 3, [], {}, "Der Kies knirscht bei allen. Bei dir hält er den Mund."),
    T("heimlichkeit", "he_schatten", "Halber Schatten", 0, 2, 3, [], {}, "Auf dich zielt man leicht. Es kommt nur nichts dabei heraus."),
    T("heimlichkeit", "he_weg", "Verschwinden", 1, 0, 1, ["he_sohlen"], { grants: "verschwinden" }, "Eben warst du noch da. Das könnten jetzt alle beschwören."),
    T("heimlichkeit", "he_hinterhalt", "Hinterhalt", 1, 1, 3, [], { rule: "hinterhalt" }, "Überraschung ersetzt das halbe Magazin."),
    T("heimlichkeit", "he_finger", "Flinke Finger", 1, 2, 2, ["he_schatten"], { rule: "dietrich" }, "Jedes Schloss will aufgehen. Es ist nur schüchtern."),
    T("heimlichkeit", "he_rauch", "Rauchwand", 2, 0, 2, ["he_weg"], { grants: "rauchwand" }, "Wer nichts sieht, schiesst auf Geräusche. Du machst keine."),
    T("heimlichkeit", "he_stelle", "Schwachstellen", 2, 2, 3, [], {}, "Jede Rüstung hat eine Stelle, an der jemand atmen muss."),
    T("heimlichkeit", "he_kehle", "Kehlschnitt", 3, 0, 2, ["he_hinterhalt"], { grants: "kehlschnitt" }, "Kurz, sauber, leise. Danach wird aufgeräumt."),
    T("heimlichkeit", "he_lang", "Langer Schatten", 3, 2, 2, [], { rule: "langerschatten" }, "Sie suchen noch, wenn du schon beim Essen sitzt."),
    T("heimlichkeit", "he_niemand", "Niemand war hier", 4, 1, 1, ["he_kehle"], { rule: "niemand" }, "Es bleibt eine offene Tür, ein umgekippter Stuhl und die Frage, wer.")
]

// Named rules: effects that cannot be expressed as a sum. heroStats(state).rules returns { [id]: numbers of the rank }.
//   where: domain that evaluates the rule · at: exact place · text: for display, {zahl} from TALENT_RULES, {zahl%} share as a percentage. One text per rank where grammar requires it
const R = (where, at, text) => ({ where, at, text })
export const RULES = {
    kopfunten: R("kampf", "Aktion «deckung»: kostet ap statt 1", "In Deckung zu gehen kostet dich keinen Aktionspunkt."),
    nachsetzen: R("kampf", "Trefferchance der Spielfigur: +acc auf den nächsten Angriff nach einem eigenen Fehlschuss, danach verbraucht", "Nach einem Fehlschuss trifft dein nächster Angriff um {acc} % besser."),
    standbein: R("kampf", "Angriffe mit Schusswaffen (alles ausser nah), solange battle.moved falsch ist: Schaden +dmg %, Deckungsabzug × cover", "Solange du dich in deiner Runde nicht bewegt hast, richten Schusswaffen {dmg} % mehr Schaden an, und Deckung schützt deine Ziele nur halb."),
    konter: R("kampf", "Gegnerzug: nach jedem Nahkampfangriff auf die Spielfigur mit chance % ein Schlag der Nahkampfwaffe mit part des Schadens, höchstens einmal je Gegner und Runde", "Greift dich jemand im Nahkampf an, schlägst du mit {chance} % Chance zurück, mit halber Kraft."),
    nachlauf: R("kampf", "Sieg über einen Gegner mit einem Nahkampfangriff: +steps freie Schritte in dieser Runde", ["Besiegst du einen Gegner im Nahkampf, ist dein nächster Schritt in dieser Runde frei.", "Besiegst du einen Gegner im Nahkampf, sind deine nächsten zwei Schritte in dieser Runde frei."]),
    handgemenge: R("kampf", "je Nahkampftreffer in der eigenen Runde −guard % erlittener Schaden bis zum Beginn der nächsten eigenen Runde, höchstens −max %", "Jeder Nahkampftreffer in deiner Runde senkt den Schaden, den du bis zu deiner nächsten Runde erleidest, um {guard} %, höchstens um {max} %."),
    fusssicher: R("kampf", "Bewegung: Schlamm und Busch kosten 1 statt 2. Schaden durch Felder mit Feuer, Gift, Strahlung × (1 − zone)", "Schlamm und Busch bremsen dich nicht. Felder mit Feuer, Gift oder Strahlung schaden dir {zone%} % weniger."),
    wachsam: R("kampf", "startBattle: ambush wirkt nicht. In Runde 1 +ausw % Ausweichen", "Niemand überrascht dich. In der ersten Runde jedes Kampfs weichst du um {ausw} % besser aus."),
    zweiteluft: R("kampf", "Beginn der eigenen Runde: unter below der Lebenspunkte +heal der Lebenspunkte", "Beginnt deine Runde mit weniger als der Hälfte der Lebenspunkte, kommen {heal%} % ihres Höchstwerts zurück."),
    zwilling: R("kampf", "Fähigkeit geschuetz: count Einsätze je Kampf, so viele Geschütze stehen gleichzeitig", "Du stellst je Kampf zwei Geschütze auf statt eines. Beide stehen gleichzeitig."),
    nachsorge: R("kampf", "finishBattle nach einem Sieg: +heal der Lebenspunkte", "Nach jedem gewonnenen Kampf heilst du {heal%} % deiner Lebenspunkte."),
    schnellverband: R("kampf", "Mittel aus dem Gürtel: ap weniger, mindestens 1", "Mittel aus dem Gürtel kosten im Kampf einen Aktionspunkt weniger, mindestens einen."),
    abwehr: R("kampf", "Zustände blut, brand, gift, frost auf der Spielfigur: turns Runden kürzer, mindestens 1", ["Brand, Blutung, Gift und Frost dauern bei dir eine Runde weniger, mindestens eine.", "Brand, Blutung, Gift und Frost dauern bei dir zwei Runden weniger, mindestens eine."]),
    dosis: R("kampf", "nach jedem Mittel aus dem Gürtel: Schaden +dmg % bis zum Ende der nächsten eigenen Runde, nicht stapelbar", "Nach jedem Mittel aus dem Gürtel richtest du bis zum Ende deiner nächsten Runde {dmg} % mehr Schaden an. Mehrere Mittel addieren sich nicht."),
    auftritt: R("kampf", "Runde 1: Trefferchance von Gegnern der Familien mensch und asche gegen die Spielfigur −acc", "In der ersten Runde treffen dich Menschen und Aschekinder um {acc} % schlechter."),
    gefolge: R("kampf", "Fähigkeit anheuern: Kosten × cost, der Söldner bleibt bis zum Ende des Kampfs", "Wen du anheuerst, der bleibt bis zum Ende des Kampfs und kostet nur die Hälfte."),
    hinterhalt: R("kampf", "Angriffe, während die Spielfigur verborgen ist: Schaden +dmg %", "Angriffe aus dem Verborgenen richten {dmg} % mehr Schaden an."),
    langerschatten: R("kampf", "Zustand verborgen der Spielfigur: turns Runden länger", ["Du bleibst eine Runde länger verborgen.", "Du bleibst zwei Runden länger verborgen."]),
    niemand: R("kampf", "Sieg über einen Gegner mit einem Angriff aus dem Verborgenen: verborgen bleibt bestehen, uses-mal je Runde", "Besiegst du jemanden aus dem Verborgenen, bleibst du verborgen, einmal je Runde."),
    genuegsam: R("tour", "tour.weg: mit chance % kostet die Etappe keine Eintopfdose", "Mit {chance} % Chance kostet eine Etappe keine Eintopfdose."),
    ausschlachten: R("tour", "beute.mjs, besiegte Gegner der Familie maschine: mit chance % zusätzlich n Rohstoffe, passend zur Stufe", "Besiegte Maschinen hinterlassen mit {chance} % Chance zwei zusätzliche Rohstoffe."),
    taschen: R("tour", "beute.mjs, besiegte Gegner der Familie mensch: Marken × (1 + more ÷ 100)", "Besiegte Menschen haben {more} % mehr Marken bei sich."),
    dietrich: R("tour", "raetsel.mjs, Rätsel schloss: tries Versuche mehr", ["Bei Zeichenschlössern hast du einen Versuch mehr.", "Bei Zeichenschlössern hast du zwei Versuche mehr."]),
    nachtschicht: R("basis", "Tagesabschluss: mit chance % zählt der Tag für die laufende Forschung doppelt", ["Mit {chance} % Chance zählt ein Tag für die laufende Forschung doppelt.", "Jeder Tag zählt für die laufende Forschung doppelt."]),
    bettruhe: R("basis", "basis.ruhen: zusätzlich −rad Strahlung", "Ausruhen in der Basis senkt deine Strahlung zusätzlich um {rad}."),
    bauherr: R("basis", "basis.ausbauen: Marken × (1 − less ÷ 100), Rohstoffe unverändert", "Der Ausbau deiner Basis kostet {less} % weniger Marken."),
    kasse: R("handel", "Auffrischen der Händler: Marken in der Kasse × (1 + more ÷ 100)", "Händler haben {more} % mehr Marken in der Kasse."),
    vorrang: R("handel", "Auffrischen der Händler: more zusätzliche Angebote", ["Jeder Händler legt dir ein zusätzliches Stück vor.", "Jeder Händler legt dir zwei zusätzliche Stücke vor."])
}
for (const id of Object.keys(RULES)) { RULES[id].id = id; RULES[id].ranks = TALENT_RULES[id] }

// Mastery: eight directions without an upper limit, each with diminishing effect (numbers: MASTERY)
export const MASTERIES = [
    { id: "wucht", name: "Nachdruck", text: "Noch etwas fester. Und noch etwas." }, { id: "ruhe", name: "Stille Hand", text: "Der Puls schlägt zwischen den Schüssen." },
    { id: "leben", name: "Langer Atem", text: "Weitergehen ist eine Gewohnheit." }, { id: "haut", name: "Harte Schale", text: "Jede Beule im Blech ist eine, die du nicht hast." },
    { id: "abwehr", name: "Gegengewicht", text: "Hitze, Gift, Strahlung, Strom. Du nimmst es zur Kenntnis." }, { id: "schatten", name: "Kleiner Schatten", text: "Mit den Jahren braucht man weniger Platz." },
    { id: "werk", name: "Zweites Handwerk", text: "Die Dinge gehorchen, weil du sie ausreden lässt." }, { id: "glueck", name: "Alte Münze", text: "Sie fällt auf den Rand und bleibt stehen." }
]

const index = list => { const out = {}; for (const one of list) out[one.id] = one; return out }
const TALENT_BY = index(TALENTS), TREE_BY = index(TREES), MASTERY_BY = index(MASTERIES)
const own = (table, id) => Object.prototype.hasOwnProperty.call(table, id) ? table[id] : null
export const talent = id => own(TALENT_BY, id)
export const treeOf = id => own(TREE_BY, id)
export const mastery = id => own(MASTERY_BY, id)
