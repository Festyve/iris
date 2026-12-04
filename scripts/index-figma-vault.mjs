// Optional data refresh. Normal builds need only Node. To index bundled JPEG/WebP
// again after them changing, install Pillow in a dev venv and run this script.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {catalog} from '../references/catalog.mjs';
import {traitsFromPixels} from '../studio/image-traits.mjs';

const root = fileURLToPath(new URL('../vault',import.meta.url));
const media = (await catalog(root)).filter(({path})=>/\.(jpe?g|webp)$/i.test(path));
const samples = JSON.parse(execFileSync(process.env.PYTHON || 'python3', ['-c', [
  'import base64,json,os,sys',
  'from PIL import Image',
  'root=sys.argv[1]',
  'result={}',
  'for path in json.load(sys.stdin):',
  '    try:',
  '        with Image.open(os.path.join(root,path)) as source:',
  '            w,h=source.size',
  '            if not w or not h or w*h>8000000 or max(w,h)>8192: continue',
  '            raster=source.convert("RGBA")',
  '            raster.thumbnail((40,40),Image.Resampling.BOX)',
  '            result[path]=[raster.width,raster.height,w/h,base64.b64encode(raster.tobytes()).decode()]',
  '    except (OSError,ValueError): pass',
  'print(json.dumps(result))',
].join('\n'), root], {input:JSON.stringify(media.map(x=>x.path)),encoding:'utf8',maxBuffer:32*1024*1024}));
const out = Object.create(null);
for (const {path} of media) {
  if (!samples[path]) continue;
  const [w,h,aspect,rgba] = samples[path];
  const visual = traitsFromPixels(Buffer.from(rgba,'base64'),w,h,aspect);
  if (visual) out[path] = {sha256:createHash('sha256').update(await readFile(join(root,path))).digest('hex'), visual};
}
await writeFile(new URL('../references/figma-vault-index.json',import.meta.url),JSON.stringify(out,null,0)+'\n');
console.log('Indexed '+ Object.keys(out).length +' JPEG/WebP source images. No image bytes stored.');
