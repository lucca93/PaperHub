// NORDLOT | Schiffe versenken - rules engine.
//
// Pure game logic without any user interface. The file is loaded by QML
// (import 'rules/nordlot.mjs' as Rules) and by the Node tests, so it is limited
// to ES2016 and uses no host objects.
//
// Secrecy model: createSession() keeps the complete game in a closure.
//   publicView()     what both players may see at any time
//   placementView()  the fleet of the placing player, only during 'aufstellung'
//   serialize()      the save file, the only output that contains hidden fleets
// Nothing else that leaves the session depends on ships that are still hidden.
//
// Every action answers with { ok, reason, message, ... }. A rejected action never
// changes anything. reason is an ascii code for the program ('' when accepted),
// message a short German sentence for people ('' when accepted).

export const SCHEMA = 1;

export const PHASES = Object.freeze([
    'leer', 'uebergabe', 'aufstellung', 'reinigung', 'bereit', 'gefecht', 'ende'
]);

// ---------------------------------------------------------------------------
// Ship classes and variants
// ---------------------------------------------------------------------------

// A kind has one fixed length in all variants, so artwork can be chosen by kind.
const CLASSES = {
    traeger: { length: 6, name: 'Flugzeugträger' },
    schlachtschiff: { length: 5, name: 'Schlachtschiff' },
    kreuzer: { length: 4, name: 'Kreuzer' },
    fregatte: { length: 4, name: 'Fregatte' },
    zerstoerer: { length: 3, name: 'Zerstörer' },
    uboot: { length: 3, name: 'U-Boot' },
    korvette: { length: 2, name: 'Korvette' },
    schnellboot: { length: 2, name: 'Schnellboot' }
};

// Kinds per variant. The position in the list is the slot; longest ships first.
const LINEUPS = {
    kompakt: ['kreuzer', 'uboot', 'korvette', 'schnellboot'],
    standard: ['schlachtschiff', 'kreuzer', 'zerstoerer', 'uboot', 'korvette'],
    gross: ['traeger', 'schlachtschiff', 'kreuzer', 'fregatte', 'zerstoerer', 'uboot', 'korvette']
};

function defineVariant(id, name, size) {
    const fleet = Object.freeze(LINEUPS[id].map(kind => CLASSES[kind].length));
    return Object.freeze({ id: id, name: name, size: size, fleet: fleet });
}

export const VARIANTS = Object.freeze({
    kompakt: defineVariant('kompakt', 'Kompakt', 8),
    standard: defineVariant('standard', 'Standard', 10),
    gross: defineVariant('gross', 'Gross', 12)
});

const TURN_RULES = ['wechsel', 'treffer'];

const DEFAULT_RULES = { variant: 'standard', turnRule: 'wechsel', gap: true };

function isVariant(id) {
    return typeof id === 'string' && Object.prototype.hasOwnProperty.call(VARIANTS, id);
}

/** Ships of a variant as [{ slot, length, kind, name }]; [] for an unknown variant. */
export function fleetOf(variantId) {
    if (!isVariant(variantId)) return [];
    return LINEUPS[variantId].map((kind, slot) => ({
        slot: slot,
        length: CLASSES[kind].length,
        kind: kind,
        name: CLASSES[kind].name
    }));
}

// ---------------------------------------------------------------------------
// Grid geometry
// ---------------------------------------------------------------------------

/** 'C4' for a cell index (index = row * size + column); '' for an invalid index. */
export function coord(index, size) {
    if (!Number.isInteger(index) || !Number.isInteger(size)) return '';
    if (size < 1 || size > 26 || index < 0 || index >= size * size) return '';
    return String.fromCharCode(65 + index % size) + (Math.floor(index / size) + 1);
}

/** Cell indices of a ship { r, c, length, vertical }, starting at its anchor. */
export function cellsOf(ship, size) {
    const cells = [];
    for (let i = 0; i < ship.length; i += 1) {
        const r = ship.vertical ? ship.r + i : ship.r;
        const c = ship.vertical ? ship.c : ship.c + i;
        cells.push(r * size + c);
    }
    return cells;
}

const FREE = 0;
const HALO = 1; // next to a ship, blocked while the distance rule is on
const HULL = 2;

function makeShip(entry, r, c, vertical) {
    // Adding 0 turns a negative zero from a save file or a caller into 0.
    return {
        slot: entry.slot,
        length: entry.length,
        kind: entry.kind,
        name: entry.name,
        r: r + 0,
        c: c + 0,
        vertical: vertical
    };
}

