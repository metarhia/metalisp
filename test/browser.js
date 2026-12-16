'use strict';

const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const metalisp = require('..');
const { browserBundle } = require('../scripts/build.js');

const BUNDLE = path.join(__dirname, '..', 'metalisp.mjs');

test('Browser bundle is up to date', () => {
  const bundle = fs.readFileSync(BUNDLE, 'utf8');
  assert.strictEqual(bundle, browserBundle(), 'Run: npm run build');
});

test('Browser bundle has no platform dependencies', () => {
  const bundle = fs.readFileSync(BUNDLE, 'utf8');
  assert.doesNotMatch(bundle, /\brequire\(|\bmodule\.exports|^import /m);
});

test('Browser bundle exports the same public API', async () => {
  const browser = await import('../metalisp.mjs');
  assert.deepStrictEqual(
    Object.keys(browser).sort(),
    Object.keys(metalisp).sort(),
  );
  assert.deepStrictEqual(
    Object.keys(browser.OPERATORS),
    Object.keys(metalisp.OPERATORS),
  );
});

test('Browser bundle evaluates and translates programs', async () => {
  const { evaluate, parse, tokenize } = await import('../metalisp.mjs');
  const program = '(+ 2 (* unit-price 5) (- y 2))';
  assert.strictEqual(evaluate(program, { 'unit-price': 3, y: 7 }), 22);
  assert.strictEqual(evaluate('(gcd 20n 15n)'), 5n);
  assert.strictEqual(
    parse(tokenize(program)[0]).toJavaScript(),
    '(unitPrice, y) => (2+(unitPrice*5)+(y-2))',
  );
});
