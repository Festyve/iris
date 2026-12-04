import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { chromium, expect } from '@playwright/test';

const studio = new URL(process.env.STUDIO_URL || 'http://localhost:4769/studio/');
assert.ok(['localhost','127.0.0.1'].includes(studio.hostname) && !studio.hash);
const browser = await chromium.launch(process.env.CHROMIUM_EXECUTABLE ? {executablePath:process.env.CHROMIUM_EXECUTABLE} : {});
const examples = [
  { name:'Night Shift', brief:'A concert event landing page called Night Shift', kind:'signal', motif:'orbit', font:'system-ui', refs:['After Hours · desktop composition','After Hours · mobile edition'] },
  { name:'Clay House', brief:'A spacious light theme ceramics portfolio called Clay House with accent green', kind:'gallery', motif:'shelves', font:'Georgia', refs:['Zirui Zhao — expressive work in a disciplined shell'] },
  { name:'Dispatch', brief:'A compact dark theme operations tracker app called Dispatch with search and filters', kind:'ledger', motif:'register', font:'monospace', refs:[] },
];
try {
 for (const width of [1440,390]) {
  const evaluated = [];
  for (const example of examples) {
   const page = await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
   page.setDefaultTimeout(12000);
   const remote = [];
   try {
    await page.route('**/*',route => {
      const target = new URL(route.request().url());
      if (target.origin === studio.origin || ['data:','blob:'].includes(target.protocol)) return route.continue();
      remote.push(target.origin + target.pathname);
      return route.abort();
    });
    await page.goto(studio.href);
    if(example.refs.length){
      await page.getByRole('button',{name:'Load design-vault demo',exact:true}).click();
      for (const reference of example.refs) await page.getByRole('checkbox',{name:'Select '+ reference,exact:true}).check();
    }
    await page.getByRole('button',{name:'Write a brief',exact:true}).click();
    await page.getByRole('button',{name:'Build end-to-end',exact:true}).click();
    await page.getByLabel('Design brief or change').fill(example.brief);
    await page.getByRole('button',{name:'Send',exact:true}).click();
    const plan = page.getByLabel('Proposed plan');
    if (example.refs.length) {
      await plan.getByText('Visual reference roles',{exact:true}).click();
      for (const reference of example.refs) await expect(plan.locator('details[open]').getByText(reference,{exact:true}).first()).toBeVisible();
    }
    const stage = page.frameLocator('iframe[title="Delivered interface"]');
    const body = stage.locator('body');
    await expect(body).toHaveAttribute('data-composition',example.kind);
    await expect(stage.getByRole('heading',{name:example.name,exact:true})).toBeVisible();
    if (example.kind === 'ledger') await expect(stage.locator('.visual-motif')).toHaveCount(0);
    else await expect(stage.locator('.visual-motif.'+example.motif)).toBeVisible();
    if (example.kind === 'gallery') {
      assert.ok(await stage.locator('.visual-motif').evaluate(el=>el.getBoundingClientRect().width>=125), 'Gallery art must not collapse on desktop');
    }
    if (example.kind === 'signal') {
      assert.ok(await stage.locator('h1').evaluate(el=>el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight) < 4), 'Marquee headings must not wrap one character at a time');
    }
    assert.ok((await stage.locator('h1').evaluate(h=>getComputedStyle(h).fontFamily)).includes(example.font));
    if (example.kind === 'signal') {
      await expect(stage.getByRole('navigation',{name:'Page index'})).toHaveCount(1);
      await expect(stage.locator('.contents')).toHaveCount(0);
    }
    if (example.kind === 'ledger') {
      await expect(body).toHaveAttribute('data-scheme','dark');
      await expect(body).toHaveAttribute('data-density','dense');
      await expect(stage.getByRole('searchbox')).toBeVisible();
    }
    assert.ok(await body.evaluate(node=>node.ownerDocument.documentElement.scrollWidth <= node.ownerDocument.defaultView.innerWidth+1));
    await expect(stage.locator('img')).toHaveCount(0);
    assert.deepEqual(remote,[]);
    evaluated.push(await body.evaluate(node=>JSON.stringify([
      getComputedStyle(node).backgroundColor,
      getComputedStyle(node.querySelector('h1')).fontFamily,
      getComputedStyle(node.querySelector('#entries')).display,
      getComputedStyle(node.querySelector('.hero')).display,
    ])));
    if (process.env.IRIS_COMPOSITION_SCREENSHOTS) {
      const artifact = await page.locator('iframe[title="Delivered interface"]').getAttribute('srcdoc');
      const shot = await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
      try {
        await shot.route('**/*',r=>r.abort());
        await shot.setContent(artifact);
        await shot.screenshot({path:resolve(process.env.IRIS_COMPOSITION_SCREENSHOTS,example.kind+'-'+width+'.png'),fullPage:true});
      } finally { await shot.close(); }
    }
    console.log('PASS: '+example.name+' at '+width+'px');
   } finally { await page.close(); }
  }
  assert.equal(new Set(evaluated).size,examples.length, 'Different briefs must produce different computed composition signatures');
 }
} finally { await browser.close(); }
