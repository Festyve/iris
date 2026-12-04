import {sampleImageTraits, supportsRasterTraits} from '../studio/image-traits.mjs';

export function row({id, title, family, tags = ''}, visual) {
  if (!visual) return null;
  return {id, title, family, tags, traits:{
    accent:visual.accent,
    chroma:visual.accent ? 1 : 0,
    structure:({dense:.82,balanced:.56,quiet:.28}[visual.density] || .45) +
      (visual.aspect === 'wide' ? .09 : 0),
    detail:({dense:.66,balanced:.48,quiet:.25}[visual.density] || .34) +
      (visual.contrast === 'strong' ? .13 : 0),
  }};
}

export async function localRow(file, index) {
  if (!/^image\/(png|jpe?g|webp)$/i.test(file.type) || !supportsRasterTraits(file)) return null;
  const title = String(file.name || 'Image').replace(/\.[a-z0-9]+$/i,'').slice(0,85);
  return row({id:'local:'+index, title, family:'user', tags:title}, await sampleImageTraits(file));
}
