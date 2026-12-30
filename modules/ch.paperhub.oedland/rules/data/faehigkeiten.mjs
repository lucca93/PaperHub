// Active abilities in combat and the names and sentences for conditions and squares. Abilities are granted by talents.
// Numbers are in ../balance/kampf.mjs under ABILITY, the texts insert them.
//   aim: "gegner" one target · "feld" one square · "selbst" no target, takes effect immediately
//   hand: "fern", "nah" or "" (does not matter) · sign: symbol for display

import { ABILITY, COST, DEVICE, HIT, HURT, SHOCK_AP, STEALTH, ZONE } from "../balance/kampf.mjs"
import { MOD_FX } from "../balance/gegenstand.mjs"

const A = ABILITY
const pc = value => Math.round(value * 100) + " %"
const more = factor => Math.round((factor - 1) * 100) + " %"

export const ABILITIES = [
    { id: "gezielt", name: "Gezielter Schuss", aim: "gegner", hand: "fern", sign: "ziel",
        text: `Du atmest aus und wartest auf den richtigen Augenblick. +${A.gezielt.acc} Präzision, +${A.gezielt.crit} kritisch, ${more(A.gezielt.dmg)} mehr Schaden. Deckung schützt das Ziel nur halb.` },
    { id: "dauerfeuer", name: "Dauerfeuer", aim: "gegner", hand: "fern", sign: "salve",
        text: `Doppelt so viele Schüsse mit ${-A.dauerfeuer.acc} Präzision weniger. Fällt das Ziel, geht der Rest an den Nächsten daneben.` },
    { id: "bereit", name: "Feuerbereitschaft", aim: "selbst", hand: "fern", sign: "auge",
        text: `Du beendest deine Runde und schiesst auf den ersten Gegner, der sich in Reichweite bewegt oder dich angreift. ${-A.bereit.acc} Präzision weniger.` },
    { id: "wuchtschlag", name: "Wuchtschlag", aim: "gegner", hand: "nah", sign: "faust",
        text: `Alles in einen Hieb: ${more(A.wuchtschlag.dmg)} mehr Schaden, und das Ziel fliegt ein Feld zurück. Prallt es gegen etwas, ist es benommen.` },
    { id: "rundum", name: "Rundumschlag", aim: "selbst", hand: "nah", sign: "kreis",
        text: `Trifft alle Gegner in Reichweite deiner Nahkampfwaffe mit ${pc(A.rundum.dmg)} des Schadens.` },
    { id: "ansturm", name: "Ansturm", aim: "gegner", hand: "nah", sign: "pfeil",
        text: `Du rennst bis zu ${A.ansturm.reach} Felder weit auf ein Ziel zu und schlägst aus dem Lauf zu. +${A.ansturm.acc} Präzision, ${more(A.ansturm.dmg)} mehr Schaden.` },
    { id: "zaehne", name: "Zähne zusammenbeissen", aim: "selbst", hand: "", sign: "herz",
        text: `Heilt ${pc(A.zaehne.heal)} deiner Lebenspunkte, stoppt Blutungen und lässt dich ${A.zaehne.turns} Runden lang ${pc(1 - HURT.eisen)} weniger Schaden nehmen.` },
    { id: "faehrte", name: "Fährte lesen", aim: "gegner", hand: "", sign: "spur",
        text: `Du siehst, wo es wehtut. Das Ziel ist ${A.faehrte.turns} Runden lang markiert: +${HIT.mark} Präzision und +${HIT.markCrit} kritisch für alle deine Angriffe. Braucht keine Sichtlinie.` },
    { id: "geschuetz", name: "Geschütz aufstellen", aim: "feld", hand: "", sign: "geschuetz",
        text: `Ein Dreibein mit eigener Meinung. Schiesst ${DEVICE.turret.turns} Runden lang selbständig auf Gegner in ${DEVICE.turret.range} Feldern Umkreis und zieht Angriffe auf sich.` },
    { id: "mine", name: "Mine legen", aim: "feld", hand: "", sign: "mine",
        text: `Bis zu ${A.mine.range} Felder entfernt. Wer darauf tritt, löst sie aus, samt den Nachbarfeldern. Du kennst die Stelle, die anderen nicht.` },
    { id: "stoerimpuls", name: "Störimpuls", aim: "feld", hand: "", sign: "blitz",
        text: `Eine Entladung mit einem Feld Umkreis. Maschinen verlieren sicher Aktionspunkte, andere mit ${A.stoerimpuls.stun} % Chance.` },
    { id: "ueberladen", name: "Überladen", aim: "selbst", hand: "", sign: "zelle",
        text: `Dein nächster Angriff richtet ${more(A.ueberladen.dmg)} mehr Schaden an und betäubt mit ${A.ueberladen.shock} % Chance. Der Waffe gefällt das nicht, sie nutzt sich stärker ab.` },
    { id: "notverband", name: "Notverband", aim: "selbst", hand: "", sign: "kreuz",
        text: `Heilt ${pc(A.notverband.heal)} deiner Lebenspunkte und beendet Blutung und Gift. Ohne Material aus dem Gürtel.` },
    { id: "stimulans", name: "Stimulans", aim: "selbst", hand: "", sign: "spritze",
        text: `Sofort ${A.stimulans.gain} Aktionspunkte. Der Körper merkt es sich: In der nächsten Runde fehlen ${A.stimulans.debt}.` },
    { id: "bestechen", name: "Bestechen", aim: "gegner", hand: "", sign: "marke",
        text: `Ein Mensch steckt deine Marken ein und geht nach Hause. Hauptleute und Eliten kosten mehr, Bosse und Aschekinder nehmen nichts.` },
    { id: "anheuern", name: "Anheuern", aim: "selbst", hand: "", sign: "person",
        text: `Ein Pfiff, eine Handvoll Marken, und jemand von der Kettengilde kämpft ${DEVICE.mercenary.turns} Runden lang an deiner Seite.` },
    { id: "verschwinden", name: "Verschwinden", aim: "selbst", hand: "", sign: "schatten",
        text: `Du bist bis zu ${STEALTH.turns} Runden lang verborgen, solange dich niemand entdeckt. Geht nicht, wenn ein Gegner neben dir steht.` },
    { id: "rauchwand", name: "Rauchwand", aim: "feld", hand: "", sign: "rauch",
        text: `Dichter Rauch auf neun Feldern, ${A.rauchwand.turns} Runden lang. Schüsse hinein, heraus und hindurch: ${HIT.smoke} Präzision weniger.` },
    { id: "kehlschnitt", name: "Kehlschnitt", aim: "gegner", hand: "nah", sign: "klinge",
        text: `Nur aus dem Verborgenen. Trifft immer und kritisch, dazu ${more(A.kehlschnitt.dmg)} mehr Schaden, bei Bossen ${more(A.kehlschnitt.boss)}. Fällt das Ziel, bleibst du verborgen.` },
    // does not come from a talent but from the module "Underrun lighting"
    { id: "werfer", name: "Unterlaufwerfer", aim: "feld", hand: "fern", sign: "granate",
        text: `Eine Sprengladung aus dem Unterlauf mit ${MOD_FX.werfer.radius} Feld Umkreis. Einmal je Kampf, und nur mit der Waffe, die ihn trägt.` }
]

