import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {PNG} from 'pngjs';
import {traitsFromPixels} from '../studio/image-traits.mjs';
import {row} from './figma-image-traits.mjs';

/** Keep photos and layouts in the vault. Embed a small, descriptive trait index in the plugin. */
export async function indexFigmaVault(root, media) {
  const photos = [];
  const cache = JSON.parse(await readFile(new URL('figma-vault-index.json',import.meta.url),'utf8'));
  for (const item of media) {
    try {
      const identity = {
        id:item.path, title:item.title || item.path.split('/').pop().replace(/\.[a-z]+$/i,''),
        family:item.path.split('/')[1], tags:item.tags,
      };
      const bytes=await readFile(join(root,item.path));
      if(!/\.png$/i.test(item.path)) {
        const record=cache[item.path];
        // The tiny portable cache never silently assigns stale traits to changed files.
        if(record?.sha256===createHash('sha256').update(bytes).digest('hex')) {
          const cached=row(identity,record.visual);
          if(cached) photos.push(cached);
        }
        continue;
      }
      const png = PNG.sync.read(bytes);
      const wf = Math.min(40 / Math.max(png.width,png.height), 1);
      const w = Math.max(1, Math.floor(png.width*wf)), h = Math.max(1,Math.floor(png.height*wf));
      const rgba = new Uint8Array(w*h*4);
      for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
        const sx=Math.min(png.width-1,Math.floor((x+.5)*png.width/w));
        const sy=Math.min(png.height-1,Math.floor((y+.5)*png.height/h));
        const k=(sy*png.width+sx)*4;
        rgba.set(png.data.subarray(k,k+4),(y*w+x)*4);
      }
      const r=row(identity,traitsFromPixels(rgba,w,h,png.width/png.height));
      if(r) photos.push(r);
    } catch { /* unrelated unsupported/corrupt source files are not part of this index */ }
  }
  if(photos.filter(x=>x.traits.accent).length === 0 || photos.length < 3) {
    throw Error('Iris Original needs three readable PNG references, including a coloured image.');
  }
  return photos;
}
