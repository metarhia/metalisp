'use strict';

const { listp, head, tail } = require('./utils.js');
const { arity } = require('./operators/validate.js');
const { ARITHMETIC } = require('./operators/arithmetic.js');
const { COMPARISON } = require('./operators/comparison.js');

const OPERATORS = {
  eq: arity(2, 2, (a, b) => a === b),
  list: (...list) => (listp(list) ? list : null),
  car: arity(1, 1, (list) => (listp(list) ? head(list) : null)),
  cdr: arity(1, 1, (list) => (listp(list) ? tail(list) : null)),
  ...ARITHMETIC,
  ...COMPARISON,
};

module.exports = { OPERATORS };
