import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';

const url = new URL(process.env.STUDIO_URL || 'http://localhost:4739/studio/');
assert.ok(['localhost','127.0.0.1'].includes(url.hostname) && !url.hash);
const browser = await chromium.launch(process.env.CHROMIUM_EXECUTABLE ? {executablePath:process.env.CHROMIUM_EXECUTABLE} : {});
try {
  for (const width of [1440,390]) {
    const page = await browser.newPage({viewport:{width,height:900}});
    const external = [];
    try {
      await page.route('**/*',route => {
        const target = new URL(route.request().url());
        if (target.origin === url.origin || ['blob:','data:'].includes(target.protocol)) return route.continue();
        external.push(target.origin); return route.abort();
      });
      await page.goto(url.href);
      const button = name=>page.getByRole('button',{name,exact:true});
      if (await button('Skip tutorial').isVisible()) await button('Skip tutorial').click();
      if (!await page.getByLabel('Design brief or change').isVisible()) await button('Write a brief').click();
      await button('Build end-to-end').click();
      await page.getByLabel('Design brief or change').fill('selling ai agentic frameworks');
      await button('Send').click();
      const artifact = page.frameLocator('iframe[title="Delivered interface"]');
      await expect(artifact.getByRole('heading',{name:'AI Agentic Frameworks',exact:true})).toBeVisible();
      await expect(artifact.getByRole('heading',{name:'Compare frameworks'})).toBeVisible();
      await expect(artifact.locator('summary').filter({hasText:/^Check the integrations$/})).toBeVisible();
      assert.deepEqual(external,[]);
      console.log('PASS: reported commercial brief delivers without session setup ('+width+'px)');
    } finally { await page.close(); }
  }
} finally {
  await browser.close();
}
