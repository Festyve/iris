// Offline composition grammar. References contribute traits, never markup or images.
import { normalizeArtDirection } from './art-direction.mjs';
const designs = {
  signal: { background:'#f4e6d7', ink:'#281f19', panel:'#ead3bf', accent:'#96382a', motif:'orbit' },
  gallery: { background:'#f5efe2', ink:'#242d24', panel:'#e4e9db', accent:'#31584b', motif:'shelves' },
  ledger: { background:'#e9eff8', ink:'#15243c', panel:'#dbe6f5', accent:'#23578d', motif:'register' },
  field: { background:'#f5f2e7', ink:'#272a23', panel:'#eae7da', accent:'#70532f', motif:'register' },
};
const dark = {
  signal:{background:'#211820',ink:'#f8ead6',panel:'#402934'},
  gallery:{background:'#20281f',ink:'#f5eedc',panel:'#364432'},
  ledger:{background:'#121c2d',ink:'#eaf3fa',panel:'#243751'},
  field:{background:'#23251e',ink:'#f9f2df',panel:'#383b2d'}
};
const roleText = {
  hierarchy:'headline balance', navigation:'the section index', surface:'palette and visual density',
};
const clean = (x, limit=120) => typeof x === 'string' ? x.trim().slice(0, limit) : '';
const hex = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
const one = (value, ...options) => options.includes(value) ? value : '';
const explicitAccent = {
  blue:'#23578d', red:'#9e392b', green:'#31584b', orange:'#ab4a13', teal:'#166468',
  purple:'#674184', pink:'#a93666', black:'#252522',
};
const patterns = {
  hierarchy:/\b(hierarchy|typography|headline|poster|editorial|scale)\b/,
  navigation:/\b(navigation|index|contents|wayfinding|menu|responsive)\b/,
  surface:/\b(palette|color|colour|texture|surface|contrast|media|artwork|photo)\b/,
};
const titles = { signal:'Signal poster', gallery:'Material gallery', ledger:'Work ledger', field:'Field journal' };

function selectRole(refs, role, used, brief) {
  const candidates = refs.flatMap((ref, order) => {
    const id = clean(ref?.id,256);
    const text = [ref?.title, ...(Array.isArray(ref?.tags) ? ref.tags : []), ref?.observation, ref?.adaptation].join(' ').toLowerCase();
    const data = ref?.visual;
    const visual = {
      aspect:one(data?.aspect,'wide','square','tall'),
      density:one(data?.density,'quiet','balanced','dense'),
      scheme:one(data?.scheme,'light','mixed','dark'),
      contrast:one(data?.contrast,'soft','strong'),
      accent:hex(data?.accent) ? data.accent.toLowerCase() : null,
    };
    const hasImageTrait = Boolean(visual.aspect || visual.density || visual.scheme || visual.contrast || visual.accent);
    const explicitRole = patterns[role].test(text);
    if (!id || (role === 'surface' ? !hasImageTrait : !explicitRole)) return [];
    const affinity = (Array.isArray(ref.tags) ? ref.tags : []).filter(tag => tag && brief.includes(String(tag).toLowerCase())).length;
    return [{ id, title:clean(ref.title)||id, role, explicitRole, hasImageTrait, visual, order, score: (explicitRole ? 6 : 0) + (hasImageTrait ? 3 : 0) + (ref.pinned ? 10 : 0) + affinity * 2 }];
  }).sort((a,b) => b.score - a.score || a.order - b.order);
  const served = candidates.find(item=>!used.has(item.id)) || candidates[0];
  if (!served) return null;
  used.add(served.id);
  return served;
}

export function composeVisual(plan, refs = [], previous = null) {
  if (previous?.visual && !plan.artDirection) return previous.visual;
  const brief = clean(plan.brief,2400).toLowerCase();
  const directed = normalizeArtDirection(plan.artDirection);
  const family = directed?.family || (/\b(poster|festival|concert|event|gig|exhibition)\b/.test(brief) || plan.profile === 'event' ? 'signal'
    : /\b(portfolio|gallery|ceramics|photography|exhibit|collection)\b/.test(brief) || plan.profile === 'portfolio' ? 'gallery'
    : plan.kind === 'app' || /\b(tracker|operations|dashboard|workflow)\b/.test(brief) ? 'ledger' : 'field');
  const used = new Set();
  const rows = Object.keys(roleText).map(role=>selectRole(Array.isArray(refs) ? refs.slice(0,32) : [],role,used,brief)).filter(Boolean);
  const hierarchy = rows.find(item=>item.role==='hierarchy');
  const navigation = rows.find(item=>item.role==='navigation');
  const surface = rows.find(item=>item.role==='surface');
  const explicitScheme = brief.match(/\b(light|dark)(?:-|\s)+(?:mode|theme|palette|background|tracker|dashboard|festival|portfolio)\b/)?.[1];
  const color = brief.match(/\b(?:accent(?: color)?(?: of|:)?|use)\s+(#[0-9a-f]{6}|blue|red|green|orange|teal|purple|pink|black)\b/i)?.[1];
  const contrast = hierarchy?.visual.contrast || surface?.visual.contrast;
  return {
    family,
    ...(directed ? { hero: directed.hero, type: directed.type, story: directed.story } : {}),
    scheme: explicitScheme || (surface?.visual.scheme === 'dark' ? 'dark' : 'light'),
    density: /\b(compact|dense)\b/.test(brief) ? 'dense' : /\b(spacious|airy|minimal)\b/.test(brief) ? 'quiet' : surface?.visual.density || 'balanced',
    framing: hierarchy?.visual.aspect || ({signal:'wide',gallery:'square',ledger:'tall'})[family] || 'square',
    contrast: contrast || 'soft',
    hierarchy: hierarchy ? 'lead' : 'natural',
    index: navigation ? (navigation.visual.aspect === 'tall' ? 'stack' : 'inline') : 'none',
    accent: color ? explicitAccent[color] || color : surface?.visual.accent || (plan.profile === 'program' ? '#235a43' : designs[family].accent),
    provenance: rows.map(item=>({
      role:item.role, id:item.id, title:item.title, evidence:item.hasImageTrait ? 'Local image traits + vault metadata' : 'Vault metadata only',
      effect:roleText[item.role],
    })),
  };
}

export function visualTokens(value) {
  if (!value || !Object.hasOwn(designs,value.family) || !hex(value.accent)) return null;
  const base = designs[value.family];
  return {
    ...base,...(value.scheme === 'dark' ? dark[value.family] : {}),family:value.family,
    framing:one(value.framing,'wide','square','tall') || 'square',
    density:one(value.density,'quiet','balanced','dense') || 'balanced',
    index:one(value.index,'inline','stack','none') || 'none',
    contrast:one(value.contrast,'soft','strong') || 'soft',
    hierarchy:value.hierarchy === 'lead' ? 'lead' : 'natural',
    scheme:value.scheme === 'dark' ? 'dark' : 'light',
    hero:one(value.hero,'split','marquee','offset','workbench') || ({signal:'marquee',gallery:'offset',ledger:'workbench'})[value.family] || 'split',
    type:one(value.type,'high-contrast','grotesk','mono','bookish') || ({signal:'grotesk',gallery:'high-contrast',ledger:'mono'})[value.family] || 'bookish',
    story:one(value.story,'grid','timeline','index','feature') || ({signal:'timeline',gallery:'feature',ledger:'index'})[value.family] || 'grid',
    title:titles[value.family],accent:value.accent.toLowerCase(),
  };
}
