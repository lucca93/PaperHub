// IRON WALL campaign: storage of the three profiles and of the shared save. Pure functions only,
// reading and writing happens in Main.qml. Without import, so that the duel loads nothing of the campaign.
//
// PROFILES are kept in the settings under "campaign", because these survive a new game.
//   { v: 1, last: 0 to 2, slots: [null | { now, check, old, oldCheck, brief }] }
//   now = profile as text, old = the state before it, brief = short information for the start page.
//   readVault(raw)               valid storage from arbitrary data. newer: true = from a newer version,
//                                then do not write
//   openSlot(vault, nr, read)    { status, profile, vault }, read = readProfile
//        status 'leer' | 'ok' | 'sicherung' (now was damaged, old applies) | 'defekt'. After a rescue the
//        good state is now in the returned vault, otherwise the next write would displace it.
//   putSlot(vault, nr, profile, brief)   the previous state moves to old, last = nr
//   dropSlot(vault, nr)
//   hasSlots(vault), briefOf(vault, nr)  short information or null
//
// SAVE, schema 2: { v: 2, last: 'duell' | 'kampagne', duel, duelLine, campaign: { slot, run, owner, battle } }
//   Duel and battle lie side by side as text. duelLine = sentence about the duel for the start page.
//   owner = seed of the profile: a battle never belongs to a profile created later in the same slot.
//   packSave(save)               text
//   readSave(payload, schema, line)   save or null. Schema 1 is a pure duel, line its short summary
//   isEmpty(save)                nothing that could be continued
//   battleFor(save, nr, profile) 'keins' | 'offen' | 'gebucht' | 'fremd': does the battle match this profile?
//   lineOf(save, vault, battleLine)   short summary for the game card

export const SAVE_SCHEMA = 2;
export const SLOT_COUNT = 3;

function isRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function whole(value, low, high) {
    return Number.isInteger(value) && value >= low && value <= high;
}

function textHash(text) {
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
    return h >>> 0;
}

function textOf(value) {
    return typeof value === 'string' ? value : '';
}

// Even a damaged slot is kept until someone deletes it.
function readSlot(raw) {
    if (!isRecord(raw)) return null;
    return {
        now: textOf(raw.now), check: whole(raw.check, 0, 4294967295) ? raw.check : -1,
        old: textOf(raw.old), oldCheck: whole(raw.oldCheck, 0, 4294967295) ? raw.oldCheck : -1,
        brief: isRecord(raw.brief) ? raw.brief : null
    };
}

export function readVault(raw) {
    const given = isRecord(raw) ? raw : {}, slots = Array.isArray(given.slots) ? given.slots : [];
    const list = [];
    for (let nr = 0; nr < SLOT_COUNT; nr += 1) list.push(readSlot(slots[nr]));
    return { v: 1, last: whole(given.last, 0, SLOT_COUNT - 1) ? given.last : 0, slots: list, newer: whole(given.v, 2, 9999) };
}

/** Form for the settings, without the newer mark. */
export function vaultData(vault) {
    return { v: 1, last: vault.last, slots: vault.slots };
}

function withSlot(vault, nr, slot, last) {
    return { v: 1, last: last, slots: vault.slots.map((entry, n) => n === nr ? slot : entry), newer: vault.newer };
}

function profileFrom(text, check, read) {
    return text !== '' && textHash(text) === check ? read(text) : null;
}

export function openSlot(vault, nr, read) {
    const slot = vault.slots[nr];
    if (slot === null || slot === undefined) return { status: 'leer', profile: null, vault: vault };
    const now = profileFrom(slot.now, slot.check, read);
    if (now !== null) return { status: 'ok', profile: now, vault: vault };
    const old = profileFrom(slot.old, slot.oldCheck, read);
    if (old === null) return { status: 'defekt', profile: null, vault: vault };
    const mended = { now: slot.old, check: slot.oldCheck, old: '', oldCheck: -1, brief: slot.brief };
    return { status: 'sicherung', profile: old, vault: withSlot(vault, nr, mended, vault.last) };
}

export function putSlot(vault, nr, profile, brief) {
    const before = vault.slots[nr], text = JSON.stringify(profile);
    const good = before !== null && before.now !== '' && textHash(before.now) === before.check;
    return withSlot(vault, nr, {
        now: text, check: textHash(text),
        old: good ? before.now : before === null ? '' : before.old, oldCheck: good ? before.check : before === null ? -1 : before.oldCheck,
        brief: brief
    }, nr);
}

export function dropSlot(vault, nr) {
    let last = vault.last;
    if (last === nr) for (let n = SLOT_COUNT - 1; n >= 0; n -= 1) if (n !== nr && vault.slots[n] !== null) last = n;
    return withSlot(vault, nr, null, last);
}

export function hasSlots(vault) {
    return vault.slots.some(slot => slot !== null);
}

/** The start page does calculations with it, so only complete information. */
export function briefOf(vault, nr) {
    const slot = vault.slots[nr], brief = slot === null ? null : slot.brief;
    if (brief === null || !['name', 'emblem', 'rankName', 'vehicle'].every(key => typeof brief[key] === 'string')
        || !['rank', 'won', 'total', 'stars', 'money', 'ng'].every(key => whole(brief[key], 0, 9999999)) || !isRecord(brief.look)) return null;
    return brief;
}

// ---------------------------------------------------------------------------
// Save
// ---------------------------------------------------------------------------

export function emptySave() {
    return { v: SAVE_SCHEMA, last: 'duell', duel: null, duelLine: '', campaign: null };
}

export function packSave(save) {
    return JSON.stringify({ v: SAVE_SCHEMA, last: save.last, duel: save.duel, duelLine: save.duelLine, campaign: save.campaign });
}

export function readSave(payload, schema, line) {
    if (typeof payload !== 'string') return null;
    if (schema === 1) return { v: SAVE_SCHEMA, last: 'duell', duel: payload, duelLine: textOf(line), campaign: null };
    let raw = null;
    try {
        raw = JSON.parse(payload);
    } catch (error) {
        return null;
    }
    if (!isRecord(raw) || raw.v !== SAVE_SCHEMA || !['duell', 'kampagne'].includes(raw.last)) return null;
    const fight = raw.campaign;
    // An unreadable part does not take the other one down with it.
    const usable = isRecord(fight) && whole(fight.slot, 0, SLOT_COUNT - 1) && whole(fight.run, 1, 9999999)
        && whole(fight.owner, 0, 4294967295) && typeof fight.battle === 'string';
    return {
        v: SAVE_SCHEMA, last: raw.last, duel: typeof raw.duel === 'string' ? raw.duel : null, duelLine: textOf(raw.duelLine),
        campaign: usable ? { slot: fight.slot, run: fight.run, owner: fight.owner, battle: fight.battle } : null
    };
}

export function isEmpty(save) {
    return save.duel === null && save.campaign === null && save.last !== 'kampagne';
}

export function battleFor(save, nr, profile) {
    const fight = save.campaign;
    if (fight === null || fight.slot !== nr) return 'keins';
    if (fight.owner !== profile.seed || fight.run > profile.settled + 1) return 'fremd';
    return fight.run === profile.settled + 1 ? 'offen' : 'gebucht';
}

export function lineOf(save, vault, battleLine) {
    if (save.last === 'duell') return save.duelLine;
    if (save.campaign !== null && battleLine !== '') return 'Kampagne: ' + battleLine;
    const brief = briefOf(vault, vault.last);
    return brief === null ? 'Kampagne' : 'Kampagne: Rang ' + brief.rank + ', ' + brief.won + ' von ' + brief.total + ' Missionen';
}
