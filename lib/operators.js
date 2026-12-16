'use strict';

const { listp, head, tail } = require('./utils.js');
const { arity } = require('./operators/validate.js');
const arithmetic = require('./operators/arithmetic.js');
const comparison = require('./operators/comparison.js');

module.exports = {
  eq: arity(2, 2, (a, b) => a === b),
  list: (...list) => (listp(list) ? list : null),
  car: arity(1, 1, (list) => (listp(list) ? head(list) : null)),
  cdr: arity(1, 1, (list) => (listp(list) ? tail(list) : null)),
  ...arithmetic,
  ...comparison,
};
