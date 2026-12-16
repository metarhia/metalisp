'use strict';

const { arity } = require('./validate.js');

const greatestCommon = (a, b) => {
  while (b !== 0) [a, b] = [b, a % b];
  return Math.abs(a);
};

const leastCommon = (a, b) => {
  if (a === 0 || b === 0) return 0;
  return Math.abs((a / greatestCommon(a, b)) * b);
};

const validateIntegers = (list) => {
  if (!list.every(Number.isInteger)) {
    throw new TypeError('Expected integer operands');
  }
};

const gcd = (...list) => {
  validateIntegers(list);
  return list.reduce(greatestCommon, 0);
};

const lcm = (...list) => {
  validateIntegers(list);
  return list.reduce(leastCommon, 1);
};

const addition = (...list) => {
  if (list.length === 0) return 0;
  return list.reduce((a, b) => a + b);
};

const subtraction = (...list) => {
  if (list.length === 0) throw new TypeError('Expected at least one number');
  if (list.length === 1) return -list[0];
  return list.reduce((a, b) => a - b);
};

const multiplication = (...list) => {
  if (list.length === 0) return 1;
  return list.reduce((a, b) => a * b);
};

const division = (...list) => {
  if (list.length === 0) throw new TypeError('Expected at least one number');
  if (list.length === 1) list.unshift(1);
  if (list.includes(0, 1)) throw new Error('Division by zero');
  return list.reduce((a, b) => a / b);
};

const modulo = (a, b) => {
  if (b === 0) throw new Error('Division by zero');
  return ((a % b) + b) % b;
};

const remainder = (a, b) => {
  if (b === 0) throw new Error('Division by zero');
  return a % b;
};

const isNumeric = (value) =>
  typeof value === 'number' || typeof value === 'bigint';

const numeric =
  (fn) =>
  (...list) => {
    if (!list.every(isNumeric)) {
      throw new TypeError('Expected numeric operands');
    }
    return fn(...list);
  };

const operators = {
  '+': addition,
  '-': subtraction,
  '*': multiplication,
  '/': division,
  mod: arity(2, 2, modulo),
  rem: arity(2, 2, remainder),
  incf: arity(1, 2, (a, b = 1) => a + b),
  decf: arity(1, 2, (a, b = 1) => a - b),
  '1+': arity(1, 1, (a) => a + 1),
  '1-': arity(1, 1, (a) => a - 1),
  gcd,
  lcm,
};

module.exports = Object.fromEntries(
  Object.entries(operators).map(([name, fn]) => [name, numeric(fn)]),
);
