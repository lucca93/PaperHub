import test from 'node:test'
import assert from 'node:assert/strict'
import { format, translate } from '../../ui/PaperHub/i18n/english.mjs'
import { patterns } from '../../ui/PaperHub/i18n/patterns.mjs'
import { patterns as gamePatterns } from '../../ui/PaperHub/i18n/game-patterns.mjs'

test('English catalog covers the hub and leaves language choices readable', () => {
    assert.equal(translate('Sprache'), 'Language')
    assert.equal(translate('Deutsch'), 'Deutsch')
    assert.equal(translate('English'), 'English')
    assert.equal(translate('Neue Partie'), 'New game')
})

test('Existing German save summaries display in English without a migration', () => {
    assert.equal(translate('Zug 12, Anna am Zug'), 'Turn 12, Anna to play')
    assert.equal(translate('Zug 12, Bauer am Zug'), 'Turn 12, Bauer to play')
    assert.equal(translate('Aufstellung, Person 1 am Zug'), 'Deployment, Player 1 to play')
    assert.equal(translate('Kampagne: Runde 2 von 8, Hanna am Zug'),
        'Campaign: Round 2 of 8, Hanna to play')
    assert.equal(translate('3 Hölzer übrig, Person 2 am Zug'), '3 matchsticks left, player 2 to play')
    assert.equal(translate('11 Schüsse, Bauer am Zug'), '11 shots, Bauer to play')
    assert.equal(translate('Noch kein Schuss, Spieler 2 am Zug'), 'No shots yet, Player 2 to play')
    assert.equal(translate('Bauer gegen Spieler 2, Bauer gewinnt nach 21 Schüssen'),
        'Bauer against Player 2, Bauer wins after 21 shots')
    assert.equal(translate('Partie 1 / 3, Zug 12, Bauer am Zug'), 'Game 1 / 3, Move 12, Bauer to play')
    assert.equal(translate('Bauer, Stufe 4'), 'Bauer, level 4')
    assert.equal(translate('Runde 2 von 8, Person 1 am Zug, Karte vom 29. Dezember 2026, 1 weitere Partie'),
        'Round 2/8, Player 1 to play, Map of 29 Dec 2026 · +1 game')
    assert.equal(translate('Letzte Partie: Bauer und Anna gewinnen mit 82 Punkten'),
        'Last game: Bauer and Anna win with 82 points')
    assert.equal(translate('Die geteilte Handelsroute Weiler–Dorf über 3 Plättchen bringt 1 Punkt und 1 Gold.'),
        'Shared trade route Hamlet–Village across 3 tiles earns 1 point and 1 gold.')
})

test('Translated templates keep display values and non-breaking characters intact', () => {
    assert.equal(format('Tablet an %1 übergeben', ['Bauer'], true), 'Pass the tablet to Bauer')
    assert.equal(format('Tablet an %1 übergeben', ['Bauer'], false), 'Tablet an Bauer übergeben')
    assert.equal(translate('Zug\u00a012, Anna\u2011Maria am Zug'), 'Turn 12, Anna\u2011Maria to play')
    assert.equal(translate('Pause · Flugzeug\u2011Experimental'), 'Pause · Flugzeug\u2011Experimental')
    assert.equal(translate('Schiffe versenken · Zug\u00a012, Anna am Zug'), 'Battleship · Turn 12, Anna to play')
})

test('English keeps the dynamic values and falls back for unknown text', () => {
    assert.equal(translate('Akku: 9 %, lädt'), 'Battery: 9 %, charging')
    assert.equal(translate('Unlisted game text'), 'Unlisted game text')
    for (const [source, english] of Object.entries({ ...gamePatterns, ...patterns })) {
        const slots = text => (text.match(/%[1-9][0-9]*/g) || []).sort()
        assert.deepEqual(slots(english), slots(source), source)
    }
})

test('English separates fitting, removing and upgrading equipment', () => {
    assert.equal(translate('Zur Werkstatt'), 'Workshop')
    assert.equal(translate('Teil ausbauen'), 'Remove part')
    assert.equal(translate('Ausbauen'), 'Upgrade')
    assert.equal(translate('Gestellter Panzer'), 'Loan tank')
    assert.equal(translate('Sichere hier deine jetzige Ausstattung: Tippe auf einen freien Platz.'),
        'Tap an empty slot to save your current loadout.')
})

test('English translates composed game instructions and resource lists', () => {
    assert.equal(translate('Flugzeugträger: Tippe auf das Feld für das linke Ende.'),
        'Aircraft carrier: Tap the square for the left end.')
    assert.equal(translate('Ziehen beide je 50 Mal, ohne einen Bauern zu bewegen oder zu schlagen, ist die Partie unentschieden.'),
        'The game is drawn after 50 moves by each player without a pawn move or capture.')
    assert.equal(translate('Burgen kosten dich 1 Holz, 1 Stein und 1 Gold weniger.'),
        'Castles cost you 1 wood, 1 stone and 1 gold less.')
    assert.equal(translate('Bauplan: Ärmelschild und Händlerkiepe'),
        "Blueprint: Arm shield and Peddler's basket")
    assert.equal(translate('Je Tag jetzt: 4 Energiezellen'), 'Per day now: 4 energy cells')
    assert.equal(translate('6, 8, 10 oder 12'), '6, 8, 10 or 12')
    assert.equal(translate('Vorrat · 24'), 'Stock · 24')
})
