const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

const rows = [
  {id:'site-citrine', family:'sites', title:'Citrine field', tags:'astronomy observatory', traits:{accent:'#E39952',chroma:1,structure:.25,detail:.28}},
  {id:'pinterest-grid', family:'pinterest', title:'Index cards', tags:'grid rhythm', traits:{accent:'#655577',chroma:.5,structure:.72,detail:.36}},
  {id:'x-lines', family:'x', title:'Repeated strokes', tags:'pattern lines', traits:{accent:'#56A3BE',chroma:.4,structure:.32,detail:.76}},
  {id:'site-blue', family:'sites', title:'Blue copper', tags:'work tracker', traits:{accent:'#537C91',chroma:.8,structure:.36,detail:.52}},
];

const engine = ['screen-spec.cjs','icons.js','layout.js','crew.js','references/sections.js','references/figma-original.js'].map(read).join('\n');
const brief = 'Design an astronomy observatory named “Near Horizon” with dark mode. CTA: "Choose a night". Sections: "Lunar paths, Sky conditions, Viewing locations".';

function fakePlugin() {
  const events = [], ticks = [], created = [];
  function node(type) {
    const data=new Map();
    const n = {
      type, x:0,y:0,width:1,height:1,children:[],name:'',removed:false,parent:null,fills:[],strokes:[],
      appendChild(child){this.insertChild(this.children.length,child);},
      insertChild(index,child){
        if(child.parent)child.parent.children.splice(child.parent.children.indexOf(child),1);
        child.parent=this; this.children.splice(Math.max(0,index),0,child);
      },
      remove(){
        this.removed=true;
        if(this.parent)this.parent.children.splice(this.parent.children.indexOf(this),1);
        this.parent=null;
      },
      resize(w,h){this.width=w;this.height=h;}, resizeWithoutConstraints(w,h){this.resize(w,h);}, rescale(r){this.resize(this.width*r,this.height*r);},
      setPluginData(key,value){data.set(key,value);}, getPluginData(key){return data.get(key)||'';},
      get absoluteTransform(){
        return [[1,0,this.x+(this.parent?.absoluteTransform[0][2]||0)],[0,1,this.y+(this.parent?.absoluteTransform[1][2]||0)]];
      },
      get absoluteBoundingBox(){return {x:this.absoluteTransform[0][2],y:this.absoluteTransform[1][2],width:this.width,height:this.height};},
      set characters(value){
        this.value=value;
        if(this.textAutoResize==='NONE') return;
        // Deliberately wider than the portable estimator to exercise native fit.
        this.width=value.split('\n').reduce((n,line)=>Math.max(n,line.length),0)*(this.fontSize||12)*.66;
        this.height=Math.max(1,value.split('\n').length)*(this.fontSize||12)*1.22;
      },
      get characters(){return this.value||'';},
    };
    created.push(n);return n;
  }
  const currentPage=node('PAGE');
  currentPage.selection=[];
  const viewport={center:{x:0,y:0},zoom:1,bounds:{width:960,height:640},scrollAndZoomIntoView(){}};
  const f={
    currentPage,viewport,showUI(){},on(){},notify(){},commitUndo(){},
    ui:{postMessage(m){events.push(m);}},
    clientStorage:{getAsync:async()=>null},loadFontAsync:async()=>{},
    createFrame:()=>node('FRAME'),createText:()=>node('TEXT'),
    createSection:()=>{const s=node('SECTION');currentPage.appendChild(s);return s;},
    createRectangle:()=>node('RECTANGLE'),createEllipse:()=>node('ELLIPSE'),
    createVector:()=>node('VECTOR'),createNodeFromSvg:()=>node('FRAME'),
    createImage(){throw Error('Original cannot use a copied image.');}
  };
  const globals={figma:f,__html__:'',setInterval(fn){ticks.push(fn);return ticks.length;},clearInterval(){}};
  return {f, globals, created, events, ticks};
}

function makeContext(globals = {}) {
  const ctx=vm.createContext({
    ...globals,
    fakeRows:rows, brief,
    Websites:{artwork:()=>null}, OriginalPages:{families:[]},
    ReferenceBrands:{}, ReferenceSites:{},
  });
  vm.runInContext(engine,ctx);
  return ctx;
}

test('Figma Original assigns three distinct sources to palette, structure, and detail', () => {
  const ctx=makeContext();
  const result=vm.runInContext('FigmaOriginal.build(brief,fakeRows)',ctx);
  assert.equal(result.doc.name,'Near Horizon');
  const roles=Array.from(result.reference.roles,x=>x.role);
  assert.deepEqual(roles,['palette','structure','detail']);
  assert.equal(new Set(Array.from(result.reference.roles,x=>x.id)).size,3);
  assert.equal(result.reference.roles[0].id,'site-citrine');
  assert.equal(result.reference.roles[1].id,'pinterest-grid');
  assert.equal(result.reference.roles[2].id,'x-lines');
  assert.equal(result.doc.reference.mode,'figma-original');
  assert.equal(result.doc.nodes.some(n=>n.type==='image'||n.art||n.vaultSource),false);
});

