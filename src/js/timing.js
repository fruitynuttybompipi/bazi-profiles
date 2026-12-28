(function (root, factory) {
  typeof module == "object" && module.exports
    ? (module.exports = factory(require("./engine.js"), require("./rules.js")))
    : (root.BaziTiming = factory(root.BaziEngine, root.BaziRules));
})(typeof self < "u" ? self : this, function (E, RL) {
  "use strict";
  const S = E.STEMS,
    B = E.BRANCHES,
    EL = E.ELEMENTS,
    EL_ZH = RL.EL_ZH,
    GOD_ZH = RL.GOD_ZH,
    bi = (zh) => B.findIndex((b) => b.zh === zh),
    elTxt = (i) => `${EL[i]} ${EL_ZH[i]}`,
    godTxt = (k) => `${E.TEN_GODS[k].name} (${GOD_ZH[k]})`,
    NOBLE = {
      0: "丑未",
      4: "丑未",
      6: "丑未",
      1: "子申",
      5: "子申",
      2: "亥酉",
      3: "亥酉",
      7: "寅午",
      8: "卯巳",
      9: "卯巳",
    },
    ACADEMIC = ["巳", "午", "申", "酉", "申", "酉", "亥", "子", "寅", "卯"],
    BLADE = { 0: "卯", 2: "午", 4: "午", 6: "酉", 8: "子" },
    GROUP = (b) => ["申子辰", "寅午戌", "巳酉丑", "亥卯未"].find((g) => g.includes(B[b].zh)),
    PEACH = { 申子辰: "酉", 寅午戌: "卯", 巳酉丑: "午", 亥卯未: "子" },
    HORSE = { 申子辰: "寅", 寅午戌: "申", 巳酉丑: "亥", 亥卯未: "巳" },
    CANOPY = { 申子辰: "辰", 寅午戌: "戌", 巳酉丑: "丑", 亥卯未: "未" },
    SOLITARY = (b) => [2, 5, 8, 11][Math.floor(((b + 1) % 12) / 3)],
    STAR = {
      noble: {
        name: "Nobleman",
        zh: "天乙贵人",
        good: !0,
        meaning: "helpful people appear when needed; support from seniors, mentors or strangers",
      },
      academic: {
        name: "Academic Star",
        zh: "文昌",
        good: !0,
        meaning: "quick learning, exams, writing and clear thinking",
      },
      peach: {
        name: "Peach Blossom",
        zh: "桃花",
        good: null,
        meaning: "charm and attraction; popularity and romance, sometimes distraction",
      },
      horse: {
        name: "Travelling Horse",
        zh: "驿马",
        good: null,
        meaning: "movement: travel, relocation, job changes and a restless streak",
      },
      canopy: {
        name: "Canopy",
        zh: "华盖",
        good: null,
        meaning: "an artistic, spiritual or scholarly streak, and a need for solitude",
      },
      blade: {
        name: "Goat Blade",
        zh: "羊刃",
        good: !1,
        meaning: "strong drive and courage; can tip into impatience, risk or injury",
      },
      void: {
        name: "Void",
        zh: "空亡",
        good: !1,
        meaning: "what this pillar stands for can feel empty, delayed or less reliable",
      },
      solitary: {
        name: "Solitary Star",
        zh: "孤辰",
        good: !1,
        meaning: "an independent streak and a need for time alone; closeness can take longer to build",
      },
    };
  function starBranches(chart) {
    const P = chart.pillars,
      dm = chart.dayMaster,
      yb = P[0].branch,
      db = P[2].branch,
      base = OPTS.starBase === "year" ? [yb] : OPTS.starBase === "day" ? [db] : [yb, db],
      fromBranches = (tbl) => [...new Set(base.map((b) => bi(tbl[GROUP(b)])))],
      d = P[2],
      xunFirstBranch = (((d.branch - d.stem) % 12) + 12) % 12;
    return {
      noble: [...NOBLE[dm]].map(bi),
      academic: [bi(ACADEMIC[dm])],
      peach: fromBranches(PEACH),
      horse: fromBranches(HORSE),
      canopy: fromBranches(CANOPY),
      blade: BLADE[dm] !== void 0 ? [bi(BLADE[dm])] : [],
      void: [(xunFirstBranch + 10) % 12, (xunFirstBranch + 11) % 12],
      solitary: [...new Set(base.map(SOLITARY))],
    };
  }
  function natalStars(chart) {
    const sb = starBranches(chart),
      out = [];
    return (
      Object.entries(sb).forEach(([key, brs]) => {
        const hits = chart.pillars.filter(
          (p) => p && brs.includes(p.branch) && !(key === "void" && p.palace === "day"),
        );
        if (!hits.length) return;
        const st = STAR[key],
          where = hits.map((p) => p.palace);
        out.push({
          key,
          ...st,
          where,
          text: `${st.name} ${st.zh} in your ${where.length > 1 ? where.slice(0, -1).join(", ") + " and " + where[where.length - 1] : where[0]} pillar${where.length > 1 ? "s" : ""}: ${st.meaning}. Areas: ${[...new Set(where.map((p) => RL.PAL[p].life))].join(" / ")}.`,
          why: hits.map((p) => ({ p: p.palace, part: "branch" })),
          basis: "standard",
          tone: st.good === !0 ? "good" : st.good === !1 ? "bad" : void 0,
        });
      }),
      out
    );
  }
  function rate(p, str) {
    const els = [S[p.stem].el, B[p.branch].el],
      u = els.filter((e) => str.usefulEls.has(e)).length,
      b = els.filter((e) => str.unfavEls.has(e)).length;
    return u > b ? "supportive" : b > u ? "challenging" : "mixed";
  }
  const THEME = {
    Peer: "friends, teamwork and competition; spending and sharing money",
    Output: "creativity, expression and new ideas; for a woman, also children",
    Wealth: "money, deals and results; for a man, also romance",
    Officer: "career, responsibility and recognition; for a woman, also romance",
    Resource: "learning, support, documents and property; rest and recovery",
  };
  function flagsFor(chart, p, key) {
    const P = chart.pillars,
      sb = starBranches(chart),
      F = [],
      pos = P.filter(Boolean)
        .map((x) => ({ p: x.palace, stem: x.stem, branch: x.branch }))
        .concat([{ p: key, stem: p.stem, branch: p.branch }]),
      xs = RL.findInteractions(pos, [key]).filter((x) => x.between.length === 2),
      hit = (kind, palace, part = "branch") =>
        xs.find((x) => x.kind === kind && x.part === part && x.between.includes(palace)),
      why = (palace) => [
        { p: key, part: "branch" },
        { p: palace, part: "branch" },
      ];
    return (
      p.branch === P[0].branch &&
        key === "annual" &&
        F.push({
          id: "own",
          icon: "alert",
          tone: "bad",
          text: "Your own animal year (本命年): traditionally a year to take extra care with big moves.",
          why: why("year"),
        }),
      hit("clash", "day") &&
        F.push({
          id: "clashDay",
          icon: "heart",
          tone: "bad",
          text: "Clashes your spouse palace (冲日支): changes or friction at home and in relationships; a common time for moves.",
          why: why("day"),
        }),
      hit("clash", "year") &&
        key === "annual" &&
        F.push({
          id: "clashYear",
          icon: "alert",
          tone: "bad",
          text: "Clashes your year branch (冲太岁): unsettled circumstances, family matters or a change of environment.",
          why: why("year"),
        }),
      hit("clash", "month") &&
        F.push({
          id: "clashMonth",
          icon: "briefcase",
          tone: "bad",
          text: "Clashes your career pillar (冲月柱): changes at work, a new role or tension with colleagues.",
          why: why("month"),
        }),
      P[3] &&
        hit("clash", "hour") &&
        F.push({
          id: "clashHour",
          icon: "alert",
          tone: "bad",
          text: "Clashes your hour pillar: plans, projects or matters with children need extra attention.",
          why: why("hour"),
        }),
      (hit("combo", "day") || hit("half", "day")) &&
        F.push({
          id: "comboDay",
          icon: "heart",
          tone: "good",
          text: "Combines with your spouse palace: closeness, new relationships or commitment.",
          why: why("day"),
        }),
      (hit("combo", "month") || hit("half", "month")) &&
        F.push({
          id: "comboMonth",
          icon: "briefcase",
          tone: "good",
          text: "Combines with your career pillar: cooperation and new openings at work.",
          why: why("month"),
        }),
      (hit("punish", "day") || hit("harm", "day")) &&
        F.push({
          id: "harmDay",
          icon: "alert",
          tone: "bad",
          text: "Harms or punishes your day branch: small misunderstandings with people close to you; health needs care.",
          why: why("day"),
        }),
      [
        ["noble", "users", "good"],
        ["peach", "heart", null],
        ["horse", "swap", null],
        ["academic", "note", "good"],
      ].forEach(([k, ic, tone]) => {
        sb[k].includes(p.branch) &&
          F.push({
            id: k,
            icon: ic === "users" ? "people" : ic,
            tone: tone || void 0,
            text: `${STAR[k].name} ${STAR[k].zh} ${key === "annual" ? "year" : "month"}: ${STAR[k].meaning}.`,
            why: [{ p: key, part: "branch" }],
          });
      }),
      F
    );
  }
  function periodView(chart, str, p, key, label) {
    const dm = chart.dayMaster,
      sg = E.tenGod(dm, p.stem),
      bg = E.tenGod(dm, B[p.branch].hidden[0]);
    return {
      pillar: p,
      label,
      sg,
      bg,
      rating: rate(p, str),
      theme: THEME[RL.GROUP_OF[sg]],
      themeBranch: THEME[RL.GROUP_OF[bg]],
      flags: flagsFor(chart, p, key),
    };
  }
  const WITH_LUCK = {
    supportive: {
      supportive: "Year and decade both work for you: one of the best windows in this decade for big moves.",
      mixed: "A good year inside an average decade: use it for the steps that need a push.",
      challenging:
        "A good year inside a harder decade: make the moves you have been holding back, while the door is open.",
    },
    mixed: {
      supportive:
        "An average year carried by a good decade: steady progress, with the decade doing much of the work.",
      mixed: "An average year in an average decade: results depend on your choices more than on timing.",
      challenging: "An average year inside a harder decade: keep plans small and safe.",
    },
    challenging: {
      supportive:
        "A harder year inside a good decade: setbacks are short-lived, and the decade still carries you.",
      mixed: "A harder year in an average decade: slow down, save, and avoid new risks.",
      challenging:
        "Year and decade both work against you: protect what you have, keep costs low and avoid big gambles.",
    },
  };
  function yearView(chart, reading, Y) {
    const annual = E.annualPillar(Y),
      luck = E.currentLuck(chart, `${Y}-07-01`),
      v = periodView(chart, reading.strength, annual, "annual", `${Y}`);
    if (((v.year = Y), (v.luck = luck), (v.luckRating = luck ? rate(luck, reading.strength) : null), luck)) {
      const x = RL.findInteractions([
        { p: "luck", stem: luck.stem, branch: luck.branch },
        { p: "annual", stem: annual.stem, branch: annual.branch },
      ]);
      x.some((q) => q.kind === "clash" && q.part === "branch") &&
        v.flags.push({
          id: "clashLuck",
          icon: "alert",
          tone: "bad",
          text: "Clashes your 10-year luck pillar (岁运相冲): a turning-point year; expect change.",
          why: [
            { p: "annual", part: "branch" },
            { p: "luck", part: "branch" },
          ],
        }),
        x.some((q) => (q.kind === "combo" || q.kind === "half") && q.part === "branch") &&
          v.flags.push({
            id: "comboLuck",
            icon: "link",
            tone: "good",
            text: "Combines with your 10-year luck pillar: the year works with the decade rather than against it.",
            why: [
              { p: "annual", part: "branch" },
              { p: "luck", part: "branch" },
            ],
          }),
        x.some((q) => q.kind === "stemclash") &&
          x.some((q) => q.kind === "clash") &&
          v.flags.push({
            id: "tkdcLuck",
            icon: "alert",
            tone: "bad",
            text: "Stems and branches both clash your 10-year luck pillar 岁运天克地冲: a major turning point; avoid big gambles and expect plans to change.",
            why: [
              { p: "annual", part: "both" },
              { p: "luck", part: "both" },
            ],
          });
      const pos = chart.pillars
          .filter(Boolean)
          .map((q) => ({ p: q.palace, stem: q.stem, branch: q.branch }))
          .concat([
            { p: "luck", stem: luck.stem, branch: luck.branch },
            { p: "annual", stem: annual.stem, branch: annual.branch },
          ]),
        fr = RL.findInteractions(pos, ["luck", "annual"]).find(
          (q) =>
            (q.kind === "triple" || q.kind === "season") &&
            q.between.includes("luck") &&
            q.between.includes("annual"),
        );
      if (fr) {
        const good = reading.strength.usefulEls.has(fr.el),
          bad = reading.strength.unfavEls.has(fr.el);
        v.flags.push({
          id: "frameLuck",
          icon: good ? "link" : "alert",
          tone: good ? "good" : bad ? "bad" : void 0,
          text: `Year, decade and your chart complete a full frame ${fr.zh} of ${E.ELEMENTS[fr.el]} ${RL.EL_ZH[fr.el]}: ${good ? "a strong push in your favour; a window for big moves" : bad ? "a strong push of an element you have too much of; keep things steady" : "a strong push of a neutral element; things move quickly either way"}.`,
          why: fr.between.map((q) => ({ p: q, part: "branch" })),
        });
      }
      v.withLuck = WITH_LUCK[v.rating][v.luckRating];
    }
    return v;
  }
  function monthsView(chart, reading, Y) {
    const ms = E.monthlyPillars(Y),
      next = E.monthlyPillars(Y + 1)[0];
    return ms.map((m, i) => {
      const v = periodView(chart, reading.strength, m, "monthly", "");
      return (v.start = m.startsCST.slice(0, 10)), (v.end = (ms[i + 1] || next).startsCST.slice(0, 10)), v;
    });
  }
  const PAIR_PAL = { spouse: ["day"], family: ["year"], colleague: ["month"], boss: ["month"] },
    PAIR_YT = {
      day: [
        "The year links with both of your relationship palaces: a classic year to commit, make plans together or deepen the bond.",
        "The year warms {W}'s relationship palace: {W} is more open and keen to get closer.",
        "The year clashes with both of your relationship palaces: a testing year; talk things through and avoid big decisions in anger.",
        "The year shakes {W}'s relationship palace: {W} may want change or space; give it room.",
      ],
      year: [
        "The year links with both of your family palaces: good for family gatherings, reunions and mending old rifts.",
        "The year warms {W}'s family palace: {W} is more drawn to family and home.",
        "The year clashes with both of your family palaces: family matters get tense; keep visits short and kind.",
        "The year shakes {W}'s family palace: {W} has family matters or a change at home to deal with.",
      ],
      month: [
        "The year links with both of your career palaces: a strong year to work on a shared project or team up.",
        "The year warms {W}'s career palace: {W} has more backing and energy at work.",
        "The year clashes with both of your career palaces: restructures or friction at work; agree roles in writing.",
        "The year shakes {W}'s career palace: {W} may change role or feel restless at work.",
      ],
    };
  function pairYears(A, B_, from, n, type = "spouse") {
    const out = [],
      [pal] = PAIR_PAL[type] || PAIR_PAL.spouse,
      idx = ["year", "month", "day", "hour"].indexOf(pal),
      pa = A.chart.pillars[idx],
      pb = B_.chart.pillars[idx],
      kinds = (a, b) =>
        RL.findInteractions([
          { p: "a", stem: a.stem, branch: a.branch },
          { p: "b", stem: b.stem, branch: b.branch },
        ])
          .filter((x) => x.part === "branch")
          .map((x) => x.kind);
    for (let Y = from; Y < from + n; Y++) {
      const a = yearView(A.chart, A.reading, Y),
        b = yearView(B_.chart, B_.reading, Y),
        ann = a.pillar,
        score = (r) => ({ supportive: 2, mixed: 1, challenging: 0 })[r],
        both =
          score(a.rating) +
          score(b.rating) +
          (a.luckRating ? score(a.luckRating) * 0.5 : 0.5) +
          (b.luckRating ? score(b.luckRating) * 0.5 : 0.5),
        ka = kinds(ann, pa),
        kb = kinds(ann, pb),
        bond = [],
        warm = (k) => k.includes("combo") || k.includes("half"),
        shake = (k) => k.includes("clash");
      let rel = 0;
      if (
        (warm(ka) && warm(kb)
          ? ((rel += 2), bond.push({ tone: "good", text: PAIR_YT[pal][0] }))
          : [
              ["A", ka],
              ["B", kb],
            ].forEach(([w, k]) => {
              warm(k) && ((rel += 1), bond.push({ tone: "good", who: w, text: PAIR_YT[pal][1] }));
            }),
        shake(ka) && shake(kb)
          ? ((rel -= 2), bond.push({ tone: "bad", text: PAIR_YT[pal][2] }))
          : [
              ["A", ka],
              ["B", kb],
            ].forEach(([w, k]) => {
              shake(k) && ((rel -= 1), bond.push({ tone: "bad", who: w, text: PAIR_YT[pal][3] }));
            }),
        pa.branch !== pb.branch)
      ) {
        const fr = RL.findInteractions(
          [
            { p: "a", stem: pa.stem, branch: pa.branch },
            { p: "b", stem: pb.stem, branch: pb.branch },
            { p: "y", stem: ann.stem, branch: ann.branch },
          ],
          ["y"],
        ).find((x) => (x.kind === "triple" || x.kind === "season") && x.between.length === 3);
        fr &&
          ((rel += 1),
          bond.push({
            tone: "good",
            text: `The year completes a full frame ${fr.zh} with both of your palaces for this bond: you pull in the same direction.`,
          }));
      }
      out.push({
        year: Y,
        pillar: ann,
        a: a.rating,
        b: b.rating,
        aFlags: a.flags,
        bFlags: b.flags,
        both,
        rel,
        bond,
        hard: rel <= -2 || (rel < 0 && a.rating === "challenging" && b.rating === "challenging"),
      });
      const y = out[out.length - 1];
      y.best =
        !y.hard &&
        ((a.rating === "supportive" && b.rating === "supportive") ||
          (rel >= 2 && a.rating !== "challenging" && b.rating !== "challenging"));
    }
    return out;
  }
  const FAM_STAR = {
    M: { partner: ["DW", "IW"], kids: ["SK", "DO"] },
    F: { partner: ["DO", "SK"], kids: ["EG", "HO"] },
  };
  function familyTiming(chart, reading, from, n) {
    const dm = chart.dayMaster,
      sex = chart.input.gender === "F" ? "F" : "M",
      st = FAM_STAR[sex],
      P = chart.pillars,
      sb = starBranches(chart),
      day = P[2],
      hour = P[3],
      by = +chart.input.date.slice(0, 4),
      kinds = (a, b) =>
        b
          ? RL.findInteractions([
              { p: "a", stem: a.stem, branch: a.branch },
              { p: "b", stem: b.stem, branch: b.branch },
            ])
              .filter((x) => x.part === "branch")
              .map((x) => x.kind)
          : [],
      gods = (q) => [E.tenGod(dm, q.stem), E.tenGod(dm, E.BRANCHES[q.branch].hidden[0])],
      warm = (k) => k.some((x) => ["combo", "half", "triple"].includes(x)),
      rate2 = (pts) => (pts >= 3 ? "strong" : pts >= 2 ? "likely" : pts >= 1 ? "possible" : null);
    function read(q, isLuck) {
      const g = gods(q),
        kd = kinds(q, day),
        kh = kinds(q, hour),
        pr = [],
        kr = [];
      let pp = 0,
        kp = 0;
      return (
        g.some((x) => st.partner.includes(x)) &&
          ((pp += 1),
          pr.push(sex === "M" ? "brings your partner star (Wealth)" : "brings your partner star (Officer)")),
        warm(kd) && ((pp += 2), pr.push("links with your relationship palace (day branch)")),
        kd.includes("clash") &&
          ((pp += 1), pr.push("shakes your relationship palace: change, often a start or an end")),
        !isLuck && sb.peach.includes(q.branch) && ((pp += 1), pr.push("is a Peach Blossom 桃花 year")),
        g.some((x) => st.kids.includes(x)) &&
          ((kp += 1),
          kr.push(
            sex === "M" ? "brings your children star (Officer)" : "brings your children star (Output)",
          )),
        hour && warm(kh) && ((kp += 2), kr.push("links with your children palace (hour branch)")),
        hour &&
          kh.includes("clash") &&
          ((kp += 1), kr.push("shakes your children palace: busy or demanding times with children")),
        { partner: { level: rate2(pp), pts: pp, why: pr }, kids: { level: rate2(kp), pts: kp, why: kr } }
      );
    }
    const years = [];
    for (let Y = from; Y < from + n; Y++) {
      const a = Y - by;
      a < 16 ||
        years.push(
          Object.assign({ year: Y, age: a, pillar: E.annualPillar(Y) }, read(E.annualPillar(Y), !1)),
        );
    }
    const decades = chart.luck.pillars
      .filter((q) => q.ageFrom + 10 >= 20 && q.ageFrom < 70)
      .map((q) =>
        Object.assign({ from: +q.from.slice(0, 4), age: Math.floor(q.ageFrom), zh: q.zh }, read(q, !0)),
      );
    return { sex, years, decades, noHour: !hour };
  }
  const OPTS = { starBase: "both" };
  function setOptions(o) {
    o.starBase && (OPTS.starBase = ["year", "day"].includes(o.starBase) ? o.starBase : "both");
  }
  let CALIB = {};
  function setCalibration(map) {
    CALIB = map || {};
  }
  const AREAS = [
      {
        key: "career",
        name: "Career",
        zh: "事业",
        icon: "briefcase",
        event: "Changed job, role or business",
      },
      { key: "money", name: "Money", zh: "财运", icon: "coins", event: "Big money gain or loss" },
      {
        key: "love",
        name: "Relationship",
        zh: "感情",
        icon: "heart",
        event: "Relationship started, committed or ended",
      },
      {
        key: "move",
        name: "Move or travel",
        zh: "迁移",
        icon: "swap",
        event: "Moved house or lived abroad for a while",
      },
      { key: "study", name: "Study", zh: "学业", icon: "note", event: "Course, exam or certificate" },
      { key: "health", name: "Health", zh: "健康", icon: "pulse", event: "Health issue, injury or surgery" },
      {
        key: "family",
        name: "Family",
        zh: "家庭",
        icon: "people",
        event: "Family event: birth, death, illness or conflict",
      },
    ],
    W = { strong: 3, medium: 1.5, weak: 0.75 },
    SHORT_M = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    LEVEL = { likely: 3, possible: 1.5 };
  function yearExpectations(chart, reading, Y) {
    const v = yearView(chart, reading, Y),
      ann = v.pillar,
      P = chart.pillars,
      male = chart.input.gender === "M",
      dm = chart.dayMaster,
      weakDM = !reading.strength.leanStrong,
      luck = v.luck,
      kinds = (a, b) =>
        RL.findInteractions([
          { p: "a", stem: a.stem, branch: a.branch },
          { p: "b", stem: b.stem, branch: b.branch },
        ])
          .filter((x) => x.part === "branch")
          .map((x) => x.kind),
      palace = { year: P[0], month: P[1], day: P[2], hour: P[3] },
      hit = (pal, ks) => palace[pal] && kinds(ann, palace[pal]).some((k) => ks.includes(k)),
      luckHit = (pal, ks) => luck && palace[pal] && kinds(luck, palace[pal]).some((k) => ks.includes(k)),
      sb = starBranches(chart),
      stemGrp = RL.GROUP_OF[v.sg],
      brGrp = RL.GROUP_OF[v.bg],
      S_ = [];
    let wealthPalK = null;
    const CLASH_PAL = { clashMonth: "month", clashDay: "day", clashDayMove: "day", clashYear: "year" },
      sig = (area, id, tier, pts, label, text, why, timing) => {
        const f = CALIB[area + ":" + id],
          pal = CLASH_PAL[id] || (id === "clashWealth" ? wealthPalK : null),
          dir = pal ? clashDir(pal) : null;
        dir === "good" && GOODCLASH[id] && (text = GOODCLASH[id]),
          S_.push({
            area,
            id,
            tier,
            pts: f === void 0 ? pts : pts * f,
            label,
            text,
            why,
            timing,
            tuned: f,
            dir,
          });
      },
      wb = (pal) => [
        { p: "annual", part: "branch" },
        { p: pal, part: "branch" },
      ],
      ws = [
        { p: "annual", part: "stem" },
        { p: "day", part: "stem" },
      ],
      CLASH = ["clash"],
      BOND = ["combo"],
      SOFT = ["half", "triple"],
      HURT = ["harm", "punish"],
      tfB = (chart.transform && chart.transform.branch) || {},
      clashDir = (pal) => {
        if (!palace[pal]) return "mixed";
        const el = tfB[pal] !== void 0 ? tfB[pal] : S[B[palace[pal].branch].hidden[0]].el;
        return reading.strength.unfavEls.has(el)
          ? "good"
          : reading.strength.usefulEls.has(el)
            ? "bad"
            : "mixed";
      },
      GOODCLASH = {
        clashMonth:
          "A shake-up at work that clears what was holding you back: a better role, a needed exit or a fresh start.",
        clashDay:
          "Change at home or in your relationship that you will be glad of: ending what was not working, or a move that frees you up.",
        clashDayMove:
          "A change of home that improves things: moving, renovating or living somewhere that suits you better.",
        clashWealth:
          "Money moves, but in your favour: clearing a drain on your money or switching to better income.",
        clashYear:
          "Family or community changes that lift a weight: a move, a fresh start or a burden easing.",
      },
      ms = monthlyPillars(Y),
      when = (pal, ks) => {
        if (!palace[pal]) return "";
        const hits = ms.filter((m) => kinds(m.p, palace[pal]).some((k) => ks.includes(k)));
        return hits.length
          ? hits
              .slice(0, 2)
              .map(
                (m) =>
                  `${SHORT_M[m.mo - 1]}–${SHORT_M[m.mo % 12]}${m.y !== Y ? " " + m.y : ""} (${B[m.p.branch].zh} month)`,
              )
              .join(" or ")
          : "";
      };
    hit("month", CLASH) &&
      sig(
        "career",
        "clashMonth",
        "strong",
        W.strong + (luckHit("month", CLASH) ? 1 : 0),
        "clashes your career pillar",
        "Upheaval at work: a forced move, restructure, new boss or falling out with one.",
        wb("month"),
        when("month", CLASH),
      ),
      hit("month", BOND)
        ? sig(
            "career",
            "comboMonth",
            "strong",
            W.strong,
            "combines with your career pillar",
            "A new opening at work: an offer, partnership, transfer or a role that suits you.",
            wb("month"),
            when("month", BOND),
          )
        : hit("month", SOFT) &&
          sig(
            "career",
            "halfMonth",
            "medium",
            1,
            "is in harmony with your career pillar",
            "Smoother teamwork and support at work.",
            wb("month"),
            "",
          ),
      luckHit("month", CLASH) &&
        !hit("month", CLASH) &&
        sig(
          "career",
          "luckClashMonth",
          "medium",
          W.medium,
          "falls in a 10-year luck pillar that clashes your career pillar",
          "A restless decade for work; changes come more easily.",
          [
            { p: "luck", part: "branch" },
            { p: "month", part: "branch" },
          ],
          "",
        ),
      stemGrp === "Officer" &&
        sig(
          "career",
          "officerYear",
          "weak",
          W.weak,
          `brings ${E.TEN_GODS[v.sg].name} ${GOD_ZH[v.sg]} on top`,
          "More responsibility, scrutiny or pressure from above.",
          ws,
          "",
        ),
      sb.horse.includes(ann.branch) &&
        (hit("month", CLASH) || hit("day", CLASH) || hit("year", CLASH)) &&
        sig(
          "career",
          "horseCareer",
          "medium",
          1,
          "is a Travelling Horse year with a clash",
          "Movement in your work life: travel, transfer or a change of place.",
          [{ p: "annual", part: "branch" }],
          "",
        ),
      hit("day", CLASH) &&
        sig(
          "love",
          "clashDay",
          "strong",
          W.strong + (luckHit("day", CLASH) ? 1 : 0),
          "clashes your spouse palace",
          "Strain or change in your relationship or home life: arguments, distance, a break, or a big change such as moving in.",
          wb("day"),
          when("day", CLASH),
        ),
      hit("day", BOND)
        ? sig(
            "love",
            "comboDay",
            "strong",
            W.strong,
            "combines with your spouse palace",
            "Closeness and commitment: meeting someone serious, engagement, marriage or a deeper bond.",
            wb("day"),
            when("day", BOND),
          )
        : hit("day", SOFT) &&
          sig(
            "love",
            "halfDay",
            "medium",
            1,
            "is in harmony with your spouse palace",
            "A warmer, easier year in relationships.",
            wb("day"),
            "",
          ),
      sb.peach.includes(ann.branch) &&
        sig(
          "love",
          "peach",
          "medium",
          W.medium,
          "is a Peach Blossom year 桃花",
          "More attention and attraction; new people come into your life.",
          [{ p: "annual", part: "branch" }],
          "",
        ),
      stemGrp === (male ? "Wealth" : "Officer") &&
        sig(
          "love",
          "partnerStar",
          "weak",
          W.weak,
          `brings your partner star (${male ? "Wealth 财" : "Officer 官杀"}) on top`,
          "Partnership is on your mind this year.",
          ws,
          "",
        );
    const stemKinds = (a, b) =>
        RL.findInteractions([
          { p: "a", stem: a.stem, branch: a.branch },
          { p: "b", stem: b.stem, branch: b.branch },
        ])
          .filter((x) => x.part === "stem")
          .map((x) => x.kind),
      tkdc = (pal) => palace[pal] && hit(pal, CLASH) && stemKinds(ann, palace[pal]).includes("stemclash");
    tkdc("day") &&
      (sig(
        "love",
        "tkdcDay",
        "strong",
        W.medium,
        "clashes your day pillar top and bottom 天克地冲",
        "A turning point in your personal life: relationship, home or health changes in a big way.",
        [
          { p: "annual", part: "both" },
          { p: "day", part: "both" },
        ],
        "",
      ),
      sig(
        "move",
        "tkdcDayMove",
        "medium",
        W.medium,
        "clashes your day pillar top and bottom 天克地冲",
        "A major change of base: moving, renovating or living elsewhere.",
        [
          { p: "annual", part: "both" },
          { p: "day", part: "both" },
        ],
        "",
      )),
      tkdc("month") &&
        sig(
          "career",
          "tkdcMonth",
          "strong",
          W.medium,
          "clashes your career pillar top and bottom 天克地冲",
          "A turning point at work: a new job, a big restructure or a change of field.",
          [
            { p: "annual", part: "both" },
            { p: "month", part: "both" },
          ],
          "",
        ),
      P[2] &&
        ann.stem === P[2].stem &&
        ann.branch === P[2].branch &&
        sig(
          "love",
          "fuyinDay",
          "medium",
          W.medium,
          "repeats your day pillar 伏吟",
          "Old personal issues come back; a year that can feel stuck or emotional at home.",
          [
            { p: "annual", part: "both" },
            { p: "day", part: "both" },
          ],
          "",
        ),
      stemKinds(ann, { stem: dm, branch: P[2].branch }).includes("stemcombo") &&
        sig(
          "love",
          "comboDM",
          "medium",
          W.medium,
          "combines with your Day Master 合日主",
          "Someone comes close: a partnership, a serious relationship or a strong business tie.",
          ws,
          "",
        ),
      luck &&
        kinds(ann, luck).includes("clash") &&
        (sig(
          "career",
          "clashLuckCareer",
          "medium",
          W.medium,
          "clashes your 10-year luck pillar 岁运相冲",
          "A turning-point year: plans made in this decade get shaken up.",
          [
            { p: "annual", part: "branch" },
            { p: "luck", part: "branch" },
          ],
          "",
        ),
        sig(
          "move",
          "clashLuckMove",
          "weak",
          W.weak,
          "clashes your 10-year luck pillar 岁运相冲",
          "More movement than usual: travel or a change of place.",
          [
            { p: "annual", part: "branch" },
            { p: "luck", part: "branch" },
          ],
          "",
        )),
      luck &&
        ann.stem === luck.stem &&
        ann.branch === luck.branch &&
        sig(
          "career",
          "sameLuck",
          "medium",
          W.medium,
          "is the same pillar as your 10-year luck 岁运并临",
          "The decade's theme peaks this year, for better or worse.",
          [
            { p: "annual", part: "both" },
            { p: "luck", part: "both" },
          ],
          "",
        ),
      luckHit("day", BOND) &&
        hit("day", BOND.concat(SOFT)) &&
        sig(
          "love",
          "luckYearDay",
          "medium",
          1,
          "and your 10-year luck both bond with your spouse palace",
          "The decade and the year agree: a strong window for commitment.",
          [
            { p: "luck", part: "branch" },
            { p: "day", part: "branch" },
          ],
          "",
        ),
      sb.horse.includes(ann.branch) &&
        sig(
          "move",
          "horse",
          "medium",
          W.medium,
          "is a Travelling Horse year 驿马",
          "Travel, relocation or a long stay away.",
          [{ p: "annual", part: "branch" }],
          "",
        ),
      hit("day", CLASH) &&
        sig(
          "move",
          "clashDayMove",
          "strong",
          W.strong,
          "clashes your day branch (your home base)",
          "A change of home is likely: moving house, renovating or living elsewhere for a while.",
          wb("day"),
          when("day", CLASH),
        ),
      hit("year", CLASH) &&
        sig(
          "move",
          "clashYearMove",
          "medium",
          W.medium,
          "clashes your year branch 冲太岁",
          "A change of surroundings or community.",
          wb("year"),
          "",
        );
    const wealthPal = ["month", "day", "hour", "year"]
      .map(
        (k) =>
          palace[k] && {
            k,
            w:
              (RL.GROUP_OF[palace[k].stemGod] === "Wealth" && k !== "day" ? 1 : 0) +
              (RL.GROUP_OF[palace[k].hidden[0].god] === "Wealth" ? 1 : 0),
          },
      )
      .filter((x) => x && x.w > 0)
      .sort((a, b) => b.w - a.w)[0];
    wealthPal && (wealthPalK = wealthPal.k),
      wealthPal &&
        hit(wealthPal.k, CLASH) &&
        sig(
          "money",
          "clashWealth",
          "strong",
          W.strong,
          `clashes the ${wealthPal.k} pillar, where your Wealth star sits`,
          "Money on the move: a big expense, loss or forced change in income.",
          wb(wealthPal.k),
          when(wealthPal.k, CLASH),
        ),
      wealthPal &&
        hit(wealthPal.k, BOND) &&
        sig(
          "money",
          "comboWealth",
          "strong",
          W.strong,
          `combines with the ${wealthPal.k} pillar, where your Wealth star sits`,
          "Money comes together: a raise, deal, bonus or a good purchase.",
          wb(wealthPal.k),
          when(wealthPal.k, BOND),
        ),
      stemGrp === "Wealth" &&
        sig(
          "money",
          "wealthYear",
          "weak",
          W.weak,
          `brings ${E.TEN_GODS[v.sg].name} ${GOD_ZH[v.sg]} on top`,
          weakDM
            ? "Money opportunities, but they take a lot of energy."
            : "Money opportunities you can hold on to.",
          ws,
          "",
        ),
      brGrp === "Wealth" &&
        stemGrp === "Wealth" &&
        sig(
          "money",
          "wealthBoth",
          "medium",
          0.75,
          "brings Wealth on top and below",
          "A busy year for earning and spending.",
          [{ p: "annual", part: "both" }],
          "",
        ),
      stemGrp === "Peer" &&
        !weakDM &&
        sig(
          "money",
          "peerYear",
          "weak",
          W.weak,
          `brings ${E.TEN_GODS[v.sg].name} ${GOD_ZH[v.sg]} on top`,
          "Spending, sharing or competing for money.",
          ws,
          "",
        ),
      sb.academic.includes(ann.branch) &&
        sig(
          "study",
          "academic",
          stemGrp === "Resource" ? "strong" : "medium",
          W.medium,
          "is an Academic Star year 文昌",
          stemGrp === "Resource"
            ? "A strong year for study: exams, certificates or a course are likely to go well."
            : "A good year for exams, courses and writing.",
          [{ p: "annual", part: "branch" }],
          "",
        ),
      stemGrp === "Resource" &&
        sig(
          "study",
          "resourceYear",
          "weak",
          W.weak,
          `brings ${E.TEN_GODS[v.sg].name} ${GOD_ZH[v.sg]} on top`,
          "Good conditions for learning if you choose to.",
          ws,
          "",
        ),
      brGrp === "Resource" &&
        stemGrp === "Resource" &&
        sig(
          "study",
          "resourceBoth",
          "medium",
          1,
          "brings Resource on top and below",
          "Learning and qualifications come naturally this year.",
          [{ p: "annual", part: "both" }],
          "",
        ),
      hit("day", CLASH) && v.rating === "challenging"
        ? sig(
            "health",
            "clashDayHealth",
            "strong",
            W.strong,
            "clashes your day branch in a challenging year",
            "Health needs real care: do not ignore small signs, rest more and get check-ups.",
            wb("day"),
            when("day", CLASH),
          )
        : hit("day", CLASH) &&
          sig(
            "health",
            "clashDayHealthSoft",
            "medium",
            1,
            "clashes your day branch",
            "A tiring year for the body; pace yourself.",
            wb("day"),
            "",
          ),
      hit("day", HURT) &&
        sig(
          "health",
          "harmDay",
          "medium",
          1,
          "harms or punishes your day branch",
          "Small ailments and stress; look after sleep and digestion.",
          wb("day"),
          "",
        ),
      ann.branch === P[0].branch &&
        sig(
          "health",
          "ownHealth",
          "medium",
          1,
          "is your own animal year 本命年",
          "Take extra care with health and safety.",
          wb("year"),
          "",
        ),
      v.rating === "challenging" &&
        sig(
          "health",
          "challenging",
          "weak",
          0.5,
          "brings the elements you should go easy on",
          "Energy can run low.",
          [{ p: "annual", part: "both" }],
          "",
        ),
      hit("year", CLASH) &&
        sig(
          "family",
          "clashYear",
          "strong",
          W.strong,
          "clashes your year branch (family palace)",
          "Family changes need attention: an elder's health, a move or family disagreements.",
          wb("year"),
          when("year", CLASH),
        ),
      ann.branch === P[0].branch &&
        sig(
          "family",
          "own",
          "medium",
          W.medium,
          "is your own animal year 本命年",
          "Family matters and traditions come to the fore.",
          wb("year"),
          "",
        ),
      hit("year", HURT) &&
        sig(
          "family",
          "harmYear",
          "medium",
          1,
          "harms or punishes your year branch",
          "Friction with relatives; small misunderstandings.",
          wb("year"),
          "",
        );
    const QUIET = {
        career: "Work is likely to stay much as it is.",
        money: "No strong money signal.",
        love: "No strong relationship signal.",
        move: "You are likely to stay put.",
        study: "No strong study signal.",
        health: "No strong health warning.",
        family: "No strong family signal.",
      },
      areas = AREAS.map((a) => {
        const sg = S_.filter((x) => x.area === a.key).sort((x, y) => y.pts - x.pts),
          pts = sg.reduce((t, x) => t + x.pts, 0),
          hasStrong = sg.some((x) => x.tier === "strong"),
          level = pts >= LEVEL.likely && hasStrong ? "likely" : pts >= LEVEL.possible ? "possible" : "quiet",
          top = sg[0],
          text = level === "quiet" ? QUIET[a.key] : top.text,
          timing = sg.map((x) => x.timing).find(Boolean) || "";
        return Object.assign({}, a, {
          level,
          pts,
          text,
          timing,
          signals: sg,
          welcome: level !== "quiet" && !!top && top.dir === "good",
          loss: level !== "quiet" && !!top && top.dir === "bad",
          why: sg.length ? [...new Map(sg.flatMap((x) => x.why).map((w) => [w.p + w.part, w])).values()] : [],
        });
      });
    return { year: Y, view: v, areas };
  }
  function monthlyPillars(Y) {
    return E.monthlyPillars(Y).map((m) => ({
      p: m,
      mo: +m.startsCST.slice(5, 7),
      y: +m.startsCST.slice(0, 4),
    }));
  }
  const GOOD_FOR = {
      F: ["teamwork, networking and catching up with friends", "sport and anything competitive"],
      RW: ["bold moves and competitive pitches", "rallying people behind you"],
      EG: ["creative work, cooking, crafts and hobbies", "relaxing and enjoying yourself"],
      HO: ["pitching ideas, performing and public speaking", "fixing what does not work"],
      IW: ["deals, sales and side income", "meeting new contacts"],
      DW: ["budgeting, saving and steady work", "paying off or planning big purchases"],
      SK: ["tough tasks, deadlines and taking charge in a crisis", "physical training"],
      DO: ["interviews, promotions and official paperwork", "building your reputation"],
      IR: ["research, specialist skills and planning alone", "spiritual or reflective time"],
      DR: ["study, exams, signing documents and contracts", "rest, recovery and asking mentors for help"],
    },
    WATCH = {
      F: "stubbornness with people like you",
      RW: "lending money and impulsive spending",
      EG: "overindulging and putting things off",
      HO: "speaking too bluntly, especially to bosses",
      IW: "risky bets and spreading yourself thin",
      DW: "being too cautious to act",
      SK: "pressure, conflict and rushing into risk",
      DO: "rules, red tape and criticism from above",
      IR: "overthinking and withdrawing",
      DR: "relying on others and procrastination",
    },
    GOD_MONTH = {
      F: "people like you come forward: friends, peers and teammates. Good for working side by side; less good for getting your own way, because others want the same thing",
      RW: "competition and boldness. You feel braver and more driven, but money and credit get shared or fought over",
      EG: "an easier, more relaxed rhythm. Ideas come naturally and you enjoy what you do; the risk is drifting",
      HO: "a sharp, outspoken mood. You notice what is wrong and want to say it; great for creative work, risky with people in charge",
      IW: "openings and opportunities: deals, contacts and side money. Things move fast, and so does spending",
      DW: "steady effort and practical results. Work rewards patience; it is a month for doing, not gambling",
      SK: "pressure and challenge. Deadlines, demanding people or a problem to fight through; you can come out stronger",
      DO: "structure and recognition. Rules, bosses and official matters come into focus; doing things properly pays off",
      IR: "a quieter, inward month. Good for specialist work, research and reflection; you may feel less social",
      DR: "support and learning. Help, advice and paperwork go your way; a good month to study, rest and recover",
    },
    DODONT = {
      comboMonth: ["Send proposals, apply for roles and sign agreements", ""],
      clashMonth: [
        "Write down agreements at work and keep records",
        "Don't quit, resign or pick a fight at work on impulse",
      ],
      comboDay: ["Plan dates, a proposal, a reunion or family time", ""],
      clashDay: [
        "Give your partner or housemates extra space",
        "Don't make big relationship decisions, or move in or out, this month",
      ],
      clashYear: [
        "Check in with parents and elders",
        "Don't schedule big family events or a house move if you can avoid it",
      ],
      clashHour: [
        "Have a plan B for anything involving children or your own projects",
        "Don't lock in long-term plans without a backup",
      ],
      clashAnnual: ["Leave slack in your schedule", "Don't overbook or launch something big"],
      harmDay: ["Protect your sleep and keep evenings quiet", "Don't push through tiredness"],
      clashDayHealth: [
        "Book a check-up if anything has been bothering you",
        "Don't ignore small health signs",
      ],
      noble: ["Ask for favours, introductions or advice: help comes more easily", ""],
      peach: ["Say yes to social invitations; people notice you", ""],
      horse: ["Travel, visit, or get stalled things moving", ""],
      academic: ["Sit exams, start a course or do focused writing", ""],
    },
    DONT_GOD = {
      F: "Don't dig in against people who are just like you",
      RW: "Don't lend money, gamble or splurge",
      EG: "Don't overindulge or keep putting things off",
      HO: "Don't criticise bosses or clients in public",
      IW: "Don't make risky bets or take on too much at once",
      DW: "Don't be so cautious you miss a good chance",
      SK: "Don't rush into conflict or a risky shortcut",
      DO: "Don't cut corners on rules, forms or deadlines",
      IR: "Don't overthink or shut yourself away",
      DR: "Don't wait for others to decide for you",
    };
  function monthExpectations(chart, reading, Y) {
    const dm = chart.dayMaster,
      P = chart.pillars,
      sb = starBranches(chart),
      str = reading.strength,
      yearEx = yearExpectations(chart, reading, Y),
      ann = E.annualPillar(Y),
      kinds = (a, b) =>
        b
          ? RL.findInteractions([
              { p: "a", stem: a.stem, branch: a.branch },
              { p: "b", stem: b.stem, branch: b.branch },
            ])
              .filter((x) => x.part === "branch")
              .map((x) => x.kind)
          : [],
      ms = E.monthlyPillars(Y),
      next = E.monthlyPillars(Y + 1)[0],
      wb = (pal) => [
        { p: "monthly", part: "branch" },
        { p: pal, part: "branch" },
      ];
    return ms.map((m, i) => {
      const S_ = [],
        add = (area, id, tier, text, why, tone) => S_.push({ area, id, tier, text, why, tone }),
        k = (pal) => kinds(m, { year: P[0], month: P[1], day: P[2], hour: P[3] }[pal]),
        sg = E.tenGod(dm, m.stem),
        grp = RL.GROUP_OF[sg],
        rating = rate(m, str);
      k("month").includes("clash") &&
        add(
          "career",
          "clashMonth",
          "strong",
          "Friction or change at work: a difficult boss, a reshuffle or a push to move on.",
          wb("month"),
          "bad",
        ),
        k("month").includes("combo") &&
          add(
            "career",
            "comboMonth",
            "strong",
            "Work opens up: a good month for proposals, applications and agreements.",
            wb("month"),
            "good",
          ),
        k("day").includes("clash") &&
          add(
            "love",
            "clashDay",
            "strong",
            "Tension at home or with your partner. Avoid big relationship decisions; give each other space.",
            wb("day"),
            "bad",
          ),
        k("day").includes("combo") &&
          add(
            "love",
            "comboDay",
            "strong",
            "Closeness: a good month for dates, proposals, reconciling and family time.",
            wb("day"),
            "good",
          ),
        k("year").includes("clash") &&
          add(
            "family",
            "clashYear",
            "strong",
            "Family matters need attention: elders, relatives or a change at home.",
            wb("year"),
            "bad",
          ),
        P[3] &&
          k("hour").includes("clash") &&
          add(
            "family",
            "clashHour",
            "medium",
            "Plans or matters with children may wobble; double-check arrangements.",
            wb("hour"),
            "bad",
          ),
        kinds(m, ann).includes("clash") &&
          add(
            "general",
            "clashAnnual",
            "medium",
            "The month pulls against the year: plans may stall or change direction. Keep some slack in your schedule.",
            [{ p: "monthly", part: "branch" }],
            "bad",
          ),
        k("day").some((x) => x === "harm" || x === "punish") &&
          add(
            "health",
            "harmDay",
            "medium",
            "Small irritations and low energy; look after sleep.",
            wb("day"),
            "bad",
          ),
        k("day").includes("clash") &&
          rating === "challenging" &&
          add(
            "health",
            "clashDayHealth",
            "strong",
            "Health needs care this month: rest, and do not ignore small signs.",
            wb("day"),
            "bad",
          ),
        sb.noble.includes(m.branch) &&
          add(
            "general",
            "noble",
            "medium",
            "Nobleman month 天乙贵人: help comes more easily. Ask for favours, introductions or advice.",
            [{ p: "monthly", part: "branch" }],
            "good",
          ),
        sb.peach.includes(m.branch) &&
          add(
            "love",
            "peach",
            "medium",
            "Peach Blossom month 桃花: more social and romantic attention.",
            [{ p: "monthly", part: "branch" }],
            "good",
          ),
        sb.horse.includes(m.branch) &&
          add(
            "move",
            "horse",
            "medium",
            "Travelling Horse month 驿马: good for trips and getting things moving.",
            [{ p: "monthly", part: "branch" }],
          ),
        sb.academic.includes(m.branch) &&
          add(
            "study",
            "academic",
            "medium",
            "Academic month 文昌: good for exams, courses and writing.",
            [{ p: "monthly", part: "branch" }],
            "good",
          );
      const tag = `${B[m.branch].zh} month`,
        my = +m.startsCST.slice(0, 4),
        key = yearEx.areas
          .filter(
            (a) =>
              a.level !== "quiet" &&
              a.timing &&
              a.timing
                .split(" or ")
                .some((t) => t.includes(tag) && (my === Y ? !/ \d{4} /.test(t) : t.includes(String(my)))),
          )
          .map((a) => ({ area: a.key, name: a.name, zh: a.zh, level: a.level, text: a.text }));
      S_.forEach((x) => (x.recurring = x.id !== "clashAnnual"));
      const strong = S_.filter((x) => x.tier === "strong"),
        weight = strong.length * 3 + S_.filter((x) => x.tier === "medium").length + key.length * 2,
        energy = rating === "supportive" ? "high" : rating === "challenging" ? "low" : "steady",
        godLine = `${E.TEN_GODS[sg].name} ${GOD_ZH[sg]} month: good for ${GOOD_FOR[sg][0]}.`,
        annualClash = S_.find((x) => x.id === "clashAnnual"),
        headline = key.length
          ? `Key month for ${key.map((a) => a.name.toLowerCase()).join(" and ")}. ${key[0].text}`
          : annualClash
            ? `${annualClash.text} ${godLine}`
            : godLine,
        watch = [WATCH[sg]].concat(
          S_.filter((x) => x.tone === "bad").map((x) => x.text.split(":")[0].split(".")[0].toLowerCase()),
        ),
        se = S[m.stem].el,
        bg = E.tenGod(dm, B[m.branch].hidden[0]),
        fit = str.usefulEls.has(se)
          ? `${elTxt(se)} is one of your helpful elements, so lean into this: effort put in now tends to pay off.`
          : str.unfavEls.has(se)
            ? `${elTxt(se)} is an element you should go easy on, so the same theme comes with strain: keep it small and pace yourself.`
            : `${elTxt(se)} is neutral for you, so the month is what you make of it.`,
        story = `On top, ${godTxt(sg)} brings ${GOD_MONTH[sg]}. ${fit} Underneath, ${godTxt(bg)} adds ${THEME[RL.GROUP_OF[bg]].replace(chart.input.gender === "M" ? /; for a woman[^;]*/ : /; for a man[^;]*/, "")}.`,
        ids = [...new Set(S_.map((x) => x.id))],
        dos = [`Good for ${GOOD_FOR[sg][0]}`, `Also good for ${GOOD_FOR[sg][1]}`].concat(
          ids.map((id) => DODONT[id] && DODONT[id][0]).filter(Boolean),
        );
      rating === "supportive" && dos.push("Start the things you have been putting off");
      const donts = [DONT_GOD[sg]].concat(ids.map((id) => DODONT[id] && DODONT[id][1]).filter(Boolean));
      return (
        rating === "challenging" && donts.push("Don't take big risks or new debts this month"),
        {
          i,
          pillar: m,
          start: m.startsCST.slice(0, 10),
          end: (ms[i + 1] || next).startsCST.slice(0, 10),
          sg,
          bg,
          grp,
          rating,
          energy,
          headline,
          isKey: key.length > 0,
          goodFor: GOOD_FOR[sg],
          watch: [...new Set(watch)].slice(0, 3),
          story,
          dos: dos.slice(0, 5),
          donts: [...new Set(donts)].slice(0, 4),
          signals: S_,
          key,
          weight,
        }
      );
    });
  }
  return {
    natalStars,
    starBranches,
    STAR,
    familyTiming,
    yearView,
    monthsView,
    pairYears,
    rate,
    setOptions,
    setCalibration,
    yearExpectations,
    AREAS,
    monthExpectations,
    GOOD_FOR,
    DODONT,
    DONT_GOD,
  };
});
