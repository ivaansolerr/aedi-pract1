const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const test = require('node:test');
const path = require('node:path');

const backendDir = path.resolve(__dirname, '..');
const production = {
  ...process.env,
  NODE_ENV: 'production',
  JWT_SECRET: 'secret-only-used-by-the-production-validation-test',
  DATABASE_URL: 'postgresql://test:test@postgres/test'
};

function loadEnv(overrides) {
  return spawnSync(process.execPath, ['-e', "require('./src/config/env')"], {
    cwd: backendDir,
    env: { ...production, ...overrides },
    encoding: 'utf8'
  });
}

test('producción exige un secreto explícito y una base persistente', () => {
  for (const secret of ['', 'dev-secret-change-me', 'demasiado-corto']) {
    const result = loadEnv({ JWT_SECRET: secret });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /JWT_SECRET/);
  }

  const result = loadEnv({ DATABASE_URL: '' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /DATABASE_URL/);
});

test('acepta los parámetros de producción y mantiene el arranque en memoria para desarrollo', () => {
  assert.equal(loadEnv().status, 0);
  assert.equal(loadEnv({ NODE_ENV: 'development', JWT_SECRET: '', DATABASE_URL: '' }).status, 0);
});
