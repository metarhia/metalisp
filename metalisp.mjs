// utils.js

const listp = (list) => Array.isArray(list) && list.length > 0;
const head = (list) => list[0];
const tail = (list) => list.slice(1);

// identifier.js

const RESERVED = new Set(
  [
    'arguments await break case catch class const continue debugger default',
    'delete do else enum eval export extends false finally for function if',
    'implements import in instanceof interface let new null package private',
    'protected public return static super switch this throw true try typeof',
    'var void while with yield',
  ]
    .join(' ')
    .split(' '),
);

const HYPHEN = /(?!^)-([\p{L}\d])/gu;
const IDENTIFIER = /^[\p{ID_Start}$_][\p{ID_Continue}$]*$/u;

const toIdentifier = (name) => {
  const id = name.replace(HYPHEN, (_, char) => char.toUpperCase());
  if (!IDENTIFIER.test(id)) {
    throw new Error(`Cannot translate identifier: ${name}`);
  }
  return RESERVED.has(id) ? `${id}$` : id;
};

const toParameters = (names) => {
  const parameters = new Map();
  for (const name of names) {
    const id = toIdentifier(name);
    if (parameters.has(id)) {
      const conflict = `${parameters.get(id)}, ${name}`;
      throw new Error(`Identifiers conflict in translation: ${conflict}`);
    }
    parameters.set(id, name);
  }
  return Array.from(parameters.keys());
};

// operators/validate.js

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

// operators/arithmetic.js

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

// operators/comparison.js

const validate = (values) => {
  if (values.length === 0) {
    throw new TypeError('Expected at least one number');
  }
  validateNumeric(values);
  if (values.some(Number.isNaN)) {
    throw new TypeError('Expected numeric operands');
  }
};

const compare =
  (predicate) =>
  (...values) => {
    validate(values);
    for (let i = 1; i < values.length; i++) {
      if (!predicate(values[i - 1], values[i])) return false;
    }
    return true;
  };

const distinct = (...values) => {
  validate(values);
  return new Set(values).size === values.length;
};

const COMPARISON = {
  '=': compare((a, b) => a === b),
  '>': compare((a, b) => a > b),
  '<': compare((a, b) => a < b),
  '>=': compare((a, b) => a >= b),
  '<=': compare((a, b) => a <= b),
  '/=': distinct,
};

// operators.js

const OPERATORS = {
  eq: arity(2, 2, (a, b) => a === b),
  list: (...list) => (listp(list) ? list : null),
  car: arity(1, 1, (list) => (listp(list) ? head(list) : null)),
  cdr: arity(1, 1, (list) => (listp(list) ? tail(list) : null)),
  ...ARITHMETIC,
  ...COMPARISON,
};

// expressions.js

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

const collectIdentifiers = ({ name, operands = [] }, names = new Set()) => {
  if (name) names.add(name);
  for (const operand of operands) collectIdentifiers(operand, names);
  return names;
};

class Expression {
  constructor(type) {
    this.type = type;
  }

  get identifiers() {
    return collectIdentifiers(this);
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

// parser.js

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

export {
  listp,
  head,
  tail,
  OPERATORS,
  NumberExpression,
  BigIntExpression,
  VariableExpression,
  OperationExpression,
  BooleanExpression,
  BOOL,
  expressions,
  getExpressionClass,
  tokenize,
  parse,
  evaluate,
};
