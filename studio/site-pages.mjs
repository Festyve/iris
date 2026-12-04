const routes = ['home','details','resources','contact'];
const devices = new Set(['responsive','desktop','mobile']);
const labels = { home:'Home',details:'Overview',resources:'Resources',contact:'Next steps' };
const clean = (v,max) => typeof v === 'string' ? v.trim().replace(/[\u0000-\u001f\u007f]/g,' ').slice(0,max) : '';
const esc = text => clean(text,650).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);

export function normalizeScope(input={}) {
  const count = Number(input.pageCount);
  return {
    device: devices.has(input.device) ? input.device : 'responsive',
    pageCount: Number.isInteger(count) && count >= 1 && count <= 4 ? count : 1,
    pageId: routes.includes(input.pageId) ? input.pageId : 'home',
  };
}

export function requestedPage(snapshot, pageId) {
  return siteRoutes(snapshot).includes(pageId) ? pageId : 'home';
}

export function siteRoutes(plan) {
  return routes.slice(0,normalizeScope(plan?.site).pageCount);
}

export function routeLabel(id) { return labels[id] || labels.home; }
export function previewWidth(device) { return device === 'desktop' ? 1024 : device === 'mobile' ? 390 : 0; }

export function scopePlan(plan, scope, previous) {
  const options = normalizeScope(scope);
  const site = { ...normalizeScope(previous?.site || options), pageId:'home' };
  const priorPages = previous?.site?.pages || {};
  return { ...plan, scope:{...options, pageCount:site.pageCount}, site:{ ...site, pages:{...priorPages} } };
}

export function reviseSitePage(previous, brief, direction, scope) {
  if (!previous?.site || !scope || requestedPage(previous,scope.pageId) === 'home') return null;
  const pageId = scope.pageId;
  const current = previous.site.pages?.[pageId] || {};
  const text = clean(brief,900).replace(/^please\s+/i,'').replace(/[.!]$/,'');
  const title = /^(?:(?:set|change) (?:the )?(?:page )?(?:title|name) to|rename (?:this|the) page to)\s+(.+)$/i.exec(text);
  const intro = /^(?:set|change) (?:the )?(?:page )?(?:intro|introduction|summary) to\s+(.+)$/i.exec(text);
  const layout = /^(?:switch|change|set) (?:the )?(?:layout )?to (editorial|index)(?: layout)?$/i.exec(text);
  const next = { ...current };
  if (title && clean(title[1],90)) next.title = clean(title[1],90);
  else if (intro && clean(intro[1],300)) next.intro = clean(intro[1],300);
  else if (layout) next.direction = layout[1].toLowerCase();
  else throw new RangeError('For this page, try “Set title to …”, “Set intro to …”, or “Switch to the index layout”.');
  if (direction === 'editorial' || direction === 'index') next.direction = direction;
  const pageTitle = next.title || labels[pageId];
  return {
    ...previous,
    // Source site title, home design and all other pages remain unmodified.
    pageTitle, direction:next.direction || previous.direction, siteHomeDirection:previous.siteHomeDirection || previous.direction,
    scope:{...normalizeScope(scope), pageCount:siteRoutes(previous).length},
    site:{...previous.site,pages:{...previous.site.pages,[pageId]:next}},
    mechanism:'Edit only '+pageTitle+'. The other pages keep their content and design.',
    suggestion: undefined,
  };
}

export function siteNavigation(plan) {
  if (siteRoutes(plan).length < 2) return '';
  return '<nav aria-label="Site pages" class="site-nav">' + siteRoutes(plan).map((id,i) =>
    '<a data-native-route href="#site-'+id+'"><small>0'+(i+1)+'</small>'+labels[id]+'</a>').join('') + '</nav>';
}

