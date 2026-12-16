'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { build } = require('metarhia-build');
const api = require('../metalisp.js');

const root = path.join(__dirname, '..');
const filename = 'metalisp.mjs';

// metarhia-build exports every shared helper, expose only the public names
const browserBundle = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'metalisp-build-'));
  try {
    for (const file of ['lib', 'build.json', 'package.json']) {
      fs.cpSync(path.join(root, file), path.join(dir, file), {
        recursive: true,
      });
    }
    build(dir);
    const code = fs.readFileSync(path.join(dir, filename), 'utf8');
    const start = code.lastIndexOf('\nexport {');
    if (start < 0) throw new Error('Browser bundle has no exports');
    const names = code
      .slice(start)
      .split('\n')
      .filter((line) => {
        const name = line.trim();
        return !name.endsWith(',') || Object.hasOwn(api, name.slice(0, -1));
      });
    return code.slice(0, start) + names.join('\n');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
};

if (require.main === module) {
  fs.writeFileSync(path.join(root, filename), browserBundle());
}

module.exports = { browserBundle };
