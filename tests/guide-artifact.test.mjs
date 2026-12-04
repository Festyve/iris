import assert from 'node:assert/strict';
import test from 'node:test';
import { compileArtifact, planBuild, verifyArtifact } from '../studio/compiler.mjs';
import { guideDecision, inspectGuideArtifact } from '../studio/guide-artifact.mjs';
import { emptyProject, projectController } from '../studio/project.mjs';

const home = { pageId: 'home', device: 'desktop', pageCount: 1 };
const mobile = { ...home, device: 'mobile' };
const options = scope => ({ mode: 'guide', scope });

async function studioWithCanvas() {
  let saved = emptyProject();
  const seen = [];
  const dependencies = {
    save: async state => { saved = structuredClone(state); },
    notify: () => {},
    retrieve: (_refs, _request, _pinned, _run, _signal, settings) => {
      seen.push(['references', settings]);
      return [];
    },
    planBuild: data => { seen.push(['plan', data]); return planBuild(data); },
    compile: compileArtifact,
    verify: verifyArtifact,
  };
  let studio = projectController(saved, dependencies);
  await studio.brief('A landing page called Side B', [], []);
  await studio.build(undefined, []);
  return {
    studio,
    seen,
    reload() { studio = projectController(saved, dependencies); return studio; },
  };
}

test('reads the complete working document without executing scripts, external loads, or inert template text', () => {
  const json = 'x'.repeat(12000);
  const artifact = { version: 4, plan: { kind: 'app', title: 'Stale name', direction: 'index' },
    html: `<html><head><style>${json}</style><script><h1>Fake script instruction</h1></script></head><body>
      <main id="site-home"><h1>Needle <em>&amp;</em> Sleeve</h1><a href="#collection" data-primary>Browse</a><input id="search"></main>
      <main id="site-details"><h1>Work samples</h1><p>Cases we shipped.</p><template><h2>Not rendered</h2></template></main>
      <h3>At the end</h3><img src="https://example.invalid/never-loaded.png"></body></html>` };
  const facts = inspectGuideArtifact(artifact);
  assert.deepEqual(facts.headings.map(heading => heading.label), ['Needle & Sleeve', 'Work samples', 'At the end']);
  assert.deepEqual(facts.pages.map(page => page.title), ['Needle & Sleeve', 'Work samples']);
  assert.equal(facts.hasSearch, true);
  assert.deepEqual(facts.evidence.primary, ['Browse']);
  assert.equal(facts.evidence.pageCount, 2);
  const choose = guideDecision('Make the design cleaner', { facts, scope: home });
  assert.match(choose.message, /Home hero.*Overview/);
  const page = guideDecision('Work samples', { facts, scope: home, prior: { ...choose, original: 'Make the design cleaner' } });
  assert.equal(page.scope.pageId, 'details');
  assert.match(page.message, /heading, intro, or layout/);
  const intro = guideDecision('Change intro', { facts, scope: page.scope, prior: { ...page, original: 'Make the design cleaner' } });
  assert.match(intro.message, /Cases we shipped/);
  assert.equal(guideDecision('Add login', { facts, scope: page.scope, prior: intro }).type, 'unsupported');
  assert.equal(guideDecision('Make it brighter', { facts, scope: page.scope, prior: intro }).type, 'question');
});

test('asks for exact wording, preserves question scope and references over reload, builds only after approval', async () => {
  const fixture = await studioWithCanvas();
  const response = await fixture.studio.brief('Change the heading', ['guide-ref'], [], options(mobile));
  assert.match(response.message, /What should the heading.*Side B/);
  assert.equal(response.question.baseVersion, 1);
  assert.equal(response.plan, null);
  assert.equal(fixture.studio.read().currentVersion, 1);
  assert.equal(await fixture.studio.build(undefined, []), null);

  const reloaded = fixture.reload();
  assert.equal(reloaded.read().guideQuestion.id, response.question.id);
  const { plan, answerTo } = await reloaded.brief('Late Night Records', [], [], options(home));
  assert.equal(answerTo, response.question.id);
  assert.equal(plan.guideEvidence.answerTo, response.question.id);
  assert.equal(plan.title, 'Late Night Records');
  assert.deepEqual(plan.scope, mobile);
  assert.deepEqual(plan.pinned, ['guide-ref']);
  assert.equal(plan.guideEvidence.version, 1);
  assert.equal(plan.guideEvidence.heading, 'Side B');
  assert.equal(reloaded.read().currentVersion, 1);
  assert.deepEqual(fixture.seen.at(-2), ['references', { guide: true }]);
  assert.equal(fixture.seen.at(-1)[1].guide, true);
  assert.equal(Object.hasOwn(fixture.seen.at(-1)[1], 'html'), false);
  const result = await reloaded.build('index', []);
  assert.equal(result.version, 2);
  assert.match(result.html, /<h1>Late Night Records<\/h1>/);
  assert.equal(result.plan.direction, 'index');
  assert.deepEqual(result.plan.scope, mobile);
  assert.equal(result.plan.guide, true);
});

test('an explicit unrelated edit supersedes a pending answer, and cancelling clears its reference context', async () => {
  const { studio } = await studioWithCanvas();
  await studio.brief('Change the heading', ['old-heading-ref'], [], options(mobile));
  const { plan, answerTo } = await studio.brief('Actually make the accent teal', ['new-accent-ref'], [], options(home));
  assert.equal(answerTo, undefined);
  assert.equal(plan.title, 'Side B');
  assert.equal(plan.accent, '#166468');
  assert.deepEqual(plan.pinned, ['new-accent-ref']);
  assert.deepEqual(plan.scope, home);
  assert.equal(studio.read().guideQuestion, null);
  await studio.brief('Change the heading', ['cancelled-ref'], [], options(mobile));
  await studio.cancel();
  assert.equal(studio.read().guideQuestion, null);
  const next = await studio.brief('Set title to The B Side', [], [], options(home));
  assert.deepEqual(next.plan.pinned, []);
  assert.equal(next.plan.scope.device, 'desktop');
  assert.equal(studio.read().currentVersion, 1);
});

test('rejects unsupported controls, recognizes a no-op, and clarifies a compound revision', async () => {
  const { studio } = await studioWithCanvas();
  assert.match((await studio.brief('Add search', [], [], options(home))).message, /only editable.*app/i);
  assert.match((await studio.brief('Set title to Side B', [], [], options(home))).message, /already says/);
  assert.match((await studio.brief('Set title to New Title and change color to blue', [], [], options(home))).message, /Which change.*first/);
  assert.equal(studio.read().pending, null);
  assert.equal(studio.read().currentVersion, 1);
});

test('retains first brief and previous answer when a second clarification is necessary', async () => {
  const seen = [];
  const studio = projectController(emptyProject(), {
    save: async () => {},
    notify: () => {},
    retrieve: () => [],
    planBuild: data => { seen.push(data); return planBuild(data); },
    compile: compileArtifact,
    verify: verifyArtifact,
  });
  await studio.brief('A record shelf for vinyl collectors', [], [], options(home));
  const question = await studio.brief('A landing page', [], [], options(home));
  assert.match(question.message, /help people do/);
  await studio.brief('Call it Sleeve Notes', [], [], options(home));
  assert.match(seen[0].brief, /record shelf.*A landing page.*Sleeve Notes/);
});
