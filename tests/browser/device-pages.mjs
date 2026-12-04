import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium, expect } from '@playwright/test';

const url = new URL(process.env.STUDIO_URL || 'http://localhost:4772/studio/');
assert.ok(['localhost','127.0.0.1'].includes(url.hostname) && !url.hash);
const browser = await chromium.launch(process.env.CHROMIUM_EXECUTABLE ? {executablePath:process.env.CHROMIUM_EXECUTABLE} : {});
try {
 for (const width of [1440,390]) {
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce',acceptDownloads:true});
  const remote=[];
  await page.route('**/*',route=>{
    const target = new URL(route.request().url());
    if(target.origin===url.origin || ['data:','blob:','file:'].includes(target.protocol)) return route.continue();
    remote.push(target.hostname); return route.abort();
  });
  page.setDefaultTimeout(10000);
  const opt=name=>page.getByRole('combobox',{name,exact:true});
  const button=name=>page.getByRole('button',{name,exact:true});
  const frame=page.frameLocator('iframe[title="Delivered interface"]');
  const run=page.getByLabel('Execution record');
  const open=async()=>{ await button('Write a brief').click(); await button('Build end-to-end').click(); };
  const send=async brief=>{await page.getByLabel('Design brief or change',{exact:true}).fill(brief);await button('Send').click();};
  const version=title=>page.getByLabel('Delivered design').getByText(title,{exact:true});
  try {
    await page.goto(url.href);
    await expect(opt('Pages to generate')).toHaveValue('1');
    await open();
    await send('A landing page called Single Room');
    await expect(version('Single Room · v1')).toBeVisible();
    await expect(frame.getByRole('navigation',{name:'Site pages'})).toHaveCount(0);
    await expect(frame.locator('main')).toHaveCount(1);
    await button('Dismiss companion').click();
    await opt('Pages to generate').selectOption('4');
    await opt('Device type').selectOption('mobile');
    await button('New design').click();
    await send('An event landing page called Longwave Festival');
    await expect(version('Longwave Festival · v2')).toBeVisible();
    await button('Dismiss companion').click();
    await expect(frame.getByRole('heading',{name:'Longwave Festival',exact:true})).toBeVisible();
    assert.equal(await frame.locator('body').evaluate(()=>innerWidth),390);
    const nav=frame.getByRole('navigation',{name:'Site pages'});
    await expect(nav.getByRole('link')).toHaveCount(4);
    await nav.getByRole('link',{name:/Overview/}).focus();
    await nav.getByRole('link',{name:/Overview/}).press('Enter');
    await expect(frame.getByRole('heading',{name:'Overview',exact:true})).toBeVisible();
    await expect(frame.locator('.site-outline li')).toHaveCount(3);
    await expect(frame.getByRole('heading',{name:'Longwave Festival',exact:true})).toBeHidden();
    await expect(opt('Edit only this page')).toHaveValue('details');
    await expect(frame.getByRole('heading',{name:'Overview',exact:true})).toBeFocused();
    await nav.getByRole('link',{name:/Next steps/}).click();
    await expect(opt('Edit only this page')).toHaveValue('contact');
    const checklist=frame.getByLabel('Write the question you want answered.');
    await checklist.check();
    await nav.getByRole('link',{name:/Overview/}).click();
    await expect(opt('Edit only this page')).toHaveValue('details');
    await nav.getByRole('link',{name:/Next steps/}).click();
    await expect(checklist).toBeChecked(); // navigation must not reload srcdoc
    await opt('Edit only this page').selectOption('resources');
    await expect(frame.getByRole('heading',{name:'Resources',exact:true})).toBeVisible();
    await nav.getByRole('link',{name:/Overview/}).click();
    await expect(opt('Edit only this page')).toHaveValue('details');
    const channel=await frame.locator('body').getAttribute('data-iris-preview-channel');
    assert.ok(channel);
    await page.evaluate(channel => new Promise(resolve => {
      const sibling = document.createElement('iframe');
      sibling.setAttribute('sandbox','allow-scripts');
      sibling.srcdoc = '<script>parent.postMessage('+JSON.stringify({type:'iris:preview-route',pageId:'home',channel})+',"*")</script>';
      function received(event) {
        if (event.source !== sibling.contentWindow) return;
        window.removeEventListener('message',received);
        sibling.remove();
        resolve();
      }
      window.addEventListener('message',received);
      document.body.append(sibling);
    }),channel);
    await expect(opt('Edit only this page')).toHaveValue('details');
    const unchanged=await frame.locator('#site-resources').innerHTML();
    const unmodifiedHome=await frame.locator('#site-home').innerHTML();
    await button('Request a revision').click();
    await send('Set title to Festival orientation');
    await expect(frame.getByRole('heading',{name:'Festival orientation',exact:true})).toBeVisible();
    await expect(version('Longwave Festival · v3')).toBeVisible();
    assert.equal(await frame.locator('#site-resources').innerHTML(),unchanged);
    assert.equal(await frame.locator('#site-home').innerHTML(),unmodifiedHome);
    await button('Dismiss companion').click();
    await opt('Device type').selectOption('desktop');
    await expect.poll(()=>frame.locator('body').evaluate(()=>innerWidth)).toBe(1024);
    await opt('Device type').selectOption('mobile');
    await page.reload();
    await expect(opt('Device type')).toHaveValue('mobile');
    await expect(opt('Pages to generate')).toHaveValue('4');
    await expect(opt('Edit only this page')).toHaveValue('details');
    await expect(frame.getByRole('heading',{name:'Festival orientation',exact:true})).toBeVisible();
    assert.ok(await frame.locator('body').evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    const downloading=page.waitForEvent('download');
    await page.getByRole('button',{name:/Download HTML/}).click();
    const download=await downloading;
    assert.match(download.suggestedFilename(),/Longwave-Festival-v3\.html/);
    const exportHome=await mkdtemp(join(tmpdir(),'iris-page-export-'));
    const file=join(exportHome,'longwave.html');
    await download.saveAs(file);
    const exported=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
    try {
      await exported.route('**/*',r=>r.request().url().startsWith('file:') ? r.continue() : r.abort());
      const exportedBytes=await readFile(file,'utf8');
      assert.doesNotMatch(exportedBytes,/iris:preview-route/,'downloaded sites do not message any host');
      await exported.goto(pathToFileURL(file).href);
      await expect(exported.getByRole('heading',{name:'Longwave Festival',exact:true})).toBeVisible();
      await exported.getByRole('link',{name:/Next steps/}).press('Enter');
      await expect(exported.getByRole('heading',{name:'Next steps',exact:true})).toBeVisible();
      await exported.getByLabel('Write the question you want answered.').check();
      await exported.getByRole('link',{name:/Resources/}).press('Enter');
      await expect(exported.getByRole('heading',{name:'Resources',exact:true})).toBeVisible();
      assert.ok(await exported.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    } finally {await exported.close();await rm(exportHome,{recursive:true,force:true});}
    assert.deepEqual(remote,[]);
    await expect(run.getByText('Verification', {exact:false})).toBeVisible();
    console.log('PASS 1/4-page offline navigation, scoped revision, reload and device widths at '+width+'px');
  } catch (error) {
    console.error((await page.getByLabel('Execution record').innerText().catch(()=>'')),(await page.getByLabel('Design conversation').innerText().catch(()=>'')));
    throw error;
  } finally { await page.close(); }
 }
} finally { await browser.close(); }
