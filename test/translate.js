'use strict';

const assert = require('node:assert');
const test = require('node:test');

const metavm = require('metavm');
const { tokenize, parse } = require('..');

test('Translate LISP to JavaScript', () => {
  const program = '(+ 2 (* x 5) (- y 2))';
  const [tokens] = tokenize(program);
  const src = parse(tokens).toJavaScript();
  const ms = metavm.createScript('Function', src);
  const f = ms.exports;
  assert.strictEqual(
    f.toString(),
    '(x, y) => (2+(x*5)+(y-2))',
    'Translation to JavaScript failed',
  );
  const result = f(3, 7);
  const expected = 22;
  assert.strictEqual(result, expected, 'Translated function failed');
});

test('Translate LISP operators with Common Lisp semantics', () => {
  const translate = (program) => parse(tokenize(program)[0]).toJavaScript();
  assert.strictEqual(translate('(- x)'), '(x) => (-x)');
  assert.strictEqual(translate('(/ x)'), '(x) => (1/x)');
  assert.strictEqual(translate('(- x -5)'), '(x) => (x-(-5))');
  assert.strictEqual(translate('(mod x y)'), '(x, y) => (((x%y)+y)%y)');
  assert.strictEqual(translate('(< x y z)'), '(x, y, z) => (x<y&&y<z)');
  assert.strictEqual(translate('(= x y)'), '(x, y) => (x===y)');
  const f = metavm.createScript('Mod', translate('(mod x y)')).exports;
  assert.strictEqual(f(-1, 5), 4);
  const expected = { message: 'Cannot translate operator: eq' };
  assert.throws(() => translate('(eq x y)'), expected);
});

test('Translate atoms to JavaScript', () => {
  const translate = (program) => parse(tokenize(program)[0]).toJavaScript();
  assert.strictEqual(translate('5'), '() => 5');
  assert.strictEqual(translate('x'), '(x) => x');
  assert.strictEqual(translate('t'), '() => true');
  assert.strictEqual(translate('nil'), '() => false');
});

test('Collect unique identifiers from nested operations', () => {
  const [tokens] = tokenize('(+ x (* y x 2) (- z (+ y t)))');
  const { identifiers } = parse(tokens);
  assert.deepStrictEqual(identifiers, new Set(['x', 'y', 'z']));
});

test('Translate LISP names to JavaScript identifiers', () => {
  const translate = (program) => parse(tokenize(program)[0]).toJavaScript();
  const cases = [
    ['order-total', 'orderTotal'],
    ['net-price-2', 'netPrice2'],
    ['sub_total$', 'sub_total$'],
    ['ціна-нетто', 'цінаНетто'],
    ['new', 'new$'],
  ];
  for (const [name, expected] of cases) {
    assert.strictEqual(translate(name), `(${expected}) => ${expected}`);
  }
  const src = translate('(* unit-price (- new old) unit-price)');
  assert.strictEqual(
    src,
    '(unitPrice, new$, old) => (unitPrice*(new$-old)*unitPrice)',
  );
  const f = metavm.createScript('Names', src).exports;
  assert.strictEqual(f(2, 5, 3), 8);
});

test('Translate unsupported names', () => {
  const translate = (program) => parse(tokenize(program)[0]).toJavaScript();
  for (const name of ['valid?', '*rate*', 'a.b', '-x', 'x-', 'a--b', '1x']) {
    const expected = { message: `Cannot translate identifier: ${name}` };
    assert.throws(() => translate(`(+ ${name} 1)`), expected, name);
  }
});

test('Translate conflicting names', () => {
  const message = 'Identifiers conflict in translation: a-b, aB';
  const [tokens] = tokenize('(+ a-b aB)');
  assert.throws(() => parse(tokens).toJavaScript(), { message });
});