function forEachNeighbour(cell, size, visit) {
    const row = Math.floor(cell / size);
    const col = cell % size;
    for (let r = Math.max(0, row - 1); r <= Math.min(size - 1, row + 1); r += 1) {
        for (let c = Math.max(0, col - 1); c <= Math.min(size - 1, col + 1); c += 1) {
            visit(r * size + c);
        }
    }
}

/** Grid of FREE, HALO and HULL for all placed ships except the one in skipSlot. */
function occupancy(ships, skipSlot, size, gap) {
    const map = new Array(size * size).fill(FREE);
    for (const ship of ships) {
        if (ship === null || ship.slot === skipSlot) continue;
        for (const cell of cellsOf(ship, size)) {
            map[cell] = HULL;
            if (!gap) continue;
            forEachNeighbour(cell, size, near => {
                if (map[near] === FREE) map[near] = HALO;
            });
        }
    }
    return map;
}

/** Tests one position. cells are the covered cells that lie inside the grid. */
function inspect(length, r, c, vertical, map, size) {
    if (!Number.isInteger(r) || !Number.isInteger(c)) return { reason: 'raster', cells: [] };
    const cells = [];
    for (let i = 0; i < length; i += 1) {
        const row = vertical ? r + i : r;
        const col = vertical ? c : c + i;
        if (row >= 0 && row < size && col >= 0 && col < size) cells.push(row * size + col);
    }
    let reason = '';
    if (cells.length < length) reason = 'raster';
    else if (cells.some(cell => map[cell] === HULL)) reason = 'ueberlappung';
    else if (cells.some(cell => map[cell] === HALO)) reason = 'abstand';
    return { reason: reason, cells: cells };
}

/** Cells of placed ships that are responsible for a rejected position. */
function conflictsOf(found, map, size) {
    if (found.reason === 'ueberlappung') return found.cells.filter(cell => map[cell] === HULL);
    if (found.reason !== 'abstand') return [];
    const touched = new Set();
    for (const cell of found.cells) {
        forEachNeighbour(cell, size, near => {
            if (map[near] === HULL) touched.add(near);
        });
    }
    return Array.from(touched).sort((a, b) => a - b);
}

function allSpots(length, map, size) {
    const spots = [];
    for (const vertical of [false, true]) {
        for (let r = 0; r < size; r += 1) {
            for (let c = 0; c < size; c += 1) {
                if (inspect(length, r, c, vertical, map, size).reason === '') {
                    spots.push({ r: r, c: c, vertical: vertical });
                }
            }
        }
    }
    return spots;
}

/**
 * Adds the missing ships of the roster to ships, each on a uniformly drawn free
 * spot. Every level uses one random number and, should it ever run into a dead
 * end, walks through the remaining spots of the level above. The search is
 * finite and complete, whatever the random source returns.
 */
function randomShips(roster, ships, size, gap, draw) {
    if (ships.length === roster.length) return ships;
    const entry = roster[ships.length];
    const spots = allSpots(entry.length, occupancy(ships, -1, size, gap), size);
    const start = Math.floor(draw() * spots.length);
    for (let i = 0; i < spots.length; i += 1) {
        const spot = spots[(start + i) % spots.length];
        const ship = makeShip(entry, spot.r, spot.c, spot.vertical);
        const complete = randomShips(roster, ships.concat([ship]), size, gap, draw);
        if (complete !== null) return complete;
    }
    return null;
}

function sameShips(a, b) {
    return a.every((ship, slot) => {
        const other = b[slot];
        if (ship === null || other === null) return ship === other;
        return ship.r === other.r && ship.c === other.c && ship.vertical === other.vertical;
    });
}

// ---------------------------------------------------------------------------
// Names and texts
// ---------------------------------------------------------------------------

const NAME_LIMIT = 14;

function cutName(name, limit) {
    let end = Math.min(name.length, limit);
    const last = name.charCodeAt(end - 1);
    if (end < name.length && last >= 0xd800 && last <= 0xdbff) end -= 1; // keep pairs whole
    return name.slice(0, end).trim();
}

function cleanName(value) {
    if (typeof value !== 'string') return '';
    const visible = value
        .replace(/\s+/g, ' ')
        .replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufff9-\ufffb]/g, '')
        .replace(/([\ud800-\udbff][\udc00-\udfff])|[\ud800-\udfff]/g, '$1')
        .normalize('NFC')
        .replace(/\s+/g, ' ')
        .trim();
    return cutName(visible, NAME_LIMIT);
}