test('desktop and phone frames reflow, preserve copy, and stay inside the design bounds', () => {
  const ctx=makeContext();
  const result=vm.runInContext('FigmaOriginal.build(brief,fakeRows)',ctx);
  const [desktop,mobile]=[result.board.screens.find(s=>s.width===1200),result.board.screens.find(s=>s.width===390)];
  const get=(s,name)=>s.layers.find(l=>l.name===name);
  for(const screen of [desktop,mobile]) {
    assert.equal(get(screen,'headline').text,'Near Horizon');
    assert.equal(get(screen,'action label').text,'Choose a night');
    assert.equal(get(screen,'index title 0').text,'Lunar paths');
    assert.ok(get(screen,'sky path').kind==='line');
    for(const l of screen.layers) {
      assert.ok(l.x>=0 && l.y>=0 && l.x+l.w<=screen.width+.1 && l.y+l.h<=screen.height+.1, l.name);
      if (/headline|lead|index title/.test(l.name)) {
        const minContrast=4.5;
        ctx.colors=[l.fill,screen.background];
        assert.ok(vm.runInContext('FigmaOriginal.contrast(...colors)',ctx)>=minContrast);
      }
    }
  }
  assert.ok(get(desktop,'editable figure').x>get(desktop,'headline').x);
  assert.ok(get(mobile,'editable figure').y>get(mobile,'headline').y);
  assert.ok(get(desktop,'index title 1').x>get(desktop,'index title 0').x);
  assert.ok(get(mobile,'index title 1').y>get(mobile,'index title 0').y);
});

test('local picks take priority, but an incomplete selection uses distinct bundled fallback', () => {
  const ctx=makeContext();
  ctx.two=[{...rows[0],id:'local:0', family:'user',title:'Local first'}, {...rows[1],id:'local:1',family:'user',title:'Local second'}, ...rows];
  const selections=vm.runInContext('FigmaOriginal.match(brief,two)',ctx);
  assert.equal(selections.filter(x=>x.ref.id.startsWith('local:')).length,2);
  assert.equal(new Set(Array.from(selections,x=>x.ref.id)).size,3);
  assert.throws(()=>vm.runInContext('FigmaOriginal.build(brief,[fakeRows[0]])',ctx),/three different/);
});

test('the native plugin build consumes the original board and creates editable frames, text, and a vector', async () => {
  const {f,globals,events,ticks} = fakePlugin();
  const ctx=makeContext(globals);
  vm.runInContext(read('figma.js'),ctx);
  const payload=vm.runInContext('FigmaOriginal.build(brief,fakeRows)',ctx);
  await f.ui.onmessage({kind:'build', ...payload,count:25,speed:Number.MAX_SAFE_INTEGER});
  assert.equal(events.at(-1).state,'running',JSON.stringify(events));
  // Advance the native animation into its terminal frame without real-world delays.
  vm.runInContext('run.last -= 250',ctx);
  ticks.at(-1)();
  assert.equal(events.at(-1).kind,'done',JSON.stringify(events));
  assert.equal(f.currentPage.children.filter(x=>x.name.includes('temporary')).length,0);
  const section=f.currentPage.children.find(n=>n.type==='SECTION');
  assert.equal(section.children.filter(n=>n.type==='FRAME').length,2,'No duplicate capture-detail frames');
  const frames=f.currentPage.selection;
  assert.deepEqual(Array.from(frames,x=>x.width).sort((a,b)=>a-b),[390,1200]);
  for (const frame of frames) {
    assert.ok(frame.children.some(n=>n.type==='TEXT'&&n.characters==='Near Horizon'));
    assert.ok(frame.children.some(n=>n.type==='VECTOR'&&n.vectorPaths.length===1));
    assert.ok(frame.children.some(n=>n.type==='RECTANGLE'));
    assert.ok(frame.children.every(n=>!(Array.isArray(n.fills)&&n.fills.some(p=>p.type==='IMAGE'))));
  }
  await f.ui.onmessage({kind:'readback',id:'roundtrip',design:payload.doc.id});
  assert.equal(events.at(-1).id,'roundtrip');
  assert.ok(events.at(-1).read.nodes.some(n=>n.text==='Choose a night'));
  await f.ui.onmessage({kind:'ui-ready'});
  assert.equal(events.at(-1).kind,'restore');
  assert.equal(events.at(-1).doc.reference.mode,'figma-original');
});

