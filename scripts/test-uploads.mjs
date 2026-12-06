// Load test credentials only into the test process.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';

function run(command, args) {
  const child = spawnSync(command, args, { stdio: 'inherit' });
  if (child.error) throw child.error;
  if (child.status !== 0) process.exit(child.status ?? 1);
}

loadEnvFile('.env.local');
for (const key of ['TEST_SITE_URL', 'TEST_EMAIL_A', 'TEST_EMAIL_B', 'TEST_PASSWORD_A', 'TEST_PASSWORD_B']) {
  if (!process.env[key]) throw new Error('Missing ' + key + ' in .env.local');
}
if (process.env.TEST_EMAIL_A.trim().toLowerCase() === process.env.TEST_EMAIL_B.trim().toLowerCase()) {
  throw new Error('Use two different student accounts.');
}
const health = await fetch(new URL('/api/health', process.env.TEST_SITE_URL), {signal: AbortSignal.timeout(8000)});
if (!health.ok || !(await health.json()).ready) throw new Error('Check campus readiness before running the upload test.');
const python = '.venv/bin/python';
if (!existsSync(python)) run('python3', ['-m', 'venv', '.venv']);
if (spawnSync(python, ['-c', 'import playwright.sync_api']).status !== 0) {
  run(python, ['-m', 'pip', 'install', 'playwright']);
}
run(python, ['-m', 'playwright', 'install', 'chromium']);
run(python, ['tests/staging.py']);
console.log('PASS: both students signed in. Notes and papers passed upload, retry, download, ownership and deletion checks.');
