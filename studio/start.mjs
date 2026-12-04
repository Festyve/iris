import { spawn } from 'node:child_process';
import { access } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';
import { openStudio } from './launch-browser.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const archiveRoot = join(root, 'wasp-studio');
const platform = process.platform;
const children = new Set();
let stopping = false;

function stop() {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (child.exitCode !== null || child.signalCode !== null || !child.pid) continue;
    if (platform === 'win32') { child.kill('SIGTERM'); continue; }
    // Wasp starts a compiler, watcher and web client. Stop the whole
    // child process group, not any service we found already running.
    try { process.kill(-child.pid, 'SIGTERM'); } catch { child.kill('SIGTERM'); }
  }
}

for (const [signal, code] of [['SIGINT', 130], ['SIGTERM', 143]]) {
  process.on(signal, () => { process.exitCode = code; stop(); });
}

function launch(command, args, options = {}) {
  const child = spawn(command, args, { cwd: root, stdio: 'inherit', detached: platform !== 'win32', ...options });
  children.add(child);
  return new Promise((resolve, reject) => {
    child.once('error', error => { children.delete(child); reject(error); });
    child.once('exit', (code, signal) => { children.delete(child); resolve({ code, signal }); });
  });
}

async function build(args) {
  if (stopping) return;
  const result = await launch(process.execPath, args);
  if (!stopping && result.code !== 0) throw Error('Build failed: ' + args.join(' ') + ' (' + (result.signal || result.code) + ')');
}

async function available(path) {
  try { await access(path); return true; } catch { return false; }
}

async function probe(origin, path, inspect, headers) {
  try {
    const response = await fetch(new URL(path, origin), {
      headers, redirect: 'error', signal: AbortSignal.timeout(1200),
    });
    if (!response.ok) return { status: 'other', code: response.status };
    try { return { status: await inspect(response) ? 'ready' : 'other', code: response.status }; }
    catch { return { status: 'other', code: response.status }; }
  } catch (error) {
    // Only a refused connection proves there is room to start a service. A
    // slow or wrong listener should not cause a second process on that port.
    return { status: error.cause?.code === 'ECONNREFUSED' ? 'absent' : 'unknown' };
  }
}

async function startArchive(studioOrigin) {
  let archiveOrigin;
  try {
    archiveOrigin = new URL(process.env.WASP_BACKEND_URL || 'http://127.0.0.1:3002');
    if (archiveOrigin.protocol !== 'http:' || !['localhost', '127.0.0.1', '[::1]'].includes(archiveOrigin.hostname)
        || archiveOrigin.username || archiveOrigin.password || archiveOrigin.pathname !== '/' || archiveOrigin.search || archiveOrigin.hash) throw Error();
  } catch {
    console.warn('Optional Wasp archive: WASP_BACKEND_URL must be a loopback HTTP origin. Studio saves stay in this browser.');
    return;
  }
  const headers = process.env.WASP_STUDIO_TOKEN ? { Authorization: 'Bearer ' + process.env.WASP_STUDIO_TOKEN } : {};
  const status = await probe(archiveOrigin, '/studio-api/health', async response => {
    const body = await response.json();
    return body.provider === 'wasp' && body.status === 'ready' && body.storage === 'sqlite' && Number.isInteger(body.projects);
  }, headers);
  if (stopping) return;
  if (status.status === 'ready') {
    console.log('Wasp archive already running at ' + archiveOrigin.origin + '.');
    return;
  }
  if (status.status === 'other' || status.status === 'unknown') {
    console.warn(status.code === 401
      ? 'Optional Wasp archive: check that the studio and archive use the same WASP_STUDIO_TOKEN. Local saves still work.'
      : 'Optional Wasp archive did not pass its health check. Check the configured loopback port; local saves still work.');
    return;
  }
  if (archiveOrigin.port !== '3002' || platform === 'win32' ||
      !await available(join(archiveRoot, '.wasp/out/db/schema.prisma'))) {
    console.log('Optional Wasp archive is offline. See wasp-studio/README.md to enable it; studio saves stay in this browser.');
    return;
  }
  if (stopping) return;
  // Do not expose model, sound, or other service credentials to Wasp.
  const env = Object.fromEntries(['HOME', 'USER', 'LOGNAME', 'TMPDIR', 'LANG', 'TERM', 'WASP_STUDIO_TOKEN', 'WASP_CLI_JS', 'npm_config_cache']
    .filter(name => process.env[name]).map(name => [name, process.env[name]]));
  env.PATH = dirname(process.execPath) + ':' + process.env.PATH;
  env.REACT_APP_IRIS_STUDIO_URL = new URL('/studio/', studioOrigin).href;
  launch('sh', ['start-local.sh'], { cwd: archiveRoot, env }).then(({ code }) => {
    if (code && !stopping) console.warn('Optional Wasp archive stopped. Studio saves stay in this browser.');
  }).catch(() => {
    if (!stopping) console.warn('Could not start the optional Wasp archive. Studio saves stay in this browser.');
  });
}

