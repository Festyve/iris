import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const local = path => fileURLToPath(new URL('../' + path, import.meta.url));
await build({
  entryPoints: [local('voice-entry.js')],
  bundle: true,
  format: 'iife',
  minify: true,
  target: 'es2020',
  outfile: local('voice.bundle.js'),
  logLevel: 'warning',
});
