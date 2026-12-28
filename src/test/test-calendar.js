// Stage 1 test suite. Run: node test.js
const E = require('../js/engine.js');
const { Solar } = require('lunar-javascript');
const T = require('tyme4ts');

let pass = 0, fail = 0; const failures = [];
const ok = (cond, msg) => { cond ? pass++ : (fail++, failures.length < 25 && failures.push(msg)); };
const zh = p => p ? E.STEMS[p.stem].zh + E.BRANCHES[p.branch].zh : null;
const pad = n => String(n).padStart(2, '0');
let seed = 20261014; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;

// ---------- independent references (no library) ----------
function jdn(y, m, d) { const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3; return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045; }
const dayIdx = (y, m, d) => ((jdn(y, m, d) - 11) % 60 + 60) % 60; // 1949-10-01 = Jia Zi
// Meeus ch.25 apparent solar longitude (accuracy ~0.01 deg ≈ 15 min of time)
function sunLon(utcMs) {
  const JD = utcMs / 86400000 + 2440587.5 + 69 / 86400; // approx ΔT
  const T = (JD - 2451545) / 36525, r = Math.PI / 180;
  const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
  const M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
  const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M * r) + (0.019993 - 0.000101 * T) * Math.sin(2 * M * r) + 0.000289 * Math.sin(3 * M * r);
  const om = 125.04 - 1934.136 * T;
  return (((L0 + C - 0.00569 - 0.00478 * Math.sin(om * r)) % 360) + 360) % 360;
}
function refYearMonth(utcMs) {
  const lon = sunLon(utcMs);
  const mIdx = Math.floor(((lon - 315 + 360) % 360) / 30); // 0 = Tiger month (from Li Chun at 315°)
  const cst = new Date(utcMs + 8 * 3600000);
  let y = cst.getUTCFullYear();
  if (cst.getUTCMonth() < 6 && mIdx >= 10) y -= 1; // Jan–early Feb before Li Chun
  const ys = ((y - 4) % 10 + 10) % 10, yb = ((y - 4) % 12 + 12) % 12;
  const ms = ((ys % 5) * 2 + 2 + mIdx) % 10, mb = (mIdx + 2) % 12;
  // distance to nearest term boundary, in minutes (sun moves ~0.0417°/hour → ~1.44'/min... use 0.000685°/min)
  const edge = Math.min(((lon - 315) % 30 + 30) % 30, 30 - (((lon - 315) % 30 + 30) % 30)) / 0.000685;
  return { year: E.STEMS[ys].zh + E.BRANCHES[yb].zh, month: E.STEMS[ms].zh + E.BRANCHES[mb].zh, edgeMin: edge };
}

