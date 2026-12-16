'use strict';

const arity =
  (min, max, fn) =>
  (...args) => {
    if (args.length < min || args.length > max) {
      throw new TypeError(`Wrong number of arguments: ${args.length}`);
    }
    return fn(...args);
  };

module.exports = { arity };
