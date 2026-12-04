// Semantic art direction, not provider HTML/CSS. All enum choices have renderers.
export const artFields = Object.freeze({
  family: ['signal', 'gallery', 'ledger', 'field'],
  hero: ['split', 'marquee', 'offset', 'workbench'],
  type: ['high-contrast', 'grotesk', 'mono', 'bookish'],
  story: ['grid', 'timeline', 'index', 'feature'],
});
const textFields = { concept: 85, lead: 160, support: 240, section: 65 };
const itemFields = { title: 60, detail: 150 };
const pageFields = { title: 56, intro: 135 };
const pageIds = ['details','resources','contact'];
const object = value => value && typeof value === 'object' && !Array.isArray(value);
const validText = (value, limit) => typeof value === 'string' && value.trim().length > 0 && value.length <= limit &&
  !/[<>\u0000-\u001f\u007f]/.test(value) && !/(?:https?:\/\/|www\.|javascript:|data:text)/i.test(value);
const keyed = (value, fields) => object(value) && Object.keys(value).length === fields.length && fields.every(k => Object.hasOwn(value, k));
const properties = Object.fromEntries([
  ...Object.entries(artFields).map(([k, values]) => [k, { type: 'STRING', enum: values }]),
  ...Object.entries(textFields).map(([k]) => [k, { type: 'STRING' }]),
  ['entries', {type: 'ARRAY', minItems: 3, maxItems: 3, items: {type:'OBJECT',
    required: Object.keys(itemFields), properties: Object.fromEntries(Object.keys(itemFields).map(k => [k, {type:'STRING'}])),
  }}],
]);
const pagesSchema = {type:'ARRAY',maxItems:3,items:{type:'OBJECT',required:['id','title','intro','points'],properties:{
  id:{type:'STRING',enum:pageIds},title:{type:'STRING'},intro:{type:'STRING'},
  points:{type:'ARRAY',minItems:3,maxItems:3,items:properties.entries.items},
}}};
export const artDirectionSchema = { type: 'OBJECT', properties:{...properties,pages:pagesSchema}, required: Object.keys(properties) };

export const artDirectionInstruction = `Art-direct the individual brief, not a branded template. Before choosing, consider a distinctive visual premise, how a visitor's eyes and actions should move, and what the mobile reading order needs to preserve. In artDirection commit to one coherent concept. family sets the visual language; hero and story choose distinct spatial structures (not just a palette switch); type sets rhythm. Do not default every brief to split hero and card grid. For utilities use clarity and operational density, not gratuitous decoration; for editorial sites create a point of view instead of a generic feature grid. lead is the opening display line (not merely the brief's name repeated), support says why the audience should care, section is the visible title of the next section, and its three entries should be distinct and tied to actual user jobs. Do not invent dates, testimonials, partners, metrics, company claims, or copy from reference sites. Avoid “elevate”, “unlock”, “seamless”, generic headings or naked URLs. All fields are text and enums only. For pageCount greater than one, add only its requested secondary pages to pages: details gives a distinct ordered explanation, resources gives genuinely useful standalone answers, and contact gives three purposeful next actions. Do not repeat Home sections between pages. Keep page points concise and avoid fabricated data. Keep prior artDirection intact when the user asks for a narrowly scoped edit that does not require a redesign.`;

// Reject entire objects on unknown keys or unsafe text; no fields become executable code.
export function normalizeArtDirection(value) {
  if (!object(value)) return null;
  const {pages,...primary} = value;
  if (!keyed(primary,Object.keys(properties))) return null;
  const isPoints = entries => Array.isArray(entries) && entries.length === 3 &&
    entries.every(row => keyed(row,Object.keys(itemFields)) &&
      Object.entries(itemFields).every(([k,limit])=>validText(row[k],limit))) &&
    new Set(entries.map(row=>row.title.trim().toLowerCase())).size === 3;
  if (pages !== undefined && (!Array.isArray(pages) || pages.length > 3 ||
      new Set(pages.map(row=>row?.id)).size !== pages.length ||
      pages.some(row=>!keyed(row,['id','title','intro','points']) || !pageIds.includes(row.id) ||
        Object.entries(pageFields).some(([k,max])=>!validText(row[k],max)) || !isPoints(row.points)))) return null;
  for (const [k,list] of Object.entries(artFields)) if (!list.includes(value[k])) return null;
  for (const [k,limit] of Object.entries(textFields)) if (!validText(value[k],limit)) return null;
  if (!isPoints(value.entries)) return null;
  const tidy = row=>({title:row.title.trim(),detail:row.detail.trim()});
  return {
    ...Object.fromEntries(Object.keys(artFields).map(k => [k,value[k]])),
    ...Object.fromEntries(Object.keys(textFields).map(k => [k,value[k].trim()])),
    entries: value.entries.map(tidy),
    ...(pages ? {pages:pages.map(row=>({id:row.id,title:row.title.trim(),intro:row.intro.trim(),points:row.points.map(tidy)}))} : {}),
  };
}
