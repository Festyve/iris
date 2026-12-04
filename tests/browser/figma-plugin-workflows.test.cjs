// Node test of the built panel. For Connected tests, start the local server on
// 4739 and pass its disposable key as IRIS_FIGMA_TEST_KEY.
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('@playwright/test');

async function sample(t, connected, browser=false) {
  const html=await readFile(path.resolve(__dirname,'../../ui.html'));
  const harness='<iframe title="Plugin" sandbox="allow-scripts allow-forms" style="width:380px;height:760px" src="/figma?plugin"></iframe><script>window.sent=[];addEventListener("message",e=>{const m=e.data.pluginMessage;if(!m)return;window.sent.push(m);if(m.kind==="build")e.source.postMessage({pluginMessage:{kind:"done"}},"*")})</script>';
  const app=http.createServer((req,res)=>{
    res.setHeader('Content-Type','text/html');
    res.end(browser || req.url.startsWith('/figma')?html:harness);
  });
  await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>app.close(resolve)));
  const instance=await chromium.launch({executablePath:process.env.IRIS_CHROMIUM,headless:true});
  t.after(()=>instance.close());
  const page=await instance.newPage({viewport:{width:420,height:830},reducedMotion:'reduce'});
  const origin='http://127.0.0.1:'+app.address().port;
  const remote=connected?'http://localhost:4739':'';
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    return url.origin===origin || url.origin===remote ? route.continue() : route.abort();
  });
  page.setDefaultTimeout(8000);
  await page.goto(origin);
  const frame=browser ? page : page.frameLocator('iframe');
  await frame.getByLabel('Build workflow').waitFor();
  return {page,frame};
}

async function readBuild(page) {
  await page.waitForFunction(()=>window.sent.some(m=>m.kind==='build'),null,{timeout:8000});
  return await page.evaluate(()=>window.sent.find(m=>m.kind==='build'));
}

test('Figma Vault builds the exact named template locally', async t=>{
  const {page,frame}=await sample(t,false);
  await frame.getByLabel('Build workflow').selectOption('vault');
  await frame.getByLabel('Describe a product').fill('Coffee shop');
  await frame.getByRole('button',{name:'Build',exact:true}).click();
  const payload=await readBuild(page);
  assert.equal(payload.doc.reference.template,'coffee');
  assert.equal(payload.doc.reference.templateLabel,'Coffee shop');
  assert.ok(payload.board.screens.every(s=>s.layers.length));
  assert.ok(payload.doc.nodes.length);
});

test('Figma Vault rejects an unknown typed template instead of substituting a random design', async t=>{
  const {page,frame}=await sample(t,false);
  await frame.getByLabel('Build workflow').selectOption('vault');
  await frame.getByLabel('Describe a product').fill('Unknown Test Template 4815');
  await frame.getByRole('button',{name:'Build',exact:true}).click();
  await frame.locator('#request-status').filter({hasText:'Could not find that vault template'}).waitFor();
  assert.equal(await page.evaluate(()=>window.sent.filter(m=>m.kind==='build').length),0);
});

for(const mode of ['guided','auto']) {
  test('Figma '+mode+' uses the credential-free local board service', {skip:!process.env.IRIS_FIGMA_TEST_KEY},async t=>{
    const {page,frame}=await sample(t,true);
    await frame.getByRole('button',{name:'Iris service settings'}).click();
    await frame.getByLabel('Session key').fill(process.env.IRIS_FIGMA_TEST_KEY);
    await frame.getByRole('button',{name:'Connect',exact:true}).click();
    await frame.locator('#settings').waitFor({state:'hidden'});
    await frame.getByLabel('Build workflow').selectOption(mode);
    if (mode === 'auto') await frame.getByLabel('Use the optional local service').check();
    await frame.getByLabel('Describe a product').fill('Build a small observatory named “Near Horizon”');
    await frame.locator('#build').click();
    if(mode==='guided') {
      await frame.locator('#direction-dialog[open]').waitFor();
      assert.equal(await page.evaluate(()=>window.sent.filter(m=>m.kind==='build').length),0);
      await frame.locator('#directions button').first().click();
    }
    const payload=await readBuild(page);
    assert.equal(payload.doc.name,'Near Horizon');
    assert.deepEqual(payload.board.screens.map(s=>s.width).sort((a,b)=>a-b),[390,1200]);
    assert.equal(payload.doc.nodes.some(n=>n.art),false);
    await frame.getByText('Local composition',{exact:true}).waitFor();
  });
}


test('Figma end-to-end builds the agent frameworks brief offline at 380px, with chosen native page and device scope',async t=>{
  const {page,frame}=await sample(t,false);
  assert.equal(await frame.getByRole('button',{name:'Build',exact:true}).count(),1);
  assert.equal(await frame.getByLabel('Session key').isVisible(),false);
  await frame.getByLabel('Build workflow').selectOption('auto');
  await frame.getByLabel('Device type').selectOption('mobile');
  await frame.getByLabel('Pages').selectOption('2');
  await frame.getByLabel('Describe a product').fill('selling ai agentic frameworks');
  const submit=frame.getByRole('button',{name:'Build',exact:true});
  assert.ok((await submit.boundingBox()).y<365,'First build is visible in the narrow panel');
  await submit.click();
  const {doc,board}=await readBuild(page);
  assert.equal(doc.name,'Agent Frameworks');
  assert.equal(doc.reference.mode,'figma-original');
  assert.deepEqual(board.screens.map(s=>s.width),[390,390]);
  assert.deepEqual(doc.screens.map(s=>s.pageLabel),['Overview','Framework Catalog']);
  assert.ok(doc.nodes.some(n=>n.text==='Compare frameworks'));
  assert.ok(doc.nodes.some(n=>/Model integrations/.test(n.text)));
  assert.equal(await frame.getByLabel('Session key').isVisible(),false);
  assert.equal(await page.evaluate(()=>window.sent.some(m=>m.kind==='save-key')),false);
});

test('Bare legacy Browser opens end-to-end without key entry and supports editing its local prototype',async t=>{
  const {frame}=await sample(t,false,true);
  await frame.getByLabel('Build workflow').selectOption('auto');
  await frame.getByLabel('Device type').selectOption('desktop');
  await frame.getByLabel('Pages').selectOption('2');
  await frame.getByLabel('Describe a product').fill('selling ai agentic frameworks');
  await frame.locator('#build').click();
  await frame.getByText('Local composition',{exact:true}).waitFor();
  await frame.getByLabel('Edit page').selectOption('page-2');
  await frame.getByLabel('Describe a change').fill('Set CTA to Review the integrations');
  await frame.locator('#build').click();
  await frame.getByText('CTA updated on Framework Catalog',{exact:false}).first().waitFor();
  assert.equal(await frame.getByLabel('Session key').isVisible(),false);
});
