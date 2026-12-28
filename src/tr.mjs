// translate a minified English module into the Chinese build using zh.json + zh-raw.json
import { createRequire } from 'module'; const require = createRequire('/home/claude/tools/');
const acorn = require('acorn');
import { htok } from './htok.mjs';
export function translate(src, mod, Z, RAW, untouched) {
  const raws = RAW[mod] || [], spans = []; let cur = 0;
  for (const [en, zh] of raws) { const at = src.indexOf(en, cur); if (at < 0) throw new Error(`zh-raw ${mod}: not found: ${en.slice(0, 120)}`); spans.push([at, at + en.length, zh]); cur = at + en.length; }
  const occ = (Z.occurrences[mod] || {}), seen = {}; const edits = []; let si = 0;
  const toks = mod === 'markup' ? (() => { const o = []; let p = 0; for (const [k, g, x] of htok(src)) { if (k !== 'EOF') o.push({ start: p, end: p + x.length }); p += x.length; } return o; })() : [...acorn.tokenizer(src, { ecmaVersion: 'latest' })].filter(t => t.type.label === 'string' || t.type.label === 'template');
  for (const t of toks) {
    while (si < spans.length && spans[si][1] <= t.start && !(spans[si][0] === t.start)) si++;
    if (si < spans.length && t.start >= spans[si][0] && (t.start < spans[si][1] || t.start === spans[si][0])) continue; // inside a raw region
    const txt = src.slice(t.start, t.end); let z;
    if (occ[txt]) { const n = seen[txt] = (seen[txt] || 0); seen[txt]++; z = occ[txt][n]; if (z === undefined) throw new Error(`zh occurrences ${mod}: extra "${txt.slice(0, 60)}"`); }
    else { z = Z.table[txt]; if (z === undefined && untouched) untouched.push(txt); }
    if (z !== undefined && z !== txt) edits.push([t.start, t.end, z]);
  }
  for (const k in occ) if ((seen[k] || 0) !== occ[k].length) throw new Error(`zh occurrences ${mod}: "${k.slice(0, 60)}" seen ${seen[k] || 0}, table ${occ[k].length}`);
  const all = edits.concat(spans).sort((a, b) => a[0] - b[0]); let out = '', p = 0;
  for (const [s, e, z] of all) { out += src.slice(p, s) + z; p = e; }
  return out + src.slice(p);
}
