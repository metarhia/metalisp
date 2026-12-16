'use strict';

const arity =
  (min, max, fn) =>
  (...args) => {
    if (args.length < min || args.length > max) {
      throw new TypeError(`Wrong number of arguments: ${args.length}`);
    }
    return fn(...args);
  };

const isNumeric = (value) =>
  typeof value === 'number' || typeof value === 'bigint';

const validateNumeric = (list) => {
  if (!list.every(isNumeric)) throw new TypeError('Expected numeric operands');
  const type = typeof list[0];
  if (!list.every((value) => typeof value === type)) {
    throw new TypeError('Cannot mix number and bigint operands');
  }
};

module.exports = { arity, validateNumeric };
