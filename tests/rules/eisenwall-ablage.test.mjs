// IRON WALL: storage of the three profiles and of the shared save of duel and campaign.

import test from 'node:test';
import assert from 'node:assert/strict';
import * as Vault from '../../modules/ch.paperhub.panzerschlacht/rules/campaign/vault.mjs';
import { createProfile, readProfile, summaryOf, act } from '../../modules/ch.paperhub.panzerschlacht/rules/campaign/profile.mjs';
import { createMatch, restoreMatch } from '../../modules/ch.paperhub.panzerschlacht/rules/match.mjs';
import { buildSetup } from '../../modules/ch.paperhub.panzerschlacht/rules/campaign/missions.mjs';
import { createBattle, restoreBattle } from '../../modules/ch.paperhub.panzerschlacht/rules/campaign/battle.mjs';

const brief = profile => Object.assign(summaryOf(profile), { look: { type: 'keiler' } });
const fresh = (name, seed) => createProfile({ name, emblem: 'wolf', tank: 'keiler', difficulty: 'soldat' }, seed || 7);
const put = (vault, nr, profile) => Vault.putSlot(vault, nr, profile, brief(profile));
const open = (vault, nr) => Vault.openSlot(vault, nr, readProfile);
/** The way through the file: only what JSON knows remains there. */
const disk = vault => Vault.readVault(JSON.parse(JSON.stringify(Vault.vaultData(vault))));
const change = profile => act(profile, { type: 'umbenennen', uid: 1, name: 'Neuer Name' }).profile;

test('leere und fremde Daten ergeben eine leere Ablage', () => {
    for (const raw of [undefined, null, 0, 'text', [], {}, { slots: 'x' }, { slots: [1, 'a', []] }, { v: 1, last: 9, slots: [] }]) {
        const vault = Vault.readVault(raw);
        assert.deepEqual([vault.last, vault.slots, vault.newer], [0, [null, null, null], false], JSON.stringify(raw));
        assert.equal(Vault.hasSlots(vault), false);
        assert.equal(open(vault, 0).status, 'leer');
        assert.equal(Vault.briefOf(vault, 2), null);
    }
    assert.equal(Vault.readVault({ v: 2, slots: [] }).newer, true);
});

test('drei Profile nebeneinander, unabhängig voneinander', () => {
    let vault = Vault.readVault(null);
    ['Anna', 'Björn', 'WWWWWWWWWWWWWW'].forEach((name, nr) => { vault = disk(put(vault, nr, fresh(name, nr + 1))); });
    assert.equal(vault.last, 2);
    assert.deepEqual([0, 1, 2].map(nr => open(vault, nr).profile.name), ['Anna', 'Björn', 'WWWWWWWWWWWWWW']);
    assert.equal(Vault.briefOf(vault, 1).name, 'Björn');
    vault = disk(Vault.dropSlot(vault, 2));
    assert.deepEqual([vault.last, open(vault, 2).status, open(vault, 0).status], [0, 'leer', 'ok']);
    vault = Vault.dropSlot(Vault.dropSlot(vault, 0), 1);
    assert.equal(Vault.hasSlots(vault), false);
});

test('ein beschädigtes Profil fällt auf den vorigen Stand zurück', () => {
    const first = fresh('Anna'), second = change(first), third = act(second, { type: 'schwierigkeit', value: 'veteran' }).profile;
    const vault = put(put(put(Vault.readVault(null), 1, first), 1, second), 1, third);
    assert.equal(open(vault, 1).profile.difficulty, 'veteran');
    const broken = JSON.parse(JSON.stringify(Vault.vaultData(vault)));
    broken.slots[1].now = broken.slots[1].now.slice(0, 200);
    const answer = open(Vault.readVault(broken), 1);
    assert.equal(answer.status, 'sicherung');
    assert.deepEqual(answer.profile, second);
    // The next write does not displace the rescued state with the damaged one.
    const later = disk(put(answer.vault, 1, third));
    assert.deepEqual(open(later, 1).profile, third);
    later.slots[1].now = '';
    assert.deepEqual(open(later, 1).profile, second);
});

test('eine einzige geänderte Ziffer fällt auf, auch wenn das Profil lesbar bliebe', () => {
    const vault = put(Vault.readVault(null), 0, fresh('Anna'));
    vault.slots[0].now = vault.slots[0].now.replace('"money":600', '"money":999999');
    assert.notEqual(readProfile(vault.slots[0].now), null);
    assert.equal(open(vault, 0).status, 'defekt');
});

test('ein ganz beschädigter Platz bleibt erhalten und wird nicht als leer gemeldet', () => {
    const vault = disk(put(Vault.readVault(null), 0, fresh('Anna')));
    vault.slots[0].check += 1;
    const again = disk(vault);
    assert.equal(open(again, 0).status, 'defekt');
    assert.equal(Vault.hasSlots(again), true);
    assert.equal(again.slots[0].now, vault.slots[0].now);
    for (const slot of [{}, { now: 5 }, { now: '{}', check: 1 }]) assert.equal(open(Vault.readVault({ v: 1, slots: [slot] }), 0).status, 'defekt');
});

test('ein nicht mehr gültiges Profil mit richtiger Prüfzahl', () => {
    const good = put(Vault.readVault(null), 0, fresh('Anna'));
    const bad = Vault.putSlot(good, 0, Object.assign({}, fresh('Anna'), { money: -5 }), null);
    assert.equal(open(bad, 0).status, 'sicherung');
    assert.equal(Vault.briefOf(bad, 0), null);
});

