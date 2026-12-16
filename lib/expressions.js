'use strict';

const OPERATORS = require('./operators.js');
const { arity } = require('./operators/validate.js');
const { toIdentifier, toParameters } = require('./identifier.js');

const BOOL = {
  t: true,
  nil: false,
  true: true,
  false: false,
};

const NUMBER = /^[+-]?(\d+(\.\d*)?|\.\d+)(e[+-]?\d+)?$/i;
const BIGINT = /^[+-]?\d+n$/;

const chain =
  (op) =>
  (...args) => {
    if (args.length < 2) return 'true';
    const pairs = args.slice(1).map((b, i) => `${args[i]}${op}${b}`);
    return `(${pairs.join('&&')})`;
  };

const atLeastOne =
  (fn) =>
  (...args) => {
    if (args.length === 0) throw new TypeError('Expected at least one number');
    return fn(args);
  };

const TRANSLATORS = {
  '+': (...args) => (args.length === 0 ? '0' : `(${args.join('+')})`),
  '*': (...args) => (args.length === 0 ? '1' : `(${args.join('*')})`),
  '-': atLeastOne((args) => {
    if (args.length === 1) return `(-${args[0]})`;
    return `(${args.join('-')})`;
  }),
  '/': atLeastOne((args) => {
    if (args.length === 1) return `(1/${args[0]})`;
    return `(${args.join('/')})`;
  }),
  mod: arity(2, 2, (a, b) => `(((${a}%${b})+${b})%${b})`),
  rem: arity(2, 2, (a, b) => `(${a}%${b})`),
  '=': chain('==='),
  '<': chain('<'),
  '>': chain('>'),
  '<=': chain('<='),
  '>=': chain('>='),
};

class Expression {
  constructor(type) {
    this.type = type;
  }

  get identifiers() {
    return this.collectIdentifiers(new Set());
  }

  collectIdentifiers(names) {
    return names;
  }

  toJavaScript() {
    const parameters = toParameters(this.identifiers);
    return `(${parameters.join(', ')}) => ${this.toExpression()}`;
  }
}

class BooleanExpression extends Expression {
  constructor(value) {
    super('boolean');
    if (!Object.hasOwn(BOOL, value)) {
      throw new Error(`Unknown boolean value: ${value}`);
    }
    this.value = BOOL[value];
  }

  interpret() {
    return this.value;
  }

  toExpression() {
    return `${this.value}`;
  }
}

class NumberExpression extends Expression {
  constructor(value) {
    super('number');
    this.value = parseFloat(value);
  }

  interpret() {
    return this.value;
  }

  toExpression() {
    return this.value < 0 ? `(${this.value})` : `${this.value}`;
  }
}

class BigIntExpression extends Expression {
  constructor(value) {
    super('bigint');
    this.value = BigInt(value.replace('n', ''));
  }

  interpret() {
    return this.value;
  }

  toExpression() {
    return this.value < 0n ? `(${this.value}n)` : `${this.value}n`;
  }
}

class VariableExpression extends Expression {
  constructor(name) {
    super('variable');
    this.name = name;
  }

  collectIdentifiers(names) {
    return names.add(this.name);
  }

  interpret(context) {
    if (!(this.name in context)) {
      throw new Error(`Variable "${this.name}" is not defined`);
    }
    return context[this.name];
  }

  toExpression() {
    return toIdentifier(this.name);
  }
}

class OperationExpression extends Expression {
  constructor(operator, operands) {
    super('operation');
    this.operator = operator;
    this.operands = operands;
  }

  collectIdentifiers(names) {
    for (const operand of this.operands) operand.collectIdentifiers(names);
    return names;
  }

  interpret(context) {
    const args = this.operands.map((x) => x.interpret(context));
    if (!Object.hasOwn(OPERATORS, this.operator)) {
      throw new Error(`Unknown operator: ${this.operator}`);
    }
    return OPERATORS[this.operator](...args);
  }

  toExpression() {
    if (!Object.hasOwn(TRANSLATORS, this.operator)) {
      throw new Error(`Cannot translate operator: ${this.operator}`);
    }
    const args = this.operands.map((x) => x.toExpression());
    return TRANSLATORS[this.operator](...args);
  }
}

const expressions = {
  number: NumberExpression,
  bigint: BigIntExpression,
  variable: VariableExpression,
  boolean: BooleanExpression,
  operation: OperationExpression,
};

const getExpressionClass = (token) => {
  if (Array.isArray(token)) return expressions.operation;
  if (NUMBER.test(token)) return expressions.number;
  if (BIGINT.test(token)) return expressions.bigint;
  if (Object.hasOwn(BOOL, token)) return expressions.boolean;
  return expressions.variable;
};

module.exports = {
  NumberExpression,
  BigIntExpression,
  VariableExpression,
  OperationExpression,
  BooleanExpression,
  BOOL,
  expressions,
  getExpressionClass,
};