// ---------- 1. random cross-check, zone = China time so library inputs line up ----------
const N = 3000;
let skippedEdge = 0;
for (let i = 0; i < N; i++) {
  const y = 1901 + Math.floor(rnd() * 199), m = 1 + Math.floor(rnd() * 12), d = 1 + Math.floor(rnd() * 28);
  const h = Math.floor(rnd() * 24), mi = Math.floor(rnd() * 60), g = rnd() < 0.5 ? 'M' : 'F';
  const ziRule = rnd() < 0.5 ? 'split' : 'early';
  const tag = `${y}-${pad(m)}-${pad(d)} ${pad(h)}:${pad(mi)} ${g} ${ziRule}`;
  const c = E.computeChart({ date: `${y}-${pad(m)}-${pad(d)}`, time: `${pad(h)}:${pad(mi)}`, gender: g, zone: 'Asia/Shanghai', ziRule });
  const P = c.pillars.map(zh);

  // (a) lunar-javascript direct (only valid where Shanghai = UTC+8; skip 1940s DST years etc.)
  if (c.settings.zoneOffsetMin === 480) {
    const ec = Solar.fromYmdHms(y, m, d, h, mi, 0).getLunar().getEightChar(); ec.setSect(ziRule === 'early' ? 1 : 2);
    ok(P.join() === [ec.getYear(), ec.getMonth(), ec.getDay(), ec.getTime()].join(), `lunar-js pillars ${tag}: ${P} vs ${[ec.getYear(), ec.getMonth(), ec.getDay(), ec.getTime()]}`);
    // ten gods and hidden stems vs library
    const lg = [ec.getYearShiShenGan(), ec.getMonthShiShenGan(), null, ec.getTimeShiShenGan()];
    [0, 1, 3].forEach(k => ok(E.ZH_TEN_GOD[lg[k]] === c.pillars[k].stemGod, `ten god stem ${k} ${tag}`));
    const lh = [ec.getYearHideGan(), ec.getMonthHideGan(), ec.getDayHideGan(), ec.getTimeHideGan()];
    const ls = [ec.getYearShiShenZhi(), ec.getMonthShiShenZhi(), ec.getDayShiShenZhi(), ec.getTimeShiShenZhi()];
    [0, 1, 2, 3].forEach(k => {
      // Snake (巳): library orders Bing-Geng-Wu, we order Bing-Wu-Geng (school difference) → compare as sets
      const srt = a => [...a].sort().join();
      ok(srt(lh[k]) === srt(c.pillars[k].hidden.map(x => E.STEMS[x.stem].zh)), `hidden ${k} ${tag}`);
      ok(srt(ls[k].map(x => E.ZH_TEN_GOD[x])) === srt(c.pillars[k].hidden.map(x => x.god)), `hidden gods ${k} ${tag}`);
    });

    // (b) tyme4ts (separate code base by the same author)
    const st = T.SolarTime.fromYmdHms(y, m, d, h, mi, 0);
    const prev = T.LunarHour.provider;
    if (ziRule === 'split') T.LunarHour.provider = new T.LunarSect2EightCharProvider();
    const tec = st.getLunarHour().getEightChar();
    T.LunarHour.provider = prev;
    const tp = [tec.getYear(), tec.getMonth(), tec.getDay(), tec.getHour()].map(x => x.getName());
    ok(P.join() === tp.join(), `tyme4ts pillars ${tag}: ${P} vs ${tp}`);
    // luck start (tyme4ts default child-limit rule = 3 days per year, to the minute)
    T.ChildLimit.provider = new T.LunarSect2ChildLimitProvider();
    const cl = T.ChildLimit.fromSolarTime(st, g === 'M' ? T.Gender.MAN : T.Gender.WOMAN);
    ok(cl.isForward() === c.luck.forward, `luck direction ${tag}`);
    ok(cl.getYearCount() === c.luck.startYears && cl.getMonthCount() === c.luck.startMonths && Math.abs(cl.getDayCount() - c.luck.startDays) <= 1,
      `luck start ${tag}: ours ${c.luck.startYears}y${c.luck.startMonths}m${c.luck.startDays}d vs tyme ${cl.getYearCount()}y${cl.getMonthCount()}m${cl.getDayCount()}d`);
    const df = cl.getStartDecadeFortune();
    ok(df.getName() === c.luck.pillars[0].zh, `first luck pillar ${tag}: ${c.luck.pillars[0].zh} vs ${df.getName()}`);
  }

  // (c) fully independent: day pillar by Julian Day Number (on the date the day rule assigns)
  let dd = new Date(Date.UTC(y, m - 1, d)); if (ziRule === 'early' && h === 23) dd = new Date(dd.getTime() + 86400000);
  const di = dayIdx(dd.getUTCFullYear(), dd.getUTCMonth() + 1, dd.getUTCDate());
  ok(zh(c.pillars[2]) === E.STEMS[di % 10].zh + E.BRANCHES[di % 12].zh, `JDN day pillar ${tag}`);
  // hour branch by clock, hour stem by the "five rats" rule from the day used for the hour
  const hb = Math.floor((h + 1) / 2) % 12;
  const hourDay = h === 23 ? dayIdx(...(d => [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()])(new Date(Date.UTC(y, m - 1, d) + 86400000))) : di;
  const hs = ((hourDay % 10) % 5 * 2 + hb) % 10;
  ok(zh(c.pillars[3]) === E.STEMS[hs].zh + E.BRANCHES[hb].zh, `five-rats hour pillar ${tag}`);
  // year and month from own solar-longitude calculation (skip within 60 min of a term)
  const r = refYearMonth(c.utc);
  if (r.edgeMin > 60) { ok(P[0] === r.year && P[1] === r.month, `Meeus year/month ${tag}: ${P[0]}${P[1]} vs ${r.year}${r.month}`); }
  else skippedEdge++;
}

