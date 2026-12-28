// Dump app pillars for random China-time births, for check-sxtwl.py (an independent calendar by another author).
const E = require('../js/engine.js');
const pad = (n) => String(n).padStart(2, '0');
let s = 11; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
const out = [];
for (let i = 0; i < 5000; i++) {
  const y = 1901 + Math.floor(rnd() * 199), m = 1 + Math.floor(rnd() * 12), d = 1 + Math.floor(rnd() * 28);
  const h = Math.floor(rnd() * 24), mi = Math.floor(rnd() * 60);
  const c = E.computeChart({ date: `${y}-${pad(m)}-${pad(d)}`, time: `${pad(h)}:${pad(mi)}`, gender: 'M', zone: 'Asia/Shanghai', ziRule: 'early' });
  if (c.settings.zoneOffsetMin !== 480) continue; // DST years: wall clock is not UTC+8
  out.push({ y, m, d, h, mi, p: c.pillars.map((p) => E.STEMS[p.stem].zh + E.BRANCHES[p.branch].zh).join(' ') });
}
process.stdout.write(JSON.stringify(out));
