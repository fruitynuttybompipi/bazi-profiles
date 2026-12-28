// tokenize page markup: tags and text runs -> [key, '', text]
import fs from 'fs';
export function htok(s) { const out = []; const re = /<[^>]*>/g; let p = 0, m;
  while ((m = re.exec(s))) { if (m.index > p) out.push(['TXT', '', s.slice(p, m.index)]); const tag = m[0]; const name = (tag.match(/^<\/?[\w-]+/) || ['<?'])[0]; const attrs = [...tag.matchAll(/\s([\w:-]+)(?==)/g)].map(x => x[1]).join(','); out.push(['TAG' + name + '|' + attrs, '', tag]); p = re.lastIndex; }
  if (p < s.length) out.push(['TXT', '', s.slice(p)]); out.push(['EOF', '', '']); return out; }
if (process.argv[2]) fs.writeFileSync(process.argv[3], JSON.stringify(htok(fs.readFileSync(process.argv[2], 'utf8'))));