// ---------- 2. edge cases ----------
const C = (o) => E.computeChart(Object.assign({ gender: 'M', zone: 'Asia/Kuala_Lumpur', ziRule: 'split' }, o));
// Li Chun 1990: 1990-02-04 10:14 CST (lunar-js). KL was UTC+8 in 1990.
ok(zh(C({ date: '1990-02-04', time: '10:13' }).pillars[0]) === '己巳', 'one minute before Li Chun 1990 → previous year');
ok(zh(C({ date: '1990-02-04', time: '10:15' }).pillars[0]) === '庚午', 'one minute after Li Chun 1990 → new year');
ok(zh(C({ date: '1990-02-04', time: '10:15' }).pillars[1]) === '戊寅', 'month after Li Chun = Tiger month');
// month changes at solar term not calendar month: 1990-03-05 is still Tiger month (Jing Zhe 03-06 04:19)
ok(zh(C({ date: '1990-03-05', time: '12:00' }).pillars[1]) === '戊寅', 'early March still Tiger month');
ok(zh(C({ date: '1990-03-06', time: '05:00' }).pillars[1]) === '己卯', 'after Jing Zhe = Rabbit month');
// Malaysia historical offset: 1975 KL clock was UTC+7:30
ok(E.zoneOffsetAt('Asia/Kuala_Lumpur', Date.UTC(1975, 5, 1)) === 450, 'KL 1975 offset +7:30');
ok(E.zoneOffsetAt('Asia/Kuala_Lumpur', Date.UTC(1990, 5, 1)) === 480, 'KL 1990 offset +8:00');
// Same wall clock in 1975 KL (UTC+7:30) = 30 min later in CST → term boundary shifts. Li Chun 1975: check consistency
{
  const lc = Solar.fromYmd(1975, 2, 1).getLunar().getNextJie(true).getSolar(); // CST
  const cstMin = lc.getHour() * 60 + lc.getMinute();
  const klMin = cstMin - 30; // KL wall clock at that instant
  const t1 = `${pad(Math.floor((klMin - 2) / 60))}:${pad((klMin - 2) % 60)}`, t2 = `${pad(Math.floor((klMin + 2) / 60))}:${pad((klMin + 2) % 60)}`;
  const date = `1975-02-${pad(lc.getDay())}`;
  ok(zh(C({ date, time: t1 }).pillars[0]) === '甲寅' && zh(C({ date, time: t2 }).pillars[0]) === '乙卯', `KL 1975 Li Chun uses +7:30 offset (term at ${lc.toYmdHms()} CST)`);
}
// Late Zi
{
  const s = C({ date: '2000-01-01', time: '23:30' }), e = C({ date: '2000-01-01', time: '23:30', ziRule: 'early' });
  ok(zh(s.pillars[2]) === '戊午' && zh(s.pillars[3]) === '甲子', 'late Zi split: same day, next-day hour stem');
  ok(zh(e.pillars[2]) === '己未' && zh(e.pillars[3]) === '甲子', 'late Zi early: day changes at 23:00');
  ok(zh(C({ date: '2000-01-02', time: '00:30' }).pillars[2]) === '己未', 'early Zi 00:30 belongs to the new day');
}
// Unknown time
{
  const u = C({ date: '1990-02-04', time: null });
  ok(u.pillars[3] === null, 'unknown time → no hour pillar');
  ok(u.notes.some(n => /solar term falls on this date/.test(n)), 'unknown time on a term date is flagged');
  ok(!C({ date: '1990-02-10', time: null }).notes.some(n => /solar term falls/.test(n)), 'ordinary date not flagged');
}
// True solar time: KL longitude 101.69 E, 1990 offset +8 → mean shift = 406.76-480 = -73.2 min plus EoT
{
  const t = C({ date: '1990-11-03', time: '13:05', useSolarTime: true, longitude: 101.69 });
  ok(Math.abs(t.settings.solar.longitudeCorrectionMin + 73.2) < 0.2, 'KL longitude correction ≈ −73 min');
  ok(Math.abs(t.settings.solar.equationOfTimeMin - 16.4) < 0.6, 'equation of time early Nov ≈ +16.4 min');
  // 13:05 clock → about 12:08 solar → Horse hour (11–13) instead of Goat hour
  ok(E.BRANCHES[t.pillars[3].branch].zh === '午' && E.BRANCHES[C({ date: '1990-11-03', time: '13:05' }).pillars[3].branch].zh === '未', 'solar time can change the hour branch');
}
// Annual & monthly
ok(zh(E.annualPillar(2026)) === '丙午', '2026 annual pillar = Bing Wu');
{
  const mp = E.monthlyPillars(2026);
  ok(mp.length === 12 && zh(mp[0]) === '庚寅' && zh(mp[11]) === '辛丑', `2026 monthly pillars ${mp.map(zh).join(' ')}`);
}
// Luck: direction rules
{
  const yangYear = '1990-06-01'; // Geng Wu, yang
  ok(C({ date: yangYear, time: '12:00', gender: 'M' }).luck.forward === true, 'yang year male → forward');
  ok(C({ date: yangYear, time: '12:00', gender: 'F' }).luck.forward === false, 'yang year female → backward');
  ok(C({ date: '1991-06-01', time: '12:00', gender: 'M' }).luck.forward === false, 'yin year male → backward');
}

