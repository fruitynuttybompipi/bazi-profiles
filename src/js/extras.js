(function (root, factory) {
  typeof module == "object" && module.exports
    ? (module.exports = factory(require("./engine.js"), require("./rules.js"), require("./timing.js")))
    : (root.BaziExtras = factory(root.BaziEngine, root.BaziRules, root.BaziTiming));
})(typeof self < "u" ? self : this, function (E, RL, TM) {
  "use strict";
  const S = E.STEMS,
    B = E.BRANCHES,
    EL = E.ELEMENTS,
    pad = (n) => String(n).padStart(2, "0"),
    two = (a, b) =>
      RL.findInteractions([
        { p: "a", stem: a.stem, branch: a.branch },
        { p: "b", stem: b.stem, branch: b.branch },
      ])
        .filter((x) => x.part === "branch")
        .map((x) => x.kind);
  function monthPillarOn(date, cache) {
    const y = +date.slice(0, 4),
      ms = (cache[y - 1] = cache[y - 1] || E.monthlyPillars(y - 1)).concat(
        (cache[y] = cache[y] || E.monthlyPillars(y)),
      );
    let cur = null;
    for (const m of ms) m.startsCST.slice(0, 10) <= date && (cur = m);
    return cur;
  }
  function monthDays(chart, reading, y, m) {
    const n = new Date(Date.UTC(y, m, 0)).getUTCDate(),
      cache = {},
      out = [],
      sb = TM.starBranches(chart),
      dayB = chart.pillars[2],
      yearB = chart.pillars[0];
    for (let d = 1; d <= n; d++) {
      const date = `${y}-${pad(m)}-${pad(d)}`,
        p = E.dayPillar(date),
        mp = monthPillarOn(date, cache),
        rating = TM.rate(p, reading.strength),
        F = [],
        withDay = two(p, dayB),
        withYear = two(p, yearB);
      (mp ? two(p, mp) : []).includes("clash") &&
        F.push({
          id: "monthBreak",
          tone: "bad",
          text: "Month breaker (月破): the day clashes the month itself. Traditionally avoided by everyone for starting important things.",
        }),
        withDay.includes("clash") &&
          F.push({
            id: "clashDay",
            tone: "bad",
            text: "Clashes your day branch (冲日): avoid personal milestones such as signing, moving in or a wedding.",
          }),
        withYear.includes("clash") &&
          F.push({
            id: "clashYear",
            tone: "bad",
            text: "Clashes your year branch: not ideal for family matters or big moves.",
          }),
        (withDay.includes("combo") || withDay.includes("half")) &&
          F.push({
            id: "comboDay",
            tone: "good",
            text: "Combines with your day branch: good for meetings, dates and agreements.",
          }),
        sb.noble.includes(p.branch) &&
          F.push({
            id: "noble",
            tone: "good",
            text: "Nobleman day (天乙贵人): help comes more easily; good for asking favours.",
          }),
        sb.academic.includes(p.branch) &&
          F.push({
            id: "academic",
            tone: "good",
            text: "Academic day (文昌): good for exams, study and writing.",
          }),
        sb.horse.includes(p.branch) &&
          F.push({
            id: "horse",
            tone: void 0,
            text: "Travelling Horse day (驿马): suits travel and getting things moving.",
          });
      const bad = F.some((f) => f.tone === "bad"),
        good = F.filter((f) => f.tone === "good").length,
        label = F.some((f) => f.id === "clashDay" || f.id === "monthBreak")
          ? "avoid"
          : (rating === "supportive" && !bad) || (good && rating !== "challenging" && !bad)
            ? "good"
            : rating === "challenging" || bad
              ? "caution"
              : "fair";
      out.push({
        date,
        d,
        weekday: new Date(Date.UTC(y, m - 1, d)).getUTCDay(),
        pillar: p,
        rating,
        flags: F,
        label,
        god: E.tenGod(chart.dayMaster, p.stem),
      });
    }
    return out;
  }
  const HOUR_LABEL = [
      "23:00–01:00",
      "01:00–03:00",
      "03:00–05:00",
      "05:00–07:00",
      "07:00–09:00",
      "09:00–11:00",
      "11:00–13:00",
      "13:00–15:00",
      "15:00–17:00",
      "17:00–19:00",
      "19:00–21:00",
      "21:00–23:00",
    ],
    HOUR_PICK = [
      "00:30",
      "02:00",
      "04:00",
      "06:00",
      "08:00",
      "10:00",
      "12:00",
      "14:00",
      "16:00",
      "18:00",
      "20:00",
      "22:00",
    ],
    LATER = {
      Peer: "later years spent with friends and peers; children are independent",
      Output: "a creative later life; close to children, who may follow your talents",
      Wealth: "comfortable later years with your own projects and assets",
      Officer: "responsibility into later life; children who are disciplined or ambitious",
      Resource: "a supported, reflective later life; learning and teaching",
    },
    HOUR_CHECK = {
      F: "Is this person independent, set on doing things their own way, and closest to friends or siblings?",
      RW: "Are they competitive and bold, quick to take risks with money or to argue their case?",
      EG: "Are they easy-going and fond of food and comfort, creative with their hands, slow to get stressed?",
      HO: "Are they outspoken and quick-witted, critical of rules, good at performing, selling or fixing things?",
      IW: "Are they sociable and generous, good at spotting deals, and do they spend freely?",
      DW: "Are they careful with money, hard-working and dependable, a little cautious?",
      SK: "Are they intense and driven, at their best under pressure, sometimes harsh with themselves or others?",
      DO: "Are they orderly and responsible, careful about reputation and doing things properly?",
      IR: "Are they private and unconventional, drawn to niche, technical or spiritual subjects?",
      DR: "Are they gentle and studious, often looked after by others, and slow to change?",
    },
    HOUR_LINK = {
      "combo-day":
        "The hour combines with the day branch (your spouse palace): a warm home and a close bond with children.",
      "clash-day":
        "The hour clashes the day branch: a restless home life, moving house more than most, or friction with children.",
      "harm-day":
        "The hour and day branch quietly hurt each other: small frictions at home; sleep and health need care.",
      "clash-month": "The hour clashes the month branch (career): a change of direction in mid-to-late life.",
      "clash-year":
        "The hour clashes the year branch (family roots): often ends up living far from where they grew up.",
      "combo-month":
        "The hour combines with the month branch: career and personal projects support each other.",
    };
  function hourCandidates(input, now = new Date()) {
    const base = E.computeChart(Object.assign({}, input, { time: null })),
      baseR = RL.readChart(base, now);
    return HOUR_PICK.map((t, k) => {
      const c = E.computeChart(Object.assign({}, input, { time: t })),
        r = RL.readChart(c, now),
        h = c.pillars[3],
        g = h.stemGod,
        grp = RL.GROUP_OF[g],
        changes = [];
      c.pillars[2].zh !== base.pillars[2].zh && changes.push("the day pillar changes (late Rat hour)"),
        r.strength.verdict !== baseR.strength.verdict &&
          changes.push(`strength becomes ${r.strength.verdict.toLowerCase()}`);
      const ue = [...r.strength.usefulEls].join(),
        be = [...baseR.strength.usefulEls].join();
      ue !== be &&
        changes.push(`helpful elements become ${[...r.strength.usefulEls].map((e) => EL[e]).join(", ")}`);
      const links = [],
        seen = new Set();
      r.interactions.forEach((x) => {
        if (!x.why.some((w) => w.p === "hour") || x.why.some((w) => w.part === "stem")) return;
        const other = x.why.map((w) => w.p).find((p) => p !== "hour"),
          kind = x.kind === "half" ? "combo" : x.kind === "punish" ? "harm" : x.kind,
          key = `${kind}-${other}`;
        HOUR_LINK[key] && !seen.has(key) && (seen.add(key), links.push(HOUR_LINK[key]));
      });
      const stars = TM.natalStars(c)
          .filter((st) => st.where.includes("hour"))
          .map((st) => `${st.name}: ${st.meaning}`),
        stage = RL.lifeStage(c.dayMaster, h.branch);
      return {
        k,
        label: HOUR_LABEL[k],
        time: t,
        animal: B[h.branch].animal,
        pillar: h,
        god: g,
        group: grp,
        trait: RL.GOD_TRAIT[g],
        later: LATER[grp],
        strength: r.strength.verdict,
        strengthZh: r.strength.zh,
        changes,
        check: HOUR_CHECK[g],
        links,
        stars,
        stage,
        strengthChanged: r.strength.verdict !== baseR.strength.verdict,
      };
    });
  }
  const DIRS = {
      N: "North",
      NE: "North-east",
      E: "East",
      SE: "South-east",
      S: "South",
      SW: "South-west",
      W: "West",
      NW: "North-west",
    },
    KUA_DIRS = {
      1: ["SE", "E", "S", "N", "W", "NE", "NW", "SW"],
      2: ["NE", "W", "NW", "SW", "E", "SE", "S", "N"],
      3: ["S", "N", "SE", "E", "SW", "NW", "NE", "W"],
      4: ["N", "S", "E", "SE", "NW", "SW", "W", "NE"],
      6: ["W", "NE", "SW", "NW", "SE", "E", "N", "S"],
      7: ["NW", "SW", "NE", "W", "N", "S", "SE", "E"],
      8: ["SW", "NW", "W", "NE", "S", "N", "E", "SE"],
      9: ["E", "SE", "N", "S", "NE", "W", "SW", "NW"],
    },
    KIND = [
      {
        key: "sq",
        name: "Success",
        zh: "生气",
        good: !0,
        use: "face it at your desk; best for work, wealth and new starts",
      },
      { key: "ty", name: "Health", zh: "天医", good: !0, use: "good for your bed head and for recovery" },
      {
        key: "yn",
        name: "Relationships",
        zh: "延年",
        good: !0,
        use: "good for harmony, partners and family",
      },
      {
        key: "fw",
        name: "Stability",
        zh: "伏位",
        good: !0,
        use: "calm and steady; good for study and meditation",
      },
      {
        key: "hh",
        name: "Mishaps",
        zh: "祸害",
        good: !1,
        use: "minor setbacks; fine for storage or a bathroom",
      },
      {
        key: "wg",
        name: "Conflict",
        zh: "五鬼",
        good: !1,
        use: "arguments and fire risk; avoid for desk or bed",
      },
      {
        key: "ls",
        name: "Setbacks",
        zh: "六煞",
        good: !1,
        use: "delays and gossip; avoid facing it at work",
      },
      {
        key: "jm",
        name: "Worst",
        zh: "绝命",
        good: !1,
        use: "the least favourable; avoid for desk, bed and door",
      },
    ],
    reduce = (n) => {
      for (; n > 9; )
        n = String(n)
          .split("")
          .reduce((a, c) => a + +c, 0);
      return n;
    };
  function kua(chart) {
    const gy = +chart.input.date.slice(0, 4),
      Y = E.annualPillar(gy).zh === chart.pillars[0].zh ? gy : gy - 1,
      r = reduce(Y % 100) || 0;
    let k;
    chart.input.gender === "M"
      ? ((k = (Y < 2e3 ? 10 : 9) - r), k <= 0 && (k = 9), k === 10 && (k = 1), k === 5 && (k = 2))
      : ((k = reduce((Y < 2e3 ? 5 : 6) + r)), k === 5 && (k = 8));
    const dirs = KUA_DIRS[k];
    return {
      kua: k,
      year: Y,
      group: [1, 3, 4, 9].includes(k) ? "East" : "West",
      groupZh: [1, 3, 4, 9].includes(k) ? "东四命" : "西四命",
      directions: KIND.map((x, i) => Object.assign({}, x, { dir: dirs[i], dirName: DIRS[dirs[i]] })),
    };
  }
  const FIT = { fit: 1, partly: 0.5, miss: 0 },
    FLAG_LABEL = {
      own: "Own animal year",
      clashDay: "Spouse-palace clash",
      clashYear: "Year-branch clash",
      clashMonth: "Career-pillar clash",
      clashHour: "Hour-pillar clash",
      comboDay: "Spouse-palace combination",
      comboMonth: "Career-pillar combination",
      harmDay: "Day-branch harm",
      noble: "Nobleman year",
      peach: "Peach Blossom year",
      horse: "Travelling Horse year",
      academic: "Academic year",
      clashLuck: "Year clashes luck pillar",
      comboLuck: "Year combines luck pillar",
    };
  function accuracy(entries) {
    const by = {},
      add = (key, label, v) => {
        const b = (by[key] = by[key] || { key, label, n: 0, sum: 0 });
        b.n++, (b.sum += v);
      };
    let n = 0,
      sum = 0;
    entries.forEach(({ chart, reading, yearFit }) =>
      Object.entries(yearFit || {}).forEach(([Y, f]) => {
        if (!(f in FIT)) return;
        const v = FIT[f],
          yv = TM.yearView(chart, reading, +Y);
        n++,
          (sum += v),
          add("rate-" + yv.rating, `Years rated ${yv.rating}`, v),
          yv.flags.forEach((fl) => add("flag-" + fl.id, FLAG_LABEL[fl.id] || fl.id, v));
      }),
    );
    const rows = Object.values(by)
      .map((b) => Object.assign(b, { score: b.sum / b.n }))
      .sort((a, b) => b.n - a.n || b.score - a.score);
    return { n, score: n ? sum / n : null, rows };
  }
  function monthSummary(list, now = new Date()) {
    const Y = now.getFullYear(),
      today = now.toISOString().slice(0, 10),
      out = [];
    return (
      list.forEach((x) => {
        const yv = TM.yearView(x.chart, x.reading, Y),
          mv = TM.monthsView(x.chart, x.reading, Y - 1)
            .concat(TM.monthsView(x.chart, x.reading, Y))
            .find((m) => m.start <= today && today < m.end),
          items = [],
          pick = (v, scope) =>
            v.flags.forEach((f) => {
              [
                "own",
                "clashDay",
                "clashYear",
                "clashMonth",
                "comboDay",
                "clashLuck",
                "noble",
                "harmDay",
              ].includes(f.id) &&
                items.push({ scope, id: f.id, tone: f.tone, text: FLAG_LABEL[f.id] || f.id });
            });
        mv && pick(mv, "month"), pick(yv, "year");
        const weight =
          items.filter((i) => i.tone === "bad").length * 2 +
          items.filter((i) => i.tone === "good").length +
          (mv && mv.rating === "challenging" ? 1 : 0);
        out.push({ id: x.id, nick: x.nick, chart: x.chart, month: mv, year: yv, items, weight });
      }),
      out.sort((a, b) => b.weight - a.weight || a.nick.localeCompare(b.nick))
    );
  }
  function eventAccuracy(entries) {
    const areaStats = {},
      sigStats = {};
    let cells = 0,
      agree = 0,
      years = 0;
    TM.AREAS.forEach(
      (a) =>
        (areaStats[a.key] = {
          key: a.key,
          name: a.name,
          zh: a.zh,
          event: a.event,
          years: 0,
          happened: 0,
          likely: 0,
          likelyHit: 0,
          quiet: 0,
          quietHit: 0,
          caught: 0,
        }),
    ),
      entries.forEach(({ chart, reading, yearEvents }) =>
        Object.entries(yearEvents || {}).forEach(([Y, list]) => {
          if (!Array.isArray(list)) return;
          years++;
          const ex = TM.yearExpectations(chart, reading, +Y),
            hap = new Set(list);
          ex.areas.forEach((a) => {
            const st = areaStats[a.key],
              h = hap.has(a.key);
            st.years++,
              h && st.happened++,
              a.level === "likely" && (st.likely++, h && st.likelyHit++),
              a.level === "quiet" && (st.quiet++, h || st.quietHit++),
              h && a.level !== "quiet" && st.caught++,
              cells++,
              (agree += a.level === "likely" ? (h ? 1 : 0) : a.level === "quiet" ? (h ? 0 : 1) : 0.5),
              a.signals.forEach((sg) => {
                const k = a.key + ":" + sg.id,
                  s = (sigStats[k] = sigStats[k] || {
                    key: k,
                    area: a.key,
                    areaName: a.name,
                    label: sg.label,
                    n: 0,
                    hit: 0,
                  });
                s.n++, h && s.hit++;
              });
          });
        }),
      );
    const areas = Object.values(areaStats).map((s) =>
        Object.assign(s, { base: s.years ? s.happened / s.years : null }),
      ),
      signals = Object.values(sigStats)
        .map((s) => {
          const base = areaStats[s.area].base;
          return Object.assign(s, {
            rate: s.hit / s.n,
            base,
            lift: base == null ? null : s.hit / s.n - base,
          });
        })
        .sort((a, b) => b.n - a.n || b.rate - a.rate);
    return { years, score: cells ? agree / cells : null, areas, signals };
  }
  function lifePalace(chart) {
    const P = chart.pillars;
    if (!P[3]) return null;
    const branch = (((12 - (((P[1].branch + 10) % 12) + 1 - 1)) % 12) + ((3 - P[3].branch + 12) % 12)) % 12,
      stem = ((P[0].stem % 5) * 2 + 2 + ((branch + 10) % 12)) % 10;
    return {
      stem,
      branch,
      zh: E.STEMS[stem].zh + E.BRANCHES[branch].zh,
      label: E.STEMS[stem].py + " " + E.BRANCHES[branch].py,
    };
  }
  const NAYIN = [
      ["海中金", "Gold in the sea"],
      ["炉中火", "Fire in the furnace"],
      ["大林木", "Wood of the great forest"],
      ["路旁土", "Earth by the roadside"],
      ["剑锋金", "Metal of the sword blade"],
      ["山头火", "Fire on the mountain top"],
      ["涧下水", "Water in the valley stream"],
      ["城头土", "Earth on the city wall"],
      ["白蜡金", "Pewter metal"],
      ["杨柳木", "Willow wood"],
      ["泉中水", "Spring water"],
      ["屋上土", "Earth on the roof"],
      ["霹雳火", "Thunderbolt fire"],
      ["松柏木", "Pine and cypress wood"],
      ["长流水", "Long-flowing water"],
      ["沙中金", "Gold in the sand"],
      ["山下火", "Fire at the foot of the mountain"],
      ["平地木", "Wood on flat land"],
      ["壁上土", "Earth on the wall"],
      ["金箔金", "Gold leaf"],
      ["覆灯火", "Lamp fire"],
      ["天河水", "Water of the heavenly river"],
      ["大驿土", "Earth of the great post road"],
      ["钗钏金", "Hairpin gold"],
      ["桑柘木", "Mulberry wood"],
      ["大溪水", "Great stream water"],
      ["沙中土", "Earth in the sand"],
      ["天上火", "Fire in the sky"],
      ["石榴木", "Pomegranate wood"],
      ["大海水", "Great ocean water"],
    ],
    NAYIN_EL = [3, 1, 0, 2, 3, 1, 4, 2, 3, 0, 4, 2, 1, 0, 4, 3, 1, 0, 2, 3, 1, 4, 2, 3, 0, 4, 2, 1, 0, 4],
    cycleIndex = (stem, branch) => (((6 * stem - 5 * branch) % 60) + 60) % 60;
  function nayin(stem, branch) {
    const i = Math.floor(cycleIndex(stem, branch) / 2);
    return { zh: NAYIN[i][0], name: NAYIN[i][1], el: NAYIN_EL[i] };
  }
  function fetalOrigin(chart) {
    const m = chart.pillars[1],
      s = (m.stem + 1) % 10,
      b = (m.branch + 3) % 12;
    return { stem: s, branch: b, zh: S[s].zh + B[b].zh, label: S[s].py + " " + B[b].py, nayin: nayin(s, b) };
  }
  return {
    monthDays,
    hourCandidates,
    kua,
    accuracy,
    eventAccuracy,
    monthSummary,
    FLAG_LABEL,
    HOUR_LABEL,
    nayin,
    fetalOrigin,
    lifePalace,
  };
});
