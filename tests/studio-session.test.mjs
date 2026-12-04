import test from 'node:test';
import assert from 'node:assert/strict';
import { withLocalRecovery } from '../studio/session.mjs';

const denied = status => () => Promise.reject(Object.assign(Error('Expired or unavailable'), { status }));

test('pure local builds can proceed after studio session expiry', async () => {
  const notes = [];
  const result = await withLocalRecovery(denied(401), () => 'pure local artifact', note => notes.push(note), {
    allowExpiredSession: true,
  });
  assert.equal(result, 'pure local artifact');
  assert.equal(notes.length, 1);
});

test('protected and invalid requests still surface their errors', async () => {
  for (const [status, allowExpiredSession] of [[401, false], [403, true], [400, true]]) {
    await assert.rejects(withLocalRecovery(denied(status), assert.fail, assert.fail, { allowExpiredSession }), {
      status,
    });
  }
});
