// Static checks: the module must stay within ES2016 and use Swiss German texts.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { MODULE_URL } from './helpers.mjs';

/**
 * Splits source text into code (literals and comments blanked) and string literals.
 * A slash starts a regular expression after an operator, a bracket or a keyword.
 */
function dissect(source) {
    const token = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`|(?<=(?:[(,=:;!&|?<>+*%~^[{}-]|\b(?:return|typeof|case|do|else|in|of|void|delete|throw))\s*)\/(?![/*])(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n])+\/[a-z]*/g;
    const strings = [];
    const regexes = [];
    const code = source.replace(token, found => {
        if (found.startsWith('//') || found.startsWith('/*')) return ' ';
        if (found[0] === '/') {
            regexes.push(found);
            return '/x/';
        }
        strings.push(found.slice(1, -1));
        // Expressions inside template strings are code as well.
        const inner = found[0] === '`' ? (found.match(/\$\{[^}]*\}/g) || []).join(' ') : '';
        return "'' " + inner;
    });
    return { code, strings, regexes };
}

/** Spread and rest are allowed in arrays, calls and parameters, but not directly inside braces. */
function hasObjectSpread(code) {
    const open = [];
    for (const [token] of code.matchAll(/\.\.\.|[()[\]{}]/g)) {
        if (token === '...') {
            if (open[open.length - 1] === '{') return true;
        } else if ('([{'.includes(token)) open.push(token);
        else open.pop();
    }
    return false;
}

function detects(check, code) {
    return typeof check === 'function' ? check(code) : check.test(code);
}