export function renderSitePages(plan, profile, artPages = []) {
  return siteRoutes(plan).slice(1).map(id => {
    const edit = plan.site?.pages?.[id] || {};
    const artPage = artPages.find(page=>page.id===id);
    const type = edit.direction === 'index' ? 'index' : 'editorial';
    const base = {
      details:{title:'Overview',intro:profile.intro, primary:'Read the outline'},
      resources:{title:'Resources',intro:'Use the notes below as a practical starting point.',primary:'Browse resources'},
      contact:{title:'Next steps',intro:'Make a short plan so you know what to do after leaving this page.',primary:'See your checklist'},
    }[id];
    const points = artPage?.points.map(row=>[row.title,row.detail]) || profile.entries;
    const entries = id === 'details'
      ? '<ol class="site-outline">'+points.map(([name,note])=>'<li><h2>'+esc(name)+'</h2><p>'+esc(note)+'</p></li>').join('')+'</ol>'
      : id === 'resources'
        ? '<div class="site-resource">'+points.map(([name,note])=>'<details><summary>'+esc(name)+'</summary><p>'+esc(note)+'</p></details>').join('')+'</div>'
        : artPage
          ? '<ul class="site-checklist">'+points.map(([name,note])=>'<li><label><input type="checkbox"><span><strong>'+esc(name)+'</strong><br>'+esc(note)+'</span></label></li>').join('')+'</ul><p class="site-session-note">Checklist changes are temporary and stay in this preview.</p>'
          : '<ul class="site-checklist"><li><label><input type="checkbox">Choose the part you want to explore.</label></li><li><label><input type="checkbox">Write the question you want answered.</label></li><li><label><input type="checkbox">Decide what you want to do next.</label></li></ul><p class="site-session-note">Checklist changes are temporary and stay in this preview.</p>';
    return '<main class="site-route site-subpage" id="site-'+id+'" data-sub-layout="'+type+'"><header><span>'+esc(plan.title)+'</span></header>'
      +'<div class="site-subgrid"><section class="site-subhero"><p class="site-kicker">'+labels[id]+'</p><h1>'+esc(edit.title || artPage?.title || base.title)+'</h1><p>'+esc(edit.intro || artPage?.intro || base.intro)+'</p>'
      +'<a class="action" data-primary href="#content-'+id+'">'+base.primary+' ↓</a></section>'
      +'<div class="site-page-content" id="content-'+id+'" tabindex="-1">'+entries+'</div></div></main>';
  }).join('');
}

export const siteCSS = [
  '.site-route:not(#site-home){display:none}',
  ...routes.map(id => 'body:has(.site-route#site-'+id+':target) .site-route:not(#site-'+id+'),body[data-site-page="'+id+'"]:not(:has(.site-route:target)) .site-route:not(#site-'+id+'){display:none}'),
  ...routes.map(id => 'body:has(.site-route#site-'+id+':target) #site-'+id+',body[data-site-page="'+id+'"]:not(:has(.site-route:target)) #site-'+id+'{display:block}'),
  '.site-nav{margin:0 auto;max-width:92rem;padding:.65rem clamp(1.25rem,5vw,5.5rem);display:flex;gap:.55rem 1.5rem;flex-wrap:wrap;font:700 .82rem/1.5 system-ui,sans-serif}',
  '.site-nav a{min-height:35px;display:inline-flex;align-items:center;gap:.45rem}',
  '.site-nav small,.site-kicker{font:700 .73rem/1.5 ui-monospace,monospace;text-transform:uppercase;letter-spacing:.1em}',
  '.site-subpage header{min-height:3.4rem}',
  '.site-subgrid{padding-top:clamp(2rem,8vw,7rem);display:grid;gap:clamp(2rem,5vw,5rem)}',
  '.site-subpage[data-sub-layout=index] .site-subgrid{grid-template-columns:minmax(0,2fr) minmax(0,3fr)}',
  '.site-subhero h1{margin-top:.55rem;font-size:clamp(2.6rem,7vw,6.3rem)}',
  '.site-subhero>p:not(.site-kicker){max-width:48ch;margin:1.2rem 0 1.65rem}',
  '.site-page-content{min-width:0}',
  '.site-outline{display:grid;gap:1rem;counter-reset:page-steps}',
  '.site-outline li{border-top:2px solid;padding:.85rem 0;counter-increment:page-steps}',
  '.site-outline h2:before{content:counter(page-steps,decimal-leading-zero) " / ";font:.73rem/1.4 ui-monospace,monospace}',
  '.site-outline p,.site-resource p,.site-session-note{max-width:54ch;margin:.45rem 0 0}',
  '.site-resource{border-top:2px solid}.site-resource details{border-bottom:1px solid;padding:.7rem .3rem}',
  '.site-checklist{list-style:none;padding:0;margin:0;background:var(--panel,#e8ebe5);display:grid;gap:0}',
  '.site-checklist li+li{border-top:1px solid}.site-checklist label{display:flex;padding:.55rem 1rem;align-items:center;gap:.9rem}',
  '@media(max-width:700px){.site-subpage[data-sub-layout=index] .site-subgrid{grid-template-columns:minmax(0,1fr)}.site-nav{gap:.3rem .9rem}}',
].join('\n');