// ---------- 3. stress the month boundary: births 2 minutes either side of 300 random solar terms ----------
let termCases = 0;
for (let i = 0; i < 300; i++) {
  const y = 1901 + Math.floor(rnd() * 199), m = 1 + Math.floor(rnd() * 12);
  const jie = Solar.fromYmd(y, m, 1).getLunar().getNextJie(true).getSolar();
  [-2, 2].forEach(dm => {
    const t = Date.UTC(jie.getYear(), jie.getMonth() - 1, jie.getDay(), jie.getHour(), jie.getMinute()) + dm * 60000;
    const f = new Date(t);
    const date = `${f.getUTCFullYear()}-${pad(f.getUTCMonth() + 1)}-${pad(f.getUTCDate())}`, time = `${pad(f.getUTCHours())}:${pad(f.getUTCMinutes())}`;
    const c = E.computeChart({ date, time, gender: 'M', zone: 'Asia/Shanghai', ziRule: 'early' });
    if (c.settings.zoneOffsetMin !== 480) return;
    const tec = T.SolarTime.fromYmdHms(f.getUTCFullYear(), f.getUTCMonth() + 1, f.getUTCDate(), f.getUTCHours(), f.getUTCMinutes(), 0).getLunarHour().getEightChar();
    ok(zh(c.pillars[0]) + zh(c.pillars[1]) === tec.getYear().getName() + tec.getMonth().getName(), `term ${dm > 0 ? '+' : ''}${dm}min ${date} ${time}`);
    termCases++;
  });
}

console.log(`\n${pass} passed, ${fail} failed. Month-boundary stress cases: ${termCases}.`);
console.log(`${pass} passed, ${fail} failed. (${N} random charts; ${skippedEdge} skipped for the own-solar-term check because they fell within 60 min of a term)`);
failures.forEach(f => console.log('  FAIL', f));
process.exit(fail ? 1 : 0);
