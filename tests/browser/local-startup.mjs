import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { chromium, expect } from '@playwright/test';

// Run in a scratch checkout. The archive mode records a synthetic project in
// that checkout's real SQLite database and deliberately restarts its launcher.
assert.equal(process.env.IRIS_SMOKE_DISPOSABLE, '1', 'Use a disposable, installed Iris checkout.');
const root = fileURLToPath(new URL('../../', import.meta.url));
const scratch = await mkdtemp(join(tmpdir(), 'iris-local-startup-'));
const archive = process.env.IRIS_SMOKE_ARCHIVE === '1';
const archiveToken = 'local-smoke-' + randomBytes(12).toString('hex');
const title = 'Local Launch Check ' + randomBytes(3).toString('hex').toUpperCase();
const processes = new Set();
const files = ['ui.html', 'plugin.js', 'poster-adapter/ui.html', 'references/raster-layouts.json'];
const hash = async () => Promise.all(files.map(async file =>
  createHash('sha256').update(await readFile(join(root, file))).digest('hex')));
const headers = token => ({ Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' });

async function port() {
  const socket = createServer();
  socket.listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const result = socket.address().port;
  await new Promise(resolve => socket.close(resolve));
  return result;
}

async function waitUntil(check, label, limit = 45_000) {
  const deadline = Date.now() + limit;
  while (Date.now() < deadline) {
    if (await check().catch(() => false)) return;
    await sleep(200);
  }
  throw Error('Timed out: ' + label);
}

async function response(url, options = {}) {
  return fetch(url, { ...options, signal: AbortSignal.timeout(1500) });
}

async function startedWith(httpPort, options = {}) {
  const base = 'http://127.0.0.1:' + httpPort;
  const cleanEnv = Object.fromEntries(['PATH', 'TMPDIR', 'LANG', 'WASP_CLI_JS', 'npm_config_cache']
    .filter(name => process.env[name]).map(name => [name, process.env[name]]));
  const env = { ...cleanEnv, HOME: scratch, STUDIO_PORT: String(httpPort), ...options };
  const child = spawn('npm', ['start'], { cwd: root, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  const record = { child, base, log: '', exit: once(child, 'exit') };
  for (const stream of [child.stdout, child.stderr]) stream.on('data', bytes => { record.log = (record.log + bytes).slice(-12000); });
  processes.add(record);
  try {
    await waitUntil(async () => {
      if (child.exitCode !== null) throw Error('Launcher stopped.');
      return (await response(base + '/studio/')).ok;
    }, 'Iris browser and studio startup');
    return record;
  } catch (error) {
    throw Error(error.message + '\n' + record.log.replace(/#key=[a-f0-9]+|(?<![a-f0-9])[a-f0-9]{48}(?![a-f0-9])/g, '[private key]'));
  }
}

async function shutDown(record) {
  if (!processes.delete(record)) return;
  try { process.kill(-record.child.pid, 'SIGTERM'); } catch { /* Already stopped. */ }
  await Promise.race([record.exit, sleep(5000)]);
  await waitUntil(async () => {
    try { await response(record.base + '/studio/'); return false; } catch { return true; }
  }, 'Iris listener shutdown', 5000);
}

const started = performance.now();
const before = await hash();
const mainPort = await port();
const noArchivePort = await port();
const options = archive ? { WASP_STUDIO_TOKEN: archiveToken } : process.env.IRIS_SMOKE_CLEAN_DEFAULT === '1' ? {} :
  { WASP_BACKEND_URL: 'http://127.0.0.1:' + noArchivePort };
const archiveApi = 'http://127.0.0.1:3002/studio-api';
const archiveBrowser = 'http://127.0.0.1:3003';
let browser;
try {
  const first = await startedWith(mainPort, options);
  console.log('Iris ready after ' + Math.round(performance.now() - started) + ' ms via npm start');
  const key = (await readFile(join(root, '.iris-session'), 'utf8')).trim();
  const rootStatus = await response(first.base + '/studio-status', { headers: headers(key) });
  assert.equal(rootStatus.status, 200);
  const status = await rootStatus.json();
  assert.equal(status.design, false);
  assert.equal(status.voice, false);

  if (archive) {
    await waitUntil(async () => {
      const result = await response(archiveApi + '/health', { headers: headers(archiveToken) });
      return result.ok && (await result.json()).storage === 'sqlite';
    }, 'token-protected Wasp archive', 120_000);
    assert.equal((await response(archiveApi + '/health')).status, 401);

    const second = await startedWith(await port(), options);
    await waitUntil(async () => second.log.includes('Wasp archive already running'), 'configured archive reused');
    await shutDown(second);
    assert.equal((await response(archiveApi + '/health', { headers: headers(archiveToken) })).status, 200);
    const wrongToken = await startedWith(await port(), { WASP_STUDIO_TOKEN: 'wrong-smoke-token' });
    await waitUntil(async () => wrongToken.log.includes('check that the studio and archive use the same WASP_STUDIO_TOKEN'), 'wrong token reported');
    assert.ok(!wrongToken.log.includes('Wasp archive already running'));
    await shutDown(wrongToken);
  } else {
    assert.equal((await response(first.base + '/archive/health', { headers: headers(key) })).status, 503);
    await waitUntil(async () => first.log.includes('Optional Wasp archive is offline'), 'local-only startup notice');
  }

  const binary = process.env.CHROMIUM_EXECUTABLE;
  browser = await chromium.launch(binary ? { executablePath: binary } : {});
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const remote = [];
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if ([first.base, archiveApi.split('/studio-api')[0], archiveBrowser].includes(url.origin)
        || ['data:', 'blob:'].includes(url.protocol)) return route.continue();
    remote.push(url.origin);
    return route.abort();
  });
  await page.goto(first.base + '/');
  await expect(page.locator('#build')).toBeVisible();
  await expect(page.getByRole('heading', { name: /Crew activity/ })).toBeVisible();
  const evidence = process.env.IRIS_START_PROOF_DIR;
  if (evidence) await page.screenshot({ path: join(evidence, 'local-iris-browser.png') });

  await page.goto(first.base + '/studio/#key=' + key);
  await page.getByRole('button', { name: 'Write a brief', exact: true }).click();
  await page.getByLabel('Design brief or change').fill('A landing page called ' + title);
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await page.getByRole('button', { name: 'Build plan', exact: true }).click();
  const preview = page.frameLocator('iframe[title="Delivered interface"]');
  await expect(preview.getByRole('heading', { name: title, exact: true })).toBeVisible();
  if (evidence) await page.screenshot({ path: join(evidence, 'local-iris-studio.png') });
  await page.reload();
  await expect(preview.getByRole('heading', { name: title, exact: true })).toBeVisible();

  if (archive) {
    const auth = headers(archiveToken);
    let row;
    await waitUntil(async () => {
      const result = await response(archiveApi + '/projects', { headers: auth });
      row = (await result.json()).projects?.find(item => item.title === title);
      return row?.revision === 1;
    }, 'studio synced the browser-generated archive manifest');
    const entry = archiveApi + '/projects/' + row.id;
    const saved = await (await response(entry, { headers: auth })).json();
    assert.equal(saved.project.versions[0].title, title);
    assert.ok(!JSON.stringify(saved).includes('<!doctype html>'));
    const conflict = await response(entry, { method:'PUT', headers:auth,
      body:JSON.stringify({ expectedRevision:0, project:saved.project }) });
    assert.equal(conflict.status, 409);
    await page.goto(archiveBrowser);
    await expect(page.getByRole('heading', { name: 'Decisions worth keeping.' })).toBeVisible();
    await expect(page.getByText(/Archive token enabled/)).toBeVisible();
    await expect(page.getByRole('link', { name: /Return to the design studio/ })).toHaveAttribute('href', first.base + '/studio/');
    if (evidence) await page.screenshot({ path: join(evidence, 'local-iris-archive.png') });

    await shutDown(first);
    await waitUntil(async () => {
      try { await response(archiveApi + '/health', { headers: auth }); return false; } catch { return true; }
    }, 'Wasp API process cleanup', 9000);
    await waitUntil(async () => {
      try { await response(archiveBrowser); return false; } catch { return true; }
    }, 'Wasp client process cleanup', 9000);
    const restarted = await startedWith(mainPort, options);
    await waitUntil(async () => {
      const result = await response(entry, { headers: auth });
      return result.ok && (await result.json()).revision === 1;
    }, 'SQLite entry persisted across launcher restart', 120_000);
    await shutDown(restarted);
    console.log('PASS optional token-protected SQLite archive: reuse, guarded sync, fallback, restart and shutdown');
  } else {
    await shutDown(first);
    const restarted = await startedWith(mainPort, options);
    await page.reload();
    await expect(preview.getByRole('heading', { name: title, exact: true })).toBeVisible();
    await shutDown(restarted);
    console.log('PASS no-credential Iris browser and studio: local build, kept draft, restart and shutdown');
  }
  assert.deepEqual(await hash(), before, 'Normal launch must not rewrite checked-in release assets');
  assert.deepEqual(remote, [], 'Local startup smoke must not contact external resources');
} finally {
  await browser?.close();
  await Promise.allSettled([...processes].map(shutDown));
  await rm(scratch, { recursive: true, force: true });
}