test('Kurzangaben gelten nur vollständig', () => {
    const vault = put(Vault.readVault(null), 0, fresh('Anna'));
    for (const key of ['name', 'emblem', 'rank', 'won', 'total', 'look']) {
        const raw = JSON.parse(JSON.stringify(Vault.vaultData(vault)));
        delete raw.slots[0].brief[key];
        assert.equal(Vault.briefOf(Vault.readVault(raw), 0), null, key);
    }
});

// --- Save ---

const duel = () => createMatch({ names: ['Anna', 'Björn'] }, 5);

test('Schema 1 ist ein reines Duell', () => {
    const text = duel().serialize(), save = Vault.readSave(text, 1, 'Runde 1, Anna am Zug');
    assert.deepEqual([save.last, save.duel, save.campaign, save.duelLine], ['duell', text, null, 'Runde 1, Anna am Zug']);
    assert.notEqual(restoreMatch(save.duel), null);
    assert.equal(Vault.lineOf(save, Vault.readVault(null), ''), 'Runde 1, Anna am Zug');
});

test('Duell und Gefecht liegen nebeneinander', () => {
    const profile = fresh('Anna'), setup = buildSetup(profile, 'erste-spur', { uid: 1 }).setup, battle = createBattle(setup, 3);
    const save = Object.assign(Vault.emptySave(), {
        last: 'kampagne', duel: duel().serialize(), duelLine: 'Runde 1', campaign: { slot: 0, run: setup.run, owner: profile.seed, battle: battle.serialize() }
    });
    const again = Vault.readSave(Vault.packSave(save), 2, '');
    assert.deepEqual(again, save);
    assert.deepEqual(restoreBattle(again.campaign.battle).view(), battle.view());
    assert.deepEqual(restoreMatch(again.duel).view(), duel().view());
    const vault = put(Vault.readVault(null), 0, profile);
    assert.equal(Vault.lineOf(again, vault, 'Runde 1 von 20'), 'Kampagne: Runde 1 von 20');
    assert.equal(Vault.lineOf(Object.assign({}, again, { campaign: null }), vault, ''), 'Kampagne: Rang 1, 0 von ' + summaryOf(profile).total + ' Missionen');
    assert.equal(Vault.lineOf(Object.assign({}, again, { campaign: null }), Vault.readVault(null), ''), 'Kampagne');
});

test('unlesbare Stände, ein kaputter Teil reisst den anderen nicht mit', () => {
    for (const text of ['', '{', 'null', '[]', '{}', '{"v":3,"last":"duell"}', '{"v":2,"last":"schach"}', 5, null]) assert.equal(Vault.readSave(text, 2, ''), null, String(text));
    const good = { slot: 0, run: 1, owner: 7, battle: 'x' };
    for (const part of [5, {}, [], { slot: 3 }].concat(Object.keys(good).map(key => Object.assign({}, good, { [key]: null })))) {
        const save = Vault.readSave(JSON.stringify({ v: 2, last: 'duell', duel: 'text', duelLine: 'a', campaign: part }), 2, '');
        assert.deepEqual([save.duel, save.campaign], ['text', null], JSON.stringify(part));
    }
    const other = Vault.readSave(JSON.stringify({ v: 2, last: 'kampagne', duel: 5, campaign: good }), 2, '');
    assert.deepEqual([other.duel, other.campaign], [null, good]);
});

test('leer ist ein Stand nur, wenn sich nichts fortsetzen lässt', () => {
    const save = Vault.emptySave();
    assert.equal(Vault.isEmpty(save), true);
    assert.equal(Vault.isEmpty(Object.assign({}, save, { duel: 'x' })), false);
    assert.equal(Vault.isEmpty(Object.assign({}, save, { last: 'kampagne' })), false);
});

test('Absturz zwischen Profil und Spielstand: nie zweimal gebucht, nie dem Falschen', () => {
    const before = fresh('Anna', 11), setup = buildSetup(before, 'erste-spur', { uid: 1 }).setup, battle = createBattle(setup, 3);
    battle.giveUp();
    const save = Object.assign(Vault.emptySave(), { campaign: { slot: 0, run: setup.run, owner: before.seed, battle: battle.serialize() } });
    assert.equal(Vault.battleFor(save, 0, before), 'offen');
    const booked = act(before, { type: 'abrechnen', setup, tally: battle.view().tally, won: false });
    assert.ok(booked.ok, booked.message);
    // The profile is written, the save still contains the battle.
    assert.equal(Vault.battleFor(save, 0, booked.profile), 'gebucht');
    assert.equal(act(booked.profile, { type: 'abrechnen', setup, tally: battle.view().tally, won: false }).reason, 'doppelt');
    assert.equal(Vault.battleFor(save, 1, before), 'keins');
    assert.equal(Vault.battleFor(save, 0, fresh('Anna', 12)), 'fremd');
    const ahead = Object.assign({}, save, { campaign: Object.assign({}, save.campaign, { run: 5 }) });
    assert.equal(Vault.battleFor(ahead, 0, before), 'fremd');
});

test('die Eingaben bleiben unverändert', () => {
    const vault = put(Vault.readVault(null), 0, fresh('Anna')), text = JSON.stringify(vault);
    put(vault, 0, change(fresh('Anna')));
    Vault.dropSlot(vault, 0);
    open(vault, 0);
    assert.equal(JSON.stringify(vault), text);
});