// name: [pattern or function for code, examples that must be detected]
const FORBIDDEN = {
    'object spread or rest': [hasObjectSpread, 'const a = {b: 1, ...c};', 'const a = {...c};', 'const a = { b: f(x), ...c };',
        'const a = { cells: [], ...c };', 'const a = { b: list[0], ...c };', 'log.map(entry => ({ n: Number(entry.n), ...entry }))',
        'const {a, ...r} = b;', 'const [{ a, ...r }] = b;', 'function f({ a, ...r }) {}', 'f([1, { a: { b }, ...c }])', '`${f({ a: g(), ...b })}`'],
    // Whatever dissect() does not recognise as a regular expression stays in the code.
    'unrecognised regular expression': [/\(\?|\\/, 'if (a) /(?<year>x)/.test(b);', 'if (a) /\\p{L}/u.test(b);'],
    'async or await': [/\b(?:async|await)\b/, 'async function f() {}'],
    'private field': [/#[A-Za-z_]/, 'class A { #x = 1 }'],
    'class field': [/\bclass\b/, 'class A { x = 1 }'],
    'newer array or string method': [/\.(?:flat|flatMap|at|replaceAll|trimStart|trimEnd|trimLeft|trimRight|matchAll|findLast|findLastIndex|toSorted|toReversed|toSpliced|with|description|padEnd)\b/, 'list.flat()'],
    'newer Object function': [/\bObject\s*\.\s*(?:fromEntries|entries|values|hasOwn|groupBy|getOwnPropertyDescriptors)\b/, 'Object.fromEntries(x)'],
    'structuredClone': [/\bstructuredClone\b/, 'structuredClone(x)'],
    'BigInt': [/\bBigInt\b|\b\d+n\b/, 'const a = 10n;'],
    'optional chaining': [/\?\.(?!\d)/, 'a?.b'],
    'nullish or logical assignment': [/\?\?|\|\|=|&&=/, 'a ?? b'],
    'optional catch binding': [/\bcatch\s*\{/, 'try { f() } catch { }'],
    'console': [/\bconsole\b/, 'console.log(1)'],
    'timer': [/\b(?:setTimeout|setInterval|setImmediate|queueMicrotask|requestAnimationFrame|Promise)\b/, 'setTimeout(f, 1)'],
    'import': [/\bimport\b|\brequire\b/, "import fs from 'node:fs';"],
    'host object': [/\b(?:process|globalThis|window|document|Qt|Buffer|URL|Intl)\b/, 'process.exit()'],
    'numeric separator': [/\b\d+_\d/, 'const a = 1_000;'],
    'trailing comma in parameters': [/,\s*\)/, 'f(a, )'],
    'date or time': [/\b(?:Date|performance)\b/, 'Date.now()'],
    'dynamic code': [/\beval\b|\bFunction\b/, 'eval(x)']
};
const FORBIDDEN_REGEX = {
    'lookbehind': [/\(\?<[=!]/, '/(?<=a)b/'],
    'named group': [/\(\?<[A-Za-z]/, '/(?<year>x)/'],
    'dotAll or later flag': [/\/[a-z]*[sdv][a-z]*$/, '/a/s'],
    'unicode property': [/\\p\{/i, '/\\p{L}/u']
};

const files = readdirSync(new URL('.', MODULE_URL)).filter(name => /\.m?js$/.test(name));

test('the checks recognise every forbidden feature', () => {
    for (const [name, [check, ...examples]] of Object.entries(FORBIDDEN)) {
        assert.ok(examples.length > 0, name);
        for (const example of examples) assert.ok(detects(check, dissect(example).code), `${name}: ${example}`);
    }
    for (const [name, [pattern, example]] of Object.entries(FORBIDDEN_REGEX)) assert.match(example, pattern, name);
    for (const allowed of ["const a = [...b, c]; f(...d); /* async */ const t = 'await'; // console",
        'f({ a: [1, ...b] }, ...c);', '{ g(a, ...b); }', 'const h = { k: (...args) => [0, ...args] };', '{ const [a, ...b] = c; }',
        '`${f(...b)}`']) {
        for (const [name, [check]] of Object.entries(FORBIDDEN)) {
            assert.ok(!detects(check, dissect(allowed).code), `${name}: ${allowed}`);
        }
    }
});

test('regular expressions are collected wherever they start', () => {
    assert.deepEqual(dissect("x.replace(/a'b/g, 'c')").regexes, ["/a'b/g"]);
    for (const before of ['return ', 'return', 'a = ', 'a && ', 'a || ', '!', 'a ? ', '[', '{ ', '; ', '} ', 'a => ', 'typeof ', 'case ']) {
        assert.deepEqual(dissect(before + '/(?<year>[0-9]+)/.test(value);').regexes, ['/(?<year>[0-9]+)/'], before);
    }
    assert.deepEqual(dissect('const a = b / c + (d) / e[0] / 2; f = g / h;').regexes, [], 'divisions');
});

test('the rules folder contains the module', () => {
    assert.ok(files.includes('nordlot.mjs'));
});

for (const file of files) {
    const source = readFileSync(new URL(file, MODULE_URL), 'utf8');
    const { code, strings, regexes } = dissect(source);

    test(`${file} uses only ES2016`, () => {
        for (const [name, [check]] of Object.entries(FORBIDDEN)) assert.ok(!detects(check, code), name);
        for (const regex of regexes) {
            for (const [name, [pattern]] of Object.entries(FORBIDDEN_REGEX)) assert.doesNotMatch(regex, pattern, name);
        }
    });

    test(`${file} is plain UTF-8 with Swiss spelling`, () => {
        assert.notEqual(source.charCodeAt(0), 0xfeff, 'no byte order mark');
        assert.doesNotMatch(source, /[^\n\x20-\x7eäöüÄÖÜ]/, 'only ASCII and umlauts, no sharp s, no tabs');
        // Visible texts start with a capital letter or contain a space; codes do neither.
        const visible = strings.filter(text => /^[A-ZÄÖÜ]|\S \S/.test(text));
        assert.ok(visible.length > 30, 'the visible texts have been found');
        for (const text of visible) {
            const withoutException = text.replace(/aktuell/g, '');
            assert.doesNotMatch(withoutException, /ae|oe|ue/i, 'umlauts are written as umlauts: ' + text);
        }
    });
}