function cleanNames(names) {
    const source = typeof names === 'object' && names !== null ? names : [];
    const first = cleanName(source[0]) || 'Person 1';
    const wanted = cleanName(source[1]) || 'Person 2';
    let second = wanted;
    for (let n = 2; second.toLowerCase() === first.toLowerCase(); n += 1) {
        const suffix = ' ' + n;
        second = cutName(wanted, NAME_LIMIT - suffix.length) + suffix;
    }
    return [first, second];
}

const MESSAGES = {
    // placement
    raster: 'Das Schiff passt hier nicht ins Raster.',
    ueberlappung: 'Hier liegt bereits ein anderes Schiff.',
    abstand: 'Zwischen den Schiffen muss ein Feld frei bleiben, auch diagonal.',
    unvollstaendig: 'Es sind noch nicht alle Schiffe gesetzt.',
    slot: 'Dieses Schiff gehört nicht zur Flotte.',
    verlauf: 'Es gibt nichts zurückzunehmen.',
    limit: 'Das waren zu viele Änderungen. Bitte jetzt bestätigen oder kurz pausieren.',
    // battle
    veraltet: 'Die Anzeige war nicht mehr aktuell. Bitte das Ziel neu wählen.',
    ungueltig: 'Dieses Feld gibt es nicht.',
    beschossen: 'Dieses Feld wurde bereits beschossen.',
    // general
    phase: 'Das ist im Moment nicht möglich.',
    variante: 'Diese Spielvariante gibt es nicht.',
    zugregel: 'Diese Zugregel gibt es nicht.',
    abstandsregel: 'Diese Abstandsregel gibt es nicht.',
    startspieler: 'Diese Person kann nicht beginnen.',
    // save files
    json: 'Der Spielstand ist nicht lesbar.',
    schema: 'Der Spielstand stammt aus einer anderen Version.',
    inhalt: 'Der Spielstand ist unvollständig oder widersprüchlich.'
};

const NOT_PLACED = 'Dieses Schiff ist noch nicht gesetzt.';
const NO_ROOM_TO_ROTATE = 'Zum Drehen ist hier kein Platz.';

function answer(reason, extra) {
    const base = { ok: reason === '', reason: reason, message: reason === '' ? '' : MESSAGES[reason] };
    return extra ? Object.assign(base, extra) : base;
}

function shotCount(n) {
    if (n === 0) return 'Noch kein Schuss';
    return n === 1 ? '1 Schuss' : n + ' Schüsse';
}

// ---------------------------------------------------------------------------
// Game and battle
// ---------------------------------------------------------------------------
//
// game   = the canonical state, exactly what a save file contains:
//          { rules, size, roster, names, first, phase, placing, fleets, shots }
//          fleets[player][slot] is a ship or null, shots is [[shooter, index], ...]
// battle = everything that follows from game by replaying the shots. applyShot()
//          is the only code that changes it, for live shots and for restored ones.

function newGameState(rules, names, first) {
    const roster = fleetOf(rules.variant);
    return {
        rules: { variant: rules.variant, turnRule: rules.turnRule, gap: rules.gap },
        size: VARIANTS[rules.variant].size,
        roster: roster,
        names: [names[0], names[1]],
        first: first,
        phase: 'uebergabe',
        placing: 0,
        fleets: [roster.map(() => null), roster.map(() => null)],
        shots: []
    };
}

/** Which fleets are confirmed follows from the phase and the placing player. */
function confirmedFlags(phase, placing) {
    if (phase === 'uebergabe' || phase === 'aufstellung') return [placing === 1, false];
    if (phase === 'reinigung') return [true, placing === 1];
    return [true, true];
}

function openWater(ships, size) {
    const slotAt = new Array(size * size).fill(-1);
    for (const ship of ships) {
        for (const cell of cellsOf(ship, size)) slotAt[cell] = ship.slot;
    }
    return {
        slotAt: slotAt,                          // secret
        left: ships.map(ship => ship.length),    // secret: intact cells per slot
        cells: new Array(size * size).fill(0),   // public: 0 unknown, 1 water, 2 hit, 3 sunk
        sunk: []                                 // public: ships in the order of sinking
    };
}

function openBattle(game) {
    return {
        turn: game.first,
        round: 1,
        winner: -1,
        waters: game.fleets.map(ships => openWater(ships, game.size)),
        tally: [{ shots: 0, hits: 0 }, { shots: 0, hits: 0 }],
        log: []
    };
}

