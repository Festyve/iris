import { EventEmitter } from 'node:events';
import assert from 'node:assert/strict';
import test from 'node:test';
import { browserCommand, openStudio } from '../studio/launch-browser.mjs';

test('the optional first-run shortcut opens only an unprivileged loopback URL', () => {
  assert.deepEqual(browserCommand(4739, 'darwin'), ['open', ['http://localhost:4739/studio/']]);
  assert.deepEqual(browserCommand(4600, 'linux'), ['xdg-open', ['http://localhost:4600/studio/']]);
  assert.equal(browserCommand(4739, 'win32')[1].at(-1), 'http://localhost:4739/studio/');
  assert.throws(() => browserCommand('https://example.test'), /Invalid local Iris port/);
});

test('a missing browser opener fails cleanly without changing server behavior', async () => {
  const child = new EventEmitter();
  const pending = openStudio(4739, { platform:'linux', spawnImpl(command,args) {
    assert.equal(command, 'xdg-open');
    assert.deepEqual(args, ['http://localhost:4739/studio/']);
    return child;
  }});
  child.emit('error', Error('not available'));
  await assert.rejects(pending,/not available/);
});
