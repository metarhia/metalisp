'use strict';

const { getExpressionClass } = require('./expressions.js');

const TOKEN = /[()]|[^\s()]+/g;

const tokenize = (source) => {
  const forms = [];
  const parents = [];
  let current = forms;
  for (const token of source.match(TOKEN) ?? []) {
    if (token === '(') {
      const list = [];
      current.push(list);
      parents.push(current);
      current = list;
    } else if (token === ')') {
      if (parents.length === 0) throw new SyntaxError('Unexpected )');
      current = parents.pop();
    } else {
      current.push(token);
    }
  }
  if (parents.length > 0) throw new SyntaxError('Unexpected end of input');
  return forms;
};

const parse = (tokens) => {
  const Expression = getExpressionClass(tokens);
  if (!Array.isArray(tokens)) return new Expression(tokens);
  const operator = tokens[0];
  if (typeof operator !== 'string') {
    throw new SyntaxError('Expected operator name');
  }
  const operands = tokens.slice(1).map((operand) => parse(operand));
  return new Expression(operator, operands);
};

const evaluate = (input, context = {}) => {
  const forms = tokenize(input);
  let result;
  for (const form of forms) {
    result = parse(form).interpret(context);
  }
  return result;
};

module.exports = { tokenize, parse, evaluate };
