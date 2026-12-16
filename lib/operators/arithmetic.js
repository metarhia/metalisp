'use strict';

const { arity, validateNumeric } = require('./validate.js');

const one = (value) => (typeof value === 'bigint' ? 1n : 1);

const isZero = (value) => value === 0 || value === 0n;

const isInteger = (value) =>
  typeof value === 'bigint' || Number.isInteger(value);

const absolute = (value) => {
  if (typeof value === 'number') return Math.abs(value);
  return value < 0n ? -value : value;
};

const greatestCommon = (a, b) => {
  while (!isZero(b)) [a, b] = [b, a % b];
  return absolute(a);
};

const leastCommon = (a, b) => {
  if (isZero(b)) return absolute(b);
  return absolute((a / greatestCommon(a, b)) * b);
};

const validateIntegers = (list) => {
  if (!list.every(isInteger)) {
    throw new TypeError('Expected integer operands');
  }
};

const gcd = (...list) => {
  validateIntegers(list);
  if (list.length === 0) return 0;
  return list.reduce(greatestCommon, list[0]);
};

const lcm = (...list) => {
  validateIntegers(list);
  if (list.length === 0) return 1;
  return list.reduce(leastCommon, list[0]);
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

const divide = (a, b) => {
  if (isZero(b)) throw new Error('Division by zero');
  return a / b;
};

const division = (...list) => {
  if (list.length === 0) throw new TypeError('Expected at least one number');
  if (list.length === 1) return divide(1, list[0]);
  return list.reduce(divide);
};

const remainder = (a, b) => {
  if (isZero(b)) throw new Error('Division by zero');
  return a % b;
};

const modulo = (a, b) => (remainder(a, b) + b) % b;

const numeric =
  (fn) =>
  (...list) => {
    validateNumeric(list);
    return fn(...list);
  };

const operations = {
  '+': addition,
  '-': subtraction,
  '*': multiplication,
  '/': division,
  mod: arity(2, 2, modulo),
  rem: arity(2, 2, remainder),
  incf: arity(1, 2, (a, b = one(a)) => a + b),
  decf: arity(1, 2, (a, b = one(a)) => a - b),
  '1+': arity(1, 1, (a) => a + one(a)),
  '1-': arity(1, 1, (a) => a - one(a)),
  gcd,
  lcm,
};

const ARITHMETIC = Object.fromEntries(
  Object.entries(operations).map(([name, fn]) => [name, numeric(fn)]),
);

module.exports = { ARITHMETIC };