// Conditions. good: good for whoever carries it · kind: "schaden" the number is the damage of the next round, "runden" the number is the duration
export const STATUS = [
    { id: "blut", name: "Blutung", good: false, kind: "schaden", text: "Verliert zu Beginn jeder eigenen Runde Leben. Klingt rasch ab, ein Verband beendet sie." },
    { id: "brand", name: "Brand", good: false, kind: "schaden", text: "Brennt einige Runden lang. Schlamm löscht." },
    { id: "gift", name: "Vergiftung", good: false, kind: "schaden", text: "Schwach, aber hartnäckig. Jodtropfen beenden sie." },
    { id: "schock", name: "Schock", good: false, kind: "runden", text: `In der nächsten eigenen Runde fehlen ${SHOCK_AP} Aktionspunkte.` },
    { id: "frost", name: "Frost", good: false, kind: "runden", text: "Jeder Schritt kostet doppelt." },
    { id: "fessel", name: "Gefesselt", good: false, kind: "runden", text: `Gegner kommen nicht vom Fleck. Du reisst dich los, das kostet ${COST.tear} Aktionspunkte zusätzlich.` },
    { id: "blind", name: "Geblendet", good: false, kind: "runden", text: `${HIT.blind} Präzision weniger.` },
    { id: "mark", name: "Markiert", good: false, kind: "runden", text: `Angriffe darauf: +${HIT.mark} Präzision, +${HIT.markCrit} kritisch.` },
    { id: "eisen", name: "Eisern", good: true, kind: "runden", text: `Nimmt ${pc(1 - HURT.eisen)} weniger Schaden.` },
    { id: "adler", name: "Adlerauge", good: true, kind: "runden", text: `+${HURT.adlerHit} Präzision, +${HURT.adlerCrit} kritisch.` },
    { id: "zorn", name: "Zorn", good: true, kind: "runden", text: `${more(HURT.zorn)} mehr Schaden, ${HURT.zornEvade} Ausweichen weniger.` },
    { id: "regen", name: "Genesung", good: true, kind: "runden", text: "Erhält zu Beginn jeder eigenen Runde Leben zurück." },
    { id: "verborgen", name: "Verborgen", good: true, kind: "runden", text: `Gegner sehen dich nicht. Dein nächster Angriff: +${HIT.hidden} Präzision, +${HIT.hiddenCrit} kritisch, ${more(HURT.hidden)} mehr Schaden.` },
    { id: "koeder", name: "Abgelenkt", good: false, kind: "runden", text: "Hat etwas Besseres gerochen als dich." }
]

