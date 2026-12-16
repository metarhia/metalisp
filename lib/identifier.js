'use strict';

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

module.exports = { toIdentifier, toParameters };
