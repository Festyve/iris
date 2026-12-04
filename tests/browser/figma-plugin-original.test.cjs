// Build first: node build.mjs
// Then: IRIS_CHROMIUM=/path/to/chromium node --test tests/browser/figma-plugin-original.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('@playwright/test');
const { PNG } = require('pngjs');

const rgb = (r,g,b) => {
  const im=new PNG({width:32,height:24});
  for(let y=0;y<24;y++)for(let x=0;x<32;x++) {
    const i=(y*32+x)*4, shade=(x+y)%5*6;
    im.data.set([r-shade,g-shade,b-shade,255],i);
  }
  return PNG.sync.write(im);
};

test('built Figma iframe defaults to Original and sends local trait-inspired editable frames to its parent', async t => {
  const html=await readFile(path.resolve(__dirname,'../../ui.html'));
  const harness='<!doctype html><iframe style="width:380px;height:760px" title="Plugin" src="/figma?plugin"></iframe><script>window.sent=[];addEventListener("message",e=>{const m=e.data.pluginMessage;if(!m)return;window.sent.push(m);if(m.kind==="build")e.source.postMessage({pluginMessage:{kind:"done"}},"*");if(m.kind==="readback")e.source.postMessage({pluginMessage:{kind:"readback",id:m.id,read:null}},"*")})</script>';
  const app=http.createServer((req,res)=>{
    res.setHeader('Content-Type','text/html');
    res.end(req.url.startsWith('/figma')?html:harness);
  });
  await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>app.close(resolve)));
  const instance=await chromium.launch({executablePath:process.env.IRIS_CHROMIUM,headless:true,args:['--no-sandbox']});
  t.after(()=>instance.close());
  const page=await instance.newPage({viewport:{width:420,height:830},reducedMotion:'reduce'});
  const errors=[], originalRequests=[];
  page.setDefaultTimeout(6000);
  page.on('pageerror',e=>errors.push(e.message));
  const origin='http://127.0.0.1:'+app.address().port;
  await page.route('**/*', route=>{
    if(route.request().url().startsWith(origin+'/'))return route.continue();
    originalRequests.push(route.request().url());
    return route.abort();
  });
  await page.goto(origin+'/');
  const frame=page.frameLocator('iframe');
  await frame.locator('#brief').waitFor();
  assert.equal(await frame.locator('#workflow').inputValue(),'original');
  assert.equal(await frame.locator('#template-notice').isVisible(),false);
  assert.equal(await frame.getByLabel('Device type').inputValue(),'both');
  assert.equal(await frame.getByLabel('Pages',{exact:true}).inputValue(),'1');
  await frame.getByLabel('Pages',{exact:true}).selectOption('2');
  const inputs=[['rust.png',193,77,47],['kelp.png',66,135,88],['twilight.png',113,86,190]];
  await frame.locator('#original-images').setInputFiles(inputs.map(([name,r,g,b])=>({
    name,mimeType:'image/png',buffer:rgb(r,g,b)
  })));
  await frame.getByText('3 local references selected.',{exact:false}).waitFor();
  await frame.getByRole('textbox',{name:'Describe a product'}).fill('Design an observatory named “Near Horizon” with dark mode.');
  await frame.getByRole('button',{name:'Build',exact:true}).click();
  await page.waitForFunction(()=>window.sent.some(x=>x.kind==='build'));
  const built=await page.evaluate(()=>window.sent.find(x=>x.kind==='build'));
  assert.equal(built.doc.reference.mode,'figma-original');
  assert.equal(built.doc.name,'Near Horizon');
  assert.deepEqual(built.doc.reference.roles.map(x=>x.role),['palette','structure','detail']);
  assert.equal(new Set(built.doc.reference.roles.map(x=>x.source)).size,3);
  assert.ok(built.doc.reference.roles.every(x=>x.id.startsWith('local:')));
  assert.deepEqual(built.board.screens.map(s=>s.width).sort((a,b)=>a-b),[390,390,1200,1200]);
  assert.equal(built.board.screens.some(s=>s.layers.some(l=>l.art)),false);
  assert.equal(Object.keys(built.images).length,0);
  assert.equal(built.png,null);
  assert.equal(built.doc.reference.pageCount,2);
  await frame.getByLabel('Edit page').selectOption('page-2');
  await frame.getByRole('textbox',{name:'Describe a change'}).fill('Set CTA to Review the sky');
  await frame.getByRole('button',{name:'Apply',exact:true}).click();
  await page.waitForFunction(()=>window.sent.filter(m=>m.kind==='build').length===2);
  const [first,second]=await page.evaluate(()=>window.sent.filter(x=>x.kind==='build'));
  const buttonText=(doc,s)=>doc.nodes.find(n=>n.id===s.id+'-action-label').text;
  for(const screen of second.doc.screens) assert.equal(buttonText(second.doc,screen),
    screen.pageKey==='page-2'?'Review the sky':buttonText(first.doc,screen));
  assert.deepEqual(errors,[]);
  assert.equal(originalRequests.some(url=>/localhost:4739|\/brief-plan|\/board/.test(url)),false);
});