// Squares. bad: does damage on entering and at the start of your own round
export const ZONES = [
    { id: "feuer", name: "Feuer", bad: true, text: `Kostet beim Betreten und zu Rundenbeginn ${pc(ZONE.feuer)} der Lebenspunkte und setzt in Brand.` },
    { id: "gift", name: "Giftschwaden", bad: true, text: `Kosten ${pc(ZONE.gift)} der Lebenspunkte und vergiften.` },
    { id: "strahlung", name: "Strahlung", bad: true, text: `Kostet ${pc(ZONE.strahlung)} der Lebenspunkte. Bei dir bleibt etwas davon auch nach dem Kampf.` },
    { id: "rauch", name: "Rauch", bad: false, text: `${HIT.smoke} Präzision weniger für jeden Schuss hinein, heraus und hindurch.` },
    { id: "schlamm", name: "Schlamm", bad: false, text: `Ein Schritt kostet ${COST.rough} Aktionspunkte. Löscht Brand.` },
    { id: "busch", name: "Gebüsch", bad: false, text: `Ein Schritt kostet ${COST.rough} Aktionspunkte. Schüsse auf jemanden darin: ${HIT.bush} Präzision weniger. Gut zum Verschwinden.` },
    { id: "mine", name: "Mine", bad: false, text: "Deine eigene. Gegner sehen sie nicht." }
]

// Obstacles. cover: 2 full cover and no sight through, 1 half cover, 0 no cover · blast: explodes
export const OBJECTS = [
    { id: "mauer", name: "Mauer", cover: 2 }, { id: "container", name: "Container", cover: 2 }, { id: "saeule", name: "Säule", cover: 2 }, { id: "wrack", name: "Wrack", cover: 2 },
    { id: "kiste", name: "Kiste", cover: 1 }, { id: "sandsack", name: "Sandsäcke", cover: 1 }, { id: "stamm", name: "Stamm", cover: 1 }, { id: "fels", name: "Fels", cover: 1 }, { id: "maschine", name: "Maschine", cover: 1 },
    { id: "fass", name: "Fass", cover: 1, blast: true, text: "Brennstoff. Ein Treffer genügt, und alles rundum brennt." },
    { id: "gasflasche", name: "Gasflasche", cover: 0, blast: true, text: "Voll. Ein Treffer genügt, und sie fliegt in Stücke." }
]

// What stands on the field during an escort and is protected. look: obstacle whose image and cover it has · them, at, to: accusative, where looting happens, where they want to go
export const WARDS = [
    { id: "wagen", name: "Wagen", look: "wrack", them: "den Wagen", at: "am Wagen", to: "zum Wagen", gone: "Der Wagen ist leer. Mehr ist hier nicht zu schützen." },
    { id: "karren", name: "Karren", look: "kiste", them: "den Karren", at: "am Karren", to: "zum Karren", gone: "Der Karren ist leer. Mehr ist hier nicht zu schützen." },
    { id: "saenfte", name: "Sänfte", look: "kiste", them: "die Sänfte", at: "an der Sänfte", to: "zur Sänfte", gone: "Die Sänfte wird davongetragen, samt Inhalt und in die falsche Richtung." },
    { id: "haendler", name: "Händler", look: "sandsack", them: "den Händler", at: "an der Tasche des Händlers", to: "zum Händler", gone: "Der Händler läuft, und die Tasche läuft mit jemand anderem." },
    { id: "leute", name: "Leute", look: "sandsack", them: "die Leute", at: "an der Gruppe hinter den Säcken", to: "zu den Leuten", gone: "Die Leute weichen zurück durch das Tor. Für diesmal geht es nicht." },
    { id: "lazarett", name: "Lazarett", look: "container", them: "das Lazarett", at: "am Lazarett", to: "zum Lazarett", gone: "Das Lazarett wird geräumt. Lörtscher trägt die Letzten selbst hinaus." }
]

// what a condition costs per round, for help and preview

const index = list => { const out = {}; for (const one of list) out[one.id] = one; return out }
const ABILITY_BY = index(ABILITIES), STATUS_BY = index(STATUS), ZONE_BY = index(ZONES), OBJECT_BY = index(OBJECTS), WARD_BY = index(WARDS)
const own = (table, id) => Object.prototype.hasOwnProperty.call(table, id) ? table[id] : null
export const ability = id => own(ABILITY_BY, id)
export const statusOf = id => own(STATUS_BY, id)
export const zoneOf = id => own(ZONE_BY, id)
export const objectOf = id => own(OBJECT_BY, id)
export const wardOf = id => own(WARD_BY, id)
