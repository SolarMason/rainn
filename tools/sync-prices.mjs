// Writes the prices from assets/data.js into every page (anything marked data-p="path").
// Runs in the deploy workflow, and can be run by hand:  node tools/sync-prices.mjs
// With --check it changes nothing and exits 1 if a page is out of step.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { PRICING } = createRequire(import.meta.url)(path.join(root, 'assets/data.js'));
const check = process.argv.includes('--check');
const fmt = n => '$' + n.toLocaleString('en-US', { maximumFractionDigits: 0 });
const lookup = p => p.split('.').reduce((v, k) => (v == null ? v : v[k]), PRICING);

let changed = 0, bad = 0;
for (const file of fs.readdirSync(root).filter(f => f.endsWith('.html'))) {
  const before = fs.readFileSync(path.join(root, file), 'utf8');
  let after = before.replace(/(data-p="([^"]+)"[^>]*>)([^<]*)(<)/g, (m, open, p, old, close) => {
    const v = lookup(p);
    if (typeof v !== 'number') { console.error(`${file}: no price for "${p}"`); bad++; return m; }
    if (old !== fmt(v)) { changed++; console.log(`${file}: ${p}  ${old} -> ${fmt(v)}`); }
    return open + fmt(v) + close;
  });
  // {{p:path}} = the bare number, for places a tag cannot go (search-engine data, page descriptions).
  // These stay as tokens in the repo and are filled in on the published copy only.
  if (!check) after = after.replace(/\{\{p:([\w.]+)\}\}/g, (m, p) => {
    const v = lookup(p);
    if (typeof v !== 'number') { console.error(`${file}: no price for "${p}"`); bad++; return m; }
    return String(v);
  });
  else for (const m of before.matchAll(/\{\{p:([\w.]+)\}\}/g)) if (typeof lookup(m[1]) !== 'number') { console.error(`${file}: no price for "${m[1]}"`); bad++; }
  if (after !== before && !check) fs.writeFileSync(path.join(root, file), after);
}
console.log(changed ? `${changed} price(s) ${check ? 'out of step' : 'updated'}` : 'All pages match assets/data.js');
process.exit(bad || (check && changed) ? 1 : 0);
