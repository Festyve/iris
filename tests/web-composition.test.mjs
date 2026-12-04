import assert from 'node:assert/strict';
import test from 'node:test';
import { compileArtifact, planBuild, verifyArtifact } from '../studio/compiler.mjs';

const references = [
  { id:'graphic', title:'Single headline study', tags:['hierarchy','typography'], visual:{aspect:'wide', contrast:'strong'} },
  { id:'menu', title:'Narrow menu study', tags:['navigation'], visual:{aspect:'tall'} },
  { id:'surface', title:'Ink surface study', tags:['palette','texture'], visual:{scheme:'dark', density:'dense', accent:'#c97743'} },
];

test('different studies affect different design roles without embedding images', () => {
  const plan = planBuild({brief:'An event landing page called Night Shift',refs:references});
  assert.deepEqual(plan.visual.provenance.map(({role,id})=>[role,id]),
    [['hierarchy','graphic'],['navigation','menu'],['surface','surface']]);
  assert.equal(plan.visual.framing,'wide');
  assert.equal(plan.visual.index,'stack');
  assert.equal(plan.visual.scheme,'dark');
  assert.equal(plan.visual.density,'dense');
  const html = compileArtifact(plan);
  assert.match(html,/data-composition="signal"/);
  assert.match(html,/data-pattern="stack"/);
  assert.match(html,/--accent:#c97743/);
  assert.doesNotMatch(html,/<img|data:image|blob:|Ink surface study/);
  assert.equal(verifyArtifact(html,plan).length,4);
});

test('brief constraints beat image traits, details survive and explicit revision colors work', () => {
  const plan = planBuild({brief:'A spacious light theme portfolio called Clay House with accent blue', refs:references});
  assert.equal(plan.visual.family,'gallery');
  assert.equal(plan.visual.scheme,'light');
  assert.equal(plan.visual.density,'quiet');
  assert.equal(plan.accent,'#23578d');
  const revised = planBuild({brief:'Make the accent red',previous:plan});
  assert.equal(revised.visual.family,'gallery');
  assert.deepEqual(revised.visual.provenance,plan.visual.provenance);
  assert.match(compileArtifact(revised),/--accent:#af2635/);
});

test('malformed reference traits cannot inject CSS or claim image evidence', () => {
  const plan = planBuild({brief:'An operations app called Dispatch',refs:[{id:'unsafe',title:'Palette note', tags:['palette'],
    visual:{scheme:'dark" onload="alert(1)',accent:'#x;background:url(//test)}}',aspect:'wide2'}}]});
  assert.equal(plan.visual.family,'ledger');
  assert.equal(plan.visual.scheme,'light');
  assert.ok(!plan.visual.provenance.some(p=>p.id==='unsafe'));
  assert.doesNotMatch(compileArtifact(plan),/onload|background:url/);
});

test('a pinned image without tags can drive the surface role and its visual tokens', () => {
  const plan = planBuild({brief:'Landing page called North',refs:[references[2],{
    id:'portrait', title:'Portrait-only upload', pinned:true, visual:{scheme:'light',density:'quiet',accent:'#3d6e83'}
  }]});
  assert.equal(plan.visual.provenance.find(item=>item.role==='surface').id,'portrait');
  assert.equal(plan.visual.density,'quiet');
  assert.equal(plan.accent,'#3d6e83');
});