/** Resolves a shot of the player whose turn it is. The caller has validated index. */
function applyShot(game, battle, index) {
    const shooter = battle.turn;
    const owner = 1 - shooter;
    const water = battle.waters[owner];
    const tally = battle.tally[shooter];
    const slot = water.slotAt[index];
    let result = 'wasser';
    let sunkShip = null;

    tally.shots += 1;
    if (slot < 0) {
        water.cells[index] = 1;
    } else {
        result = 'treffer';
        tally.hits += 1;
        water.cells[index] = 2;
        water.left[slot] -= 1;
        if (water.left[slot] === 0) {
            result = 'versenkt';
            sunkShip = game.fleets[owner][slot];
            for (const cell of cellsOf(sunkShip, game.size)) water.cells[cell] = 3;
            water.sunk.push(sunkShip);
        }
    }

    const entry = {
        n: battle.log.length + 1,
        shooter: shooter,
        owner: owner,
        index: index,
        coord: coord(index, game.size),
        result: result,
        kind: sunkShip ? sunkShip.kind : null,
        name: sunkShip ? sunkShip.name : null,
        length: sunkShip ? sunkShip.length : null
    };
    battle.log.push(entry);

    if (water.sunk.length === game.roster.length) {
        battle.winner = shooter;
    } else if (result === 'wasser' || game.rules.turnRule === 'wechsel') {
        battle.turn = owner;
        if (owner === game.first) battle.round += 1;
    }
    return entry;
}

function isCell(index, size) {
    return Number.isInteger(index) && index >= 0 && index < size * size;
}

// ---------------------------------------------------------------------------
// Revision
// ---------------------------------------------------------------------------
//
// The revision is computed from public facts instead of being counted, so it says
// nothing about the number of placement edits once a fleet is confirmed, and a
// restored game has the same revision as the saved one. Each game owns three
// blocks: placement of player 0, placement of player 1, battle. Only the revision
// during 'aufstellung' contains the edits, and that phase belongs to one person.
//
// EDIT_LIMIT: edits must never spill into the next block, or the battle would show
// that there were many. Further edits are refused instead (reason 'limit'); a
// complete fleet can still be confirmed, and a pause starts the count again.
//
// SERIAL_LIMIT keeps every value inside a 32 bit integer, because QML passes the
// revision through int properties. After that many games the serial restarts at 0.
// This is the only situation in which the revision goes down; it still changes, so
// a view from before stays stale.

const BLOCK = 10000;
const EDIT_LIMIT = BLOCK - 10;
const SERIAL_LIMIT = 71581;

function revisionOf(serial, game, edits) {
    const base = serial * 3 * BLOCK;
    if (game === null) return base;
    switch (game.phase) {
    case 'uebergabe': return base + game.placing * BLOCK + 2;
    case 'aufstellung': return base + game.placing * BLOCK + 3 + edits;
    case 'reinigung': return base + (game.placing + 1) * BLOCK + 1;
    case 'bereit': return base + 2 * BLOCK + 2;
    default: return base + 2 * BLOCK + 3 + game.shots.length;
    }
}

function nextSerial(serial) {
    return serial < SERIAL_LIMIT ? serial + 1 : 0;
}

// ---------------------------------------------------------------------------
// Save files
// ---------------------------------------------------------------------------
//
// { schema, serial, rules: { variant, turnRule, gap }, names, first, phase, placing,
//   confirmed: [bool, bool], fleets: [[[r, c, 0|1] or null, ...], [...]],
//   shots: [[shooter, index], ...] }
// or { schema, serial, phase: 'leer' }. serial numbers the games of a device and is
// only needed for the revision. Hits, turn, winner and statistics are not stored.

const SAVE_LIMIT = 16384; // characters; the longest possible save of this schema is far shorter
const EMPTY_KEYS = ['schema', 'serial', 'phase'];
const GAME_KEYS = ['schema', 'serial', 'rules', 'names', 'first', 'phase', 'placing',
    'confirmed', 'fleets', 'shots'];
const RULE_KEYS = ['variant', 'turnRule', 'gap'];

function writeSave(serial, game) {
    if (game === null) return JSON.stringify({ schema: SCHEMA, serial: serial, phase: 'leer' });
    return JSON.stringify({
        schema: SCHEMA,
        serial: serial,
        rules: game.rules,
        names: game.names,
        first: game.first,
        phase: game.phase,
        placing: game.placing,
        confirmed: confirmedFlags(game.phase, game.placing),
        fleets: game.fleets.map(ships => ships.map(ship =>
            (ship === null ? null : [ship.r, ship.c, ship.vertical ? 1 : 0]))),
        shots: game.shots
    });
}

function isRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasExactKeys(record, keys) {
    const own = Object.keys(record);
    return own.length === keys.length && keys.every(key => own.includes(key));
}

function isPair(value) {
    return Array.isArray(value) && value.length === 2;
}

function isPlayer(value) {
    return value === 0 || value === 1;
}

/** Ships of one saved fleet, null for a slot without ship; null if anything is wrong. */
function readFleet(raw, roster, size, gap) {
    if (!Array.isArray(raw) || raw.length !== roster.length) return null;
    const ships = [];
    for (const entry of roster) {
        const item = raw[entry.slot];
        if (item === null) {
            ships.push(null);
            continue;
        }
        if (!Array.isArray(item) || item.length !== 3 || !isPlayer(item[2])) return null;
        const vertical = item[2] === 1;
        const map = occupancy(ships, -1, size, gap);
        if (inspect(entry.length, item[0], item[1], vertical, map, size).reason !== '') return null;
        ships.push(makeShip(entry, item[0], item[1], vertical));
    }
    return ships;
}

/** Replays saved shots; null if one of them could not have happened. */
function readBattle(rawShots, game) {
    const battle = openBattle(game);
    if (!Array.isArray(rawShots) || rawShots.length > 2 * game.size * game.size) return null;
    for (const shot of rawShots) {
        if (battle.winner >= 0 || !isPair(shot) || shot[0] !== battle.turn) return null;
        if (!isCell(shot[1], game.size)) return null;
        if (battle.waters[1 - battle.turn].cells[shot[1]] !== 0) return null;
        const entry = applyShot(game, battle, shot[1] + 0);
        game.shots.push([entry.shooter, entry.index]);
    }
    return battle;
}

/** Game and battle of a parsed save, or null if it is not a possible situation. */
function readGame(raw) {
    if (!hasExactKeys(raw, GAME_KEYS)) return null;
    const rules = raw.rules;
    if (!isRecord(rules) || !hasExactKeys(rules, RULE_KEYS)) return null;
    if (!isVariant(rules.variant) || !TURN_RULES.includes(rules.turnRule)) return null;
    if (typeof rules.gap !== 'boolean') return null;

    if (!isPair(raw.names) || !raw.names.every(name => typeof name === 'string')) return null;
    const names = cleanNames(raw.names);
    if (names[0] !== raw.names[0] || names[1] !== raw.names[1]) return null;
    if (!isPlayer(raw.first)) return null;

    if (typeof raw.phase !== 'string' || !PHASES.includes(raw.phase)) return null;
    const placement = ['uebergabe', 'aufstellung', 'reinigung'].includes(raw.phase);
    if (placement ? !isPlayer(raw.placing) : raw.placing !== -1) return null;

    const game = newGameState(rules, names, raw.first + 0);
    game.phase = raw.phase;
    game.placing = raw.placing + 0;

    const confirmed = confirmedFlags(game.phase, game.placing);
    if (!isPair(raw.confirmed) || !isPair(raw.fleets)) return null;
    for (let player = 0; player < 2; player += 1) {
        if (raw.confirmed[player] !== confirmed[player]) return null;
        const ships = readFleet(raw.fleets[player], game.roster, game.size, rules.gap);
        if (ships === null) return null;
        if (confirmed[player] && ships.includes(null)) return null;
        const untouched = !confirmed[player] && player !== game.placing;
        if (untouched && ships.some(ship => ship !== null)) return null;
        game.fleets[player] = ships;
    }

    let battle = null;
    if (game.phase === 'gefecht' || game.phase === 'ende') {
        battle = readBattle(raw.shots, game);
        if (battle === null || (battle.winner >= 0) !== (game.phase === 'ende')) return null;
    } else if (!Array.isArray(raw.shots) || raw.shots.length !== 0) {
        return null;
    }
    // An interrupted placement always resumes behind the neutral handover page.
    if (game.phase === 'aufstellung') game.phase = 'uebergabe';
    return { game: game, battle: battle };
}

