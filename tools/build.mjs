// Run after changing index.html or img/:  node tools/build.mjs
// Rebuilds the two things that are derived from them:
//  - captain_40_GT.html: the same app as one file, with every picture inside
//  - the picture list in sw.js (remember to raise CACHE there when you publish)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = f => path.join(ROOT, f);
const site = fs.readFileSync(at('index.html'), 'utf8');

const pics = [];
const single = site.replace(/"([aw][0-9_]+|q[0-9]+)":"(img\/[^"]+\.webp)"/g, (_, key, file) => {
  pics.push(file);
  return `"${key}":"data:image/webp;base64,${fs.readFileSync(at(file)).toString('base64')}"`;
});
fs.writeFileSync(at('captain_40_GT.html'), single);

const sw = fs.readFileSync(at('sw.js'), 'utf8');
fs.writeFileSync(at('sw.js'), sw.replace(/const PICS = \[.*?\];/s, `const PICS = [${pics.map(p => JSON.stringify(p)).join(', ')}];`));
console.log(`captain_40_GT.html: ${(single.length / 1e6).toFixed(2)} MB, ${pics.length} pictures`);
