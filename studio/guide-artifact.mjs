// Read compiler-owned HTML as inert text. Never construct a browsing context,
// evaluate code, fetch a resource, or transfer markup to a planning provider.
const compact = (value, limit = 120) => String(value ?? '')
  .replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, limit);
const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const cleanText = html => compact(String(html).replace(/<[^>]*>/g, '').replace(
  /&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (raw, code) => {
    if (!code.startsWith('#')) {
      const name = code.toLowerCase();
      return Object.hasOwn(entities, name) ? entities[name] : raw;
    }
    const n = /^#x/i.test(code) ? parseInt(code.slice(2), 16) : Number(code.slice(1));
    return n > 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : raw;
  }));
function openingCopy(markup) {
  const content = /<h1(?:\s+[^>]*)?>[\s\S]*?<\/h1\s*>[\s\S]*?<p(?:\s+[^>]*)?>([\s\S]*?)<\/p\s*>/i.exec(markup)?.[1];
  return content ? cleanText(content) : '';
}
const unique = values => [...new Set(values.filter(Boolean))];
const article = value => '“' + value + '”';
const attributes = () => /(?:^|\s)([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>\x60]+)))?/g;

function props(source) {
  return Object.fromEntries(Array.from(source.matchAll(attributes()), ([, name, dbl, single, bare]) =>
    [name.toLowerCase(), dbl ?? single ?? bare ?? '']));
}

