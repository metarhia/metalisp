'use strict';

const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const { evaluate, parse, tokenize } = require('..');

test('Evaluate arithmetic expressions', () => {
  const program = '(+ 2 (* x 5) (- y 2))';
  const context = { x: 3, y: 7 };
  const result = evaluate(program, context);
  const expected = 2 + 3 * 5 + (7 - 2);
  assert.strictEqual(result, expected, 'Arithmetic evaluation failed');
});

test('Evaluate equality (true)', () => {
  const program = '(eq 3 3)';
  const result = evaluate(program, {});
  const expected = true;
  assert.strictEqual(result, expected, 'Equality (true) evaluation failed');
});

test('Evaluate equality (false)', () => {
  const program = '(eq 3 4)';
  const result = evaluate(program, {});
  const expected = false;
  assert.strictEqual(result, expected, 'Equality (false) evaluation failed');
});

test('Evaluate list creation', () => {
  const program = '(list 7 3 1)';
  const result = evaluate(program, {});
  const expected = [7, 3, 1];
  assert.deepStrictEqual(result, expected, 'List creation failed');
});

test('Evaluate car (head of list)', () => {
  const program = '(car (list 7 3 1))';
  const result = evaluate(program, {});
  const expected = 7;
  assert.strictEqual(result, expected, 'car (head of list) failed');
});

test('Evaluate cdr (tail of list)', () => {
  const program = '(cdr (list 7 3 1))';
  const result = evaluate(program, {});
  const expected = [3, 1];
  assert.deepStrictEqual(result, expected, 'cdr (tail of list) failed');
});

test('Evaluate equality with t', () => {
  const program = '(eq (eq 3 3) t)';
  const result = evaluate(program, {});
  const expected = true;
  assert.strictEqual(result, expected, 'Equality with t failed');
});

test('Evaluate equality with nil', () => {
  const program = '(eq (eq 3 4) nil)';
  const result = evaluate(program, {});
  const expected = true;
  assert.strictEqual(result, expected, 'Equality with nil failed');
});

test('Evaluate multiple top-level forms', () => {
  const program = '(+ 1 2)\n(* 3 4)';
  const result = evaluate(program);
  const expected = 12;
  assert.strictEqual(result, expected, 'Multiple top-level forms failed');
});

test('Tokenize multiple top-level forms', () => {
  const program = fs.readFileSync(path.join(__dirname, 'example.lisp'), 'utf8');
  const result = tokenize(program);
  const expected = [
    ['layer', 'domain', ['aggregate', '"orderAggregate.js"']],
    ['layer', 'infrastructure', ['orderStore', '"memoryOrders.js"']],
    [
      'layer',
      'application',
      [
        'purchase',
        '"placeOrder.js"',
        ['order', 'domain.aggregate'],
        ['catalog', 'infrastructure.products'],
        ['orders', 'infrastructure.orderStore'],
      ],
    ],
    [
      'layer',
      'presentation',
      ['terminal', '"commandLine.js"', ['checkout', 'application.purchase']],
    ],
    ['entry', 'presentation.terminal'],
  ];
  assert.deepStrictEqual(
    result,
    expected,
    'Tokenize multiple top-level forms failed',
  );
});

test('Tokenize unbalanced closing parenthesis', () => {
  const program = '(a))(b)';
  const expected = { name: 'SyntaxError', message: 'Unexpected )' };
  assert.throws(() => tokenize(program), expected, 'Unbalanced ) failed');
});

test('Evaluate unknown operator', () => {
  const expected = { name: 'Error', message: 'Unknown operator: foo' };
  assert.throws(() => evaluate('(foo 1 2)'), expected);
  const inherited = { name: 'Error', message: 'Unknown operator: toString' };
  assert.throws(() => evaluate('(toString)'), inherited);
});

test('Tokenize unbalanced opening parenthesis', () => {
  const program = '(a (b)';
  const expected = { name: 'SyntaxError', message: 'Unexpected end of input' };
  assert.throws(() => tokenize(program), expected, 'Unbalanced ( failed');
});

test('Evaluate number syntax', () => {
  assert.strictEqual(evaluate('(+ 1.5e2 .5 +3 1. -4)'), 150.5);
  const context = { '0x10': 7, Infinity: 8 };
  assert.strictEqual(evaluate('0x10', context), 7);
  assert.strictEqual(evaluate('Infinity', context), 8);
});

test('Evaluate long token starting with digits in linear time', () => {
  const name = `${'1'.repeat(1000000)}x`;
  const result = evaluate(name, { [name]: 5 });
  assert.strictEqual(result, 5, 'Long token is not a variable');
});

test('Evaluate inherited names as variables', () => {
  const program = '(eq toString x)';
  const context = { toString: 5, x: 5 };
  const result = evaluate(program, context);
  assert.strictEqual(result, true, 'Inherited name is not a boolean');
});

test('Evaluate empty program', () => {
  assert.deepStrictEqual(tokenize(''), []);
  assert.deepStrictEqual(tokenize(' \n '), []);
  assert.strictEqual(evaluate(''), undefined);
});

test('Parse form without operator name', () => {
  const expected = { name: 'SyntaxError', message: 'Expected operator name' };
  assert.throws(() => evaluate('()'), expected);
  assert.throws(() => evaluate('((+) 1 2)'), expected);
});

test('Evaluate and translate wrong number of arguments', () => {
  const programs = [
    ['(mod 5)', 1],
    ['(mod 5 3 2)', 3],
    ['(rem)', 0],
    ['(incf)', 0],
    ['(decf 1 2 3)', 3],
    ['(1+)', 0],
    ['(1- 1 2)', 2],
    ['(eq 1)', 1],
    ['(car)', 0],
    ['(cdr (list 1) 2)', 2],
  ];
  for (const [program, count] of programs) {
    const message = `Wrong number of arguments: ${count}`;
    const expected = { name: 'TypeError', message };
    assert.throws(() => evaluate(program), expected, program);
  }
  const [tokens] = tokenize('(mod 5)');
  const expected = { message: 'Wrong number of arguments: 1' };
  assert.throws(() => parse(tokens).toJavaScript(), expected);
});
