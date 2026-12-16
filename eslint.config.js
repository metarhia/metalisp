'use strict';

const init = require('eslint-config-metarhia');

module.exports = [
  ...init,
  {
    files: ['metalisp.mjs'],
    languageOptions: {
      sourceType: 'module',
    },
  },
];