export function inspectGuideArtifact(artifact) {
  if (!artifact) return null;
  const raw = typeof artifact.html === 'string' ? artifact.html : '';
  const markup = raw.replace(/<!--[\s\S]*?-->|<(script|style|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
  const plan = artifact.plan || {};
  const headings = Array.from(markup.matchAll(/<h([1-6])(?:\s+[^>]*)?>([\s\S]*?)<\/h\1\s*>/gi),
    ([, level, label]) => ({ level: Number(level), label: cleanText(label) })).filter(heading => heading.label);
  const navigation = Array.from(markup.matchAll(/<nav\b([^>]*)>([\s\S]*?)<\/nav\s*>/gi), ([, attrs, content]) => ({
    label: cleanText(props(attrs)['aria-label'] || ''),
    links: Array.from(content.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi), ([, link, text]) =>
      ({ href: compact(props(link).href, 100), label: cleanText(text) }))
  }));
  const controls = [];
  for (const [, type, attrs, contents] of markup.matchAll(/<(a|button|summary|input|textarea|select)\b([^>]*?)(?:>([\s\S]*?)<\/\1\s*>|>)/gi)) {
    const meta = props(attrs);
    controls.push({ type: type.toLowerCase(), id: compact(meta.id), name: cleanText(meta['aria-label'] || contents || meta.placeholder || ''),
      primary: Object.hasOwn(meta, 'data-primary') });
  }
  const pages = [{ id: 'home', label: 'Home', title: headings.find(h => h.level === 1)?.label || compact(plan.title), intro: openingCopy(markup) }];
  const plannedPages = Array.isArray(plan.site?.pages) ? plan.site.pages : Object.entries(plan.site?.pages || {}).map(([id, value]) => ({ id, ...value }));
  for (const page of plannedPages) {
    const id = compact(page.id || page.slug, 40);
    if (!id || !/^[a-z][a-z\d-]*$/.test(id)) continue;
    const current = pages.find(item => item.id === id);
    const label = compact(page.label || page.name || page.navLabel || page.title || id);
    if (current) {
      current.label = label || current.label;
      current.title ||= compact(page.title);
    } else {
      pages.push({ id, label, title: compact(page.title) || label });
    }
  }
  for (const nav of navigation) {
    for (const link of nav.links) {
      const id = /^(?:#(?:(?:page|site)[=:-])?|\/)?(home|details|resources|contact)$/.exec(link.href)?.[1];
      if (id && link.label && !pages.some(page => page.id === id)) pages.push({ id, label: link.label, title: link.label });
    }
  }
  for (const [, attrs, body] of markup.matchAll(/<main\b([^>]*)>([\s\S]*?)<\/main\s*>/gi)) {
    const id = /^site-(home|details|resources|contact)$/.exec(props(attrs).id)?.[1];
    if (!id) continue;
    const routeHeading = cleanText(body.match(/<h1(?:\s+[^>]*)?>([\s\S]*?)<\/h1\s*>/i)?.[1] || '');
    const existing = pages.find(page => page.id === id);
    const labels = { home: 'Home', details: 'Overview', resources: 'Resources', contact: 'Next steps' };
    if (existing) {
      existing.label = labels[id];
      existing.title = routeHeading || existing.title;
      existing.intro = openingCopy(body) || existing.intro;
    } else pages.push({ id, label: labels[id], title: routeHeading || labels[id], intro: openingCopy(body) });
  }
  const pageCount = pages.length;
  return {
    version: artifact.version, kind: plan.kind, direction: plan.direction, accent: plan.accent,
    pages, headings, controls, navigation, hasSearch: controls.some(c => c.id === 'search'),
    hasFilter: controls.some(c => c.id === 'only-saved'),
    evidence: { pageCount, headings: headings.length, controls: controls.length,
      primary: unique(controls.filter(c => c.primary).map(c => c.name)).slice(0, 4) }
  };
}

const accents = { rust: '#a43c26', red: '#af2635', blue: '#184a99', green: '#235a43', purple: '#674184',
  orange: '#ab4a13', teal: '#166468', pink: '#a93666', black: '#252522' };
const colorWord = '(?:' + Object.keys(accents).join('|') + '|#[\\da-f]{6})';
const colorOnly = new RegExp('^' + colorWord + '$', 'i');
const cleanRequest = text => compact(text, 3000).replace(/^(?:please|actually|instead)\s*[:,]?\s+/i, '').trim();
const displayed = (facts, scope) => facts.pages.find(p => p.id === scope.pageId) || facts.pages[0];
const question = (kind, message, scope) => ({ type: 'question', kind, message, scope });
const unsupported = message => ({ type: 'unsupported', message });
function literalPart(value) { return compact(value, 100).replace(/^[“"']|[”"']$/g, '').trim(); }

function action(text) {
  const target = '(?:the )?(?:(?:hero|home|homepage|page|site|app) )?(?:heading|headline|title|name)';
  let matches;
  if ((matches = /^(?:set|change|replace|update|write) (?:the )?(?:hero )?(?:intro|introduction|subheading|supporting copy) (?:to|as) (.+)$/i.exec(text))) {
    const intro = compact(matches[1], 400);
    if (intro) return { kind: 'intro', value: intro, request: 'Set intro to ' + intro };
  }
  text = text.replace(/[.!]$/, '');
  if ((matches = new RegExp('^(?:(?:set|change|rename|make|update) ' + target + ' (?:to|as)|rename (?:it|this|the (?:app|page|site)) to|call it) (.+)$', 'i').exec(text))) {
    const title = literalPart(matches[1]);
    if (title) return { kind: 'title', value: title, request: 'Set title to ' + title };
  }
  if ((matches = /^(?:(?:switch|change|set)(?: the (?:layout|direction))? to |use |make it )?(?:the |an? )?(editorial|index)(?: layout| direction)?$/i.exec(text))) {
    const value = matches[1].toLowerCase();
    return { kind: 'layout', value, request: 'Switch to the ' + value + ' layout' };
  }
  if ((matches = new RegExp('^(?:(?:set|change|make|use)(?: the)?(?: accent(?: colou?r)?| colou?r| palette| it)?(?: to)? )?(' + colorWord + ')(?: accent)?$', 'i').exec(text))) {
    const value = matches[1].toLowerCase();
    return { kind: 'accent', value, request: 'Make the accent ' + value };
  }
  if ((matches = /^(add|enable|show|remove|disable|hide) (?:the |a )?(search|filters?)(?: bar)?$/i.exec(text))) {
    const kind = matches[2].toLowerCase().startsWith('filter') ? 'filter' : 'search';
    const value = /^(?:add|enable|show)$/i.test(matches[1]);
    return { kind, value, request: (value ? 'Add ' : 'Remove ') + kind };
  }
  return null;
}

function pageIn(text, facts) {
  const lower = text.toLowerCase().trim().replace(/^the /, '').replace(/[.!?]$/, '');
  const pages = facts.pages;
  const matches = pages.filter(page => {
    const names = unique([page.id, page.label, page.title, ...(page.id === 'home' ? ['home page', 'homepage', 'home hero'] : [])])
      .filter(name => name.length > 2);
    return names.some(name => {
      const word = name.toLowerCase();
      const escape = word.replace(/[.*+?^$${}()|[\]\\]/g, '\\$&');
      return lower === word || lower === word + ' page' || new RegExp('(?:^|\\s)(?:on|in|for|the) (?:the )?' + escape + '(?: page| hero| heading| title| intro| layout|$)', 'i').test(lower);
    });
  });
  return matches.length === 1 ? matches[0] : null;
}

function component(text) {
  if (/\b(?:intro(?:duction)?|subheading|supporting copy)\b/i.test(text)) return 'intro';
  if (/\b(?:title|name|headline|heading|rename)\b/i.test(text)) return 'title';
  if (/\b(?:accent|colou?r|palette)\b/i.test(text)) return 'accent';
  if (/\b(?:layout|arrange|editorial|index)\b/i.test(text)) return 'layout';
  if (/\b(?:search|filter)\b/i.test(text)) return 'controls';
  return '';
}

function contentQuestion(kind, facts, scope) {
  const page = displayed(facts, scope);
  const target = article(page.label);
  const present = page.title ? ' The current heading is ' + article(page.title) + '.' : '';
  const primary = facts.evidence.primary[0] ? ' The design’s primary action is ' + article(facts.evidence.primary[0]) + '.' : '';
  switch (kind) {
    case 'title': return question(kind, 'What should the heading on ' + target + ' say?' + present, scope);
    case 'intro':
      return question(kind, 'What exact introduction should appear on ' + target + '? Include the project or section detail you want visitors to see.' +
        (page.intro ? ' It currently opens with ' + article(page.intro) + (/[.!?]$/.test(page.intro) ? '' : '.') : ''), scope);
    case 'accent':
      if (page.id !== 'home') return unsupported('The accent belongs to Home. On ' + target + ' I can revise the heading, introduction, or layout.');
      return question(kind, 'What accent should ' + target + ' use? Choose a color like blue or teal, or give me a six-digit hex color.', scope);
    case 'layout': return question(kind, 'For ' + target + ', should I use an editorial opening spread or an index with the introduction beside the entries?', scope);
    case 'controls':
      if (facts.kind !== 'app') return unsupported('This is a landing page. Search and shortlist filters are supported in the app collection, not on this page. I can revise the heading, intro, accent, or layout here.');
      return question(kind, 'What should change: add or remove search, or add or remove the shortlist filter?', scope);
    default: return question('component', 'What should change on ' + target + '? Choose the heading, intro, ' + (page.id === 'home' ? 'accent, or ' : 'or ') + 'layout.' + primary, scope);
  }
}

function restrict(edit, facts, scope) {
  const page = displayed(facts, scope);
  if (edit.kind === 'search' || edit.kind === 'filter') {
    if (facts.kind !== 'app' || page.id !== 'home') return unsupported('Search and shortlist filters are only editable on the app’s Home collection. I can revise the heading, intro, accent, or layout of ' + article(page.label) + ' instead.');
    const on = edit.kind === 'search' ? facts.hasSearch : facts.hasFilter;
    if (on === edit.value) return unsupported('The current design ' + (on ? 'already has ' : 'does not have ') + (edit.kind === 'search' ? 'search' : 'a shortlist filter') + '. No change was made.');
  }
  if (edit.kind === 'accent' && page.id !== 'home') return unsupported('The accent belongs to Home. On ' + article(page.label) + ' I can revise the heading, introduction, or layout.');
  if (edit.kind === 'title' && page.title === edit.value) return unsupported('The heading on ' + article(page.label) + ' already says ' + article(page.title) + '. No change was made.');
  if (edit.kind === 'accent' && page.id === 'home' && (accents[edit.value] || edit.value) === facts.accent &&
      (!scope.device || scope.device === 'responsive')) return unsupported('The current design already uses that accent. No change was made.');
  return { type: 'edit', ...edit, scope };
}

export function guideDecision(text, { facts, scope = {}, prior = null } = {}) {
  const input = cleanRequest(text);
  if (/^(?:cancel(?: this| question)?|never ?mind|forget it|stop)[.!]?$/i.test(input)) return { type: 'cancel', message: 'Cancelled that question. The current design is unchanged.' };
  const reset = /^(?:new request|different request|start over)\s*(?::|—|-)\s*/i.exec(input);
  const namedInput = reset ? input.slice(reset[0].length) : input;
  const command = /^(?:set|change|make|use|switch|add|remove|show|hide|rename|call|update|replace|write|enable|disable)\b/i;
  // “Teal” can be a title if that's what the current question asks for.
  const direct = prior && ['title', 'intro'].includes(prior.kind) && !command.test(namedInput) ? null : action(namedInput);
  // An explicit, different edit opens a separate request. A short answer to an
  // active question instead retains the question's artifact, scope and references.
  if (reset || (direct && prior && !['brief', 'component', 'controls', 'page', direct.kind].includes(prior.kind))) prior = null;
  return { ...decide(namedInput, direct, facts, scope, prior), continued: Boolean(prior) };
}

function decide(namedInput, direct, facts, scope, prior) {
  if (!facts) {
    if (prior) {
      const full = [prior.original, ...(prior.answers || []), direct?.kind === 'title' ? 'called ' + direct.value : namedInput].join(' — ');
      if (/^(?:a |an )?(?:page|app|website|site|landing page)[.!]?$/i.test(namedInput))
        return question('brief', 'What should ' + (/app/i.test(namedInput) ? 'the app' : 'the page') + ' help people do, and who is it for?', scope);
      return { type: 'new', request: full, scope: prior.scope || scope };
    }
    if (/^(?:build |make |design |create )?(?:me )?(?:a |an |the )?(?:site|website|page|landing page|app|application|dashboard|portfolio)[.!]?$/i.test(namedInput))
      return question('brief', 'Who is this for, and what is the main thing they should be able to do?', scope);
    if (!/landing|website|site|page|app|tracker|dashboard|catalog|directory|portfolio|board|list|gallery|calendar|planner/i.test(namedInput))
      return question('brief', 'Should this be a landing page with one primary action, or an app where people work with a list?', scope);
    return { type: 'new', request: namedInput, scope };
  }
  const page = pageIn(namedInput, facts);
  const chosen = { ...(prior?.scope || scope) };
  if (page) chosen.pageId = page.id;
  // Reject compound requests before the title grammar can mistakenly save an
  // instruction as literal heading copy. Users can give literal quotes.
  if (!/[“"][^”"]+[”"]$/.test(namedInput) && /(?:,|;|\band\b|\bthen\b)\s*(?:also\s+)?(?:set|change|rename|add|remove|switch|make|update)\b/i.test(namedInput)) {
    return question('component', 'Which change should I plan first? Give me one heading, intro, layout, accent, or collection control at a time.', chosen);
  }
  if (prior?.kind === 'page' && page) return contentQuestion(component(prior.original), facts, chosen);
  if (prior?.kind === 'page' && !direct) return question('page', 'Which page should I use: ' + facts.pages.map(p => p.label).join(', ') + '?', chosen);
  if (direct) return restrict(direct, facts, chosen);
  if (/\b(?:add|write|change|replace|insert|edit)\b.*\b(?:a project|(?:the |a )?projects? list|(?:the |a )?new section|backend|payment|login|checkout|code|animation)\b/i.test(namedInput))
    return unsupported('Guide Me cannot add arbitrary projects, sections, or application features to this export. I can revise the heading, existing introduction, layout, accent, or supported collection controls.');
  const instruction = /^(?:(?:make|change|edit) (?:it|this|the site|the page|the design)|(?:add|remove) (?:a|the) )\b/i;
  if (prior?.kind === 'title' && !instruction.test(namedInput) && !component(namedInput) && !/^(?:what|how|why|can|could|should|please)\b/i.test(namedInput)) {
    const title = literalPart(namedInput);
    if (title) return restrict({ kind: 'title', value: title, request: 'Set title to ' + title }, facts, chosen);
  }
  if (prior?.kind === 'intro' && !instruction.test(namedInput) && !/^(?:what|how|why|can|could|should)\b/i.test(namedInput)) {
    const intro = compact(namedInput, 400);
    if (intro) return restrict({ kind: 'intro', value: intro, request: 'Set intro to ' + intro }, facts, chosen);
  }
  if (prior?.kind === 'accent' && colorOnly.test(namedInput)) return restrict(action(namedInput), facts, chosen);
  if (!page && !prior && facts.pages.length > 1 && !component(namedInput)) {
    const options = facts.pages.map(p => p.id === 'home' ? 'the Home hero' : article(p.label) + ' page');
    return question('page', 'Which part should I revise: ' + options.join(' / ') + '?', chosen);
  }
  return contentQuestion(component(namedInput) || prior?.kind, facts, chosen);
}
