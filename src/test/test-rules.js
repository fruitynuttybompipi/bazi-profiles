// Stage 2 rule tests. Run: node test-rules.js
const E = require('../js/engine.js');
const R = require('../js/rules.js');
let pass = 0, fail = 0; const fails = [];
const ok = (c, m) => { c ? pass++ : (fail++, fails.push(m)); };
const bi = zh => E.BRANCHES.findIndex(b => b.zh === zh), si = zh => E.STEMS.findIndex(s => s.zh === zh);
const pos = (spec) => spec.map((zh2, i) => zh2 && { p: ['year', 'month', 'day', 'hour'][i], stem: si(zh2[0]), branch: bi(zh2[1]) });
const kinds = spec => R.findInteractions(pos(spec)).map(x => x.kind).sort().join(',');

// ---- interaction detection on hand-built pillar sets ----
ok(kinds(['甲子', '乙丑', '丙寅', '丁卯']).includes('combo'), '子丑 combination found');
ok(kinds(['甲子', '丙午', '戊寅', '庚辰']).includes('clash'), '子午 clash found');
ok(kinds(['甲子', '丙未', '戊寅', '庚戌']).includes('harm'), '子未 harm found');
ok(kinds(['甲子', '乙卯', '丙寅', '丁亥']).includes('punish'), '子卯 punishment found');
ok(kinds(['甲辰', '乙辰', '丙寅', '丁亥']).includes('selfpunish'), '辰辰 self-punishment found');
ok(kinds(['甲申', '乙子', '丙辰', '丁亥']).includes('triple') && !kinds(['甲申', '乙子', '丙辰', '丁亥']).includes('half'), '申子辰 full triple replaces halves');
ok(kinds(['甲申', '乙子', '丙寅', '丁巳']).includes('half'), '申子 half harmony found');
ok(!kinds(['甲申', '乙辰', '丙寅', '丁未']).includes('half'), '申辰 (no middle) not counted as half harmony');
ok(kinds(['甲寅', '乙卯', '丙辰', '丁亥']).includes('season'), '寅卯辰 seasonal group found');
ok(kinds(['甲子', '己丑', '丙寅', '丁卯']).includes('stemcombo'), '甲己 stem combination found');
ok(kinds(['甲子', '庚丑', '丙寅', '丁卯']).includes('stemclash'), '甲庚 stem clash found');
ok(kinds(['甲子', '乙丑', '丙寅', null]).length > 0, 'works with missing hour pillar');
// outer filter: only interactions touching luck/annual
{
  const P = pos(['甲子', '丙午', '戊寅', '庚辰']).concat([{ p: 'annual', stem: si('丙'), branch: bi('申') }]);
  const xs = R.findInteractions(P, ['annual']);
  ok(xs.length > 0 && xs.every(x => x.between.includes('annual')), 'outer filter keeps only annual interactions');
  ok(xs.some(x => x.kind === 'clash' && x.between.includes('day')), '申 annual clashes 寅 day branch');
}

// ---- strength on clear-cut charts (searched from real dates) ----
function find(pred, tries = 4000) {
  for (let i = 0; i < tries; i++) {
    const d = new Date(Date.UTC(1950, 0, 1) + i * 86400000 * 7.3);
    const c = E.computeChart({ date: d.toISOString().slice(0, 10), time: '12:00', gender: 'M', zone: 'Asia/Kuala_Lumpur' });
    if (pred(c)) return c;
  }
}
const sameOrRes = c => { const dm = E.STEMS[c.dayMaster].el; return c.pillars.every(p => ['Peer', 'Resource'].includes(E.elementRole(dm, E.BRANCHES[p.branch].el))) && c.pillars.filter(p => p.palace !== 'day').every(p => ['Peer', 'Resource'].includes(E.elementRole(dm, E.STEMS[p.stem].el))); };
const allDrain = c => { const dm = E.STEMS[c.dayMaster].el; return c.pillars.every(p => !['Peer', 'Resource'].includes(E.elementRole(dm, E.BRANCHES[p.branch].el))) && c.pillars.filter(p => p.palace !== 'day').every(p => !['Peer', 'Resource'].includes(E.elementRole(dm, E.STEMS[p.stem].el))); };
const cs = find(sameOrRes), cw = find(allDrain);
ok(cs && R.strength(cs).verdict === 'Strong', 'all-supporting chart reads Strong');
ok(cw && R.strength(cw).verdict === 'Weak', 'all-draining chart reads Weak');
if (cs) { const s = R.strength(cs); ok(['Output', 'Wealth', 'Officer'].every(r => s.useful.some(u => u.role === r)), 'strong DM → useful Output/Wealth/Officer'); }
if (cw) { const s = R.strength(cw); ok(['Resource', 'Peer'].every(r => s.useful.some(u => u.role === r)), 'weak DM → useful Resource/Peer'); }

// ---- every reason on every card has a Why (except caveats), across many charts ----
let charts = 0, reasons = 0;
for (let i = 0; i < 600; i++) {
  const d = new Date(Date.UTC(1940, 0, 1) + i * 86400000 * 61.7 + (i % 24) * 3600000);
  const t = i % 9 === 0 ? null : `${String(d.getUTCHours()).padStart(2, '0')}:15`;
  const c = E.computeChart({ date: d.toISOString().slice(0, 10), time: t, gender: i % 2 ? 'F' : 'M', zone: 'Asia/Kuala_Lumpur' });
  const r = R.readChart(c, new Date(Date.UTC(2026, 9, 14)));
  charts++;
  ok(r.cards.length === 6, 'six cards');
  r.cards.forEach(card => {
    ok(card.reasons.length >= 2, `${card.id} has at least 2 reasons (${c.input.date})`);
    card.reasons.forEach(x => {
      reasons++;
      ok(x.caveat || x.why.length > 0, `${card.id} reason has Why: ${x.text.slice(0, 60)}`);
      ok(['standard', 'own'].includes(x.basis), 'basis labelled');
      ok(!/undefined|NaN|null/.test(x.text), `no undefined text: ${x.text.slice(0, 80)}`);
      x.why.forEach(w => ok(['year', 'month', 'day', 'hour', 'luck', 'annual'].includes(w.p) && (w.p !== 'hour' || c.pillars[3]), `Why points at a real pillar: ${w.p}`));
    });
  });
}

console.log(`${pass} passed, ${fail} failed (${charts} charts, ${reasons} reasons checked)`);
[...new Set(fails)].slice(0, 15).forEach(f => console.log('  FAIL', f));
process.exit(fail ? 1 : 0);
