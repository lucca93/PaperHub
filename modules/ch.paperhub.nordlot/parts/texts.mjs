// Texts of the game rules. Numbers come from the rules (rules/nordlot.mjs).

export const GOAL = 'Wer zuerst alle Schiffe der Gegenseite versenkt, gewinnt.';

export const PLACING = 'Beide stellen nacheinander geheim ihre Flotte auf, waagrecht oder senkrecht. '
    + 'Mit «Ein Feld frei» bleibt zwischen zwei Schiffen ein Feld frei, auch diagonal. '
    + 'Mit «Berühren erlaubt» dürfen sie aneinanderliegen.';

export const SHOOTING = 'Tippe auf ein Feld im Gewässer der Gegenseite, dann auf «Feuer». Jedes Feld '
    + 'lässt sich nur einmal beschiessen. Sind alle Felder eines Schiffs getroffen, ist es versenkt.';

export const TURNS = '«Nach jedem Schuss wechseln»: Danach ist immer die andere Person am Zug. '
    + '«Bei Treffer weiterschiessen»: Wer trifft, schiesst gleich nochmals.';

export const ENDING = 'Am Ende liegen beide Flotten offen. Bei «Revanche» beginnt die andere Person.';

export const MARKS = [
    { result: 'wasser', text: 'Wasser: offener Ring' },
    { result: 'treffer', text: 'Treffer: Kreuz auf Rot' },
    { result: 'versenkt', text: 'Versenkt: Schiff mit Kreuzen' }
];

/** The rules of the running game in one sentence. */
export function thisGame(rules) {
    return 'Diese Partie: ' + rules.name + ', '
        + (rules.turnRule === 'wechsel' ? 'nach jedem Schuss wechseln' : 'bei Treffer weiterschiessen') + ', '
        + (rules.gap ? 'ein Feld frei.' : 'Berühren erlaubt.');
}
