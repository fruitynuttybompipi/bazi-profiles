// Timing and special-star tests. Run: node test-timing.js
const E = require('../js/engine.js'), R = require('../js/rules.js'), T = require('../js/timing.js');
let pass = 0, fail = 0; const fails = [];
const ok = (c, m) => { c ? pass++ : (fail++, fails.push(m)); };
const now = new Date(Date.UTC(2026, 9, 14));
const mk = (date, time, gender = 'M') => { const chart = E.computeChart({ date, time, gender, zone: 'Asia/Kuala_Lumpur' }); return { chart, reading: R.readChart(chart, now) }; };
const zh = b => E.BRANCHES[b].zh;

// ---- star tables against known cases ----
{
  // Find a chart with a given day pillar
  const withDay = (dz, from = Date.UTC(1990, 0, 1)) => { for (let i = 0; i < 70; i++) { const d = new Date(from + i * 86400000).toISOString().slice(0, 10); const x = mk(d, '12:00'); if (x.chart.pillars[2].zh === dz) return x; } };
  const jiazi = withDay('甲子'), yiwei = withDay('乙未'), xinmao = withDay('辛卯');
  const sb = T.starBranches(jiazi.chart);
  ok(sb.void.map(zh).join('') === '戌亥', '甲子 day: void is 戌亥');
  ok(sb.noble.map(zh).sort().join('') === ['丑', '未'].sort().join(''), '甲 day: nobleman 丑未');
  ok(sb.academic.map(zh).join('') === '巳', '甲 day: academic 巳');
  ok(sb.blade.map(zh).join('') === '卯', '甲 day: goat blade 卯');
  ok(T.starBranches(yiwei.chart).void.map(zh).join('') === '辰巳', '乙未 day: void is 辰巳 (甲午 group)');
  ok(T.starBranches(yiwei.chart).blade.length === 0, 'yin stem has no goat blade');
  ok(T.starBranches(xinmao.chart).noble.map(zh).sort().join('') === ['寅', '午'].sort().join(''), '辛 day: nobleman 寅午');
  // peach blossom from a 子 day branch is 酉
  ok(T.starBranches(jiazi.chart).peach.map(zh).includes('酉'), '子 day branch: peach blossom 酉');
  ok(T.starBranches(jiazi.chart).horse.map(zh).includes('寅'), '子 day branch: travelling horse 寅');
}

// ---- year and month views ----
{
  const x = mk('1988-08-08', '08:08');
  const y26 = T.yearView(x.chart, x.reading, 2026);
  ok(y26.pillar.zh === '丙午', '2026 is 丙午');
  ok(y26.rating === x.reading.current.annualRating, 'year view rating matches the Current period card');
  ok(y26.flags.some(f => f.id === 'comboDay'), '2026 午 combines a 未 day branch');
  const ms = T.monthsView(x.chart, x.reading, 2026);
  ok(ms.length === 12 && ms[0].pillar.zh === '庚寅' && ms[11].pillar.zh === '辛丑', '2026 months run 庚寅 … 辛丑');
  ok(ms.every((m, i) => i === 11 || m.end === ms[i + 1].start), 'months are back to back');
  ok(ms[0].start >= '2026-02-03' && ms[0].start <= '2026-02-05', 'first month starts at Start of Spring');
  const y88 = T.yearView(x.chart, x.reading, 1988 + 12);
  ok(y88.flags.some(f => f.id === 'own'), 'twelve years later is the own animal year');
}

// ---- broad sweep: no broken text, every flag has a Why ----
let views = 0;
for (let i = 0; i < 300; i++) {
  const d = new Date(Date.UTC(1945, 0, 1) + i * 86400000 * 77.3);
  const x = mk(d.toISOString().slice(0, 10), i % 7 ? '09:30' : null, i % 2 ? 'F' : 'M');
  for (const Y of [1999, 2026, 2031]) {
    const v = T.yearView(x.chart, x.reading, Y); views++;
    ok(['supportive', 'mixed', 'challenging'].includes(v.rating), 'year rating valid');
    v.flags.forEach(f => { ok(f.why.length > 0 && !/undefined|NaN/.test(f.text), `flag ok: ${f.text.slice(0, 60)}`); });
  }
  T.monthsView(x.chart, x.reading, 2026).forEach(m => m.flags.forEach(f => ok(f.why.length > 0 && !/undefined/.test(f.text), 'month flag ok')));
  T.natalStars(x.chart).forEach(s => { ok(s.why.length > 0 && !/undefined/.test(s.text), 'star text ok'); ok(!(s.key === 'void' && s.where.includes('day')), 'void never marks the day pillar itself'); });
}
// ---- pair years ----
{
  const A = mk('1988-08-08', '08:08', 'M'), B = mk('1990-05-17', '14:30', 'F');
  const py = T.pairYears(A, B, 2026, 12);
  ok(py.length === 12 && py.every(y => y.best === (y.a === 'supportive' && y.b === 'supportive')), 'pair years flag years good for both');
}
console.log(`${pass} passed, ${fail} failed (${views} year views)`);
[...new Set(fails)].slice(0, 12).forEach(f => console.log('  FAIL', f));
process.exit(fail ? 1 : 0);
