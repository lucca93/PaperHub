import test from 'node:test'
import assert from 'node:assert/strict'
import { translate } from '../../ui/PaperHub/i18n/english.mjs'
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
})

test('English keeps the dynamic values and falls back for unknown text', () => {
    assert.equal(translate('Akku: 9 %, lädt'), 'Battery: 9 %, charging')
    assert.equal(translate('Unlisted game text'), 'Unlisted game text')
    for (const [source, english] of Object.entries({ ...gamePatterns, ...patterns })) {
        const slots = text => (text.match(/%[1-9][0-9]*/g) || []).sort()
        assert.deepEqual(slots(english), slots(source), source)
    }
})