async function main() {
  const portText = process.env.STUDIO_PORT || '4739';
  const port = Number(portText);
  if (!/^\d+$/.test(portText) || !Number.isInteger(port) || port < 1 || port > 65535) throw Error('STUDIO_PORT must be an integer from 1 to 65535.');
  const studioOrigin = 'http://127.0.0.1:' + port;
  const inspectStudio = response => response.text().then(html => html.includes('name="iris-surface" content="studio"') || html.includes('Second Cursor'));
  const requestedOpen = process.argv.includes('--open');
  const open = async () => {
    if (!requestedOpen || stopping) return;
    try { await openStudio(port); }
    catch { console.log('Open Iris Studio at ' + studioOrigin + '/studio/ in your browser.'); }
  };
  async function openWhenReady() {
    if (!requestedOpen) return;
    const deadline = Date.now() + 15000;
    while (!stopping && Date.now() < deadline) {
      if ((await probe(studioOrigin, '/studio/', inspectStudio)).status === 'ready') return open();
      await sleep(200);
    }
    if (!stopping) console.log('When startup finishes, open ' + studioOrigin + '/studio/.');
  }
  async function reuse() {
    const status = await probe(studioOrigin, '/studio/', inspectStudio);
    if (status.status === 'ready') {
      console.log('Studio already running at ' + studioOrigin + '/studio/. Use its printed session link for integrations.');
      return true;
    }
    if (status.status !== 'absent') throw Error('Studio port ' + port + ' is already in use or unresponsive. Choose another STUDIO_PORT.');
    return false;
  }
  if (await reuse()) return open();
  if (stopping) return;
  if (!await available(join(root, 'node_modules/vite/bin/vite.js'))) throw Error('Install the studio dependencies with npm ci first.');
  // Browser and Figma release assets are checked in. The full raster rebuild is
  // a developer action, not a requirement to open a released copy of Iris.
  const release = ['ui.html', 'plugin.js', 'poster-adapter/ui.html'];
  if (!(await Promise.all(release.map(file => available(join(root, file))))).every(Boolean)) {
    console.log('Preparing missing Iris browser and Figma release assets…');
    await build(['build.mjs']);
  } else if (process.env.ELEVENLABS_API_KEY && !await available(join(root, 'voice.bundle.js'))) {
    try { await build(['studio/build-voice.mjs']); }
    catch {
      if (!stopping) console.warn('Optional voice bundle could not be built. Iris will still open; run npm run build to retry voice.');
    }
  }
  await build(['node_modules/vite/bin/vite.js', 'build']);
  if (stopping) return;
  const alreadyRunning = await reuse();
  if (alreadyRunning) return open();
  if (stopping) return;

  // Environment files have already been loaded by npm start. Passing that
  // environment exactly once also lets startup be exercised without credentials.
  const studio = launch(process.execPath, ['server.mjs']);
  void openWhenReady();
  void startArchive(studioOrigin).catch(() => {
    if (!stopping) console.warn('Could not check the optional Wasp archive. Studio saves stay in this browser.');
  });
  const result = await studio;
  if (!stopping) process.exitCode = result.code ?? 1;
  stop();
}

main().catch(error => {
  if (stopping) return;
  console.error(error.message);
  process.exitCode = 1;
  stop();
});
