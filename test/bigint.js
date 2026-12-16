'use strict';

const assert = require('node:assert');
const test = require('node:test');

const metavm = require('metavm');
const { evaluate, parse, tokenize } = require('..');

const translate = (program) => parse(tokenize(program)[0]).toJavaScript();

test('Evaluate bigint literals', () => {
  assert.strictEqual(evaluate('5n'), 5n);
  assert.strictEqual(evaluate('-5n'), -5n);
  assert.strictEqual(evaluate('+5n'), 5n);
  assert.strictEqual(evaluate('(+ 9007199254740993n 1n)'), 9007199254740994n);
  assert.strictEqual(evaluate('1.5n', { '1.5n': 7 }), 7);
});

test('Evaluate arithmetic operators on bigint', () => {
  const context = { x: -7n, y: 5n };
  const cases = {
    '(+ x y 1n)': -1n,
    '(- x)': 7n,
    '(- x y)': -12n,
    '(* x y)': -35n,
    '(/ x y)': -1n,
    '(mod x y)': 3n,
    '(rem x y)': -2n,
    '(incf x)': -6n,
    '(incf x y)': -2n,
    '(decf x)': -8n,
    '(decf x y)': -12n,
    '(1+ x)': -6n,
    '(1- x)': -8n,
  };
  for (const [program, expected] of Object.entries(cases)) {
    assert.strictEqual(evaluate(program, context), expected, program);
  }
});

test('Evaluate gcd and lcm on bigint', () => {
  const cases = {
    '(gcd -20n)': 20n,
    '(gcd 20n -10n 5n)': 5n,
    '(gcd 5n 0n)': 5n,
    '(gcd 0n 0n)': 0n,
    '(lcm -20n)': 20n,
    '(lcm 4n -6n 10n)': 60n,
    '(lcm 5n 0n)': 0n,
    '(lcm 0n 5n)': 0n,
    '(lcm 0n 0n)': 0n,
  };
  for (const [program, expected] of Object.entries(cases)) {
    assert.strictEqual(evaluate(program), expected, program);
  }
});

test('Evaluate comparison operators on bigint', () => {
  const cases = {
    '(= 9007199254740993n 9007199254740993n)': true,
    '(= 9007199254740993n 9007199254740992n)': false,
    '(< 1n 2n 3n)': true,
    '(> 1n 2n)': false,
    '(<= 1n 1n)': true,
    '(>= 1n 2n)': false,
    '(/= 1n 2n 1n)': false,
    '(/= 1n 2n 3n)': true,
  };
  for (const [program, expected] of Object.entries(cases)) {
    assert.strictEqual(evaluate(program), expected, program);
  }
});

test('Evaluate bigint division by zero', () => {
  const expected = { name: 'Error', message: 'Division by zero' };
  for (const program of ['(/ 5n 0n)', '(/ 0n)', '(mod 5n 0n)', '(rem 5n 0n)']) {
    assert.throws(() => evaluate(program), expected, program);
  }
});

test('Evaluate mixed number and bigint operands', () => {
  const message = 'Cannot mix number and bigint operands';
  const expected = { name: 'TypeError', message };
  for (const operator of ['+', '-', '*', '/', 'mod', 'gcd', '=', '<', '/=']) {
    const program = `(${operator} 2n 1)`;
    assert.throws(() => evaluate(program), expected, program);
  }
});

test('Translate bigint literals to JavaScript', () => {
  assert.strictEqual(translate('(+ x 5n -2n)'), '(x) => (x+5n+(-2n))');
  const f = metavm.createScript('BigInt', translate('(* x 5n)')).exports;
  assert.strictEqual(f(2n), 10n);
});
