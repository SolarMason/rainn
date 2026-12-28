// Adds ?v=<commit> to the script and stylesheet links in every page at publish time,
// so a visitor never runs an old cached script against a new page.
// Runs in the deploy workflow only; the files in the repo stay unstamped.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const v = (process.env.GITHUB_SHA || String(Date.now())).slice(0, 8);
let n = 0;
for (const file of fs.readdirSync(root).filter(f => f.endsWith('.html'))) {
  const before = fs.readFileSync(path.join(root, file), 'utf8');
  const after = before.replace(/((?:href|src)="\/?assets\/[\w.-]+\.(?:js|css))(?:\?v=\w+)?"/g, (m, head) => { n++; return `${head}?v=${v}"`; });
  if (after !== before) fs.writeFileSync(path.join(root, file), after);
}
console.log(`Stamped ${n} asset link(s) with v=${v}`);
