export type List = Array<unknown>;
export type Value = number | bigint | string | boolean;
export type Result = List | Value | null;
export type Operator = (...list: List) => Result;
export type LispContext = Record<string, unknown>;

export function listp(list: unknown): boolean;
export function head(list: List): Result;
export function tail(list: List): List;

export const OPERATORS: Record<string, Operator>;

export const BOOL: Record<string, boolean>;

export interface Expression {
  readonly type: string;
  readonly identifiers: Set<string>;
  interpret(context: LispContext): Result;
  toExpression(): string;
  toJavaScript(): string;
}

export class BooleanExpression implements Expression {
  readonly type: 'boolean';
  readonly identifiers: Set<string>;
  value: boolean;
  constructor(value: string);
  interpret(context?: LispContext): boolean;
  toExpression(): string;
  toJavaScript(): string;
}

export class NumberExpression implements Expression {
  readonly type: 'number';
  readonly identifiers: Set<string>;
  value: number;
  constructor(value: number | string);
  interpret(context?: LispContext): number;
  toExpression(): string;
  toJavaScript(): string;
}

export class BigIntExpression implements Expression {
  readonly type: 'bigint';
  readonly identifiers: Set<string>;
  value: bigint;
  constructor(value: string);
  interpret(context?: LispContext): bigint;
  toExpression(): string;
  toJavaScript(): string;
}

export class VariableExpression implements Expression {
  readonly type: 'variable';
  readonly identifiers: Set<string>;
  name: string;
  constructor(name: string);
  interpret(context: LispContext): Result;
  toExpression(): string;
  toJavaScript(): string;
}

export class OperationExpression implements Expression {
  readonly type: 'operation';
  readonly identifiers: Set<string>;
  operator: string;
  operands: Array<Expression>;
  constructor(operator: string, operands: Array<Expression>);
  interpret(context: LispContext): Result;
  toExpression(): string;
  toJavaScript(): string;
}

export const expressions: {
  number: typeof NumberExpression;
  bigint: typeof BigIntExpression;
  variable: typeof VariableExpression;
  boolean: typeof BooleanExpression;
  operation: typeof OperationExpression;
};

export function getExpressionClass(
  token: string | List,
): (typeof expressions)[keyof typeof expressions];
export function parse(tokens: string | List): Expression;
export function tokenize(source: string): Array<string | List>;
export function evaluate(
  input: string,
  context?: LispContext,
): Result | undefined;
