(function (root, factory) {
  typeof module == "object" && module.exports
    ? (module.exports = factory(require("../vendor/lunar.js")))
    : (root.BaziEngine = factory({
        Solar: root.Solar,
        Lunar: root.Lunar,
        LunarYear: root.LunarYear,
        LunarMonth: root.LunarMonth,
      }));
})(typeof self < "u" ? self : this, function (lib) {
  "use strict";
  const { Solar } = lib,
    ELEMENTS = ["Wood", "Fire", "Earth", "Metal", "Water"],
    STEMS = [
      { zh: "甲", py: "Jia", el: 0, yang: !0 },
      { zh: "乙", py: "Yi", el: 0, yang: !1 },
      { zh: "丙", py: "Bing", el: 1, yang: !0 },
      { zh: "丁", py: "Ding", el: 1, yang: !1 },
      { zh: "戊", py: "Wu", el: 2, yang: !0 },
      { zh: "己", py: "Ji", el: 2, yang: !1 },
      { zh: "庚", py: "Geng", el: 3, yang: !0 },
      { zh: "辛", py: "Xin", el: 3, yang: !1 },
      { zh: "壬", py: "Ren", el: 4, yang: !0 },
      { zh: "癸", py: "Gui", el: 4, yang: !1 },
    ],
    BRANCHES = [
      { zh: "子", py: "Zi", animal: "Rat", el: 4, yang: !0, hidden: [9] },
      { zh: "丑", py: "Chou", animal: "Ox", el: 2, yang: !1, hidden: [5, 9, 7] },
      { zh: "寅", py: "Yin", animal: "Tiger", el: 0, yang: !0, hidden: [0, 2, 4] },
      { zh: "卯", py: "Mao", animal: "Rabbit", el: 0, yang: !1, hidden: [1] },
      { zh: "辰", py: "Chen", animal: "Dragon", el: 2, yang: !0, hidden: [4, 1, 9] },
      { zh: "巳", py: "Si", animal: "Snake", el: 1, yang: !1, hidden: [2, 4, 6] },
      { zh: "午", py: "Wu", animal: "Horse", el: 1, yang: !0, hidden: [3, 5] },
      { zh: "未", py: "Wei", animal: "Goat", el: 2, yang: !1, hidden: [5, 3, 1] },
      { zh: "申", py: "Shen", animal: "Monkey", el: 3, yang: !0, hidden: [6, 8, 4] },
      { zh: "酉", py: "You", animal: "Rooster", el: 3, yang: !1, hidden: [7] },
      { zh: "戌", py: "Xu", animal: "Dog", el: 2, yang: !0, hidden: [4, 7, 3] },
      { zh: "亥", py: "Hai", animal: "Pig", el: 4, yang: !1, hidden: [8, 0] },
    ],
    TEN_GODS = {
      F: { key: "F", name: "Friend", group: "Peer" },
      RW: { key: "RW", name: "Rival", group: "Peer" },
      EG: { key: "EG", name: "Talent", group: "Output" },
      HO: { key: "HO", name: "Rebel", group: "Output" },
      IW: { key: "IW", name: "Windfall Wealth", group: "Wealth" },
      DW: { key: "DW", name: "Steady Wealth", group: "Wealth" },
      SK: { key: "SK", name: "Pressure", group: "Officer" },
      DO: { key: "DO", name: "Authority", group: "Officer" },
      IR: { key: "IR", name: "Odd Support", group: "Resource" },
      DR: { key: "DR", name: "Support", group: "Resource" },
    },
    ZH_TEN_GOD = {
      比肩: "F",
      劫财: "RW",
      食神: "EG",
      伤官: "HO",
      偏财: "IW",
      正财: "DW",
      七杀: "SK",
      正官: "DO",
      偏印: "IR",
      正印: "DR",
    },
    stemIdx = (zh) => STEMS.findIndex((s) => s.zh === zh),
    branchIdx = (zh) => BRANCHES.findIndex((b) => b.zh === zh);
  function tenGod(dm, other) {
    const a = STEMS[dm],
      b = STEMS[other],
      same = a.yang === b.yang,
      d = (b.el - a.el + 5) % 5;
    return [
      same ? "F" : "RW",
      same ? "EG" : "HO",
      same ? "IW" : "DW",
      same ? "SK" : "DO",
      same ? "IR" : "DR",
    ][d];
  }
  function elementRole(dmEl, el) {
    return ["Peer", "Output", "Wealth", "Officer", "Resource"][(el - dmEl + 5) % 5];
  }
  const pad = (n) => String(n).padStart(2, "0");
  function zoneOffsetAt(zone, utcMs) {
    const f = new Intl.DateTimeFormat("en-US", {
        timeZone: zone,
        hourCycle: "h23",
        year: "numeric",
        month: "numeric",
        day: "numeric",
        hour: "numeric",
        minute: "numeric",
        second: "numeric",
      }),
      p = {};
    f.formatToParts(new Date(utcMs)).forEach((x) => (p[x.type] = x.value));
    const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
    return Math.round((asUtc - utcMs) / 6e4);
  }
  function localToUtc(zone, y, mo, d, h, mi) {
    const guess = Date.UTC(y, mo - 1, d, h, mi);
    let off = zoneOffsetAt(zone, guess),
      utc = guess - off * 6e4;
    const off2 = zoneOffsetAt(zone, utc);
    return off2 !== off && (utc = guess - off2 * 6e4), utc;
  }
  function equationOfTime(utcMs) {
    const d = new Date(utcMs),
      start = Date.UTC(d.getUTCFullYear(), 0, 1),
      doy = Math.floor((utcMs - start) / 864e5),
      g = ((2 * Math.PI) / 365) * (doy + (d.getUTCHours() - 12) / 24);
    return (
      229.18 *
      (75e-6 +
        0.001868 * Math.cos(g) -
        0.032077 * Math.sin(g) -
        0.014615 * Math.cos(2 * g) -
        0.040849 * Math.sin(2 * g))
    );
  }
  function fields(ms) {
    const d = new Date(ms);
    return {
      y: d.getUTCFullYear(),
      mo: d.getUTCMonth() + 1,
      d: d.getUTCDate(),
      h: d.getUTCHours(),
      mi: d.getUTCMinutes(),
      s: d.getUTCSeconds(),
    };
  }
  const solarOf = (f) => Solar.fromYmdHms(f.y, f.mo, f.d, f.h, f.mi, f.s || 0),
    cstFields = (utc) => fields(utc + 8 * 36e5),
    cstToUtc = (solar) =>
      Date.UTC(
        solar.getYear(),
        solar.getMonth() - 1,
        solar.getDay(),
        solar.getHour(),
        solar.getMinute(),
        solar.getSecond(),
      ) -
      8 * 36e5;
  function pillar(zh2, palace) {
    const s = stemIdx(zh2[0]),
      b = branchIdx(zh2[1]);
    return { stem: s, branch: b, palace, label: STEMS[s].py + " " + BRANCHES[b].py, zh: zh2 };
  }
  function computeChart(input) {
    const [y, mo, d] = input.date.split("-").map(Number),
      timeKnown = !!input.time,
      [h, mi] = timeKnown ? input.time.split(":").map(Number) : [12, 0],
      zone = input.zone || "Asia/Kuala_Lumpur",
      ziRule = ["early", "splitSame"].includes(input.ziRule) ? input.ziRule : "split",
      notes = [],
      utc = localToUtc(zone, y, mo, d, h, mi),
      zoneOffset = zoneOffsetAt(zone, utc);
    let clockMs = Date.UTC(y, mo - 1, d, h, mi),
      solarInfo = null;
    const solarWanted = timeKnown && input.useSolarTime && typeof input.longitude == "number";
    if (solarWanted) {
      const lonMin = input.longitude * 4,
        eot = equationOfTime(utc);
      (clockMs = utc + (lonMin + eot) * 6e4),
        (solarInfo = {
          longitude: input.longitude,
          zoneOffsetMin: zoneOffset,
          longitudeCorrectionMin: +(lonMin - zoneOffset).toFixed(1),
          equationOfTimeMin: +eot.toFixed(1),
          shiftMin: Math.round((clockMs - Date.UTC(y, mo - 1, d, h, mi)) / 6e4),
        });
    }
    const clock = fields(clockMs),
      ecAbs = solarOf(cstFields(utc)).getLunar().getEightChar(),
      year = pillar(ecAbs.getYear(), "year"),
      month = pillar(ecAbs.getMonth(), "month"),
      ecClock = solarOf(clock).getLunar().getEightChar();
    ecClock.setSect(ziRule === "early" ? 1 : 2);
    const day = pillar(ecClock.getDay(), "day");
    let hour = timeKnown ? pillar(ecClock.getTime(), "hour") : null;
    if (hour && ziRule === "splitSame" && clock.h === 23) {
      const hs = ((day.stem % 5) * 2) % 10;
      hour = pillar(STEMS[hs].zh + BRANCHES[0].zh, "hour");
    }
    let uncertain = [];
    if (!timeKnown) {
      const a = solarOf(cstFields(localToUtc(zone, y, mo, d, 0, 0)))
          .getLunar()
          .getEightChar(),
        b = solarOf(cstFields(localToUtc(zone, y, mo, d, 23, 59)))
          .getLunar()
          .getEightChar();
      a.getMonth() !== b.getMonth() && uncertain.push("month"),
        a.getYear() !== b.getYear() && uncertain.push("year"),
        uncertain.length &&
          notes.push(
            "A solar term falls on this date, so the " +
              uncertain.join(" and ") +
              (uncertain.length > 1 ? " pillars depend" : " pillar depends") +
              " on the birth time. Shown for 12:00 noon.",
          ),
        notes.push(
          "Birth time unknown: three-pillar mode. Hour pillar is missing; luck start age is approximate (± about 2 months).",
        );
    }
    timeKnown &&
      (clock.h === 23 || clock.h === 0) &&
      notes.push(
        "Born in the Rat hour (23:00–01:00). Day boundary rule in use: " +
          (ziRule === "early"
            ? "day changes at 23:00."
            : ziRule === "splitSame"
              ? "day changes at midnight; the late Rat hour uses the same day's hour stem."
              : "day changes at midnight; the late Rat hour uses the next day's hour stem."),
      ),
      solarWanted &&
        (clock.d !== d || Math.floor(clock.h / 2) !== Math.floor(h / 2) || (clock.h === 23) != (h === 23)) &&
        notes.push(
          "True solar time moved the clock to " +
            pad(clock.h) +
            ":" +
            pad(clock.mi) +
            (clock.d !== d ? " on " + clock.y + "-" + pad(clock.mo) + "-" + pad(clock.d) : "") +
            ", which changes the hour (or day) pillar compared with clock time.",
        );
    const pillars = [year, month, day, hour],
      dm = day.stem;
    pillars.forEach((p) => {
      p &&
        ((p.stemGod = p.palace === "day" ? "DM" : tenGod(dm, p.stem)),
        (p.hidden = BRANCHES[p.branch].hidden.map((s, i) => ({
          stem: s,
          role: ["main", "middle", "residual"][i],
          god: tenGod(dm, s),
        }))));
    });
    const luck = luckPillars({ utc, year, month, gender: input.gender, timeKnown }),
      settings = {
        zone,
        zoneOffsetMin: zoneOffset,
        ziRule,
        timeBasis: timeKnown
          ? solarWanted
            ? "true solar time"
            : "clock time (" +
              zone +
              ", UTC" +
              (zoneOffset >= 0 ? "+" : "-") +
              pad(Math.floor(Math.abs(zoneOffset) / 60)) +
              ":" +
              pad(Math.abs(zoneOffset) % 60) +
              ")"
          : "unknown (three pillars)",
        solar: solarInfo,
      };
    input.useSolarTime &&
      timeKnown &&
      typeof input.longitude != "number" &&
      notes.push("True solar time was requested but no longitude was given, so clock time is used.");
    const prevJie = [...jieAround(utc)].reverse().find((x) => x.utc <= utc),
      daysIn = prevJie ? (utc - prevJie.utc) / 864e5 : null,
      commander = OPTS.siling === "on" && daysIn !== null ? commanderOf(month.branch, daysIn) : void 0,
      transform = transforms(pillars),
      termGapH = Math.min(...jieAround(utc).map((x) => Math.abs(utc - x.utc))) / 36e5,
      hourEdgeMin = timeKnown
        ? ((m) => Math.min(m, 120 - m))((((clock.h + 1) % 24) * 60 + clock.mi) % 120)
        : null,
      altCommander =
        OPTS.siling === "on" ? void 0 : daysIn !== null ? commanderOf(month.branch, daysIn) : void 0,
      altStrength = Object.assign(dayMasterStrength(pillars, { transform, commander: altCommander }), {
        siling: OPTS.siling === "on" ? "off" : "on",
      });
    return {
      input,
      settings,
      pillars,
      dayMaster: dm,
      luck,
      strength: dayMasterStrength(pillars, { transform, commander }),
      altStrength,
      notes,
      utc,
      termGapH,
      hourEdgeMin,
      siling: commander === void 0 ? null : { stem: commander, days: daysIn },
      transform,
    };
  }
  function luckPillars({ utc, year, month, gender, timeKnown }) {
    const yangYear = STEMS[year.stem].yang,
      forward = (gender === "M") === yangYear,
      terms = jieAround(utc),
      t = forward ? terms.find((x) => x.utc > utc) : [...terms].reverse().find((x) => x.utc <= utc),
      termUtc = t.utc,
      termName = t.name;
    let mins = Math.floor(Math.abs(termUtc - utc) / 6e4);
    OPTS.luckRound === "days" && (mins = Math.floor(mins / 1440) * 1440);
    const yrs = Math.floor(mins / 4320);
    mins -= yrs * 4320;
    const mths = Math.floor(mins / 360);
    mins -= mths * 360;
    const dys = Math.floor(mins / 12),
      b = new Date(utc + 8 * 36e5),
      startDate = new Date(Date.UTC(b.getUTCFullYear() + yrs, b.getUTCMonth() + mths, b.getUTCDate() + dys)),
      startAge = yrs + mths / 12 + dys / 365.25,
      list = [];
    let s = month.stem,
      br = month.branch;
    for (let i = 0; i < 9; i++) {
      (s = (s + (forward ? 1 : 9)) % 10), (br = (br + (forward ? 1 : 11)) % 12);
      const from = new Date(
        Date.UTC(startDate.getUTCFullYear() + 10 * i, startDate.getUTCMonth(), startDate.getUTCDate()),
      );
      list.push({
        stem: s,
        branch: br,
        label: STEMS[s].py + " " + BRANCHES[br].py,
        zh: STEMS[s].zh + BRANCHES[br].zh,
        from: from.toISOString().slice(0, 10),
        ageFrom: +(startAge + 10 * i).toFixed(2),
      });
    }
    return {
      forward,
      termName,
      startYears: yrs,
      startMonths: mths,
      startDays: dys,
      startDate: startDate.toISOString().slice(0, 10),
      approx: !timeKnown,
      pillars: list,
    };
  }
  const JIE = [
      "立春",
      "惊蛰",
      "清明",
      "立夏",
      "芒种",
      "小暑",
      "立秋",
      "白露",
      "寒露",
      "立冬",
      "大雪",
      "小寒",
    ],
    JIE_EN = {
      立春: "Start of Spring",
      惊蛰: "Insects Awaken",
      清明: "Clear and Bright",
      立夏: "Start of Summer",
      芒种: "Grain in Ear",
      小暑: "Minor Heat",
      立秋: "Start of Autumn",
      白露: "White Dew",
      寒露: "Cold Dew",
      立冬: "Start of Winter",
      大雪: "Major Snow",
      小寒: "Minor Cold",
    };
  function jieAround(utc) {
    const seen = new Map();
    return (
      [-50, 0, 50].forEach((off) => {
        const tbl = solarOf(cstFields(utc + off * 864e5))
          .getLunar()
          .getJieQiTable();
        Object.keys(tbl).forEach((k) => {
          const zhName =
            {
              DONG_ZHI: "冬至",
              XIAO_HAN: "小寒",
              DA_HAN: "大寒",
              LI_CHUN: "立春",
              YU_SHUI: "雨水",
              JING_ZHE: "惊蛰",
              DA_XUE: "大雪",
            }[k] || k;
          if (!JIE.includes(zhName)) return;
          const u = cstToUtc(tbl[k]);
          seen.set(u, { utc: u, name: JIE_EN[zhName] });
        });
      }),
      [...seen.values()].sort((a, b) => a.utc - b.utc)
    );
  }
  function currentLuck(chart, dateStr) {
    const L = chart.luck.pillars;
    let cur = null;
    for (const p of L) p.from <= dateStr && (cur = p);
    return cur;
  }
  function annualPillar(gregYear) {
    const ec = Solar.fromYmd(gregYear, 6, 1).getLunar().getEightChar();
    return pillar(ec.getYear(), "annual");
  }
  function monthlyPillars(gregYear) {
    const out = [];
    let jie = Solar.fromYmd(gregYear, 2, 1).getLunar().getNextJie(!0);
    jie.getName() !== "立春" && (jie = Solar.fromYmd(gregYear, 1, 20).getLunar().getNextJie(!0));
    for (let i = 0; i < 12; i++) {
      const sol = jie.getSolar(),
        ec = Solar.fromYmdHms(
          sol.getYear(),
          sol.getMonth(),
          sol.getDay(),
          sol.getHour(),
          sol.getMinute(),
          Math.min(59, sol.getSecond() + 1),
        )
          .getLunar()
          .getEightChar(),
        p = pillar(ec.getMonth(), "monthly");
      (p.startsCST = sol.toYmdHms()),
        out.push(p),
        (jie = Solar.fromYmd(sol.getYear(), sol.getMonth(), sol.getDay()).next(3).getLunar().getNextJie(!0));
    }
    return out;
  }
  const SILING = {
    2: [
      [4, 7],
      [2, 7],
      [0, 16],
    ],
    3: [
      [0, 10],
      [1, 20],
    ],
    4: [
      [1, 9],
      [9, 3],
      [4, 18],
    ],
    5: [
      [4, 5],
      [6, 9],
      [2, 16],
    ],
    6: [
      [2, 10],
      [5, 9],
      [3, 11],
    ],
    7: [
      [3, 9],
      [1, 3],
      [5, 18],
    ],
    8: [
      [4, 7],
      [8, 3],
      [6, 20],
    ],
    9: [
      [6, 10],
      [7, 20],
    ],
    10: [
      [7, 9],
      [3, 3],
      [4, 18],
    ],
    11: [
      [4, 7],
      [0, 5],
      [8, 18],
    ],
    0: [
      [8, 10],
      [9, 20],
    ],
    1: [
      [9, 9],
      [7, 3],
      [5, 18],
    ],
  };
  function commanderOf(branch, days) {
    let acc = 0;
    for (const [st, n] of SILING[branch]) if (((acc += n), days < acc)) return st;
    return SILING[branch][SILING[branch].length - 1][0];
  }
  const STEM_HE = [
      [0, 5, 2],
      [1, 6, 3],
      [2, 7, 4],
      [3, 8, 0],
      [4, 9, 1],
    ],
    FRAMES = [
      [[8, 0, 4], 4, "三合"],
      [[11, 3, 7], 0, "三合"],
      [[2, 6, 10], 1, "三合"],
      [[5, 9, 1], 3, "三合"],
      [[2, 3, 4], 0, "三会"],
      [[5, 6, 7], 1, "三会"],
      [[8, 9, 10], 3, "三会"],
      [[11, 0, 1], 4, "三会"],
    ];
  function transforms(pillars) {
    const out = { stem: {}, branch: {}, notes: [] };
    if (OPTS.transform === "off") return out;
    const P = pillars,
      monthEl = BRANCHES[P[1].branch].el,
      [a, b] = [P[0], P[1]],
      he = STEM_HE.find((x) => (x[0] === a.stem && x[1] === b.stem) || (x[1] === a.stem && x[0] === b.stem));
    if (he && he[2] === monthEl) {
      const others = P.filter((x, i) => x && i > 1).map((x) => x.stem);
      !others.includes(a.stem) &&
        !others.includes(b.stem) &&
        ((out.stem.year = he[2]),
        (out.stem.month = he[2]),
        out.notes.push({ kind: "stem", palaces: ["year", "month"], stems: [a.stem, b.stem], el: he[2] }));
    }
    return (
      FRAMES.forEach(([set, el, zh]) => {
        const who = set.map((br) => P.find((x) => x && x.branch === br));
        who.every(Boolean) &&
          !who.some((x) => out.branch[x.palace] !== void 0) &&
          (who.forEach((x) => (out.branch[x.palace] = el)),
          out.notes.push({ kind: "frame", zh, palaces: who.map((x) => x.palace), branches: set, el }));
      }),
      out
    );
  }
  const W = { stem: 1, hidden: [1, 0.5, 0.3], monthBranchFactor: 2, strong: 0.55, weak: 0.45 };
  function dayMasterStrength(pillars, extra = {}) {
    const dm = pillars[2].stem,
      dmEl = STEMS[dm].el,
      tf = extra.transform || { stem: {}, branch: {} },
      cmd = extra.commander;
    let support = 0,
      drain = 0;
    const items = [],
      add = (el, w, src) => {
        const role = elementRole(dmEl, el),
          helps = role === "Peer" || role === "Resource";
        helps ? (support += w) : (drain += w),
          items.push({ src, element: ELEMENTS[el], role, weight: +w.toFixed(2), helps });
      };
    pillars.forEach((p) => {
      if (!p) return;
      p.palace !== "day" &&
        add(tf.stem[p.palace] !== void 0 ? tf.stem[p.palace] : STEMS[p.stem].el, W.stem, p.palace + " stem");
      const hid = BRANCHES[p.branch].hidden,
        f = p.palace === "month" ? W.monthBranchFactor : 1,
        wts =
          p.palace === "month" && cmd !== void 0 && hid.includes(cmd)
            ? hid.map((s, i) => (s === cmd ? 1 : i === 0 ? 0.6 : 0.3))
            : W.hidden.slice(0, hid.length);
      tf.branch[p.palace] !== void 0
        ? add(tf.branch[p.palace], wts.reduce((t, x) => t + x, 0) * f, p.palace + " branch (frame)")
        : hid.forEach((s, i) =>
            add(STEMS[s].el, wts[i] * f, p.palace + " branch (" + ["main", "middle", "residual"][i] + ")"),
          );
    });
    const monthRole = elementRole(dmEl, BRANCHES[pillars[1].branch].el),
      inSeason = monthRole === "Peer" || monthRole === "Resource",
      roots = pillars
        .filter(Boolean)
        .filter((p) => BRANCHES[p.branch].hidden.some((s) => STEMS[s].el === dmEl))
        .map((p) => p.palace),
      ratio = support / (support + drain),
      verdict = ratio >= W.strong ? "Strong" : ratio <= W.weak ? "Weak" : "Balanced";
    return {
      ratio: +ratio.toFixed(3),
      support: +support.toFixed(2),
      drain: +drain.toFixed(2),
      inSeason,
      monthRole,
      roots,
      verdict,
      items,
      provisional: !0,
      weights: W,
    };
  }
  const OPTS = { snakeOrder: "earth", luckRound: "minute", siling: "on", transform: "on" };
  function setOptions(o) {
    o.snakeOrder && (OPTS.snakeOrder = o.snakeOrder === "metal" ? "metal" : "earth"),
      o.luckRound && (OPTS.luckRound = o.luckRound === "days" ? "days" : "minute"),
      o.siling && (OPTS.siling = o.siling === "off" ? "off" : "on"),
      o.transform && (OPTS.transform = o.transform === "off" ? "off" : "on"),
      (BRANCHES[5].hidden = OPTS.snakeOrder === "metal" ? [2, 6, 4] : [2, 4, 6]);
  }
  function dayPillar(date) {
    const [y, m, d] = date.split("-").map(Number);
    return pillar(Solar.fromYmd(y, m, d).getLunar().getDayInGanZhi(), "daily");
  }
  function lunarToSolar(y, m, d, leap) {
    const Lunar = lib.Lunar || (typeof self < "u" && self.Lunar);
    if (!(y >= 1901 && y <= 2099) || !(m >= 1 && m <= 12) || !(d >= 1 && d <= 30))
      throw new Error("Enter a lunar year 1901–2099, month 1–12 and day 1–30.");
    if (leap) {
      const lm = lib.LunarYear.fromYear(y).getLeapMonth();
      if (lm !== m)
        throw new Error(
          lm ? `${y} has no leap month ${m}; its leap month is ${lm}.` : `${y} has no leap month.`,
        );
    }
    const days = lib.LunarMonth.fromYm(y, leap ? -m : m).getDayCount();
    if (d > days) throw new Error(`That lunar month has only ${days} days.`);
    const s = Lunar.fromYmd(y, leap ? -m : m, d).getSolar(),
      pad2 = (n) => String(n).padStart(2, "0");
    return `${s.getYear()}-${pad2(s.getMonth())}-${pad2(s.getDay())}`;
  }
  const LUNAR_MONTH_ZH = ["正", "二", "三", "四", "五", "六", "七", "八", "九", "十", "冬", "腊"];
  function solarToLunar(date) {
    const [y, m, d] = date.split("-").map(Number),
      L = Solar.fromYmd(y, m, d).getLunar(),
      lm = L.getMonth(),
      leap = lm < 0,
      mm = Math.abs(lm);
    return {
      y: L.getYear(),
      m: mm,
      d: L.getDay(),
      leap,
      zh: `${leap ? "闰" : ""}${LUNAR_MONTH_ZH[mm - 1]}月${L.getDayInChinese()}`,
      label: `${leap ? "leap " : ""}month ${mm}, day ${L.getDay()}`,
    };
  }
  return {
    lunarToSolar,
    solarToLunar,
    STEMS,
    BRANCHES,
    ELEMENTS,
    TEN_GODS,
    ZH_TEN_GOD,
    tenGod,
    elementRole,
    computeChart,
    currentLuck,
    annualPillar,
    monthlyPillars,
    equationOfTime,
    zoneOffsetAt,
    localToUtc,
    setOptions,
    getOptions: () => Object.assign({}, OPTS),
    dayPillar,
  };
});
