import assert from 'node:assert/strict';
import test from 'node:test';
import { compileArtifact, planBuild, verifyArtifact } from '../studio/compiler.mjs';
import { normalizeScope, reviseSitePage, scopePlan, siteRoutes } from '../studio/site-pages.mjs';

const home = planBuild({brief:'An event landing page called Longwave Festival'});
test('one page means one document page and no site navigation by default', () => {
  const plan = scopePlan(home,normalizeScope(),null);
  const html = compileArtifact(plan);
  assert.equal(siteRoutes(plan).length,1);
  assert.equal((html.match(/<main\b/g)||[]).length,1);
  assert.doesNotMatch(html,/aria-label="Site pages"|id="site-details"/);
  assert.equal(verifyArtifact(html,plan).length,4);
});
test('offline routes have distinct purposes and a scoped edit changes only its own markup', () => {
  const site=scopePlan(home,{pageCount:4,device:'mobile'},null);
  const html=compileArtifact(site);
  assert.deepEqual(siteRoutes(site),['home','details','resources','contact']);
  assert.match(html,/aria-label="Site pages"/);
  assert.match(html,/class="site-outline"/);
  assert.match(html,/class="site-resource"/);
  assert.match(html,/class="site-checklist"/);
  const updated=reviseSitePage(site,'Set title to Lineup and schedule',undefined,{pageCount:1,pageId:'details',device:'mobile'});
  assert.deepEqual(siteRoutes(updated),siteRoutes(site));
  assert.equal(updated.pageTitle,'Lineup and schedule');
  assert.equal(updated.title,site.title);
  const changed=compileArtifact(updated);
  for (const id of ['home','resources','contact']) {
    const page = value=>value.match(new RegExp('<main[^>]+id="site-'+id+'"[^>]*>[\\s\\S]*?</main>'))[0];
    assert.equal(page(changed),page(html));
  }
  assert.match(changed,/<h1>Lineup and schedule<\/h1>/);
  assert.match(compileArtifact(updated,{previewPage:'details'}),/data-site-page="details"/);
  const intro = planBuild({brief:'Set intro to Plan a night of local music and workshops',previous:site});
  assert.match(compileArtifact(intro),/Plan a night of local music and workshops/);
  assert.throws(()=>reviseSitePage(site,'Make the accent red',undefined,{pageId:'details'}),/For this page/);
});