test('scope supports one device and three semantic pages without cloning page regions', () => {
  const ctx=makeContext();
  const result=vm.runInContext("FigmaOriginal.build(brief,fakeRows,{device:'mobile',pageCount:3})",ctx);
  assert.deepEqual(Array.from(result.board.screens,x=>x.width),[390,390,390]);
  assert.deepEqual(Array.from(result.doc.screens,x=>x.pageLabel),['Overview','Observation Guide','Viewing Checklist']);
  const get=(screen,name)=>screen.layers.find(l=>l.name===name);
  assert.equal(get(result.board.screens[0],'headline').text,'Near Horizon');
  assert.match(get(result.board.screens[1],'headline').text,/target\s+worth following/);
  assert.match(get(result.board.screens[2],'headline').text,/next\s+clear\s+night/);
  assert.equal(get(result.board.screens[2],'sky path'),undefined);
  assert.ok(get(result.board.screens[2],'checklist marker 0'));
  const one=vm.runInContext("FigmaOriginal.build(brief,fakeRows,{device:'desktop',pageCount:1})",ctx);
  assert.deepEqual(Array.from(one.board.screens,x=>x.width),[1200]);
});

test('scoped offline edits affect both variants of the selected page, and no other page', () => {
  const ctx=makeContext();
  vm.runInContext("const scopeTest=FigmaOriginal.build(brief,fakeRows,{device:'both',pageCount:2})",ctx);
  const result=vm.runInContext("FigmaOriginal.edit(scopeTest.doc,'page-2','Set CTA to Review the sky')",ctx);
  assert.equal(result.doc.screens.length,4);
  const old=vm.runInContext('scopeTest.doc',ctx);
  for(const page of result.doc.screens) {
    const edited=result.doc.nodes.find(n=>n.id===page.id+'-action-label');
    const before=old.nodes.find(n=>n.id===page.id+'-action-label');
    assert.equal(edited.text,page.pageKey==='page-2'?'Review the sky':before.text);
  }
  assert.throws(()=>vm.runInContext("FigmaOriginal.edit(scopeTest.doc,'page-7','Change headline to New title')",ctx),/existing page/);
});

test('native reopened Observation Guide commits visible CTA and positions every card label within its background', async () => {
  const {f,globals,events,ticks} = fakePlugin();
  const ctx=makeContext(globals);
  vm.runInContext(read('figma.js'),ctx);
  const payload=vm.runInContext("FigmaOriginal.build(brief,fakeRows,{device:'both',pageCount:2})",ctx);
  async function finish(payload,prev=null) {
    await f.ui.onmessage({kind:'build',...payload,prev,count:25,speed:Number.MAX_SAFE_INTEGER});
    assert.equal(events.at(-1).state,'running',JSON.stringify(events.at(-1)));
    vm.runInContext('run.last -= 250',ctx);
    ticks.at(-1)();
    assert.equal(events.at(-1).kind,'done',JSON.stringify(events.at(-1)));
  }
  await finish(payload);
  await f.ui.onmessage({kind:'ui-ready'});
  ctx.reopened=events.at(-1).doc;
  ctx.oldBoard=payload.board;
  const frames=f.currentPage.selection;
  const target=frames.filter(x=>x.name.startsWith('Observation Guide'));
  const untouched=frames.filter(x=>x.name.startsWith('Overview'));
  const shape=x=>x.children.map(n=>[n.name,n.characters,n.x,n.y,n.width,n.height]);
  const original=untouched.map(shape);
  // Simulate an older revision's mismatched painted frame geometry on readback.
  target[0].children.find(n=>n.name==='primary action').height-=12;
  await f.ui.onmessage({kind:'readback',id:'old-layout',design:payload.doc.id});
  ctx.readback=events.at(-1).read;
  const edit=vm.runInContext("FigmaOriginal.edit(Doc.merge(reopened,oldBoard,readback).doc,'page-2','Change headline to Find the stars')",ctx);
  await finish(edit,payload.board);
  const reEdit=vm.runInContext("FigmaOriginal.edit(Doc.merge(reopened,oldBoard,readback).doc,'page-2','Set CTA to Compare the viewing windows')",ctx);
  await finish(reEdit,edit.board);
  const inside=(label,container) => {
    assert.ok(label.x>=container.x && label.y>=container.y, label.name);
    assert.ok(label.x+label.width<=container.x+container.width+.01,label.name+' right');
    assert.ok(label.y+label.height<=container.y+container.height+.01,label.name+' bottom');
  };
  for(const screen of target) {
    const n=name=>screen.children.find(x=>x.name===name);
    assert.match(n('action label').characters.replace(/\s+/g,' '),/^Compare the viewing windows$/);
    assert.equal(n('action label').opacity,1);
    assert.equal(n('action label').textAutoResize,'NONE');
    assert.ok(n('action label').fontSize>=12);
    inside(n('action label'),n('primary action'));
    for(let i=0;i<3;i++){
      const box=n('section '+i), number=n('index number '+i), label=n('index title '+i);
      inside(number,box); inside(label,box);
      assert.ok(label.x>=number.x+number.width || label.y>=number.y+number.height);
    }
  }
  assert.deepEqual(untouched.map(shape),original);
});