/** { reason, serial, game, battle } for the text of a save file. Never throws. */
function readSave(text) {
    if (typeof text !== 'string') return { reason: 'json' };
    let raw = null;
    try {
        raw = JSON.parse(text);
    } catch (error) {
        return { reason: 'json' };
    }
    if (!isRecord(raw)) return { reason: 'inhalt' };
    if (raw.schema !== SCHEMA) return { reason: 'schema' };
    // Only now: a longer save of a later schema must be recognised as such.
    if (text.length > SAVE_LIMIT) return { reason: 'inhalt' };
    if (!Number.isInteger(raw.serial) || raw.serial < 0 || raw.serial > SERIAL_LIMIT) {
        return { reason: 'inhalt' };
    }
    const serial = raw.serial + 0;
    if (raw.phase === 'leer') {
        if (!hasExactKeys(raw, EMPTY_KEYS)) return { reason: 'inhalt' };
        return { reason: '', serial: serial, game: null, battle: null };
    }
    const content = readGame(raw);
    if (content === null) return { reason: 'inhalt' };
    return { reason: '', serial: serial, game: content.game, battle: content.battle };
}

// ---------------------------------------------------------------------------
// Session
// ---------------------------------------------------------------------------

const UNDO_LIMIT = 500;

/**
 * Creates a session without a game (phase 'leer'). rng returns numbers in [0, 1).
 * The returned object is frozen and consists of functions only.
 */
