const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { resolve } = require('node:path');
const root = resolve(__dirname, '..');
test('Nest HTTP/SQLite preference regression and snapshot round-trip', {timeout: 110000}, () => {
  const result = spawnSync(process.execPath, [
    resolve(root, 'node_modules/jest/bin/jest.js'), '--runInBand',
    '--runTestsByPath', 'src/modules/auth/services/normal-pattern.spec.ts',
    'src/modules/auth/services/seasonal-themes.spec.ts',
    'src/common/user-data/user-data.spec.ts',
  ], {cwd:root, encoding:'utf8', timeout:100000, windowsHide:true,
      env:{...process.env, NODE_ENV:'test'}});
  console.log(result.stdout || '');
  console.log(result.stderr || '');
  assert.equal(result.error, undefined);
  assert.equal(result.status, 0, 'Nest/SQLite tests failed');
});
