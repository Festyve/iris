import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

const url = new URL(process.env.IRIS_BROWSER_URL || '');
assert.ok(['localhost', '127.0.0.1'].includes(url.hostname), 'Provide the loopback Iris Browser URL.');
assert.ok(new URLSearchParams(url.hash.slice(1)).has('key'), 'Use the session link printed for the Browser.');
const browser = await chromium.launch(process.env.CHROMIUM_EXECUTABLE ? {
  executablePath: process.env.CHROMIUM_EXECUTABLE,
} : {});
try {
  for (const workflow of ['guided', 'auto']) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', acceptDownloads: false });
    await page.route('**/*', route => {
      const target = new URL(route.request().url());
      return target.origin === url.origin || ['data:', 'blob:'].includes(target.protocol)
        ? route.continue() : route.abort();
    });
    await page.goto(url.href);
    await page.getByText('Connected', { exact: true }).first().waitFor();
    await page.getByLabel('Build workflow').selectOption(workflow);
    await page.getByLabel('Describe a product').fill('Build a task tracker for a small library team');
    const planPromise = page.waitForResponse(response => new URL(response.url()).pathname === '/brief-plan');
    const boardPromise = page.waitForResponse(response => new URL(response.url()).pathname === '/board');
    await page.locator('#build').click();
    assert.ok((await planPromise).ok(), 'planning request failed');
    if (workflow === 'guided') {
      await page.locator('#direction-dialog[open]').waitFor();
      assert.equal(await page.locator('#history button').count(), 0);
      await page.locator('#directions button').first().click();
    }
    const board = await boardPromise;
    assert.ok(board.ok(), 'board request failed');
    assert.ok((await board.json()).doc.nodes.length > 0, 'editable nodes expected');
    await page.locator('#history button').first().waitFor();
    await page.getByLabel('Describe a change').waitFor();
    await page.close();
  }
  console.log('Iris Browser: Guided and automatic editable board runs passed');
} finally {
  await browser.close();
}