export function createSession(rng) {
    let serial = 0;
    let edits = 0;      // placement edits of the current placing player
    let history = [];   // earlier fleets of the current placing player
    let game = null;
    let battle = null;

    function draw() {
        const value = typeof rng === 'function' ? rng() : Math.random();
        return typeof value === 'number' && value >= 0 && value < 1 ? value : 0;
    }

    function currentRevision() {
        return revisionOf(serial, game, edits);
    }

    function phaseIs(phase) {
        return game !== null && game.phase === phase;
    }

    function begin(state) {
        if (game !== null) serial = nextSerial(serial);
        game = state;
        battle = null;
        history = [];
        edits = 0;
    }

    // --- game -------------------------------------------------------------

    function newGame(options) {
        const wish = typeof options === 'object' && options !== null ? options : {};
        const variant = wish.variant === undefined ? DEFAULT_RULES.variant : wish.variant;
        const turnRule = wish.turnRule === undefined ? DEFAULT_RULES.turnRule : wish.turnRule;
        const gap = wish.gap === undefined ? DEFAULT_RULES.gap : wish.gap;
        const first = wish.first === undefined ? 0 : wish.first;
        if (!isVariant(variant)) return answer('variante');
        if (!TURN_RULES.includes(turnRule)) return answer('zugregel');
        if (typeof gap !== 'boolean') return answer('abstandsregel');
        if (first !== -1 && !isPlayer(first)) return answer('startspieler');
        const starter = first === -1 ? (draw() < 0.5 ? 0 : 1) : first + 0;
        const rules = { variant: variant, turnRule: turnRule, gap: gap };
        begin(newGameState(rules, cleanNames(wish.names), starter));
        return answer('');
    }

    function rematch() {
        if (!phaseIs('ende')) return answer('phase');
        begin(newGameState(game.rules, game.names, 1 - game.first));
        return answer('');
    }

    // --- secret placement ---------------------------------------------------

    function acceptHandover() {
        if (!phaseIs('uebergabe')) return answer('phase');
        game.phase = 'aufstellung';
        history = [];
        edits = 0;
        return answer('');
    }

    /** '' if the placing player may edit the fleet now, otherwise a reason. */
    function editProblem() {
        if (!phaseIs('aufstellung')) return 'phase';
        return edits < EDIT_LIMIT ? '' : 'limit';
    }

    /** The same for one slot of the fleet. */
    function slotProblem(slot) {
        const problem = editProblem();
        if (problem !== '') return problem;
        return Number.isInteger(slot) && slot >= 0 && slot < game.roster.length ? '' : 'slot';
    }

    function changeFleet(ships) {
        const current = game.fleets[game.placing];
        if (sameShips(current, ships)) return;
        history.push(current);
        if (history.length > UNDO_LIMIT) history.shift();
        showFleet(ships);
    }

    function showFleet(ships) {
        game.fleets[game.placing] = ships;
        edits += 1;
    }

    function withShip(slot, ship) {
        const ships = game.fleets[game.placing].slice();
        ships[slot] = ship;
        return ships;
    }

    function checkShip(slot, r, c, vertical) {
        const problem = slotProblem(slot);
        if (problem !== '') return answer(problem, { cells: [], conflicts: [] });
        const map = occupancy(game.fleets[game.placing], slot, game.size, game.rules.gap);
        const found = inspect(game.roster[slot].length, r, c, Boolean(vertical), map, game.size);
        return answer(found.reason, {
            cells: found.cells,
            conflicts: conflictsOf(found, map, game.size)
        });
    }

    function placeShip(slot, r, c, vertical) {
        const checked = checkShip(slot, r, c, vertical);
        if (checked.ok) {
            changeFleet(withShip(slot, makeShip(game.roster[slot], r, c, Boolean(vertical))));
        }
        return checked;
    }

    function rotateShip(slot) {
        const problem = slotProblem(slot);
        if (problem !== '') return answer(problem, { cells: [], conflicts: [] });
        const ship = game.fleets[game.placing][slot];
        if (ship === null) {
            return answer('slot', { message: NOT_PLACED, cells: [], conflicts: [] });
        }
        // The nearest valid anchor wins; on equal distance the upper, then the left one.
        const map = occupancy(game.fleets[game.placing], slot, game.size, game.rules.gap);
        let best = null;
        let bestShift = Infinity;
        for (let r = 0; r < game.size; r += 1) {
            for (let c = 0; c < game.size; c += 1) {
                const shift = Math.abs(r - ship.r) + Math.abs(c - ship.c);
                if (shift >= bestShift) continue;
                if (inspect(ship.length, r, c, !ship.vertical, map, game.size).reason !== '') continue;
                best = { r: r, c: c };
                bestShift = shift;
            }
        }
        if (best !== null) return placeShip(slot, best.r, best.c, !ship.vertical);
        return Object.assign(checkShip(slot, ship.r, ship.c, !ship.vertical),
            { message: NO_ROOM_TO_ROTATE });
    }

    function removeShip(slot) {
        const problem = slotProblem(slot);
        if (problem !== '') return answer(problem);
        if (game.fleets[game.placing][slot] === null) return answer('slot', { message: NOT_PLACED });
        changeFleet(withShip(slot, null));
        return answer('');
    }

    function clearFleet() {
        const problem = editProblem();
        if (problem !== '') return answer(problem);
        changeFleet(game.roster.map(() => null));
        return answer('');
    }

    function randomFleet() {
        const problem = editProblem();
        if (problem !== '') return answer(problem);
        changeFleet(randomShips(game.roster, [], game.size, game.rules.gap, draw));
        return answer('');
    }

    function undo() {
        const problem = editProblem();
        if (problem !== '') return answer(problem);
        if (history.length === 0) return answer('verlauf');
        showFleet(history.pop());
        return answer('');
    }

    function confirmFleet() {
        if (!phaseIs('aufstellung')) return answer('phase');
        // Every accepted edit keeps the fleet valid, so only completeness is open.
        if (game.fleets[game.placing].includes(null)) return answer('unvollstaendig');
        game.phase = 'reinigung';
        history = [];
        edits = 0;
        return answer('');
    }

    function finishCleaning() {
        if (!phaseIs('reinigung')) return answer('phase');
        if (game.placing === 0) {
            game.phase = 'uebergabe';
            game.placing = 1;
        } else {
            game.phase = 'bereit';
            game.placing = -1;
        }
        return answer('');
    }

    function placementView() {
        if (!phaseIs('aufstellung')) return null;
        const ships = game.fleets[game.placing];
        return {
            player: game.placing,
            name: game.names[game.placing],
            size: game.size,
            gap: game.rules.gap,
            ships: game.roster.map(entry => {
                const ship = ships[entry.slot];
                return {
                    slot: entry.slot,
                    length: entry.length,
                    kind: entry.kind,
                    name: entry.name,
                    placed: ship !== null,
                    r: ship === null ? -1 : ship.r,
                    c: ship === null ? -1 : ship.c,
                    vertical: ship === null ? false : ship.vertical
                };
            }),
            complete: !ships.includes(null),
            canUndo: history.length > 0,
            revision: currentRevision()
        };
    }

    // --- battle -------------------------------------------------------------

    function startBattle() {
        if (!phaseIs('bereit')) return answer('phase');
        battle = openBattle(game);
        game.phase = 'gefecht';
        return answer('');
    }

    function fire(index, revision) {
        if (!phaseIs('gefecht')) return answer('phase', { result: null });
        if (revision !== currentRevision()) return answer('veraltet', { result: null });
        if (!isCell(index, game.size)) return answer('ungueltig', { result: null });
        if (battle.waters[1 - battle.turn].cells[index] !== 0) {
            return answer('beschossen', { result: null });
        }
        const entry = applyShot(game, battle, index + 0);
        game.shots.push([entry.shooter, entry.index]);
        if (battle.winner >= 0) game.phase = 'ende';
        return Object.assign(answer(''), entry, {
            turn: battle.winner >= 0 ? -1 : battle.turn,
            winner: battle.winner,
            revision: currentRevision()
        });
    }

    // --- public output --------------------------------------------------------

    function waterView(owner, size, roster) {
        const water = battle === null ? null : battle.waters[owner];
        const sunk = water === null ? [] : water.sunk;
        return {
            owner: owner,
            cells: water === null ? new Array(size * size).fill(0) : water.cells.slice(),
            sunkShips: sunk.map(ship => Object.assign({}, ship)),
            fleet: roster.map(entry => Object.assign({}, entry, {
                sunk: sunk.some(ship => ship.slot === entry.slot)
            })),
            remaining: roster.length - sunk.length
        };
    }

    function statsView(player) {
        const tally = battle === null ? { shots: 0, hits: 0 } : battle.tally[player];
        return {
            shots: tally.shots,
            hits: tally.hits,
            misses: tally.shots - tally.hits,
            accuracy: tally.shots === 0 ? 0 : Math.round(100 * tally.hits / tally.shots),
            sunk: battle === null ? 0 : battle.waters[1 - player].sunk.length
        };
    }

    function revealedFleet(owner) {
        return game.fleets[owner].map(ship => Object.assign({}, ship, {
            sunk: battle.waters[owner].sunk.includes(ship)
        }));
    }

    /** Without a game the view has the same shape and shows the default rules. */
    function publicView() {
        const rules = game === null ? DEFAULT_RULES : game.rules;
        const variant = VARIANTS[rules.variant];
        const roster = fleetOf(rules.variant);
        const log = battle === null ? [] : battle.log.map(entry => Object.assign({}, entry));
        return {
            phase: game === null ? 'leer' : game.phase,
            revision: currentRevision(),
            rules: {
                variant: variant.id,
                name: variant.name,
                size: variant.size,
                fleet: fleetOf(rules.variant),
                turnRule: rules.turnRule,
                gap: rules.gap
            },
            names: game === null ? cleanNames([]) : game.names.slice(),
            first: game === null ? -1 : game.first,
            turn: phaseIs('gefecht') ? battle.turn : -1,
            placing: game === null ? -1 : game.placing,
            waters: [waterView(0, variant.size, roster), waterView(1, variant.size, roster)],
            stats: [statsView(0), statsView(1)],
            log: log,
            last: log.length === 0 ? null : Object.assign({}, log[log.length - 1]),
            round: battle === null ? 0 : battle.round,
            winner: battle === null ? -1 : battle.winner,
            fleets: phaseIs('ende') ? [revealedFleet(0), revealedFleet(1)] : null
        };
    }

    function summary() {
        if (game === null) return 'Noch keine Partie';
        // Progress first, then whose turn it is; only public facts.
        switch (game.phase) {
        case 'uebergabe':
        case 'aufstellung':
            return 'Aufstellung, ' + game.names[game.placing] + ' am Zug';
        case 'reinigung':
            return 'Displayreinigung, ' + game.names[game.placing] + ' am Zug';
        case 'bereit':
            return 'Bereit zum Gefecht, ' + game.names[game.first] + ' am Zug';
        case 'gefecht':
            return shotCount(game.shots.length) + ', ' + game.names[battle.turn] + ' am Zug';
        default:
            return game.names[0] + ' gegen ' + game.names[1] + ', ' + game.names[battle.winner] + ' gewinnt nach '
                + game.shots.length + ' Schüssen';
        }
    }

    // --- save files -------------------------------------------------------------

    function serialize() {
        return writeSave(serial, game);
    }

    function restore(text) {
        const save = readSave(text);
        if (save.reason !== '') return answer(save.reason);
        // The revision rises (see SERIAL_LIMIT): a view from before the restore stays stale.
        const wanted = revisionOf(save.serial, save.game, 0);
        const unchanged = game === null && save.game === null;
        const newer = unchanged ? wanted >= currentRevision() : wanted > currentRevision();
        serial = newer ? save.serial : nextSerial(serial);
        game = save.game;
        battle = save.battle;
        history = [];
        edits = 0;
        return answer('');
    }

    return Object.freeze({
        newGame: newGame,
        rematch: rematch,
        acceptHandover: acceptHandover,
        placementView: placementView,
        checkShip: checkShip,
        placeShip: placeShip,
        rotateShip: rotateShip,
        removeShip: removeShip,
        undo: undo,
        clearFleet: clearFleet,
        randomFleet: randomFleet,
        confirmFleet: confirmFleet,
        finishCleaning: finishCleaning,
        startBattle: startBattle,
        fire: fire,
        publicView: publicView,
        summary: summary,
        serialize: serialize,
        restore: restore
    });
}
