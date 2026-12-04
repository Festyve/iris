import { spawn } from 'node:child_process';

export function browserCommand(port, platform = process.platform) {
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw TypeError('Invalid local Iris port.');
  const url = 'http://localhost:' + port + '/studio/';
  if (platform === 'darwin') return ['open', [url]];
  if (platform === 'win32') return ['cmd.exe', ['/d', '/c', 'start', '""', url]];
  return ['xdg-open', [url]];
}

export function openStudio(port, { platform = process.platform, spawnImpl = spawn } = {}) {
  const [command, args] = browserCommand(port, platform);
  return new Promise((resolve, reject) => {
    // Only the fixed loopback route is opened. Session credentials never leave the launcher.
    const child = spawnImpl(command, args, { stdio: 'ignore', windowsHide: true });
    child.once('error', reject);
    child.once('exit', code => code === 0 ? resolve() : reject(Error('Browser launcher exited with ' + code)));
  });
}
