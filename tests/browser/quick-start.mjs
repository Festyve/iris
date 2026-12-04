import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium, expect } from '@playwright/test';

const url = new URL(process.env.STUDIO_URL || 'http://localhost:4739/studio/');
assert.ok(['localhost','127.0.0.1'].includes(url.hostname) && !url.hash, 'Use a disposable, unauthenticated local Studio');
const browser = await chromium.launch(process.env.CHROMIUM_EXECUTABLE ? {
  executablePath: process.env.CHROMIUM_EXECUTABLE,
} : {});
const output = process.env.STUDIO_QUICK_SCREENSHOTS;
if (output) await mkdir(output,{recursive:true});

try {
  for (const width of [1440,390]) {
    const page = await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce',acceptDownloads:true});
    const remote=[];
    const providerRequests=[];
    await page.route('**/*',route => {
      const target = new URL(route.request().url());
      if (target.origin !== url.origin && !['data:','blob:'].includes(target.protocol)) {
        remote.push(target.origin); return route.abort();
      }
      if (['/studio-plan','/reference-search','/artifact-build'].includes(target.pathname)) {
        providerRequests.push(target.pathname); return route.abort();
      }
      return route.continue();
    });
    const button = name => page.getByRole('button',{name,exact:true});
    const heading = name => page.getByRole('heading',{name,exact:true});
    const frame = page.frameLocator('iframe[title="Delivered interface"]');
    const revision = page.getByLabel('Restore saved version');
    const shot = async name => { if(output) await page.screenshot({path:join(output,name+'-'+width+'.png')}); };
    try {
      await page.goto(url.href);
      await expect(heading('From a brief to a working design.')).toBeVisible();
      await expect(frame.locator('h1')).toHaveCount(0);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await shot('quick-start');
      await button('Skip tutorial').click();
      await page.reload();
      await expect(heading('From a brief to a working design.')).toHaveCount(0);
      await button('Tutorial').click();
      await expect(heading('From a brief to a working design.')).toBeFocused();
      await button('Try an example').click();
      await expect(heading('Your example is ready.')).toBeFocused();
      await expect(frame.getByRole('heading',{name:'Reading Room',exact:true})).toBeVisible();
      await expect(page.getByRole('option',{name:'v1 · Reading Room',exact:true})).toHaveCount(1);
      await expect(frame.getByLabel('Search entries')).toBeVisible();
      await expect(frame.getByLabel('Shortlisted only')).toBeVisible();
      await shot('example-delivery');
      await frame.locator('[data-primary]').click();
      await frame.getByLabel('Entry title').fill('Weekend reading');
      await frame.getByRole('button',{name:'Add to list',exact:true}).click();
      await expect(frame.getByText('Weekend reading',{exact:true})).toBeVisible();
      const downloading=page.waitForEvent('download');
      await button('Download HTML ↓').click();
      const download=await downloading;
      assert.equal(download.suggestedFilename(),'Reading-Room-v1.html');
      const html=await readFile(await download.path(),'utf8');
      assert.match(html,/<h1>Reading Room<\/h1>/);
      assert.match(html,/id="search"/);
      assert.match(html,/Content-Security-Policy/);
      await button('Practice a revision').click();
      await expect(button('Guide me')).toHaveAttribute('aria-pressed','true');
      await expect(page.getByLabel('Design brief or change')).toHaveValue('Set title to Book Club Index');
      await button('Send').click();
      await expect(button('Apply plan')).toBeEnabled();
      await expect(revision).toHaveValue('1');
      await button('Apply plan').click();
      await expect(revision).toHaveValue('2');
      await expect(frame.getByRole('heading',{name:'Book Club Index',exact:true})).toBeVisible();
      await button('Dismiss companion').click();
      await page.reload();
      await expect(revision).toHaveValue('2');
      await expect(heading('Your example is ready.')).toHaveCount(0);
      if (width === 1440) {
        await button('Tutorial').click();
        await button('Write a brief').click();
        await expect(page.getByLabel('Design brief or change')).toBeFocused();
        await page.getByLabel('Design brief or change').fill('A landing page called Community Screen');
        await button('Send').click();
        const livePlan=page.getByRole('button',{name:'Build plan',exact:true,disabled:false});
        await expect(livePlan).toBeEnabled();
        await livePlan.click();
        await expect(frame.getByRole('heading',{name:'Community Screen',exact:true})).toBeVisible();
        await expect(page.getByRole('option',{name:'v2 · Book Club Index',exact:true})).toHaveCount(1);
      }
      assert.deepEqual(remote,[]);
      assert.deepEqual(providerRequests,[]);
      console.log('PASS tutorial skip/reopen, local example controls, working download, guided practice and persistence at '+width+'px');
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
