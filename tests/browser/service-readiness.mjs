import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';

const studio = new URL(process.env.STUDIO_URL);
assert.ok(['localhost','127.0.0.1'].includes(studio.hostname) && studio.hash.startsWith('#key='),
  'Use a disposable local server with a fake configured Gemini key; never run this test with live credentials.');
const browser = await chromium.launch(process.env.CHROMIUM_EXECUTABLE ? {executablePath:process.env.CHROMIUM_EXECUTABLE} : {});
const page = await browser.newPage({viewport:{width:1240,height:920}});
const calls = [];
const external = [];
try {
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== studio.origin && !['blob:','data:'].includes(url.protocol)) {
      external.push(url.origin); return route.abort();
    }
    if (url.pathname === '/studio-plan') {
      calls.push(route.request().postDataJSON());
      // A fixture on the local HTTP boundary prevents any real inference or spend.
      return route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'Planner deliberately disabled in test fixture.'})});
    }
    return route.continue();
  });
  await page.goto(studio.href);
  const planner = page.getByRole('combobox',{name:'Design planner',exact:true});
  await expect(planner).toHaveValue('local');
  await expect(page.getByText(/Local planning is on/)).toBeVisible();
  const button = name=>page.getByRole('button',{name,exact:true});
  await button('Write a brief').click();
  await button('Build end-to-end').click();
  await page.getByLabel('Design brief or change').fill('Make a landing page called Local by Default');
  await button('Send').click();
  const delivered=page.frameLocator('iframe[title="Delivered interface"]');
  await expect(delivered.getByRole('heading',{name:'Local by Default',exact:true})).toBeVisible();
  assert.equal(calls.length,0);
  await button('Dismiss companion').click();
  await planner.selectOption('gemini');
  await expect(page.getByText(/Gemini is on for new plans/)).toBeVisible();
  await button('New design').click();
  await button('Build end-to-end').click();
  await page.getByLabel('Design brief or change').fill('Make a landing page called Explicit Opt In');
  await button('Send').click();
  await expect(delivered.getByRole('heading',{name:'Explicit Opt In',exact:true})).toBeVisible();
  assert.equal(calls.length,1,'A user-selected configured planner must attempt the new brief');
  assert.match(calls[0].brief,/Explicit Opt In/);
  await page.reload();
  await expect(planner).toHaveValue('local');
  assert.deepEqual(external,[]);
  console.log('PASS: Configured planner stays local by default, attempts only after opt-in, recovers locally from failure, and resets on reload.');
} finally {
  await browser.close();
}
