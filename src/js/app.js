(function () {
  "use strict";
  const E = window.BaziEngine,
    RL = window.BaziRules,
    CP = window.BaziCompat,
    ST = window.BaziStore,
    TM = window.BaziTiming,
    XT = window.BaziExtras,
    $ = (id) => document.getElementById(id),
    esc = (s) =>
      String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"),
    inArtifact = !!(window.claude && typeof window.claude.use == "function"),
    icon = (n, cls = "") =>
      `<svg class="ic${cls ? " " + cls : ""}" aria-hidden="true"><use href="#i-${n}"></use></svg>`,
    EL_ICON = ["leaf", "flame", "mountain", "coin", "drop"],
    reduced = (() => {
      try {
        return matchMedia("(prefers-reduced-motion: reduce)").matches;
      } catch {
        return !1;
      }
    })(),
    tick = () => {
      try {
        navigator.vibrate && navigator.vibrate(8);
      } catch {}
    };
  function enter(el) {
    el && (el.classList.remove("enter"), el.offsetWidth, el.classList.add("enter"));
  }
  function toast(msg, kind = "ok") {
    const t = document.createElement("div");
    (t.className = "toast" + (kind === "err" ? " err" : "")),
      (t.innerHTML = icon(kind === "err" ? "alert" : "check") + "<span></span>"),
      (t.lastChild.textContent = msg),
      $("toasts").appendChild(t),
      setTimeout(() => {
        t.classList.add("out"), setTimeout(() => t.remove(), reduced ? 0 : 300);
      }, 2600);
  }
  const PLACES = [
    ["Kuala Lumpur", "Malaysia", "Asia/Kuala_Lumpur", 101.69],
    ["Petaling Jaya / Puchong", "Malaysia", "Asia/Kuala_Lumpur", 101.62],
    ["George Town", "Penang", "Asia/Kuala_Lumpur", 100.33],
    ["Ipoh", "Malaysia", "Asia/Kuala_Lumpur", 101.08],
    ["Johor Bahru", "Malaysia", "Asia/Kuala_Lumpur", 103.76],
    ["Kota Bharu", "Malaysia", "Asia/Kuala_Lumpur", 102.24],
    ["Kuching", "Sarawak", "Asia/Kuching", 110.35],
    ["Kota Kinabalu", "Sabah", "Asia/Kuching", 116.07],
    ["Singapore", "", "Asia/Singapore", 103.82],
    ["Jakarta", "Indonesia", "Asia/Jakarta", 106.85],
    ["Bangkok", "Thailand", "Asia/Bangkok", 100.5],
    ["Hong Kong", "", "Asia/Hong_Kong", 114.17],
    ["Taipei", "Taiwan", "Asia/Taipei", 121.56],
    ["Beijing", "China", "Asia/Shanghai", 116.4],
    ["Shanghai", "China", "Asia/Shanghai", 121.47],
    ["Guangzhou", "China", "Asia/Shanghai", 113.26],
    ["Xiamen", "China", "Asia/Shanghai", 118.09],
    ["Sydney", "Australia", "Australia/Sydney", 151.21],
    ["London", "UK", "Europe/London", -0.13],
    ["New York", "USA", "America/New_York", -74.01],
  ];
  ($("place").innerHTML =
    PLACES.map((p, i) => `<option value="${i}">${p[0]}${p[1] ? ", " + p[1] : ""}</option>`).join("") +
    '<option value="custom">Somewhere else…</option>'),
    $("place").addEventListener("change", () => {
      $("customPlace").hidden = $("place").value !== "custom";
    }),
    $("unknown").addEventListener("change", () => {
      $("time").disabled = $("unknown").checked;
    });
  const PALACE = {
      year: ["Year", "family", "年柱"],
      month: ["Month", "career", "月柱"],
      day: ["Day", "you, partner", "日柱"],
      hour: ["Hour", "children, later", "时柱"],
      luck: ["Luck", "", "大运"],
      annual: ["Year", "", "流年"],
      monthly: ["Month", "", "流月"],
      yr: ["Year", "", "流年"],
      yrluck: ["Luck", "", "大运"],
    },
    EL = (i) => E.ELEMENTS[i],
    EL_ZH = RL.EL_ZH,
    GOD_ZH = RL.GOD_ZH,
    ANIMAL_ZH = ["鼠", "牛", "虎", "兔", "龙", "蛇", "马", "羊", "猴", "鸡", "狗", "猪"],
    yy = (y) => (y ? "Yang" : "Yin"),
    yyz = (y) => (y ? "阳" : "阴"),
    god = (k) =>
      k === "DM"
        ? 'You <span class="zh">日主</span>'
        : `${E.TEN_GODS[k].name} <span class="zh">${GOD_ZH[k]}</span>`,
    pz = (p) =>
      `<span class="zh">${E.STEMS[p.stem].zh}${E.BRANCHES[p.branch].zh}</span> ${E.STEMS[p.stem].py} ${E.BRANCHES[p.branch].py}`;
  let db = ST.loadDb();
  const view = { name: "list", id: null, editId: null, a: null, b: null },
    chartCache = new Map(),
    inputOf = (p) => ({
      date: p.date,
      time: p.time,
      timeEstimated: !!p.timeEstimated,
      gender: p.gender,
      zone: p.place.zone,
      longitude: p.place.lon,
      useSolarTime: db.settings.useSolarTime,
      ziRule: db.settings.ziRule,
    });
  function chartOf(p) {
    const key =
      p.id +
      "|" +
      p.updatedAt +
      "|" +
      db.settings.ziRule +
      db.settings.useSolarTime +
      "|" +
      new Date().toDateString();
    if (!chartCache.has(key)) {
      const chart = E.computeChart(inputOf(p));
      chartCache.set(key, { chart, reading: RL.readChart(chart, new Date()) });
    }
    return chartCache.get(key);
  }
  const people = () => ST.live(db),
    byId = (id) => people().find((p) => p.id === id);
  function applyOptions() {
    const o = db.settings,
      key = [
        o.snakeOrder,
        o.luckRound,
        o.balance,
        o.starBase,
        o.punishMode,
        o.siling,
        o.transform,
        o.climate,
      ].join("|");
    applyOptions.key !== key &&
      ((applyOptions.key = key),
      E.setOptions({
        snakeOrder: o.snakeOrder,
        luckRound: o.luckRound,
        siling: o.siling,
        transform: o.transform,
      }),
      RL.setOptions({ balance: o.balance, punishMode: o.punishMode, climate: o.climate }),
      TM.setOptions({ starBase: o.starBase }),
      chartCache.clear());
  }
  function commit(newDb) {
    (db = ST.normDb(newDb)), ST.saveDb(db), applyOptions(), calibrate(), scheduleSync();
  }
  function calibrate() {
    TM.setCalibration({}), (calibrate.info = null);
    let ea;
    try {
      ea = XT.eventAccuracy(people().map((p) => Object.assign({ yearEvents: p.yearEvents }, chartOf(p))));
    } catch {
      return;
    }
    if (ea.years < 8) return;
    const map = {};
    ea.signals.forEach((x) => {
      x.n >= 3 &&
        x.base !== null &&
        (map[x.key] = Math.max(0.3, Math.min(1.6, (x.hit + 0.5) / (x.n + 1) / Math.max(x.base, 0.05))));
    }),
      TM.setCalibration(map),
      (calibrate.info = { years: ea.years, n: Object.keys(map).length });
  }
  const VIEWS = ["vList", "vEdit", "vProfile", "vCompare", "vSettings", "vReport", "vToday", "vAsk"],
    VMAP = {
      list: "vList",
      edit: "vEdit",
      profile: "vProfile",
      compare: "vCompare",
      settings: "vSettings",
      report: "vReport",
      today: "vToday",
      ask: "vAsk",
    };
  function go(name, opts = {}) {
    Object.assign(view, { name }, opts),
      VIEWS.forEach((v) => {
        $(v).hidden = v !== VMAP[name];
      });
    const tab = {
      list: "navList",
      edit: "navList",
      profile: "navList",
      report: "navList",
      today: "navToday",
      compare: "navCompare",
      settings: "navSettings",
      ask: "navAsk",
    }[name];
    ["navList", "navToday", "navCompare", "navAsk", "navSettings"].forEach((t) =>
      $(t).setAttribute("aria-selected", t === tab),
    ),
      name === "list" && renderList(),
      name === "profile" && (renderProfile(), maybeTour()),
      name === "compare" && renderComparePage(),
      name === "settings" && renderSettings(),
      name === "ask" && renderAskPage(),
      name === "report" && renderReport(),
      name === "today" && renderToday();
    try {
      window.scrollTo(0, 0);
    } catch {}
    const m = $(VMAP[name]);
    m
      .querySelectorAll(":scope > section, :scope > div > section, :scope > .btnrow, :scope > .back")
      .forEach((x, i) => x.style.setProperty("--d", Math.min(i, 8) * 55 + "ms")),
      enter(m);
  }
  ($("navList").onclick = () => go("list")),
    ($("navCompare").onclick = () => go("compare")),
    ($("navSettings").onclick = () => go("settings")),
    ($("navAsk").onclick = () => go("ask")),
    ($("navToday").onclick = () => go("today")),
    ($("syncBadge").onclick = () => go("settings")),
    $("search").addEventListener("input", () => renderList(!0));
  function renderList(fromSearch) {
    const all = people()
      .slice()
      .sort((a, b) => a.nick.localeCompare(b.nick));
    $("searchBox").hidden = all.length < 6;
    const q = $("search").value.trim().toLowerCase(),
      ps = q ? all.filter((p) => (p.nick + " " + p.notes).toLowerCase().includes(q)) : all;
    if (q && !ps.length) {
      $("plist").innerHTML = `<p class="muted">Nobody matches "${esc(q)}".</p>`;
      return;
    }
    if (!ps.length) {
      $("plist").innerHTML =
        `<div class="empty"><span class="big">八字</span><p><b>No people yet.</b> Add yourself first, then family, friends or colleagues.</p>
        <div class="btnrow" style="justify-content:center"><button class="btn accent" type="button" data-act="add">${icon("plus")}Add a person</button><button class="btn" type="button" data-act="samples">Try two invented samples</button></div>
        <p class="muted small">${syncCfg() ? "If you have profiles on another device, they appear here after the first sync." : "Already using this on another device? Set up sync in Settings."}</p></div>`;
      return;
    }
    q || renderTodayCard(all),
      ($("plist").innerHTML = ps
        .map((p) => {
          let dm = null;
          try {
            dm = E.STEMS[chartOf(p).chart.dayMaster];
          } catch {}
          const badge = dm
              ? `<div class="badge e-${EL(dm.el)}"><span class="han">${dm.zh}</span></div>`
              : '<div class="badge"></div>',
            sub = `${p.date}${p.time ? " " + p.time : ""} · ${p.gender === "M" ? "Male" : "Female"}${dm ? ` · ${yy(dm.yang)} ${EL(dm.el)}` : ""}`;
          return `<button class="pitem" type="button" data-open="${esc(p.id)}">${badge}<span><b>${esc(p.nick)}</b><span class="sub">${esc(sub)}</span>${
            p.notes
              ? `<span class="sub">${esc(
                  p.notes.split(`
`)[0],
                )}</span>`
              : ""
          }</span><span class="chev">${icon("chev")}</span></button>`;
        })
        .join(""));
  }
  const localISO = (d) => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  function renderTodayCard(ps) {
    const now = new Date(),
      iso = localISO(now),
      [y, m] = iso.split("-").map(Number),
      dp = E.dayPillar(iso);
    if ((($("todayCard").hidden = !ps.length), !ps.length)) return;
    $("tcDate").innerHTML =
      `${esc(now.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" }))} · <span class="zh">${dp.zh}</span>`;
    const ORDER = { avoid: 0, caution: 1, good: 2, fair: 3 },
      MARK = { good: "✓", fair: "·", caution: "!", avoid: "✕" },
      LBL = { good: "Good", fair: "Fair day", caution: "Moderate", avoid: "Avoid big things" },
      rows = ps
        .map((p) => {
          try {
            const { chart: c, reading: r } = chartOf(p),
              d = XT.monthDays(c, r, y, m).find((x) => x.date === iso),
              f =
                d.flags.find((x) => x.tone === "bad") || d.flags.find((x) => x.tone === "good") || d.flags[0];
            return { p, d, tip: f ? f.text : `Good for ${TM.GOOD_FOR[d.god][0]}.` };
          } catch {
            return null;
          }
        })
        .filter(Boolean)
        .sort((a, b) => ORDER[a.d.label] - ORDER[b.d.label]);
    $("tcList").innerHTML = rows
      .map(
        (x) =>
          `<button type="button" class="tcrow" data-open="${esc(x.p.id)}"><span class="tcm ${x.d.label}">${MARK[x.d.label]}</span><span style="min-width:0"><b>${esc(x.p.nick)}</b> <span class="tcl ${x.d.label}">${LBL[x.d.label]}</span><span class="tct">${esc(x.tip)}</span></span></button>`,
      )
      .join("");
  }
  const LM_ZH = [
      "正月",
      "二月",
      "三月",
      "四月",
      "五月",
      "六月",
      "七月",
      "八月",
      "九月",
      "十月",
      "冬月",
      "腊月",
    ],
    LD_ZH = (d) =>
      d <= 10
        ? "初" + "一二三四五六七八九十"[d - 1]
        : d < 20
          ? "十" + "一二三四五六七八九"[d - 11]
          : d === 20
            ? "二十"
            : d < 30
              ? "廿" + "一二三四五六七八九"[d - 21]
              : "三十";
  ($("lM").innerHTML = LM_ZH.map((z, i) => `<option value="${i + 1}">${i + 1} · ${z}</option>`).join("")),
    ($("lD").innerHTML = Array.from(
      { length: 30 },
      (_, i) => `<option value="${i + 1}">${i + 1} · ${LD_ZH(i + 1)}</option>`,
    ).join(""));
  let lunarMode = !1;
  function setCal(lunar) {
    if (
      ((lunarMode = lunar),
      $("calWest").setAttribute("aria-pressed", !lunar),
      $("calLunar").setAttribute("aria-pressed", lunar),
      ($("dateWrap").hidden = lunar),
      ($("lunarWrap").hidden = !lunar),
      ($("date").required = !lunar),
      lunar && $("date").value)
    ) {
      const L = E.solarToLunar($("date").value);
      ($("lY").value = L.y), ($("lM").value = L.m), ($("lD").value = L.d), ($("lLeap").checked = L.leap);
    }
    echoDate();
  }
  function lunarDate() {
    return E.lunarToSolar(+$("lY").value, +$("lM").value, +$("lD").value, $("lLeap").checked);
  }
  function echoDate() {
    const el = $("dateEcho");
    try {
      if (lunarMode) {
        if (!$("lY").value) {
          el.textContent = "";
          return;
        }
        const d = lunarDate();
        (el.innerHTML = `= Western date <b>${d}</b>`), (el.className = "small");
      } else {
        if (!$("date").value) {
          el.textContent = "";
          return;
        }
        const L = E.solarToLunar($("date").value);
        (el.innerHTML = `Lunar birthday: <span class="zh">${L.y}年 ${L.zh}</span>`),
          (el.className = "small muted");
      }
    } catch (e) {
      (el.textContent = e.message), (el.className = "small fail");
    }
  }
  ["lY", "lM", "lD", "lLeap", "date"].forEach((id) => $(id).addEventListener("input", echoDate)),
    ["lM", "lD", "lLeap"].forEach((id) => $(id).addEventListener("change", echoDate));
  function openEdit(id) {
    const p = id ? byId(id) : null;
    (view.editId = id || null),
      ($("editH").textContent = p ? `Edit ${p.nick}` : "Add a person"),
      ($("nick").value = p ? p.nick : ""),
      ($("date").value = p ? p.date : ""),
      ($("lY").value = ""),
      setCal(!1),
      ($("time").value = p && p.time ? p.time : ""),
      ($("unknown").checked = !!(p && !p.time)),
      ($("time").disabled = $("unknown").checked),
      ($("gender").value = p ? p.gender : "M"),
      ($("notes").value = p ? p.notes : "");
    let idx = p ? PLACES.findIndex((x) => x[0] === p.place.name && x[2] === p.place.zone) : 0;
    p && idx < 0
      ? (($("place").value = "custom"),
        ($("zone").value = p.place.zone),
        ($("lon").value = p.place.lon ?? ""))
      : (($("place").value = String(Math.max(0, idx))), ($("zone").value = ""), ($("lon").value = "")),
      ($("customPlace").hidden = $("place").value !== "custom"),
      ($("editErr").hidden = !0),
      ($("delZone").hidden = !p),
      ($("delConfirm").hidden = !0),
      ($("saveLbl").textContent = p ? "Save changes" : "Save person"),
      go("edit");
  }
  $("ef").addEventListener("submit", (e) => {
    e.preventDefault();
    let place;
    if ($("place").value === "custom") {
      const zone = $("zone").value.trim(),
        lon = $("lon").value === "" ? null : parseFloat($("lon").value);
      try {
        E.zoneOffsetAt(zone, Date.now());
      } catch {
        return showEditErr(
          "That time zone was not recognised. Write it as Area/City, for example Asia/Kuala_Lumpur.",
        );
      }
      if (lon !== null && (isNaN(lon) || lon < -180 || lon > 180))
        return showEditErr("Longitude must be a number between −180 and 180.");
      place = { name: zone, zone, lon };
    } else {
      const x = PLACES[+$("place").value];
      place = { name: x[0], zone: x[2], lon: x[3] };
    }
    if (lunarMode)
      try {
        $("date").value = lunarDate();
      } catch (er) {
        return showEditErr(er.message);
      }
    const fields = {
      id: view.editId || void 0,
      timeEstimated: !1,
      nick: $("nick").value,
      date: $("date").value,
      time: $("unknown").checked ? null : $("time").value || null,
      gender: $("gender").value,
      place,
      notes: $("notes").value,
    };
    if (!fields.date) return showEditErr("Enter a date of birth.");
    if (!fields.time && !$("unknown").checked)
      return showEditErr(`Enter a birth time, or tick "I don't know the birth time".`);
    try {
      E.computeChart(Object.assign(inputOf({ ...fields, place }), {}));
    } catch {
      return showEditErr("That date could not be charted. Use a date between 1901 and 2099.");
    }
    const r = ST.upsert(db, fields);
    commit(r.db),
      toast(
        `${view.editId ? "Saved changes to" : "Added"} ${ST.normProfile(r.db.profiles.find((x) => x.id === r.id)).nick}`,
      ),
      go("profile", { id: r.id });
  });
  function showEditErr(t) {
    ($("editErr").textContent = t), ($("editErr").hidden = !1);
  }
  const counter = { one: 0, two: 0 },
    WHY = {};
  function resetWhy(mode) {
    (counter[mode] = 0),
      Object.keys(WHY).forEach((k) => {
        WHY[k].mode === mode && delete WHY[k];
      });
  }
  function rich(t) {
    const s = esc(t);
    let head, rest;
    const m = s.match(/^([^:：]{1,59}?\S)(?::|：)\s*([\s\S]+)$/);
    if (m && !/\d$/.test(m[1])) {
      [head, rest] = [m[1], m[2]];
      const k = rest.search(/\.\s+(?=[A-Z0-9])|。(?=.)/);
      if (head.length <= 12 && !/\s\S+\s/.test(head) && k > 0) {
        const f = rest.slice(0, k + 1);
        (head = `${head} · ${f.charAt(0).toUpperCase() + f.slice(1)}`), (rest = rest.slice(k + 1).trim());
      }
    } else {
      const k = s.search(/\.\s+(?=[A-Z0-9])|。(?=.)/);
      if (k < 0) {
        const c = s.search(/[,，;；:]\s?/);
        return s.length <= 90 || c < 12 || c > 80
          ? `<span class="rhead">${s}</span>`
          : `<span class="rhead rlead">${s.slice(0, c + 1)}</span> <span class="rbody rinline">${s.slice(c + 1).trim()}</span>`;
      }
      [head, rest] = [s.slice(0, k + 1), s.slice(k + 1).trim()];
    }
    const parts = rest
      .split(/(?<=\.)\s+(?=[A-Z])|(?<=。)(?=.)/)
      .filter(Boolean)
      .map((p) => p.charAt(0).toUpperCase() + p.slice(1));
    return (
      (rest = parts.join(" ")),
      `<span class="rhead">${head}</span>` +
        (parts.length > 1
          ? `<ul class="rsub">${parts.map((p) => `<li>${p}</li>`).join("")}</ul>`
          : `<span class="rbody">${rest}</span>`)
    );
  }
  function fitKeys(card) {
    const seen = {};
    return card.reasons.map((x) => {
      if (!x.rule) return null;
      const k = card.id + ":" + x.rule;
      return (seen[k] = (seen[k] || 0) + 1), seen[k] > 1 ? k + "-" + seen[k] : k;
    });
  }
  function ruleStats() {
    const st = {};
    return (
      people().forEach((p) =>
        Object.entries(p.readFit || {}).forEach(([k, v]) => {
          const b = k.replace(/-\d+$/, "");
          (st[b] = st[b] || { n: 0, y: 0 }), st[b].n++, v === "y" && st[b].y++;
        }),
      ),
      st
    );
  }
  const RULE_MIN = 5,
    FIT_AREAS = [
      ["personality", "Personality", "性格"],
      ["work", "Work style", "事业"],
      ["money", "Money style", "财运"],
      ["love", "Love style", "感情"],
      ["health", "Health", "健康"],
    ];
  function fitCount(list, area) {
    const v = list.flatMap((p) =>
      Object.entries(p.readFit || {})
        .filter(([k]) => !area || k.startsWith(area + ":"))
        .map((e) => e[1]),
    );
    return { n: v.length, y: v.filter((x) => x === "y").length };
  }
  function renderFitSummary(p) {
    const el = $("fitSum");
    if (!el || !p) return;
    const t = fitCount([p]);
    el.innerHTML = t.n
      ? `<b>Your feedback:</b> ${t.y} of ${t.n} marked points fit (${Math.round((t.y / t.n) * 100)}%).`
      : "Tap ✓ Fits or ✗ Doesn't fit under any point in the cards below to record how well it describes this person.";
  }
  function fitAllHtml(ps) {
    const rows = FIT_AREAS.map(([k, label, z]) => Object.assign({ k, label, z }, fitCount(ps, k))).filter(
      (x) => x.n,
    );
    return rows.length
      ? `<h3 style="font-size:.95rem;margin:10px 0 4px">Reading points marked <span class="zh">解读反馈</span></h3><ul class="small">${rows.map((x) => `<li><b>${x.label} <span class="zh">${x.z}</span></b>: ${x.y} of ${x.n} fit (${Math.round((x.y / x.n) * 100)}%)${x.n >= 5 && x.y / x.n < 0.5 ? ' · <span style="color:var(--bad)">often off for your people</span>' : ""}</li>`).join("")}</ul>`
      : "";
  }
  function basisTag(r) {
    return r.basis === "own"
      ? `<span class="basis own" title="The app's own weighting or threshold: less certain, treat as a guide.">${icon("scale")}Prediction</span>`
      : `<span class="basis std" title="A mainstream classical BaZi rule.">${icon("check")}Classic rule</span>`;
  }
  function moreMenu(id, r, basis, pts, extra) {
    return `<div class="meta">${pts}${r.why.length ? `<button class="why" type="button" data-why="${id}" aria-expanded="false">${icon("eye")}Why</button>` : ""}${basis}${extra ? `<span class="mfit">${extra}</span>` : ""}</div>`;
  }
  function reasonLi(r, mode = "one") {
    const id = (mode === "one" ? "w" : "cw") + ++counter[mode];
    WHY[id] = { why: r.why, mode };
    const tone = r.tone ? ` t-${r.tone}` : "",
      ok =
        r.ok === void 0
          ? ""
          : `<span class="mark ${r.ok ? "ok" : "no"}" aria-label="${r.ok ? "met" : "not met"}">${r.ok ? "✓" : "✗"}</span> `,
      pts =
        r.pts === void 0
          ? ""
          : `<span class="pts ${r.pts > 0 ? "pos" : r.pts < 0 ? "neg" : "zero"}">${r.pts > 0 ? "+" : r.pts < 0 ? "−" : "±"}${Math.abs(r.pts)}</span>`,
      basis = basisTag(r);
    if (r.caveat) return `<li class="caveat">${esc(r.text)}</li>`;
    const body = r.plain
      ? `${rich(r.plain)}</div>${r.tip ? `<div class="gtip"><b>Try:</b> ${esc(r.tip)}</div>` : ""}${r.when ? `<div class="gwhen">${icon("clock")}${esc(r.when)}</div>` : ""}<div class="gtech">${esc(r.text)}</div>`
      : `${rich(r.text)}</div>`;
    return `<li class="${tone}${r.fitStat && r.fitStat.y / r.fitStat.n < 0.4 ? " lowfit" : ""}"><div class="rline">${r.title ? `<b>${esc(r.title)}.</b> ` : ""}${ok}${body}
      ${moreMenu(id, r, basis, pts, (r.fitStat ? ((q) => `<span class="fstat ${q < 0.4 ? "lo" : q >= 0.7 ? "hi" : ""}" title="Marks from everyone you have added">${q < 0.4 ? "Often off for your people" : q >= 0.7 ? "Fits your people" : "Mixed for your people"} · ${r.fitStat.y}/${r.fitStat.n}</span>`)(r.fitStat.y / r.fitStat.n) : "") + (r.fitKey ? `<span class="rfit" role="group" aria-label="Does this fit?"><span class="rfq">Fits you?</span><button type="button" data-rfit="${r.fitKey}" data-v="y" aria-pressed="${r.fitVal === "y"}">✓<span class="vh">Fits</span></button><button type="button" data-rfit="${r.fitKey}" data-v="n" aria-pressed="${r.fitVal === "n"}">✗<span class="vh">Doesn't fit</span></button></span>` : ""))}
      <div class="whybox" id="${id}" hidden></div></li>`;
  }
  function guideLi(r) {
    const id = "cw" + ++counter.two;
    WHY[id] = { why: r.why, mode: "two" };
    const tone = r.tone ? ` t-${r.tone}` : "",
      pts =
        r.pts === void 0
          ? ""
          : `<span class="pts ${r.pts > 0 ? "pos" : r.pts < 0 ? "neg" : "zero"}">${r.pts > 0 ? "+" : r.pts < 0 ? "−" : "±"}${Math.abs(r.pts)}</span>`,
      basis = basisTag(r),
      tech = r.plain !== r.text ? `<div class="gtech">${esc(r.text)}</div>` : "";
    return `<li class="${tone}"><div class="rline">${esc(r.plain)}</div>${r.tip ? `<div class="gtip"><b>Try:</b> ${esc(r.tip)}</div>` : ""}${tech}
      ${moreMenu(id, r, basis, pts, "")}
      <div class="whybox" id="${id}" hidden></div></li>`;
  }
  let posOne = {},
    posTwo = { A: {}, B: {} },
    nickTwo = { A: "", B: "" };
  function miniCell(k, P, ws) {
    const parts = ws.filter((w) => w.p === k).map((w) => w.part),
      lit = (part) => parts.includes(part) || parts.includes("both"),
      lab = `<div class="lab">${PALACE[k][0]}</div>`;
    if (!P) return `<div class="mini none">${lab}<div class="c">?</div><div class="c">?</div></div>`;
    const st = E.STEMS[P.stem],
      br = E.BRANCHES[P.branch];
    return `<div class="mini${parts.length ? " on" : ""}">${lab}<div class="c e-${EL(st.el)}${lit("stem") ? " lit" : ""}">${st.zh}</div><div class="c e-${EL(br.el)}${lit("branch") ? " lit" : ""}">${br.zh}</div></div>`;
  }
  function whyStrip(why) {
    const used = new Set(why.map((w) => w.p));
    return (
      '<div class="strip">' +
      ["year", "month", "day", "hour"]
        .concat(["luck", "annual", "yrluck", "yr", "monthly"].filter((k) => used.has(k)))
        .map((k) => miniCell(k, posOne[k], why))
        .join("") +
      "</div>"
    );
  }
  function whyStrip2(why) {
    return (
      '<div class="strip2">' +
      ["A", "B"]
        .map((who) => {
          const ws = why.filter((w) => w.who === who),
            order = ["year", "month", "day", "hour"].concat(ws.some((w) => w.p === "luck") ? ["luck"] : []);
          return `<div class="rowlab">${esc(nickTwo[who])}</div><div class="strip">${order.map((k) => miniCell(k, posTwo[who][k], ws)).join("")}</div>`;
        })
        .join("") +
      "</div>"
    );
  }
  function clearLit() {
    document
      .querySelectorAll("#pillars .cell.lit, #cmpCharts .c.lit")
      .forEach((x) => x.classList.remove("lit"));
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("button.why");
    if (!b) return;
    const box = $(b.dataset.why),
      open = b.getAttribute("aria-expanded") === "true";
    if (
      (document.querySelectorAll('button.why[aria-expanded="true"]').forEach((x) => {
        if (x !== b) {
          x.setAttribute("aria-expanded", "false");
          const bx = $(x.dataset.why);
          bx && (bx.hidden = !0);
        }
      }),
      clearLit(),
      open)
    ) {
      b.setAttribute("aria-expanded", "false"), (box.hidden = !0);
      return;
    }
    const { why, mode } = WHY[b.dataset.why];
    (box.innerHTML =
      (mode === "one" ? whyStrip(why) : whyStrip2(why)) +
      '<p class="muted small" style="margin-top:4px">Marked characters are where this line comes from.</p>'),
      (box.hidden = !1),
      b.setAttribute("aria-expanded", "true"),
      why.forEach((w) =>
        ["stem", "branch"].forEach((part) => {
          if (w.part === part || w.part === "both") {
            const c =
              mode === "one"
                ? document.querySelector(`#pillars [data-pos="${w.p}-${part}"]`)
                : document.querySelector(`#cmpCharts [data-pos="${w.who}-${w.p}-${part}"]`);
            c && c.classList.add("lit");
          }
        }),
      );
  });
  function renderProfile() {
    const p = byId(view.id);
    if (!p) return go("list");
    const { chart: c, reading: r } = chartOf(p);
    (posOne = {}),
      c.pillars.forEach((x) => {
        x && (posOne[x.palace] = x);
      }),
      r.current.luck && (posOne.luck = r.current.luck),
      (posOne.annual = r.current.annual),
      resetWhy("one");
    const dm = E.STEMS[c.dayMaster],
      yb = c.pillars[0].branch,
      mb = c.pillars[1].branch;
    $("you").innerHTML =
      `<div class="badge seal e-${EL(dm.el)}"><div><span class="han">${dm.zh}</span><br><small>${yy(dm.yang)} ${EL(dm.el)}</small></div></div>
      <div style="min-width:0"><h2 style="overflow-wrap:anywhere">${esc(p.nick)}</h2><p>${dm.py} · ${yy(dm.yang)} ${EL(dm.el)} <span class="zh">${yyz(dm.yang)}${EL_ZH[dm.el]}</span> · ${r.strength.verdict} <span class="zh">${r.strength.zh}</span></p>
      <p class="muted small">${E.BRANCHES[yb].animal} year (${ANIMAL_ZH[yb]}年), ${E.BRANCHES[mb].animal} month (${E.BRANCHES[mb].zh}月) · born ${p.date}${p.time ? " " + p.time : ""} <span class="zh">(农历 ${E.solarToLunar(p.date).zh})</span>, ${esc(p.place.name)}</p></div>`;
    const s = c.settings,
      basis = p.time
        ? s.solar
          ? `Using true solar time (clock moved ${s.solar.shiftMin >= 0 ? "+" : ""}${s.solar.shiftMin} min).`
          : ""
        : "Birth time unknown, so the hour pillar is left out.",
      cf = r.confidence,
      CF_ZH = { high: "高", medium: "中", low: "低" };
    ($("conf").innerHTML =
      `<summary><span class="cfp cf-${cf.level}">Reading confidence: ${cf.level} <span class="zh">可靠性${CF_ZH[cf.level]}</span></span></summary><p class="small">${cf.text}</p>${cf.reasons.length ? `<ul class="small">${cf.reasons.map((x) => `<li>${x}</li>`).join("")}</ul>` : ""}<p class="muted small">Based on how clear-cut the chart is, not on you. Mark past years in the Year planner, and points in the cards below, to see how well it fits in practice.</p><p class="small" id="fitSum"></p>`),
      renderFitSummary(p);
    const pt = r.pattern;
    ($("sPattern").innerHTML =
      `<b>Chart pattern<span class="zh"> 格局</span>: ${pt.name} <span class="zh">${pt.zh}</span></b> <span class="rate r-${pt.fit === "formed" ? "supportive" : pt.fit === "broken" ? "challenging" : "mixed"}">${{ formed: "well formed", broken: "broken", plain: "plain" }[pt.fit]} <span class="zh">${{ formed: "成格", broken: "破格", plain: "平" }[pt.fit]}</span></span><br>${pt.about} <span class="muted small">Read from your month branch${pt.via === "revealed" ? " and the stem it shows on top" : ""}; the Work style card says what it means for your career.</span>`),
      ($("notes1").innerHTML = [basis, ...c.notes.filter((n) => !/^Birth time unknown/.test(n))]
        .filter(Boolean)
        .map((n) => `<div class="note">${esc(n)}</div>`)
        .join("")),
      ($("pillars").innerHTML = ["year", "month", "day", "hour"]
        .map((pal, i) => {
          const x = c.pillars[i],
            head = `<div class="head"><span class="zh">${PALACE[pal][2]}</span>${PALACE[pal][0]}<span>${PALACE[pal][1]}</span></div>`;
          if (!x)
            return `<div class="p missing">${head}<div class="gap">Unknown<br>time<br>时辰不详</div></div>`;
          const st = E.STEMS[x.stem],
            br = E.BRANCHES[x.branch],
            sg = x.stemGod === "DM" ? "日主" : GOD_ZH[x.stemGod];
          return `<div class="p${pal === "day" ? " dm" : ""}" style="--i:${i}">${head}
        <div class="cell e-${EL(st.el)}" data-pos="${pal}-stem" data-cell="${pal}-stem" role="button" tabindex="0" aria-label="${st.py}, ${PALACE[pal][0]} stem"><small class="zh">${sg}</small><span class="han">${st.zh}</span><span class="py">${st.py}</span><small>${icon(EL_ICON[st.el])} ${yy(st.yang)} ${EL(st.el)}</small></div>
        <div class="cell e-${EL(br.el)}" data-pos="${pal}-branch" data-cell="${pal}-branch" role="button" tabindex="0" aria-label="${br.py} ${br.animal}, ${PALACE[pal][0]} branch"><span class="han">${br.zh}</span><span class="py">${br.py} · ${br.animal}</span><small>${icon(EL_ICON[br.el])} ${EL(br.el)} · ${ANIMAL_ZH[x.branch]}</small></div>
        ${pal === "day" ? '<div class="youtag">You 日主</div>' : ""}</div>`;
        })
        .join("")),
      enter($("pillars")),
      ($("cellInfo").hidden = !0),
      (lastReading = { c, r, p }),
      renderPlan(c, r),
      setTimeout(renderJump, 0);
    const sz = (st) => `<span class="zh">${E.STEMS[st].zh}</span> ${E.STEMS[st].py}`,
      rel = Object.fromEntries(r.branches.map((b) => [b.p, b])),
      ROLE_ZH = { Peer: "比劫", Output: "食伤", Wealth: "财", Officer: "官杀", Resource: "印" };
    $("stages").innerHTML = ["year", "month", "day", "hour"]
      .map((pal, i) => {
        const x = c.pillars[i];
        if (!x)
          return `<div class="stg"><small>${PALACE[pal][0]}</small><span class="zh">?</span><small>unknown</small></div>`;
        const L2 = RL.lifeStage(c.dayMaster, x.branch);
        return `<div class="stg ${L2.strong ? "up" : L2.weak ? "down" : ""}" title="${L2.note}"><small>${PALACE[pal][0]} · ${E.BRANCHES[x.branch].zh}</small><span class="zh">${L2.zh}</span><small>${L2.name}</small></div>`;
      })
      .join("");
    const fo = XT.fetalOrigin(c);
    $("fetal").innerHTML =
      `<b>Fetal origin 胎元:</b> <span class="zh">${fo.zh}</span> ${fo.label} · ${fo.nayin.name} <span class="zh">${fo.nayin.zh}</span>. Worked out from the month pillar; some schools read it as inborn temperament.`;
    const row = (k, v) => `<div class="dr"><span class="dk">${k}</span><span class="dv">${v}</span></div>`;
    {
      const nowY = new Date().getFullYear(),
        nat = r.gods.rank,
        yr = RL.godRank(c, [Object.assign({}, E.annualPillar(nowY), { palace: "annual" })]),
        max = Math.max(...Object.values(yr), 0.1),
        order = RL.topGods(r.gods, 10).concat(Object.keys(nat).filter((k) => !nat[k]));
      ($("gbYear").textContent = `With ${nowY}`),
        ($("godBars").innerHTML = order
          .map(
            (k, i) =>
              `<div class="gb" style="--i:${i}"><span class="gn">${god(k)}</span><span class="gbar"><i style="width:${(nat[k] / max) * 100}%"></i><i class="y" style="width:${(yr[k] / max) * 100}%"></i></span><span class="gv">${nat[k]} · ${yr[k]}</span></div>`,
          )
          .join(""));
    }
    {
      const lp = XT.lifePalace(c),
        sb = TM.starBranches(c),
        k = XT.kua(c),
        brs = (a) =>
          a
            .map(
              (b) =>
                `<span class="zh">${E.BRANCHES[b].zh}</span> ${E.BRANCHES[b].animal}${c.pillars.some((p2) => p2 && p2.branch === b) ? " ★" : ""}`,
            )
            .join(", ");
      $("facts").innerHTML =
        row(
          "Life palace 命宫",
          lp ? `<span class="zh">${lp.zh}</span> ${lp.label}` : "Needs the birth time",
        ) +
        row("Gua 命卦", `${k.kua} · ${k.group} group <span class="zh">${k.groupZh}</span>`) +
        row("Nobleman 天乙", brs(sb.noble)) +
        row("Academic 文昌", brs(sb.academic)) +
        row("Peach Blossom 桃花", brs(sb.peach)) +
        row("Travelling Horse 驿马", brs(sb.horse)) +
        row("Solitary 孤辰", brs(sb.solitary)) +
        row("Void 空亡", brs(sb.void)) +
        row(
          "Good directions",
          k.directions
            .filter((d) => d.good)
            .map((d) => `<span class="zh">${d.zh}</span> ${d.dir}`)
            .join(", "),
        ) +
        '<p class="muted small">★ = this branch is in your chart. Stars use your day stem, and your year and day branches (Settings → School rules). Void counts from the day pillar.</p>';
    }
    $("detail").innerHTML = c.pillars
      .map((x, i) => {
        const pal = ["year", "month", "day", "hour"][i],
          head = `<div class="dh"><b>${PALACE[pal][0]} <span class="zh">${PALACE[pal][2]}</span></b>${x ? `<span class="zh dz">${x.zh}</span>` : ""}</div>`;
        if (!x) return `<div class="dcard">${head}<p class="muted small">Birth time unknown.</p></div>`;
        const n = XT.nayin(x.stem, x.branch),
          rl = rel[x.palace];
        return `<div class="dcard">${head}
        ${row("Stem", `${sz(x.stem)} · ${god(x.stemGod)}`)}
        ${row("Hidden 藏干", x.hidden.map((h) => `<span class="dl">${sz(h.stem)} · ${god(h.god)}</span>`).join(""))}
        ${row("Branch to you", `${rl.role} <span class="zh">${ROLE_ZH[rl.role]}</span>${rl.root ? ` · ${rl.root} <span class="zh">通根</span>` : ""}`)}
        ${row("Nayin 纳音", `<span class="zh">${n.zh}</span> ${n.name}`)}</div>`;
      })
      .join("");
    const S = r.strength,
      dmEl = dm.el,
      mbr = E.BRANCHES[S.season.branch],
      roleWord = {
        Peer: "your own element",
        Resource: "feeds you",
        Output: "you produce it",
        Wealth: "you control it",
        Officer: "controls you",
      };
    $("sHead").innerHTML =
      `<div class="shead"><div class="badge e-${EL(dmEl)}"><div><span class="han">${dm.zh}</span></div></div>
      <div style="min-width:0"><div class="vd">${S.verdict} <span class="zh">${S.zh}</span></div>
      <p class="pic">${yy(dm.yang)} ${EL(dm.el)} born in a ${mbr.animal} month (${mbr.zh}, ${EL(mbr.el)} season) is like <b>${esc(S.picture)}</b>.</p>${S.special ? "" : `<p class="stype"><b>What this means.</b> Strong <span class="zh">身强</span> is a temperament, not a better fate, and weak <span class="zh">身弱</span> is not a weak body. ${S.leanStrong ? "Your side: decisive, hard-wearing and quick to act; watch for digging in and pushing too hard." : "Your side: careful, cooperative and good at finding the right helpers; watch for overthinking and leaning on others too much."}</p>`}</div></div>`;
    const G = S.groups,
      tot = Object.values(G).reduce((a, b) => a + b, 0) || 1,
      roleEl = (rl) => (dmEl + { Peer: 0, Output: 1, Wealth: 2, Officer: 3, Resource: 4 }[rl]) % 5,
      side = (rl) => (rl === "Peer" || rl === "Resource" ? "th" : "td"),
      seg = (rl) =>
        G[rl]
          ? `<i class="${side(rl)}" style="width:${(G[rl] / tot) * 100}%" title="${rl}: ${EL(roleEl(rl))}"></i>`
          : "",
      helpPct = Math.round(((G.Peer + G.Resource) / tot) * 100);
    $("tug").innerHTML =
      `<div class="tugbar" role="img" aria-label="${helpPct} percent of the chart helps you, ${100 - helpPct} percent drains you">${["Peer", "Resource", "Output", "Wealth", "Officer"].map(seg).join("")}<span class="mid"></span></div>
      <div class="tuglab"><span class="h">◀ Helping you ${helpPct}%</span><span class="d">Draining you ${100 - helpPct}% ▶</span></div>
      <div class="tugleg">${["Peer", "Resource", "Output", "Wealth", "Officer"]
        .filter((rl) => G[rl])
        .map(
          (rl) =>
            `<span><i class="${side(rl)}" aria-hidden="true"></i>${EL(roleEl(rl))} ${EL_ZH[roleEl(rl)]}: ${roleWord[rl]}</span>`,
        )
        .join("")}</div>`;
    const FACES = {
      Peer: [
        "Peers",
        "比劫",
        "Friends, siblings and partners who stand with you",
        "Rivals for the same money, credit and attention",
      ],
      Resource: [
        "Resource",
        "印",
        "Backing: mentors, study and a safe base",
        "Too much comfort: waiting to be looked after, slow to move",
      ],
      Output: [
        "Output",
        "食伤",
        "An outlet: your skills, ideas and voice pay off",
        "A drain: effort and talk that tire you more than they return",
      ],
      Wealth: [
        "Wealth",
        "财",
        "The more you take on, the more you keep",
        "Money and chances pass through your hands faster than you can hold them (财多身弱)",
      ],
      Officer: [
        "Officer",
        "官杀",
        "Pressure you can master, turning into rank and respect",
        "Pressure that weighs on you: demanding bosses, rules and stress",
      ],
    };
    $("faces").innerHTML = ["Peer", "Resource", "Output", "Wealth", "Officer"]
      .map((rl) => {
        const el = roleEl(rl),
          g = S.usefulEls.has(el),
          f = FACES[rl];
        return `<li class="${g ? "g" : "b"}"><b>${f[0]} <span class="zh">${f[1]}</span> · ${EL(el)} <span class="zh">${EL_ZH[el]}</span></b><span class="fk">${g ? "Helps you" : "Strains you"}</span><span class="ft">${f[g ? 2 : 3]}</span></li>`;
      })
      .join("");
    const ck = (ok, title, text, why) => {
        const id = "w" + ++counter.one;
        return (
          (WHY[id] = { why, mode: "one" }),
          `<li><span class="ck ${ok ? "y" : "n"}" aria-label="${ok ? "yes" : "no"}">${ok ? "✓" : "✗"}</span><div style="display:grid;gap:4px;min-width:0"><b>${title}</b><span class="small">${text}</span><div class="meta"><button class="why" type="button" data-why="${id}" aria-expanded="false">${icon("eye")}Why</button><span class="basis std">${icon("check")}Classic rule</span></div><div class="whybox" id="${id}" hidden></div></div></li>`
        );
      },
      resEl = (dmEl + 4) % 5,
      rootTxt = S.roots.length
        ? `${EL(dmEl)} is hidden in your ${S.roots.map((x) => `${x.p} branch (${x.level} root)`).join(", ")}. ${S.roots.some((x) => x.level === "main") ? "A main root is a strong anchor." : "Minor roots are small anchors; they help a little."}`
        : `None of your branches holds ${EL(dmEl)}, so your Day Master has nothing to stand on.`,
      helpTxt = S.helperStems.length
        ? `Your ${S.helperStems.join(" and ")} stem${S.helperStems.length > 1 ? "s are" : " is"} ${EL(dmEl)} or ${EL(resEl)} (which feeds ${EL(dmEl)}): ${S.helperStems.length} of ${S.otherStems}.`
        : `None of your other ${S.otherStems} stems is ${EL(dmEl)} or ${EL(resEl)}, so no visible stem stands with you.`;
    ($("checks").innerHTML =
      ck(
        S.deLing,
        `Season 得令: ${S.deLing ? "in season" : "out of season"}`,
        `You were born in a ${EL(mbr.el)} month. For ${EL(dmEl)} that is <b>${S.season.name} ${S.season.zh}</b>. The month counts most, so this check matters most.`,
        S.reasons[0].why,
      ) +
      ck(S.deDi, `Roots 得地: ${S.deDi ? "rooted" : "not rooted enough"}`, rootTxt, S.reasons[1].why) +
      ck(
        S.deShi,
        `Help from stems 得势: ${S.deShi ? "supported" : "little help"}`,
        helpTxt,
        S.reasons[2].why,
      )),
      ($("sMeaning").innerHTML = `<b>What this means for you.</b> ${esc(S.meaning)}`);
    const useCard = (el, why) => {
        const u = RL.USE[el];
        return `<div class="usecard e-${EL(el)}"><div class="uh">${icon(EL_ICON[el])} ${EL(el)} ${EL_ZH[el]} <span class="small" style="font-weight:600;opacity:.85">· ${why}</span></div>
      <div class="ul"><span>Colours</span><span>${u.colours}</span></div><div class="ul"><span>Work</span><span>${u.work}</span></div><div class="ul"><span>Daily life</span><span>${u.life}</span></div><div class="ul"><span>Direction</span><span>${u.dir}</span></div></div>`;
      },
      roleOf = (el) => E.elementRole(dmEl, el);
    $("useTips").innerHTML = [...S.usefulEls]
      .map((el) =>
        useCard(
          el,
          S.medicine && S.medicine.el === el
            ? `cure for too much ${EL(S.medicine.ill)} 药`
            : S.bridge && S.bridge.el === el
              ? "bridge that settles a conflict 通关"
              : S.climate && S.climate.el === el && !S.useful.some((u) => u.el === el)
                ? el === 4
                  ? "cools a hot chart"
                  : "warms a cold chart"
                : roleWord[roleOf(el)],
        ),
      )
      .join("");
    const chip = (el) => `<span class="chip e-${EL(el)}">${icon(EL_ICON[el])} ${EL(el)} ${EL_ZH[el]}</span>`;
    ($("unfav").innerHTML =
      '<span class="lbl">Go easy on <span class="zh">忌</span></span>' +
      [...S.unfavEls].map(chip).join("") +
      '<span class="muted small">These add to what is already too much, or drain what is already too little.</span>'),
      ($("usefulReasons").innerHTML = S.usefulReasons.map((x) => reasonLi(x)).join("")),
      ($("strReasons").innerHTML = S.reasons.map((x) => reasonLi(x)).join("")),
      ($("sMethod").textContent =
        `Strong needs most of the three checks, led by the season. Close cases are settled by the weighted share of the chart that helps you (shown in the bar above; balanced charts tip to strong at ${Math.round(db.settings.balance * 100)}%). Very weak or very strong charts are checked for the follow 从格 and dominant 专旺格 patterns. The checks are standard; the cut-offs are my weighting.`);
    const RS = ruleStats(),
      lowFit = (x) => (x.fitStat && x.fitStat.y / x.fitStat.n < 0.4 ? 1 : 0);
    ($("cards").innerHTML = r.cards
      .map((card) => {
        let extra = "";
        if (card.id === "health") {
          const SHORT = [
            "Liver, eyes, nerves",
            "Heart, circulation, sleep",
            "Stomach, digestion",
            "Lungs, skin, breathing",
            "Kidneys, bones, hormones",
          ];
          extra = `<p class="muted small">Each element links to body systems and moods in classical reading. The dashed zone is the balanced range; outside it, that area needs more care.</p>
          <div class="body">${card.systems
            .map(
              (
                x,
                i,
              ) => `<div class="brow" style="--i:${i}"><span class="bi e-${EL(x.el)}">${icon(EL_ICON[x.el])}</span>
            <span class="bt"><b>${EL(x.el)} ${EL_ZH[x.el]} · ${Math.round(x.share * 100)}%</b><span>${SHORT[x.el]}</span>
            <span class="btrack" role="img" aria-label="${EL(x.el)} ${Math.round(x.share * 100)} percent, ${x.status}"><i class="f-${EL(x.el)}" style="width:${Math.min(100, (x.share / 0.5) * 100)}%"></i><span class="zone" style="left:${(0.07 / 0.5) * 100}%;width:${((0.3 - 0.07) / 0.5) * 100}%"></span></span></span>
            <span class="bst ${x.status}">${{ strong: "Excess", low: "Low", balanced: "Balanced" }[x.status]}</span></div>`,
            )
            .join("")}</div>`;
        }
        if (card.id === "now") {
          const cl = r.current;
          extra = `<div class="chips">${cl.luck ? `<span class="rate r-${cl.luckRating}">10-year luck: ${cl.luckRating}</span>` : ""}<span class="rate r-${cl.annualRating}">${new Date().getFullYear()}: ${cl.annualRating}</span></div>`;
        }
        const ci = {
          personality: "user",
          work: "briefcase",
          money: "coins",
          love: "heart",
          health: "pulse",
          now: "hourglass",
        }[card.id];
        return `<section class="card" aria-labelledby="c-${card.id}"><header><h2 id="c-${card.id}">${icon(ci)}${card.title} <span class="zh">${card.zh}</span></h2></header>${extra}<ul class="reasons">${(card.id ===
        "now"
          ? card.reasons
          : ((ks) =>
              card.reasons
                .map((x, i) => {
                  const k = ks[i];
                  if (!k || x.caveat) return x;
                  const st = RS[k.replace(/-\d+$/, "")];
                  return Object.assign({}, x, {
                    fitKey: k,
                    fitVal: (p.readFit || {})[k],
                    fitStat: st && st.n >= RULE_MIN ? st : null,
                  });
                })
                .map((x, i) => [x, i])
                .sort((a, b) => lowFit(a[0]) - lowFit(b[0]) || a[1] - b[1])
                .map((z) => z[0]))(fitKeys(card))
        )
          .map((x) => reasonLi(x))
          .join("")}</ul></section>`;
      })
      .join("")),
      ($("inter").innerHTML = r.interactions.length
        ? r.interactions.map((x) => reasonLi(x)).join("")
        : "<li>No combinations, clashes, harms or punishments between these pillars.</li>");
    const cnt = [0, 0, 0, 0, 0];
    c.pillars.forEach((x) => {
      x && (cnt[E.STEMS[x.stem].el]++, cnt[E.BRANCHES[x.branch].el]++);
    });
    const shares = RL.elementShares(c),
      dmEl0 = E.STEMS[c.dayMaster].el,
      maxS = Math.max(...shares, 0.01);
    if (
      (($("bars").innerHTML =
        E.ELEMENTS.map((n, i) => {
          const role = E.elementRole(dmEl0, i),
            tag = r.strength.usefulEls.has(i)
              ? '<span class="eltag g">✓ Helpful 喜</span>'
              : r.strength.unfavEls.has(i)
                ? '<span class="eltag b">! Go easy 忌</span>'
                : "";
          return `<div class="bar" style="--i:${i}"><span>${icon(EL_ICON[i])} ${n} <span class="zh">${EL_ZH[i]}</span> <small class="muted">${ROLE_TXT[role][1].toLowerCase()}</small> ${tag}</span><div class="track"><div class="fill f-${n}" style="width:${(shares[i] / maxS) * 100}%"></div></div><b>${Math.round(shares[i] * 100)}%</b></div>`;
        }).join("") +
        `<p class="muted small">% = share of the whole chart, counting the hidden stems inside each branch. This is the figure the readings use. Visible characters: ${E.ELEMENTS.map((n, i) => `${n} ${cnt[i]}`).join(", ")}.${cnt.includes(0) ? ` ${E.ELEMENTS.filter((n, i) => !cnt[i]).join(" and ")} ${cnt.filter((x) => !x).length > 1 ? "do" : "does"} not show on the surface${E.ELEMENTS.some((n, i) => !cnt[i] && shares[i] > 0) ? ", but can still be present inside the branches" : ""}.` : ""}</p>`),
      enter($("bars")),
      document.querySelectorAll("#cards .body").forEach(enter),
      drawWheel(c, r, cnt, null),
      drawTimeline(c, r),
      ($("stars").innerHTML = (() => {
        const st = TM.natalStars(c);
        return st.length
          ? st.map((x) => reasonLi(x)).join("")
          : "<li>None of the main special stars sit in this chart. That is common and not a bad sign.</li>";
      })()),
      view.yearFor !== p.id)
    ) {
      const y = new Date().getFullYear();
      (view.year = y), (view.yearFrom = y - 2), (view.yearFor = p.id), (view.month = null);
    }
    if (
      (renderYears(p, c, r),
      renderFamily(c, r),
      renderHours(p),
      renderAccuracy(p, c, r),
      view.calFor !== p.id)
    ) {
      const d = new Date();
      (view.calY = d.getFullYear()),
        (view.calM = d.getMonth() + 1),
        (view.calFor = p.id),
        (view.calSel = null);
    }
    renderCalendar(c, r), renderDirections(c);
    const L = c.luck,
      cur = r.current.luck;
    ($("luckInfo").textContent =
      `Runs ${L.forward ? "forward" : "backward"}. First period starts ${L.startYears} years ${L.startMonths} months after birth${L.approx ? " (approximate, birth time unknown)" : ""}.`),
      ($("luck").innerHTML =
        "<thead><tr><th>Age</th><th>From</th><th>Pillar</th><th>Ten gods</th></tr></thead><tbody>" +
        L.pillars
          .map(
            (x) =>
              `<tr${x === cur ? ' class="cur"' : ""}><td>${Math.floor(x.ageFrom)}</td><td>${x.from.slice(0, 4)}</td><td>${pz(x)}${x === cur ? " · now" : ""}</td><td>${god(E.tenGod(c.dayMaster, x.stem))} / ${god(E.tenGod(c.dayMaster, E.BRANCHES[x.branch].hidden[0]))}</td></tr>`,
          )
          .join("") +
        "</tbody>"),
      ($("notesCard").hidden = !p.notes),
      ($("notesText").textContent = p.notes);
  }
  let lastReading = null;
  const FOLD_DEFAULT = ["iH", "eH", "famH", "accH", "dirH", "stH"];
  let foldPref = {};
  try {
    foldPref = JSON.parse(localStorage.getItem("bazi.fold.v1") || "{}") || {};
  } catch {}
  function applyFolds() {
    FOLD_DEFAULT.forEach((h) => {
      const sec = $(h) && $(h).closest("section");
      if (!sec) return;
      sec.classList.add("fold");
      const open = foldPref[h] === void 0 ? !1 : foldPref[h];
      sec.classList.toggle("closed", !open);
      let b = sec.querySelector(":scope > .foldbtn");
      b ||
        ((b = document.createElement("button")),
        (b.type = "button"),
        (b.className = "foldbtn"),
        (b.dataset.fold = h),
        (b.innerHTML = '<span class="chev" aria-hidden="true">›</span>'),
        sec.prepend(b)),
        b.setAttribute("aria-expanded", open),
        b.setAttribute("aria-label", (open ? "Hide " : "Show ") + $(h).textContent.trim());
    });
  }
  function setFold(h, open) {
    const sec = $(h) && $(h).closest("section");
    if (!sec || !sec.classList.contains("fold")) return;
    foldPref[h] = open;
    try {
      localStorage.setItem("bazi.fold.v1", JSON.stringify(foldPref));
    } catch {}
    sec.classList.toggle("closed", !open);
    const b = sec.querySelector(":scope > .foldbtn");
    b &&
      (b.setAttribute("aria-expanded", open),
      b.setAttribute("aria-label", (open ? "Hide " : "Show ") + $(h).textContent.trim())),
      open && enter(sec);
  }
  document.addEventListener("click", (e) => {
    const f = e.target.closest && e.target.closest("[data-fold]");
    if ((f && tick(), f)) return setFold(f.dataset.fold, f.getAttribute("aria-expanded") !== "true");
    const h = e.target.closest && e.target.closest("section.fold.closed h2");
    if (h) return setFold(h.id, !0);
  });
  function closeSheets() {
    $("jump").classList.remove("open"),
      $("askBar") && ($("askBar").hidden = !0),
      document.querySelectorAll(".info:not([hidden])").forEach((b) => {
        const x = b.querySelector(".x");
        x ? x.click() : (b.hidden = !0);
      });
  }
  $("sheetbg").addEventListener("click", closeSheets),
    document.addEventListener("keydown", (e) => {
      e.key === "Escape" && closeSheets();
    }),
    (() => {
      let y0 = null,
        el = null;
      document.addEventListener(
        "touchstart",
        (e) => {
          (el = e.target.closest && e.target.closest(".info:not([hidden]), .asksheet:not([hidden])")),
            (y0 = el && el.scrollTop <= 0 && innerWidth <= 700 ? e.touches[0].clientY : null);
        },
        { passive: !0 },
      ),
        document.addEventListener(
          "touchmove",
          (e) => {
            if (y0 === null || !el) return;
            const dy = e.touches[0].clientY - y0;
            dy > 0 && ((el.style.transform = `translateY(${dy}px)`), (el.style.transition = "none"));
          },
          { passive: !0 },
        ),
        document.addEventListener("touchend", (e) => {
          if (y0 === null || !el) return;
          const dy = (e.changedTouches[0] || {}).clientY - y0;
          if (((el.style.transition = "transform .2s"), (el.style.transform = ""), dy > 90)) {
            tick();
            const x = el.querySelector(".x");
            x ? x.click() : (el.hidden = !0);
          }
          (y0 = null), (el = null);
        });
    })();
  function renderJump() {
    applyFolds();
    const secs = [...document.querySelectorAll("#vProfile section.card")].filter(
      (x) => !x.hidden && x.querySelector("h2"),
    );
    ($("jump").innerHTML = secs
      .map((x, k) => {
        x.id || (x.id = "sec-" + k);
        const h = x.querySelector("h2").cloneNode(!0);
        h.querySelectorAll(".zh").forEach((z) => z.remove());
        const ic = h.querySelector("svg"),
          label = h.textContent.trim();
        return `<button type="button" class="jchip" data-jump="${x.id}">${ic ? ic.outerHTML : ""}<span>${esc(label)}</span></button>`;
      })
      .join("")),
      $("jump").insertAdjacentHTML(
        "afterbegin",
        '<button type="button" class="jchip jall" data-jumpall aria-expanded="false">☰ <span>All sections</span></button>',
      ),
      $("jump").classList.remove("open");
    const tb = document.querySelector(".topbar");
    tb && document.documentElement.style.setProperty("--tbh", tb.offsetHeight + "px");
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("[data-jumpall]");
    if (a) {
      const open = $("jump").classList.toggle("open");
      a.setAttribute("aria-expanded", open);
      return;
    }
  }),
    document.addEventListener("click", (e) => {
      const b = e.target.closest && e.target.closest("[data-jump]");
      if (!b) return;
      $("jump").classList.remove("open");
      const t = document.getElementById(b.dataset.jump),
        h2 = t && t.querySelector("h2");
      h2 && t.classList.contains("closed") && setFold(h2.id, !0),
        t && t.scrollIntoView && t.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    });
  function renderPlan(c, r) {
    const S = r.strength,
      dmEl = E.STEMS[c.dayMaster].el,
      shares = RL.elementShares(c),
      today = new Date().toISOString().slice(0, 10),
      nowY = +today.slice(0, 4),
      helpful = [...S.usefulEls],
      avoid = [...S.unfavEls].sort((a, b) => shares[b] - shares[a]),
      why =
        S.special === "follow"
          ? "Your chart is a follow pattern 从格: go with its strongest forces."
          : S.special === "dominant"
            ? "Your chart is a dominant pattern 专旺格: go with its own strength."
            : S.leanStrong
              ? `Your Day Master is strong (${S.zh}): it needs outlets, so focus on these.`
              : `Your Day Master is weak (${S.zh}): it needs support, so focus on these.`,
      chip = (el) =>
        `<span class="chip e-${EL(el)}">${icon(EL_ICON[el])} ${EL(el)} ${EL_ZH[el]} <small>· ${ROLE_TXT[E.elementRole(dmEl, el)][1].toLowerCase()}</small></span>`,
      dos = helpful
        .map((el) => EL_DO[el])
        .concat(helpful.map((el) => ROLE_DO[E.elementRole(dmEl, el)]))
        .slice(0, 3),
      donts = avoid
        .filter((el) => shares[el] >= 0.15)
        .map((el) => EL_DONT[el])
        .concat(avoid.length ? [`Don't start big risks in years heavy in ${EL(avoid[0])}`] : [])
        .slice(0, 3),
      goodM = [nowY - 1, nowY, nowY + 1]
        .flatMap((Y) => TM.monthExpectations(c, r, Y))
        .filter((m) => m.end > today)
        .find(
          (m) =>
            m.start > today &&
            m.rating === "supportive" &&
            !m.signals.some((x) => x.tone === "bad" && x.tier === "strong"),
        ),
      goodY = Array.from({ length: 12 }, (_, k) => nowY + 1 + k).find(
        (Y) => TM.yearView(c, r, Y).rating === "supportive",
      ),
      thisY = TM.yearView(c, r, nowY).rating,
      fm = (d) =>
        new Date(d + "T00:00:00").toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });
    $("plan").innerHTML =
      `<p class="small" style="margin:0 0 6px"><b>Focus on</b> · ${why}</p><div class="chips">${helpful.map(chip).join("")}</div>
      ${avoid.length ? `<p class="small muted" style="margin:8px 0 0">Go easy on ${avoid.map((el) => `${EL(el)} ${EL_ZH[el]}`).join(", ")}: don't fight them, just don't add more.</p>` : ""}
      <div class="mlists" style="margin-top:10px"><div class="g"><b>✓ Do</b><ul>${dos.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div><div class="w"><b>✗ Don't</b><ul>${donts.map((x) => `<li>${esc(x)}</li>`).join("") || "<li>Nothing stands out.</li>"}</ul></div></div>
      <p class="small" style="margin:10px 0 0"><b>When to act.</b> This year is <b>${thisY}</b> for you. ${goodM ? `Next good month to act: <b>${fm(goodM.start)} to ${fm(goodM.end)}</b> (${goodM.pillar.zh}).` : "No clearly good month in the next 12."} ${goodY ? `Next good year: <b>${goodY}</b>.` : ""}</p>
      <p class="muted small" style="margin:6px 0 0">Tap any element in Five elements above for the full picture.</p>`;
  }
  const EL_DO = [
      "Start something new, plan ahead and keep growing a skill",
      "Get in front of people: present, network and share your work",
      "Build steady routines, save regularly and keep your commitments",
      "Set clear rules, finish what you start and make decisions cleanly",
      "Read widely, stay flexible and talk things through before deciding",
    ],
    EL_DONT = [
      "Don't start too many new things at once",
      "Don't rush, overreact or burn the candle at both ends",
      "Don't get stuck in routine, hoard or over-worry",
      "Don't be rigid or too hard on yourself and others",
      "Don't drift, overthink or keep changing direction",
    ],
    ROLE_DO = {
      Peer: "Team up with friends and peers you trust",
      Resource: "Keep learning, rest well and ask mentors for help",
      Output: "Create, teach, speak up and share your ideas",
      Wealth: "Set money goals and take charge of practical matters",
      Officer: "Take on responsibility and a clear structure",
    },
    ROLE_DONT = {
      Peer: "Don't let friends, rivals or shared money pull you around",
      Resource: "Don't over-rely on others or wait to be rescued",
      Output: "Don't overcommit, over-talk or burn out giving",
      Wealth: "Don't chase money or take on too many obligations",
      Officer: "Don't take on extra pressure, debt or a draining boss",
    },
    ROLE_DONT_H = {
      Peer: "Don't try to do everything alone",
      Resource: "Don't skip rest or stop learning",
      Output: "Don't bottle up your ideas",
      Wealth: "Don't avoid money matters",
      Officer: "Don't run from responsibility",
    },
    ROLE_TXT = {
      Peer: [
        "比劫",
        "Your own element",
        "Friends, siblings and peers; your confidence, independence and competition.",
      ],
      Output: [
        "食伤",
        "What you produce",
        "Ideas, skills, talent and self-expression; for a woman, also children.",
      ],
      Wealth: ["财", "What you control", "Money, results and possessions; for a man, also a partner."],
      Officer: [
        "官杀",
        "What controls you",
        "Rules, bosses, status and pressure; for a woman, also a partner.",
      ],
      Resource: ["印", "What feeds you", "Learning, support, mentors, home and rest."],
    },
    GROUP_LINE = {
      Peer: ROLE_TXT.Peer[2],
      Output: ROLE_TXT.Output[2],
      Wealth: ROLE_TXT.Wealth[2],
      Officer: ROLE_TXT.Officer[2],
      Resource: ROLE_TXT.Resource[2],
    },
    closeBtn =
      '<button class="x" type="button" data-act="closeInfo" aria-label="Close"><svg class="ic" aria-hidden="true"><use href="#i-x"></use></svg></button>';
  function showCell(pal, part) {
    if (!lastReading) return;
    const { c, r } = lastReading,
      x = c.pillars.find((q) => q && q.palace === pal);
    if (!x) return;
    clearLit();
    let html;
    if (part === "stem") {
      const st = E.STEMS[x.stem],
        g = x.stemGod;
      html = `<h3><span class="glyph e-${EL(st.el)}">${st.zh}</span>${st.py} · ${yy(st.yang)} ${EL(st.el)} ${yyz(st.yang)}${EL_ZH[st.el]}</h3>
        <p>${g === "DM" ? "<b>This is you, the Day Master 日主.</b> Everything else in the chart is read against this character." : `To you it is <b>${E.TEN_GODS[g].name} ${GOD_ZH[g]}</b> (${RL.GROUP_OF[g]} ${RL.GROUP_ZH[RL.GROUP_OF[g]]}): ${GROUP_LINE[RL.GROUP_OF[g]].toLowerCase()}`}</p>
        <p class="muted small">${PALACE[pal][0]} pillar stem: the visible side of ${RL.PAL[pal].life}.</p>`;
    } else {
      const br = E.BRANCHES[x.branch];
      html = `<h3><span class="glyph e-${EL(br.el)}">${br.zh}</span>${br.py} · ${br.animal} ${ANIMAL_ZH[x.branch]} · ${EL(br.el)} ${EL_ZH[br.el]}</h3>
        <p>Hidden stems 藏干:</p><ul>${x.hidden.map((h) => `<li><b class="zh">${E.STEMS[h.stem].zh}</b> ${E.STEMS[h.stem].py} (${h.role}) · ${E.TEN_GODS[h.god].name} ${GOD_ZH[h.god]}</li>`).join("")}</ul>
        <p class="muted small">${PALACE[pal][0]} pillar branch: the deeper side of ${RL.PAL[pal].life}${pal === "day" ? ". This is your spouse palace 夫妻宫." : "."}</p>`;
    }
    const xs = r.interactions.filter((i) => i.why.some((w) => w.p === pal && w.part === part));
    xs.length &&
      (html += `<p><b>Interacts with:</b></p><ul>${xs.map((i) => `<li>${esc(i.title)}</li>`).join("")}</ul>`);
    const box = $("cellInfo");
    (box.innerHTML = closeBtn + html),
      (box.hidden = !1),
      enter(box),
      [[pal, part]].concat(xs.flatMap((i) => i.why.map((w) => [w.p, w.part]))).forEach(([pp, pt]) => {
        const el = document.querySelector(`#pillars [data-pos="${pp}-${pt}"]`);
        el && el.classList.add("lit");
      });
  }
  document.addEventListener("keydown", (e) => {
    const c =
      e.target.closest && e.target.closest("[data-cell], .wheel .node, #cmpLines g.lab, tr[data-pair]");
    c &&
      (e.key === "Enter" || e.key === " ") &&
      (e.preventDefault(), c.dispatchEvent(new MouseEvent("click", { bubbles: !0 })));
  });
  function drawWheel(c, r, cnt, sel) {
    const dmEl = E.STEMS[c.dayMaster].el,
      R = 100,
      cx = 160,
      cy = 142,
      NR = 27,
      pt = (i) => {
        const a = ((-90 + i * 72) * Math.PI) / 180;
        return [cx + R * Math.cos(a), cy + R * Math.sin(a)];
      },
      roleOf = (i) => E.elementRole(dmEl, i),
      onGen = (a, b) =>
        sel !== null &&
        sel !== dmEl &&
        ((a === dmEl && b === sel && roleOf(sel) === "Output") ||
          (a === sel && b === dmEl && roleOf(sel) === "Resource")),
      onCtl = (a, b) =>
        sel !== null &&
        sel !== dmEl &&
        ((a === dmEl && b === sel && roleOf(sel) === "Wealth") ||
          (a === sel && b === dmEl && roleOf(sel) === "Officer"));
    let out = `<svg viewBox="0 0 320 290" role="img" aria-label="Five element cycle with ${EL(dmEl)} as your element">
      <defs><marker id="arr" class="mk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z"/></marker>
      <marker id="arrL" class="mkl" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z"/></marker></defs>`;
    const da = Math.asin((NR + 6) / (2 * R)) * 2;
    for (let i = 0; i < 5; i++) {
      const j = (i + 1) % 5,
        a1 = ((-90 + i * 72) * Math.PI) / 180 + da,
        a2 = ((-90 + j * 72) * Math.PI) / 180 - da,
        on = onGen(i, j);
      out += `<path class="gen${on ? " on" : ""}" style="--i:${i}" pathLength="1" d="M${cx + R * Math.cos(a1)} ${cy + R * Math.sin(a1)} A${R} ${R} 0 0 1 ${cx + R * Math.cos(a2)} ${cy + R * Math.sin(a2)}" marker-end="url(#${on ? "arrL" : "arr"})"/>`;
    }
    for (let i = 0; i < 5; i++) {
      const j = (i + 2) % 5,
        [x1, y1] = pt(i),
        [x2, y2] = pt(j),
        d = Math.hypot(x2 - x1, y2 - y1),
        ux = (x2 - x1) / d,
        uy = (y2 - y1) / d,
        on = onCtl(i, j);
      out += `<line class="ctl${on ? " on" : ""}" x1="${x1 + ux * (NR + 4)}" y1="${y1 + uy * (NR + 4)}" x2="${x2 - ux * (NR + 6)}" y2="${y2 - uy * (NR + 6)}" marker-end="url(#${on ? "arrL" : "arr"})"/>`;
    }
    for (let i = 0; i < 5; i++) {
      const [x, y] = pt(i),
        n = EL(i),
        help = r.strength.usefulEls.has(i),
        avoid = r.strength.unfavEls.has(i);
      out += `<g class="node${sel === i ? " sel" : ""}" style="--i:${i}" data-el="${i}" tabindex="0" role="button" aria-label="${n}, ${cnt[i]} in chart${help ? ", helpful" : avoid ? ", go easy" : ""}">
        ${i === dmEl ? `<circle class="ring" cx="${x}" cy="${y}" r="${NR + 6}"/>` : ""}
        <circle class="bgc" cx="${x}" cy="${y}" r="${NR}" style="fill:var(--${n.toLowerCase()}-bg);stroke:var(--${n.toLowerCase()})"/>
        <svg x="${x - 9}" y="${y - 17}" width="18" height="18" viewBox="0 0 24 24" style="color:var(--${n.toLowerCase()})" class="wic"><use href="#i-${EL_ICON[i]}"/></svg>
        <text class="n" x="${x}" y="${y + 13}" style="fill:var(--${n.toLowerCase()})">${EL_ZH[i]} ${cnt[i]}</text>
        <text x="${x}" y="${y + NR + 15}">${n}${help ? " ✓" : avoid ? " !" : ""}</text>
        ${i === dmEl ? `<text class="you" x="${x}" y="${y - NR - 10}">YOU</text>` : ""}</g>`;
    }
    (out += "</svg>"),
      ($("wheel").innerHTML =
        out +
        '<div class="legend2"><span>✓ Helpful 喜</span><span>! Go easy 忌</span><span>Number = count in chart</span></div>'),
      sel === null && enter($("wheel"));
  }
  function showElement(i) {
    if (!lastReading) return;
    const { c, r } = lastReading,
      S = r.strength,
      dmEl = E.STEMS[c.dayMaster].el,
      role = E.elementRole(dmEl, i),
      t = ROLE_TXT[role],
      cnt = [0, 0, 0, 0, 0];
    c.pillars.forEach((x) => {
      x && (cnt[E.STEMS[x.stem].el]++, cnt[E.BRANCHES[x.branch].el]++);
    }),
      drawWheel(c, r, cnt, i);
    const share = RL.elementShares(c)[i],
      pct = Math.round(share * 100),
      seen = c.pillars.filter(Boolean).length * 2,
      help = S.usefulEls.has(i),
      avoid = S.unfavEls.has(i),
      n = EL(i),
      how =
        i === dmEl
          ? `${n} is your own element: the same element as your Day Master.`
          : {
              Output: `Your ${EL(dmEl)} feeds ${n}, so ${n} is what you produce.`,
              Resource: `${n} feeds your ${EL(dmEl)}, so ${n} is what supports you.`,
              Wealth: `Your ${EL(dmEl)} controls ${n}, so ${n} is what you manage and earn.`,
              Officer: `${n} controls your ${EL(dmEl)}, so ${n} is what puts you under pressure and keeps you in line.`,
            }[role],
      amount =
        share === 0
          ? "none at all"
          : share < 0.07
            ? "very little"
            : share < 0.15
              ? "a little"
              : share <= 0.3
                ? "a normal amount"
                : "a lot",
      expected =
        S.special === "follow" || S.leanStrong ? ["Output", "Wealth", "Officer"] : ["Peer", "Resource"],
      WHY_EL = {
        add: {
          Peer: "it is your own element, so it stands with you like a friend",
          Resource: "it feeds you, like a parent or mentor topping you up",
        },
        use: {
          Output: "it is what you pour your energy into, so the extra energy has a useful outlet",
          Wealth: "it is what you work to manage and earn, which keeps your energy busy and productive",
          Officer: "it puts you under pressure, and that discipline keeps a strong Day Master on track",
        },
        drain: {
          Output: "it takes energy from you every time you create, speak or give",
          Wealth: "it makes you spend energy managing it, like chasing money or duties",
          Officer: "it presses on you directly, like a demanding boss",
        },
        pile: {
          Peer: "it is more of the same, which makes a strong Day Master even more stubborn",
          Resource: "it keeps feeding a Day Master that is already full",
        },
      },
      climate = S.climate && S.climate.el === i && !expected.includes(role),
      dmState =
        S.special === "follow"
          ? "Your chart is a follow pattern 从格, so it does best going with its strongest forces."
          : S.special === "dominant"
            ? "Your chart is a dominant pattern 专旺格, so it does best going with its own strength."
            : S.leanStrong
              ? `Your Day Master is strong (${S.zh}), so it needs outlets, not more support.`
              : `Your Day Master is weak (${S.zh}), so it needs support, not more drain.`,
      reason = climate
        ? `it balances the season: ${S.climate.el === 4 ? "you were born in a hot month and it cools the chart" : "you were born in a cold month and it warms the chart"} (调候)`
        : help
          ? WHY_EL[S.leanStrong || S.special === "follow" ? "use" : "add"][role] ||
            "it fits what your chart needs"
          : avoid
            ? WHY_EL[S.leanStrong || S.special === "follow" ? "pile" : "drain"][role] ||
              "it works against what your chart needs"
            : "",
      verdict = help
        ? `<b style="color:var(--good)">✓ Helpful 喜用.</b> ${dmState} ${n} helps because ${reason}.`
        : avoid
          ? `<b style="color:var(--bad)">! Go easy 忌.</b> ${dmState} ${n} works against you because ${reason}.`
          : `<b>Neutral.</b> ${dmState} ${n} neither adds to nor takes from what you need.`,
      U = RL.USE[i],
      others = [...S.usefulEls].map(EL).join(" and "),
      amountLine =
        help && share < 0.07
          ? "You are short of it, so it is worth bringing in from outside."
          : help && share > 0.3
            ? "You already have plenty, and that suits you: it is one of your anchors."
            : help
              ? "You have some; a little more would help."
              : avoid && share > 0.3
                ? "There is already too much of it, and this is where much of the strain in your chart comes from."
                : avoid && share < 0.07
                  ? "You have very little, which is fine for you: no need to add it."
                  : avoid
                    ? "It is present in moderation; just avoid adding much more."
                    : "It neither needs adding nor avoiding.",
      dos = help
        ? [
            EL_DO[i],
            `Make time for ${U.life}`,
            ROLE_DO[role],
            `Make big moves in years and luck pillars that bring ${n}`,
          ].concat(share < 0.15 ? [`Consider work in ${U.work}`] : [])
        : avoid
          ? [
              `Lean on your helpful elements instead (${others})`,
              `Use years heavy in ${n} for steady work, not big risks`,
            ]
          : ["Take it as it comes"],
      donts = help
        ? [ROLE_DONT_H[role]]
        : avoid
          ? (share >= 0.07 ? [EL_DONT[i]] : []).concat([
              ROLE_DONT[role],
              `Don't start big risks in years heavy in ${n}`,
            ])
          : ["Don't chase it or avoid it"],
      practice = `${amountLine}</p><div class="mlists"><div class="g"><b>✓ Do</b><ul>${dos.map((x) => `<li>${x}</li>`).join("")}</ul></div><div class="w"><b>✗ Don't</b><ul>${donts.map((x) => `<li>${x}</li>`).join("")}</ul></div></div><p style="display:none">`,
      where = [];
    c.pillars.forEach((x) => {
      if (!x) return;
      E.STEMS[x.stem].el === i &&
        where.push(`${PALACE[x.palace][0]} stem${x.palace === "day" ? " (you)" : ""}`);
      const h = E.BRANCHES[x.branch].hidden.findIndex((s) => E.STEMS[s].el === i);
      h >= 0 && where.push(`${PALACE[x.palace][0]} branch${h === 0 ? "" : " (hidden)"}`);
    });
    const box = $("wheelInfo");
    (box.innerHTML =
      closeBtn +
      `<h3><span class="glyph e-${EL(i)}">${EL_ZH[i]}</span>${n} · ${t[1]} <span class="zh">${t[0]}</span></h3>
      <p><b>What it is for you.</b> ${how} In life it stands for ${((t2) => t2.charAt(0).toLowerCase() + t2.slice(1))(t[2].replace(c.input.gender === "M" ? /(; for a woman|；对女命来说)[^.。]*/ : /(; for a man|；对男命来说)[^.。]*/, ""))}</p>
      <p><b>How much you have.</b> ${cnt[i]} of your ${seen} visible characters, and about ${pct}% of the chart once hidden stems are counted: ${amount}.</p>
      <p><b>Good or bad for you?</b><br>${verdict}</p>
      <p><b>In practice.</b> ${practice}</p>
      <p class="muted small">${where.length ? `Where it sits: ${where.join(", ")}. The marked characters in the chart above show it.` : "It does not appear anywhere in your four pillars, even inside the branches."}</p>`),
      (box.hidden = !1),
      enter(box),
      clearLit(),
      c.pillars.forEach((x) => {
        x &&
          (E.STEMS[x.stem].el === i &&
            document.querySelector(`#pillars [data-pos="${x.palace}-stem"]`)?.classList.add("lit"),
          E.BRANCHES[x.branch].hidden.some((s) => E.STEMS[s].el === i) &&
            document.querySelector(`#pillars [data-pos="${x.palace}-branch"]`)?.classList.add("lit"));
      });
  }
  function rateOf(p, r) {
    const els = [E.STEMS[p.stem].el, E.BRANCHES[p.branch].el],
      u = els.filter((e) => r.strength.usefulEls.has(e)).length,
      b = els.filter((e) => r.strength.unfavEls.has(e)).length;
    return u > b ? "supportive" : b > u ? "challenging" : "mixed";
  }
  function drawTimeline(c, r) {
    const cur = r.current.luck;
    ($("tline").innerHTML = c.luck.pillars
      .map((p, i) => {
        const rt = rateOf(p, r);
        return `<button type="button" class="tchip${p === cur ? " cur" : ""}" data-luck="${i}" aria-label="Age ${Math.floor(p.ageFrom)}, ${p.label}, ${rt}"><small>Age ${Math.floor(p.ageFrom)}</small><span class="zh">${p.zh}</span><small>${p.from.slice(0, 4)}</small><span class="rd ${rt}"></span></button>`;
      })
      .join("")),
      ($("tlInfo").hidden = !0);
    const tl = $("tline"),
      curBtn = tl.querySelector(".cur");
    curBtn &&
      setTimeout(() => {
        tl.scrollLeft = Math.max(
          0,
          curBtn.offsetLeft - tl.offsetLeft - (tl.clientWidth - curBtn.offsetWidth) / 2,
        );
      }, 50);
  }
  function showLuck(i) {
    if (!lastReading) return;
    const { c, r } = lastReading,
      p = c.luck.pillars[i],
      rt = rateOf(p, r);
    document.querySelectorAll("#tline .tchip").forEach((b, k) => b.classList.toggle("sel", k === i));
    const L = RL.luckStory(c, r.strength, i),
      xs = L.links,
      end = String(L.y0 + 10),
      tagTxt = {
        welcome: ' <span class="rate r-supportive">welcome change</span>',
        costly: ' <span class="rate r-challenging">costly change</span>',
      },
      box = $("tlInfo");
    (box.innerHTML =
      closeBtn +
      `<h3><span class="glyph e-${EL(E.STEMS[p.stem].el)}">${p.zh}</span>${p.label} · age ${L.a0}–${L.a0 + 10} (${L.y0}–${end})</h3>
      <p><span class="rate r-${rt}">${rt} ${RATE_ZH[rt]}</span> ${RL.RATING_TXT[rt].replace(/^[^:：]*[:：]\s*/, "").replace(/^./, (m) => m.toUpperCase())}</p>
      ${L.halves.map((h, k) => `<p><b>${k ? "Second half" : "First half"}, ${h.years} (age ${h.ages}): ${h.god}</b><br>${h.text}<br><span class="small" style="color:var(--${h.tone || "muted"})">${h.fit}</span></p>`).join("")}
      <p class="muted small">The first five years follow the top character, the last five the branch below. Most schools give the branch more weight, so the second half usually feels stronger.</p>
      <p><b>Your energy this decade.</b> ${L.stage}</p>
      ${xs.length ? `<p><b>How it meets your birth chart</b></p><ul>${xs.map((x) => `<li><b>${x.title}</b>${tagTxt[x.tag] || ""}: ${x.plain}</li>`).join("")}</ul>` : '<p class="muted small">No combinations or clashes with your birth pillars, so this decade works mainly through its elements.</p>'}
      <div class="mlists"><div class="g"><b>✓ Do</b><ul>${L.dos.map((x) => `<li>${x}</li>`).join("")}</ul></div><div class="w"><b>✗ Don't</b><ul>${L.donts.map((x) => `<li>${x}</li>`).join("")}</ul></div></div>
      ${L.turn ? `<p class="small">${L.turn}</p>` : ""}${L.next ? `<p class="muted small">Next decade from ${L.next.from} (age ${L.next.age}): ${L.next.zh}, which looks ${L.next.rating}.</p>` : ""}`),
      (box.hidden = !1),
      enter(box),
      clearLit(),
      xs.forEach((x) =>
        x.between
          .filter((q) => q !== "luck")
          .forEach((q) =>
            document.querySelector(`#pillars [data-pos="${q}-${x.part}"]`)?.classList.add("lit"),
          ),
      );
  }
  const RATE_ZH = { supportive: "顺", mixed: "平", challenging: "逆" },
    rateCode = (v) => Object.keys(RATE_ZH).find((k) => k === v || RATE_ZH[k] === v) || "mixed";
  function renderFamily(c, r) {
    const nowY = new Date().getFullYear(),
      f = TM.familyTiming(c, r, nowY - 8, 21),
      LV2 = { strong: ["Strong", "强"], likely: ["Likely", "较强"], possible: ["Possible", "一般"] },
      pill = (x) =>
        x.level
          ? `<span class="rate r-${x.level === "strong" ? "supportive" : x.level === "likely" ? "mixed" : "neutral"}">${LV2[x.level][0]} <span class="zh">${LV2[x.level][1]}</span></span>`
          : '<span class="muted small">–</span>',
      yl = (key) => {
        const ys = f.years.filter((y) => y[key].pts >= 2);
        return ys.length
          ? `<ul class="small">${ys.map((y) => `<li><b>${y.year}</b> <span class="zh">${y.pillar.zh}</span> · age ${y.age}${y.year === nowY ? " (this year)" : y.year < nowY ? " (past)" : ""}: ${pill(y[key])} ${((t) => t.charAt(0).toUpperCase() + t.slice(1))(y[key].why.join("; "))}.</li>`).join("")}</ul>`
          : '<p class="muted small">No strong windows in this range.</p>';
      };
    $("fam").innerHTML =
      `<p class="muted small">Classical signs: your partner star (${f.sex === "M" ? "Wealth for a man" : "Officer for a woman"}) and relationship palace (day branch); your children star (${f.sex === "M" ? "Officer for a man" : "Output for a woman"}) and children palace (hour branch). These rules assume a man–woman couple; read them loosely otherwise. A window is a time when these themes come up, not a promise.</p>
      <h3 style="font-size:.95rem;margin:8px 0 4px">By 10-year luck <span class="zh">大运</span></h3>
      <div class="scroll"><table class="small"><thead><tr><th>Decade</th><th>Partner <span class="zh">婚姻</span></th><th>Children <span class="zh">子女</span></th></tr></thead><tbody>${f.decades.map((d) => `<tr><td><b>${d.zh}</b> ${d.from} (age ${d.age})</td><td>${pill(d.partner)}</td><td>${pill(d.kids)}</td></tr>`).join("")}</tbody></table></div>
      <h3 style="font-size:.95rem;margin:10px 0 4px">Partner years <span class="zh">婚恋流年</span> <span class="muted small">${nowY - 8}–${nowY + 12}</span></h3>${yl("partner")}
      <h3 style="font-size:.95rem;margin:10px 0 4px">Children years <span class="zh">子女流年</span></h3>${f.noHour ? '<p class="muted small">Birth time unknown, so the children palace is missing; only the children star is read.</p>' : ""}${yl("kids")}
      <p class="muted small">Only likely and strong years are listed. Tick what happened in past years in the Year planner to see how well these fit.</p>`;
  }
  const ASK = [
      [
        "Timing",
        "时运",
        "calendar",
        [
          ["year", "Review my year", "This year's rating, what it points to, and do's and don'ts"],
          ["month", "Review this month", "This solar month in brief, with do's and don'ts"],
        ],
      ],
      [
        "Self",
        "性格",
        "user",
        [
          [
            "strengths",
            "My strengths, weaknesses and blind spots",
            "Read from your chart pattern and strongest stars",
          ],
          ["thrive", "Where do I thrive?", "The places, habits and people that suit you"],
        ],
      ],
      [
        "Career",
        "事业",
        "briefcase",
        [
          ["career", "Which career path fits me?", "Work that suits your pattern and helpful elements"],
          ["employ", "Employment or my own business?", "A clear verdict, with the reasons behind it"],
        ],
      ],
      [
        "Wealth",
        "财运",
        "coins",
        [
          ["wealth", "How do I build wealth?", "How money grows for you, and wealth years ahead"],
          [
            "money",
            "My money strengths and weaknesses",
            "What to lean on, what to watch, and habits that help",
          ],
        ],
      ],
      [
        "Love",
        "感情",
        "heart",
        [
          ["partner", "What partner suits me?", "Your partner star, spouse palace and signs that fit"],
          ["relpattern", "My relationship patterns", "What tends to repeat in love, with do's and don'ts"],
          [
            "pair",
            "How do we get along this year?",
            "Pick a second person: your match, this year together and the best years ahead",
          ],
        ],
      ],
      [
        "Luck",
        "运势",
        "hourglass",
        [
          ["decade", "My current 10-year luck", "Where you are in the decade and what it brings"],
          [
            "thisyear",
            "Opportunities and challenges this year",
            "This year split into what to grab and what to watch",
          ],
        ],
      ],
      [
        "Growth",
        "成长",
        "target",
        [
          ["recurring", "What keeps holding me back?", "The strains that keep coming back, and what helps"],
          ["priority", "What should I focus on now?", "What to put first at your age, and what can wait"],
        ],
      ],
    ],
    chatLog = [];
  function renderAskPage() {
    const ps = people()
      .slice()
      .sort((a, b) => a.nick.localeCompare(b.nick));
    if (!ps.length) {
      ($("askWho").innerHTML = ""),
        ($("chat").innerHTML =
          `<div class="empty"><p>Add a person first, then ask about their chart.</p><button class="btn accent" type="button" data-act="add">${icon("plus")}Add a person</button></div>`),
        ($("askBar").innerHTML = "");
      return;
    }
    ps.some((p) => p.id === view.askId) || (view.askId = (byId(view.id) || ps[0]).id),
      ($("askWho").innerHTML = ps
        .map(
          (p) =>
            `<option value="${esc(p.id)}"${p.id === view.askId ? " selected" : ""}>${esc(p.nick)}</option>`,
        )
        .join("")),
      ($("askBar").hidden = !0),
      drawAskBar(),
      drawChat();
  }
  function drawAskBar() {
    const cat = ASK.some((g2) => g2[0] === view.askCat) ? view.askCat : ASK[0][0],
      g = ASK.find((x) => x[0] === cat),
      p = byId(view.askId);
    $("askBar").innerHTML =
      `<div class="askhead"><h3>What would you like to know?</h3>${p ? `<span class="muted small">About ${esc(p.nick)}</span>` : ""}</div>
      <div class="askcats" role="tablist">${ASK.map(([l, z, ic], i) => `<button type="button" role="tab" class="askcat" data-askcat="${l}" aria-selected="${l === cat}" style="--i:${i}"><span class="aci">${icon(ic)}</span><b>${l}</b><span class="zh">${z}</span></button>`).join("")}</div>
      <div class="askqs" id="askQs">${g[3]
        .filter((x) => x[0] !== "pair" || people().length > 1)
        .map(
          ([id, q, hint], i) =>
            `<button type="button" class="askq" data-ask="${id}" style="--i:${i}"><span class="aqi">${icon(g[2])}</span><span class="aqt"><b>${q}</b><small>${hint}</small></span><span class="aqc" aria-hidden="true">›</span></button>`,
        )
        .join("")}</div>`;
  }
  function drawChat() {
    $("vAsk").classList.toggle("empty-chat", !chatLog.length),
      ($("chat").innerHTML = chatLog.length
        ? chatLog.map((m) => m.html).join("")
        : `<div class="bubble bot"><p>Hi! Tap <b>Ask a question</b> and I will answer it from ${esc((byId(view.askId) || {}).nick || "this person")}'s chart. Every answer comes from the same fixed rules as the rest of the app.</p></div>`);
  }
  $("askWho").onchange = () => {
    (view.askId = $("askWho").value), tick();
  };
  const ASK_NEXT = {
      year: ["month", "thisyear", "decade"],
      month: ["year", "priority"],
      thisyear: ["month", "decade"],
      strengths: ["thrive", "recurring"],
      thrive: ["career", "strengths"],
      career: ["employ", "wealth"],
      employ: ["career", "money"],
      wealth: ["money", "year"],
      money: ["wealth", "recurring"],
      partner: ["relpattern", "pair"],
      relpattern: ["partner", "pair"],
      decade: ["priority", "thisyear"],
      recurring: ["priority", "strengths"],
      priority: ["decade", "recurring"],
      pair: ["partner", "relpattern"],
    },
    askQ = (id) => ASK.flatMap((g) => g[3]).find((x) => x[0] === id),
    hourCache = new Map();
  function hourCheck(p, r) {
    const k =
      p.id + "|" + p.updatedAt + "|" + db.settings.ziRule + db.settings.useSolarTime + "|" + applyOptions.key;
    if (!hourCache.has(k)) {
      const key = (x) => [...x.strength.usefulEls].sort().join(),
        base = key(r);
      let help = 0,
        pat = 0;
      for (let h = 0; h < 24; h += 2) {
        const rd = RL.readChart(
          E.computeChart(Object.assign(inputOf(p), { time: `${String(h).padStart(2, "0")}:00` })),
          new Date(),
        );
        (help += key(rd) === base), (pat += rd.pattern.name === r.pattern.name);
      }
      hourCache.set(k, { help, pat });
    }
    return hourCache.get(k);
  }
  const PAT_Q = ["strengths", "career", "employ", "recurring"];
  function hourNote(id, p, r) {
    if (p.time || id === "pair") return "";
    const { help, pat } = hourCheck(p, r),
      usePat = PAT_Q.includes(id),
      low = Math.min(help, usePat ? pat : 12),
      verdict =
        low === 12
          ? "This answer holds whatever the hour."
          : low >= 9
            ? "This answer most likely holds; treat the details as likely, not certain."
            : "This answer could change with the real hour: find out the birth time if you can.";
    return `<div class="note askwarn">Birth time unknown, so the hour pillar is left out. I checked all 12 possible birth hours: the helpful elements stay the same in ${help} of 12${usePat ? `, the chart pattern in ${pat} of 12` : ""}. ${verdict}</div>`;
  }
  function answerHtml(id, p, other) {
    const { chart: c, reading: r } = chartOf(p),
      a = askAnswer(id, p, c, r, other);
    if (!a) return "";
    const two = people().length > 1,
      next = (ASK_NEXT[id] || []).filter((n) => n !== "pair" || two),
      list = (it) =>
        it.filter(Boolean).length
          ? `<ul>${it
              .filter(Boolean)
              .map((x) => `<li>${x}</li>`)
              .join("")}</ul>`
          : "";
    return `${hourNote(id, p, r)}<p class="asklead">${a.lead}</p>${a.sec.map(([h, it]) => (list(it) ? `<h4>${h}</h4>${list(it)}` : "")).join("")}
      ${
        a.dos || a.donts
          ? `<div class="mlists"><div class="g"><b>✓ Do</b><ul>${(a.dos || [])
              .filter(Boolean)
              .map((x) => `<li>${x}</li>`)
              .join("")}</ul></div><div class="w"><b>✗ Don't</b><ul>${(a.donts || [])
              .filter(Boolean)
              .map((x) => `<li>${x}</li>`)
              .join("")}</ul></div></div>`
          : ""
      }
      ${a.note ? `<p class="muted small">${a.note}</p>` : ""}<div class="btnrow"><button class="btn small" type="button" data-askmore="${a.more}" data-askp="${esc(p.id)}"${other ? ` data-asko="${esc(other)}"` : ""}>${a.more === "compare" ? "Open in Compare" : `Open in ${esc(p.nick)}'s chart`}</button></div>
      ${next.length ? `<div class="asknext"><span class="muted small">Ask next</span>${next.map((n) => `<button type="button" class="chip" data-ask="${n}">${askQ(n)[1]}</button>`).join("")}</div>` : ""}`;
  }
  function askPair() {
    const p = byId(view.askId),
      others = people()
        .filter((x) => x.id !== view.askId)
        .sort((a, b) => a.nick.localeCompare(b.nick));
    if (!(!p || !others.length)) {
      if (others.length === 1) return sendAsk("pair", others[0].id);
      ($("askBar").innerHTML =
        `<div class="askhead"><h3>Get along with whom?</h3><span class="muted small">About ${esc(p.nick)}</span></div>
      <div class="askqs" id="askQs">${others.map((o, i) => `<button type="button" class="askq" data-askpair="${esc(o.id)}" style="--i:${i}"><span class="aqi">${icon("heart")}</span><span class="aqt"><b>${esc(o.nick)}</b><small>${esc(p.nick)} and ${esc(o.nick)}</small></span><span class="aqc" aria-hidden="true">›</span></button>`).join("")}</div>`),
        ($("askBar").hidden = !1),
        enter($("askBar"));
    }
  }
  function sendAsk(id, other) {
    const p = byId(view.askId);
    if (!p) return;
    const o = other && byId(other),
      q = o ? `How do ${esc(p.nick)} and ${esc(o.nick)} get along this year?` : askQ(id)[1];
    chatLog.push({ html: `<div class="bubble me"><small>${esc(p.nick)}</small><p>${q}</p></div>` }),
      chatLog.push({
        html: '<div class="bubble bot typing"><span></span><span></span><span></span></div>',
        typing: !0,
      }),
      drawChat(),
      scrollChat(),
      setTimeout(
        () => {
          const t = chatLog.findIndex((m) => m.typing);
          t >= 0 && (chatLog[t] = { html: `<div class="bubble bot">${answerHtml(id, p, other)}</div>` }),
            drawChat(),
            scrollChat();
        },
        reduced ? 0 : 450,
      );
  }
  function scrollChat() {
    const q = [...$("chat").querySelectorAll(".bubble.me")].pop();
    if (!q) return;
    const tb = document.querySelector(".topbar"),
      off = (tb ? tb.getBoundingClientRect().bottom : 0) + 12;
    window.scrollTo({
      top: q.getBoundingClientRect().top + scrollY - off,
      behavior: reduced ? "auto" : "smooth",
    });
  }
  const capF = (t) => t && t.charAt(0).toUpperCase() + t.slice(1),
    plainOf = (x) => x.plain || x.text,
    fmtD = (d) => {
      const t = new Date(d + "T00:00:00");
      return window.BAZI_LANG === "zh"
        ? `${t.getMonth() + 1}月${t.getDate()}日`
        : `${t.getDate()} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][t.getMonth()]}`;
    },
    tend = (t) =>
      t
        .replace(/^Don't /, "Tendency to ")
        .replace(/^不要/, "容易")
        .replace(/也不要/g, "也容易"),
    firstS = (t) => (String(t).match(/^.*?(?:\.(?=\s|$)|。)/) || [t])[0];
  function askAnswer(id, p, c, r, other) {
    const S = r.strength,
      dmEl = E.STEMS[c.dayMaster].el,
      pt = r.pattern,
      gw = r.gods,
      nowY = new Date().getFullYear(),
      card = (k) => r.cards.find((x) => x.id === k),
      rs = (k) => (card(k) ? card(k).reasons : []).filter((x) => !x.caveat),
      role = (el) => E.elementRole(dmEl, el),
      helpful = [...S.usefulEls],
      avoid = [...S.unfavEls],
      elList = (a) => a.map((e) => `${EL(e)} ${EL_ZH[e]}`).join(", "),
      excess = (card("health") ? card("health").systems : [])
        .filter((x) => x.status === "strong")
        .map((x) => x.el),
      godName = (k) => `${E.TEN_GODS[k].name} ${RL.GOD_ZH[k]}`,
      uniq = (a) => [...new Set(a.filter(Boolean))];
    if (id === "pair") {
      const o = byId(other);
      if (!o) return null;
      const A = Object.assign({ nick: p.nick }, chartOf(p)),
        B = Object.assign({ nick: o.nick }, chartOf(o)),
        res = CP.compare(A, B, new Date()),
        py = TM.pairYears(A, B, nowY, 12, "spouse"),
        y = py[0],
        who = (w) => (w === "A" ? p.nick : w === "B" ? o.nick : ""),
        pts = res.love.reasons.concat(res.work.reasons),
        txt = (x) => esc(firstS(x.plain || x.text)),
        pick = (l) =>
          l
            .map(txt)
            .filter((t, i, a) => a.findIndex((u) => u.split(/[:：]/)[0] === t.split(/[:：]/)[0]) === i)
            .slice(0, 3),
        good = pick(pts.filter((x) => x.pts > 0).sort((a, b) => b.pts - a.pts)),
        hard = pick(pts.filter((x) => x.pts < 0).sort((a, b) => a.pts - b.pts)),
        yl = (x) => `${x.year} ${x.pillar.zh}`,
        best = py
          .filter((x) => x.best)
          .slice(0, 3)
          .map(yl),
        rough = py
          .filter((x) => x.hard)
          .slice(0, 3)
          .map(yl),
        thisY = [
          ...y.bond.map((b) => esc(b.text.replace(/\{W\}/g, who(b.who)))),
          `<b>${esc(p.nick)}</b>: ${y.a} ${RATE_ZH[y.a]} year. <b>${esc(o.nick)}</b>: ${y.b} ${RATE_ZH[y.b]} year.`,
        ],
        both = y.a === "challenging" && y.b === "challenging";
      return {
        lead: `Love: ${res.love.label[0]} ${res.love.label[1]} (${res.love.score}/100). Work: ${res.work.label[0]} ${res.work.label[1]} (${res.work.score}/100).`,
        sec: [
          ["What draws you together", good],
          ["What takes work", hard],
          [`${nowY} together`, thisY],
          [
            "Best years ahead",
            best.length ? best : ["No year in the next 12 is clearly good for both: pick the milder ones."],
          ],
          ["Years to go gently", rough],
        ],
        dos: [
          y.best
            ? "Start or commit to something together this year"
            : best.length
              ? `Save big shared plans for ${best[0].split(" ")[0]}`
              : "Keep shared plans small and steady",
          "Build on what draws you together",
        ],
        donts: [
          y.hard || both
            ? "Don't take big shared risks this year"
            : "Don't leave what takes work unspoken: talk early",
        ],
        note: esc(res.caveat.join(" ")),
        more: "compare",
      };
    }
    if (id === "year" || id === "thisyear") {
      const v = TM.yearView(c, r, nowY),
        areas = TM.yearExpectations(c, r, nowY)
          .areas.filter((a) => a.level !== "quiet" && a.signals.length)
          .sort((a, b) => (b.level === "likely") - (a.level === "likely")),
        hardA = (a) =>
          !a.welcome &&
          (a.loss ||
            ["health", "family"].includes(a.key) ||
            /^(clash|harm|punish|tkdc|own|challenging|void)/.test(a.signals[0].id)),
        good = areas.filter((a) => !hardA(a)),
        hard = areas.filter(hardA),
        flagIds = v.flags.map((f) => f.id),
        dos = uniq([
          `Good for ${TM.GOOD_FOR[v.sg][0]}`,
          `Also good for ${TM.GOOD_FOR[v.sg][1]}`,
          ...flagIds.map((f) => TM.DODONT[f] && TM.DODONT[f][0]),
          v.rating === "supportive"
            ? "Start the things you have been planning"
            : v.rating === "challenging"
              ? "Keep plans small, save and finish what is open"
              : "",
        ]).slice(0, 5),
        donts = uniq([
          TM.DONT_GOD[v.sg],
          ...flagIds.map((f) => TM.DODONT[f] && TM.DODONT[f][1]),
          v.rating === "challenging" ? "Don't stake a lot on one big risk this year" : "",
        ]).slice(0, 4),
        sec =
          id === "year"
            ? [
                [
                  "What the year points to",
                  areas.map((a) => `<b>${a.name}</b> (${a.level}): ${a.signals[0].text}`),
                ],
              ]
            : [
                ["Opportunities", good.map((a) => `<b>${a.name}</b>: ${a.signals[0].text}`)],
                ["Challenges", hard.map((a) => `<b>${a.name}</b>: ${a.signals[0].text}`)],
              ];
      return {
        lead: `${nowY} (${v.pillar.zh}) is a ${v.rating} ${RATE_ZH[v.rating]} year for you. ${v.withLuck || ""}`,
        sec,
        dos,
        donts,
        more: "yH",
      };
    }
    if (id === "month") {
      const today = new Date().toISOString().slice(0, 10),
        ms = TM.monthExpectations(c, r, nowY).concat(TM.monthExpectations(c, r, nowY - 1)),
        m = ms.find((x) => x.start <= today && today < x.end) || ms[0];
      return {
        lead: `This month (${m.pillar.zh}, ${fmtD(m.start)} to ${fmtD(m.end)}) is ${m.rating} ${RATE_ZH[m.rating]} for you. ${m.headline}`,
        sec: [["What it brings", [m.story]]],
        dos: m.dos,
        donts: m.donts,
        more: "mH",
      };
    }
    if (id === "strengths") {
      const top = RL.topGods(gw, 2),
        weak = excess
          .map((e) => ROLE_DONT[role(e)])
          .concat(
            avoid
              .filter((e) => !excess.includes(e))
              .slice(0, 1)
              .map((e) => ROLE_DONT[role(e)]),
          ),
        blind = [
          pt.fit === "broken" ? pt.note : "",
          S.leanStrong
            ? "You can push on alone and forget to ask for input or rest."
            : "You can wait for support or approval when you could already act.",
        ].filter(Boolean);
      return {
        lead: `${pt.name} ${pt.zh}: ${pt.about}`,
        sec: [
          [
            "Strengths",
            [firstS(plainOf(rs("personality")[0])), ...top.map((k) => `${godName(k)}: ${RL.GOD_TRAIT[k]}.`)],
          ],
          ["Weaknesses", weak.map(tend)],
          ["Blind spots", blind],
        ],
        more: "c-personality",
      };
    }
    if (id === "thrive")
      return {
        lead: S.meaning,
        sec: [
          ["What suits you", helpful.map((e) => `<b>${EL(e)} ${EL_ZH[e]}</b>: ${capF(RL.USE[e].life)}`)],
          ["People and set-up", helpful.map((e) => ROLE_DO[role(e)])],
        ],
        dos: helpful.map((e) => EL_DO[e]),
        donts: avoid.slice(0, 2).map((e) => EL_DONT[e]),
        more: "planH",
      };
    if (id === "career")
      return {
        lead: `Your ${pt.name} ${pt.zh} suits ${pt.work}.`,
        sec: [
          [
            "What your chart says about work",
            rs("work")
              .slice(1, 4)
              .map((x) => firstS(plainOf(x))),
          ],
          [
            "Fields that bring your helpful elements",
            helpful.map((e) => `<b>${EL(e)} ${EL_ZH[e]}</b>: ${capF(RL.USE[e].work)}`),
          ],
        ],
        more: "c-work",
      };
    if (id === "employ") {
      const g = gw.groups,
        OWN = ["IW", "HO", "F", "RW", "SK"],
        ORG = ["DO", "DR", "DW", "IR"],
        biz = (g.Output || 0) + (g.Wealth || 0) + (S.leanStrong ? 1 : 0) + (OWN.includes(pt.god) ? 1.5 : 0),
        emp =
          (g.Officer || 0) + (g.Resource || 0) + (S.leanStrong ? 0 : 1) + (ORG.includes(pt.god) ? 1.5 : 0),
        verdict =
          biz - emp > 1
            ? "Your own business or venture suits you best."
            : emp - biz > 1
              ? "Employment inside a good organisation suits you best."
              : "A mix suits you: a secure role with a side business, or a business with a partner.",
        make = (g.Output || 0) + (g.Wealth || 0),
        keep = (g.Officer || 0) + (g.Resource || 0),
        why = [
          make - keep > 1
            ? "Your chart has clearly more stars for creating and earning (Output, Wealth) than for structure and backing (Officer, Resource)."
            : keep - make > 1
              ? "Your chart has clearly more stars for structure and backing (Officer, Resource) than for creating and earning (Output, Wealth)."
              : "Stars for creating and earning (Output, Wealth) and for structure and backing (Officer, Resource) are about even in your chart.",
          `Your ${pt.name} ${pt.zh} leans ${OWN.includes(pt.god) ? "towards independence" : ORG.includes(pt.god) ? "towards structure and rank" : "either way"}.`,
          S.leanStrong
            ? "A strong Day Master can carry risk and responsibility."
            : "A Day Master that needs support does better with backing than going it alone.",
        ];
      return {
        lead: verdict,
        sec: [["Why", why]],
        note: "This weighing is the app's own; the stars it counts are classic.",
        more: "c-work",
      };
    }
    if (id === "wealth" || id === "money") {
      const mr = rs("money").map((x) => firstS(plainOf(x))),
        yrs = [];
      for (let Y = nowY; Y < nowY + 10 && yrs.length < 3; Y++) {
        const v = TM.yearView(c, r, Y);
        ["DW", "IW"].includes(v.sg) &&
          v.rating !== "challenging" &&
          yrs.push(`${Y} ${v.pillar.zh} (${v.rating})`);
      }
      if (id === "wealth")
        return {
          lead: mr[1] || mr[0],
          sec: [
            [
              "What builds your wealth",
              rs("money")
                .filter((x) => ["m6", "m7", "m8"].includes(x.rule))
                .map((x) => firstS(plainOf(x))),
            ],
            [
              "Wealth years ahead",
              yrs.length ? yrs : ["No clear Wealth year in the next ten years: steady saving wins."],
            ],
          ],
          more: "c-money",
        };
      const good = rs("money")
          .filter((x) => ["m3", "m5", "m6", "m7", "m8"].includes(x.rule))
          .map((x) => firstS(plainOf(x))),
        bad = rs("money")
          .filter((x) => ["m2", "m4", "m9"].includes(x.rule))
          .map((x) => firstS(plainOf(x)));
      return {
        lead: S.leanStrong
          ? "A strong Day Master can hold on to money once it comes in."
          : "Money is easier to keep than to chase for you: steady habits come first.",
        sec: [
          ["Strengths", good.length ? good : [mr[0]]],
          ["Watch out for", bad.length ? bad : ["No strong money warning in the chart: keep steady habits."]],
        ],
        dos: [ROLE_DO.Wealth],
        donts: [ROLE_DONT.Wealth, ROLE_DONT.Peer],
        more: "c-money",
      };
    }
    if (id === "partner" || id === "relpattern") {
      const day = c.pillars[2].branch,
        B = E.BRANCHES,
        lr = rs("love"),
        kinds = (b) =>
          RL.findInteractions([
            { p: "a", stem: 0, branch: day },
            { p: "b", stem: 1, branch: b },
          ])
            .filter((x) => x.part === "branch")
            .map((x) => x.kind),
        goodA = B.map((x, b) => b)
          .filter((b) => b !== day && kinds(b).some((k) => k === "combo" || k === "half"))
          .map((b) => `${B[b].animal} ${B[b].zh}`),
        hardA = B.map((x, b) => b)
          .filter((b) => kinds(b).includes("clash"))
          .map((b) => `${B[b].animal} ${B[b].zh}`);
      if (id === "partner")
        return {
          lead: firstS(plainOf(lr[0])),
          sec: [
            ["Your partner star", lr.slice(1, 2).map((x) => plainOf(x))],
            [
              "Signs that tend to fit",
              [
                `A partner whose day branch is ${goodA.join(" or ")}: their day bonds with yours.`,
                `A partner whose chart has plenty of ${helpful.map((e) => `${EL(e)} ${EL_ZH[e]}`).join(" and ")}, the elements that help you.`,
              ],
            ],
            [
              "Signs that take more work",
              [`A partner whose day branch is ${hardA.join(" or ")}: their day clashes with yours.`],
            ],
          ],
          note: "Compare two charts for a full reading.",
          more: "c-love",
        };
      const pats = lr.slice(1).map((x) => plainOf(x));
      return {
        lead: firstS(plainOf(lr[0])),
        sec: [["Patterns", pats.length ? pats : ["No strong pattern stands out in the chart."]]],
        dos: [
          "Talk about money, family and plans early",
          S.leanStrong
            ? "Leave room for your partner to lead sometimes"
            : "Say what you need instead of waiting",
        ],
        donts: [S.leanStrong ? "Don't win every argument" : "Don't keep the peace at your own cost"],
        more: "c-love",
      };
    }
    if (id === "decade" || id === "priority") {
      const L = c.luck.pillars,
        i = L.indexOf(r.current.luck);
      if (i < 0) return { lead: "Your first 10-year luck has not started yet.", sec: [], more: "tlH" };
      const st = RL.luckStory(c, S, i),
        half = nowY < st.y0 + 5 ? 0 : 1,
        h = st.halves[half];
      return id === "decade"
        ? {
            lead: `${L[i].zh} (${st.y0}–${st.y0 + 10}) is ${st.rating} ${RATE_ZH[st.rating]} for you. You are in its ${half ? "second" : "first"} half, led by ${h.god}.`,
            sec: [
              ["What it brings now", [h.text, h.fit]],
              ["Your energy", [capF(st.stage.replace(/^[^:：]*[:：]\s*/, ""))]],
              ["How it meets your chart", st.links.map((x) => x.plain).slice(0, 3)],
            ],
            dos: st.dos,
            donts: st.donts,
            more: "tlH",
          }
        : {
            lead: `At ${nowY - +p.date.slice(0, 4)}, this part of your life is about ${h.text.charAt(0).toLowerCase() + h.text.slice(1)}`,
            sec: [
              ["Put first", [st.dos[0], ...helpful.slice(0, 2).map((e) => ROLE_DO[role(e)])]],
              ["Avoid for now", st.donts],
            ],
            note: st.next ? `From ${st.next.from} the next decade looks ${st.next.rating}.` : "",
            more: "tlH",
          };
    }
    if (id === "recurring") {
      const bad = r.interactions
          .filter((x) => x.tone === "bad")
          .slice(0, 2)
          .map((x) => firstS(x.plain || x.text)),
        items = [
          ...excess.map(
            (e) =>
              `Too much ${EL(e)} ${EL_ZH[e]}: ${tend(ROLE_DONT[role(e)]).replace(/^./, (x) => x.toLowerCase())}.`,
          ),
          ...bad,
          pt.fit === "broken" ? `Your ${pt.name} is broken: ${pt.note}` : "",
        ].filter(Boolean);
      return {
        lead: S.meaning,
        sec: [
          [
            "What keeps coming back",
            items.length ? items : ["No strong repeating strain stands out in the chart."],
          ],
        ],
        dos: helpful.slice(0, 2).map((e) => EL_DO[e]),
        donts: excess.slice(0, 2).map((e) => EL_DONT[e]),
        more: "eH",
      };
    }
    return null;
  }
  document.addEventListener("click", (e) => {
    const ct = e.target.closest && e.target.closest("[data-askcat]");
    if (ct) {
      tick(), (view.askCat = ct.dataset.askcat), drawAskBar(), enter($("askQs"));
      return;
    }
    const pr = e.target.closest && e.target.closest("[data-askpair]");
    if (pr) return tick(), ($("askBar").hidden = !0), sendAsk("pair", pr.dataset.askpair);
    const q = e.target.closest && e.target.closest("[data-ask]");
    if (q)
      return (
        tick(), q.dataset.ask === "pair" ? askPair() : (($("askBar").hidden = !0), sendAsk(q.dataset.ask))
      );
    const m = e.target.closest && e.target.closest("[data-askmore]");
    if (m && m.dataset.askmore === "compare")
      return (view.cmode = "pair"), (view.a = m.dataset.askp), (view.b = m.dataset.asko), go("compare");
    if (m) {
      const id = m.dataset.askmore;
      go("profile", { id: m.dataset.askp }),
        setTimeout(() => {
          setFold(id, !0);
          const t = $(id) && $(id).closest("section");
          t && t.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
        }, 120);
    }
  });
  function renderYears(p, c, r) {
    const nowY = new Date().getFullYear(),
      from = view.yearFrom,
      notes = p.yearNotes || {};
    ($("yRange").textContent = `${from}–${from + 11}`),
      ($("ystrip").innerHTML = Array.from({ length: 12 }, (_, i) => {
        const Y = from + i,
          v = TM.yearView(c, r, Y),
          bad = v.flags.some((f) => f.tone === "bad" && /^(clash|tkdc)/.test(f.id));
        return `<button type="button" class="ychip${Y === nowY ? " now" : ""}${Y === view.year ? " sel" : ""}" data-year="${Y}" style="--i:${i}" aria-label="${Y}, ${v.pillar.label}, ${v.rating}${notes[Y] ? ", has notes" : ""}">
        ${bad ? '<span class="fl">!</span>' : ""}${notes[Y] || (p.yearEvents || {})[Y] ? '<span class="nd"></span>' : ""}<b>${Y}</b><span class="zh">${v.pillar.zh}</span><span class="rd ${v.rating}"></span></button>`;
      }).join("")),
      enter($("ystrip")),
      renderYearDetail(p, c, r);
  }
  function renderYearDetail(p, c, r) {
    const Y = view.year,
      v = TM.yearView(c, r, Y),
      nowY = new Date().getFullYear(),
      past = Y < nowY;
    (posOne.yr = v.pillar), v.luck ? (posOne.yrluck = v.luck) : delete posOne.yrluck;
    const rk = (o) =>
        Object.assign({}, o, {
          why: o.why.map((w) =>
            Object.assign({}, w, { p: w.p === "annual" ? "yr" : w.p === "luck" ? "yrluck" : w.p }),
          ),
        }),
      st = E.STEMS[v.pillar.stem],
      br = E.BRANCHES[v.pillar.branch],
      age = Y - +p.date.slice(0, 4),
      notes = (p.yearNotes || {})[Y] || "";
    ($("ydetail").innerHTML = `<div class="head2"><span class="glyph e-${EL(st.el)}">${v.pillar.zh}</span>
        <div><h3 style="font-size:1.1rem">${Y} · ${v.pillar.label} <span class="muted small">${yy(st.yang)} ${EL(st.el)} ${br.animal} year${age >= 0 ? ` · age ${age}` : ""}</span></h3>
        <span class="rate r-${v.rating}">${v.rating} ${RATE_ZH[v.rating]}</span>${v.luck ? ` <span class="muted small">within 10-year luck ${v.luck.zh} (${v.luckRating})</span>` : ' <span class="muted small">before your first 10-year luck pillar</span>'}</div></div>
      ${v.withLuck ? `<p class="small" style="margin:4px 0 0"><b>With your decade.</b> ${v.withLuck}</p>` : ""}
      <h3 style="font-size:.98rem;margin-top:4px">What ${Y} points to</h3>
      ${expHtml(p, c, r, Y, rk)}
      <details><summary>Ten gods, rating and flags for ${Y}</summary>
      <ul class="reasons">${reasonLi(
        rk({
          text: `On top: ${E.TEN_GODS[v.sg].name} ${GOD_ZH[v.sg]}, a year about ${v.theme}.`,
          why: [
            { p: "annual", part: "stem" },
            { p: "day", part: "stem" },
          ],
          basis: "standard",
        }),
      )}
        ${reasonLi(
          rk({
            text: `Below: ${E.TEN_GODS[v.bg].name} ${GOD_ZH[v.bg]}, quieter themes of ${v.themeBranch}.`,
            why: [
              { p: "annual", part: "branch" },
              { p: "day", part: "stem" },
            ],
            basis: "standard",
          }),
        )}
        ${reasonLi(rk({ text: `Its elements, ${EL(st.el)} over ${EL(br.el)}, make it ${v.rating} for you, judged against your helpful elements.`, why: [{ p: "annual", part: "both" }], basis: "standard", tone: v.rating === "supportive" ? "good" : v.rating === "challenging" ? "bad" : void 0 }))}
        ${v.flags.map((f) => reasonLi(rk(Object.assign({ basis: "standard" }, f)))).join("")}</ul></details>
      ${past ? eventsHtml(p, c, r, Y) : ""}
      <label for="yNote">${past ? "What happened this year?" : "Plans or notes for this year"} <span class="muted small" style="font-weight:400">(saved with this person and synced)</span>
        <textarea id="yNote" maxlength="500" rows="3" placeholder="${past ? "e.g. changed job in May, moved house" : "e.g. thinking of starting a business"}">${esc(notes)}</textarea></label>
      <div class="btnrow"><button class="btn small" type="button" data-act="saveYearNote">${icon("check")}Save note</button></div>
      ${
        past
          ? `<div class="fitrow" role="group" aria-label="Overall impression of ${Y}"><span class="small" style="font-weight:600">Overall impression (optional):</span>${[
              ["fit", "Fit"],
              ["partly", "Partly"],
              ["miss", "Didn't fit"],
            ]
              .map(
                ([k, l]) =>
                  `<button type="button" class="${k}" data-fit="${k}" aria-pressed="${(p.yearFit || {})[Y] === k}">${l}</button>`,
              )
              .join("")}</div>`
          : ""
      }`),
      renderMonths(c, r);
  }
  function monthDaysLine(c, r, m) {
    const [y1, m1] = m.start.split("-").map(Number),
      [y2, m2] = m.end.split("-").map(Number),
      days = XT.monthDays(c, r, y1, m1)
        .concat(y1 === y2 && m1 === m2 ? [] : XT.monthDays(c, r, y2, m2))
        .filter((d) => d.date >= m.start && d.date < m.end),
      fd = (d) => new Date(d.date + "T00:00:00").toLocaleDateString([], { day: "numeric", month: "short" }),
      good = days
        .filter((d) => d.label === "good")
        .sort(
          (a, b) =>
            b.flags.filter((f) => f.tone === "good").length - a.flags.filter((f) => f.tone === "good").length,
        )
        .slice(0, 5)
        .sort((a, b) => (a.date < b.date ? -1 : 1)),
      avoid = days.filter((d) => d.label === "avoid").slice(0, 5);
    return `<p class="small"><b>Best days:</b> ${good.map(fd).join(", ") || "none stand out"} · <b>Avoid for big things:</b> ${avoid.map(fd).join(", ") || "none"}. <span class="muted">(From Good days below; tap a day there for why.)</span></p>`;
  }
  function renderMonths(c, r) {
    const Y = view.year,
      ms = TM.monthExpectations(c, r, Y),
      today = new Date().toISOString().slice(0, 10);
    $("mYear").textContent = `${Y} solar year`;
    const fmt = (d) => new Date(d + "T00:00:00").toLocaleDateString([], { day: "numeric", month: "short" }),
      mon = (d) => new Date(d + "T00:00:00").toLocaleDateString([], { month: "short" }),
      isNow = (m) => today >= m.start && today < m.end,
      AREA_ICON = {
        career: "briefcase",
        love: "heart",
        family: "people",
        health: "pulse",
        move: "swap",
        study: "note",
        general: "sparkle",
        money: "coins",
      };
    ($("mglance").innerHTML = ms
      .map(
        (m, i) =>
          `<button type="button" data-month="${i}" class="${m.isKey ? "key" : ""}${isNow(m) ? " now" : ""}" aria-label="${mon(m.start)}: ${m.energy} energy${m.isKey ? ", key month" : ""}"><small>${mon(m.start)}</small><span class="zh">${E.BRANCHES[m.pillar.branch].zh}</span><span class="eb e-${rateCode(m.rating)}"></span></button>`,
      )
      .join("")),
      ($("months").innerHTML = ms
        .map((m, i) => {
          const sel = view.month === i,
            now = isNow(m),
            tags =
              (m.isKey ? '<span class="mtag key">★ Key month</span>' : "") +
              `<span class="mtag">Energy ${m.energy}</span>` +
              [...new Map(m.signals.map((x) => [x.id, x])).values()]
                .slice(0, 4)
                .map(
                  (x) =>
                    `<span class="mtag ${x.tone || ""}">${icon(AREA_ICON[x.area] || "sparkle")} ${{ clashMonth: "Work friction", comboMonth: "Work opening", clashDay: "Home tension", comboDay: "Closeness", clashYear: "Family", clashHour: "Children/plans", clashAnnual: "Against the year", harmDay: "Low energy", clashDayHealth: "Health", noble: "Helpers", peach: "Romance", horse: "Travel", academic: "Study" }[x.id] || x.id}</span>`,
                )
                .join("");
          let detail = "";
          if (sel) {
            const sigs = m.signals
              .map((x) => {
                const li = reasonLi(Object.assign({ basis: "standard" }, x));
                return x.recurring
                  ? li.replace(
                      "</div>",
                      ' <span class="yearly" title="This link depends only on the month branch, so it comes back in the same month every year.">yearly pattern</span></div>',
                    )
                  : li;
              })
              .join("");
            detail = `<div class="info mdetail enter">${closeBtn}<h3><span class="glyph e-${EL(E.STEMS[m.pillar.stem].el)}">${m.pillar.zh}</span>${m.pillar.label} · ${fmt(m.start)} to ${fmt(m.end)}</h3>
          ${m.key.length ? `<p class="small"><b>★ Key month.</b> The Year planner names this as the most likely time for: ${m.key.map((k) => `<b>${k.name} ${k.zh}</b> (${k.level})`).join(", ")}.</p>` : ""}
          <p>${esc(m.story)}</p>
          <p class="small">Energy is <b>${m.energy}</b>: the month brings ${EL(E.STEMS[m.pillar.stem].el)} over ${EL(E.BRANCHES[m.pillar.branch].el)}, which is ${m.rating} for you.</p>
          <div class="mlists"><div class="g"><b>✓ Do</b><ul>${m.dos.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div><div class="w"><b>✗ Don't</b><ul>${m.donts.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div></div>
          ${monthDaysLine(c, r, m)}
          ${sigs ? `<ul class="reasons">${sigs}</ul>` : '<p class="muted small">No clashes, combinations or stars this month.</p>'}
          <p class="muted small">Months colour the year rather than change it. "Yearly pattern" links come back in the same month every year; the stem and the key-month link are what make this month unique.</p></div>`;
          }
          return `<button type="button" class="mrow2${now ? " now" : ""}${m.isKey ? " key" : ""}${sel ? " sel" : ""}" data-month="${i}" style="--i:${i}" aria-expanded="${sel}">
        <span class="ml"><b>${fmt(m.start)}</b><span class="zh">${m.pillar.zh}</span><small>to ${fmt(m.end)}</small></span>
        <span style="min-width:0"><span class="mh">${esc(m.headline)}</span><span class="mtags">${tags}</span></span></button>${detail}`;
        })
        .join("")),
      view.month !== null && ms[view.month] && (posOne.monthly = ms[view.month].pillar),
      enter($("months"));
  }
  function renderHours(p) {
    const show = !p.time || p.timeEstimated;
    if ((($("hourCard").hidden = !show), !show)) return;
    $("estBadge").innerHTML = p.timeEstimated
      ? `<span class="badge-est">${icon("clock")}Estimated ${p.time}</span>`
      : "";
    const cand = XT.hourCandidates(Object.assign(inputOf(p), { time: null }), new Date());
    $("hours").innerHTML = cand
      .map((x) => {
        const st = E.STEMS[x.pillar.stem],
          picked = p.timeEstimated && x.time === p.time,
          sel = view.hourSel === x.k,
          tags = [
            x.links.length ? `${x.links.length} link${x.links.length > 1 ? "s" : ""} to your chart` : "",
            x.stars.length ? x.stars.map((s) => s.split(":")[0]).join(", ") : "",
            x.strengthChanged ? "changes strength" : "",
          ].filter(Boolean);
        return `<button type="button" class="hrow${sel || picked ? " sel" : ""}" data-hour="${x.k}" aria-expanded="${sel}"><span><b class="small">${x.label}</b><br><small>${x.animal} hour</small></span><span class="zh e-${EL(st.el)}" style="border-radius:7px;text-align:center;padding:2px 0">${x.pillar.zh}</span>
        <span class="small" style="min-width:0"><b>${E.TEN_GODS[x.god].name} <span class="zh">${GOD_ZH[x.god]}</span></b> on top${picked ? " · <b>current estimate</b>" : ""}<span class="hint">${esc(x.trait.charAt(0).toUpperCase() + x.trait.slice(1))}.</span>${tags.length ? `<span class="htags">${tags.map((t) => `<span class="mtag">${esc(t)}</span>`).join("")}</span>` : ""}</span></button>
        ${
          sel
            ? `<div class="info enter hinfo">${closeBtn}<h3><span class="glyph e-${EL(st.el)}">${x.pillar.zh}</span>${x.label} · ${x.animal} hour</h3>
          <p><b>If born in this hour</b><br>The hour stem is ${E.TEN_GODS[x.god].name} <span class="zh">${GOD_ZH[x.god]}</span>, which adds a streak of being ${esc(x.trait)}.</p>
          <p class="gtip"><b>Check against the real person:</b> ${esc(x.check)}</p>
          <p><b>Home, children and later life</b><br>${esc(x.later.charAt(0).toUpperCase() + x.later.slice(1))}.${x.links.length ? " " + x.links.map(esc).join(" ") : ""}</p>
          <p><b>Your Day Master in this hour</b><br>${x.stage.name} <span class="zh">${x.stage.zh}</span>: ${esc(x.stage.note)}.</p>
          ${x.stars.length ? `<p><b>Special stars in this hour</b><br>${x.stars.map(esc).join("<br>")}.</p>` : ""}
          <p><b>What changes in the chart</b><br>Strength would read ${esc(x.strength.toLowerCase())} <span class="zh">${x.strengthZh}</span>.${x.changes.length ? " " + esc(x.changes.join("; ").charAt(0).toUpperCase() + x.changes.join("; ").slice(1)) + "." : " Nothing else changes."}</p>
          <div class="btnrow"><button class="btn accent small" type="button" data-act="useHour" data-time="${x.time}">${icon("check")}Use this hour</button>${p.timeEstimated ? '<button class="btn small" type="button" data-act="clearHour">Back to unknown</button>' : ""}</div></div>`
            : ""
        }`;
      })
      .join("");
  }
  const LV = { likely: "Likely", possible: "Possible", quiet: "Quiet" };
  function expHtml(p, c, r, Y, rk) {
    const ex = TM.yearExpectations(c, r, Y),
      act = ex.areas.filter((a) => a.level !== "quiet"),
      quiet = ex.areas.filter((a) => a.level === "quiet"),
      rows = act
        .sort((a, b) => b.pts - a.pts)
        .map((a) => {
          const id = "w" + ++counter.one;
          return (
            (WHY[id] = { why: rk({ why: a.why }).why, mode: "one" }),
            `<li><span class="ai">${icon(a.icon)}</span><div style="display:grid;gap:4px;min-width:0"><span class="ah">${a.name} <span class="zh">${a.zh}</span><span class="lv ${a.level}">${LV[a.level]}</span>${a.welcome ? '<span class="mtag good" title="The clash knocks out an element you should go easy on (冲去忌神).">welcome change</span>' : a.loss ? '<span class="mtag bad" title="The clash hits an element that helps you (冲去用神).">costly change</span>' : ""}</span>
        <span>${esc(a.text)}</span>${a.timing ? `<span class="small"><b>Most likely around ${esc(a.timing)}.</b></span>` : ""}
        <span class="because">Because this year ${a.signals.map((x) => `${esc(x.label)} <span class="tier ${x.tier}">${x.tier}</span>`).join("; ")}.</span>
        <div class="meta"><button class="why" type="button" data-why="${id}" aria-expanded="false">${icon("eye")}Why</button><span class="basis own" title="Signals are standard; adding them into Likely or Possible is the app's own weighting.">${icon("scale")}Prediction</span></div><div class="whybox" id="${id}" hidden></div></div></li>`
          );
        })
        .join("");
    return `<ul class="exp">${rows || '<li class="quietrow" style="grid-template-columns:1fr">A quiet year: no strong signals in any area.</li>'}${quiet.length && rows ? `<li class="quietrow">Quiet: ${quiet.map((a) => `${a.name} ${a.zh}`).join(", ")}. No strong signal in these areas.</li>` : ""}</ul>
      <p class="muted small">Likely needs at least one strong signal (a clash or combination hitting a palace). Ten gods alone are weak and can only make an area Possible.</p>
      ${calibrate.info && calibrate.info.n ? `<p class="muted small"><b>Tuned to your results:</b> ${calibrate.info.n} signals reweighted from ${calibrate.info.years} years you reviewed.</p>` : '<p class="muted small">Tick what happened in past years (8 or more across all people) and the planner tunes its signals to your real results.</p>'}`;
  }
  function eventsHtml(p, c, r, Y) {
    const done = (p.yearEvents || {})[Y],
      set = new Set(done || []),
      ex = TM.yearExpectations(c, r, Y);
    let result = "";
    return (
      done &&
        (result = `<div class="cmpres">${
          ex.areas
            .map((a) => {
              const h = set.has(a.key);
              return a.level === "likely" && h
                ? `<span class="hit">✓ ${a.name}: expected, happened</span>`
                : a.level === "likely" && !h
                  ? `<span class="fa">! ${a.name}: expected, did not happen</span>`
                  : a.level === "quiet" && h
                    ? `<span class="miss">✗ ${a.name}: happened, not expected</span>`
                    : a.level === "possible" && h
                      ? `<span class="hit">~ ${a.name}: possible, happened</span>`
                      : "";
            })
            .filter(Boolean)
            .join("") || '<span class="hit">✓ A quiet year, as expected</span>'
        }</div>`),
      `<div class="evbox"><b class="small">What actually happened in ${Y}? <span class="muted" style="font-weight:400">Tick everything that applies, then save.</span></b>
      <div class="evlist">${TM.AREAS.map((a) => `<label><input type="checkbox" data-ev="${a.key}"${set.has(a.key) ? " checked" : ""}>${icon(a.icon)} ${esc(a.event)}</label>`).join("")}
      <label class="none"><input type="checkbox" data-ev="none"${done && !done.length ? " checked" : ""}>Nothing major happened this year</label></div>
      <div class="btnrow"><button class="btn accent small" type="button" data-act="saveEvents">${icon("check")}Save what happened</button>${done ? '<button class="btn small" type="button" data-act="clearEvents">Clear</button>' : ""}</div>
      ${result}</div>`
    );
  }
  function accHtml(acc) {
    if (!acc.n) return '<p class="muted small">No years rated yet.</p>';
    const row = (label, v, n) =>
      `<div class="accrow"><span>${esc(label)} <span class="muted small">(${n})</span></span><span class="tr" role="img" aria-label="${Math.round(v * 100)} percent"><i style="width:${Math.round(v * 100)}%"></i></span><b>${Math.round(v * 100)}%</b></div>`;
    return `<div class="acc">${row("All rated years", acc.score, acc.n)}${acc.rows
      .slice(0, 10)
      .map((r) => row(r.label, r.score, r.n))
      .join(
        "",
      )}</div><p class="muted small">Fit counts 1, Partly ½, Didn't fit 0. Rows with only one or two years are anecdotes, not evidence.</p>`;
  }
  function evAccHtml(ea, fit) {
    if (!ea.years)
      return `<p class="muted small">No years reviewed yet. Open a past year in the Year planner and tick what actually happened.</p>${fit && fit.n ? '<h3 style="font-size:.92rem">Overall impressions</h3>' + accHtml(fit) : ""}`;
    const pc = (v) => (v == null ? "–" : Math.round(v * 100) + "%"),
      range = (k, n) => {
        if (!n) return "";
        const z = 1.2816,
          p = k / n,
          d = 1 + (z * z) / n,
          c = (p + (z * z) / (2 * n)) / d,
          h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
        return `${Math.round(Math.max(0, c - h) * 100)}–${Math.round(Math.min(1, c + h) * 100)}%`;
      },
      frac = (k, n) =>
        n
          ? n >= 5
            ? `${k} of ${n} <span class="muted">(${range(k, n)})</span>`
            : `${k} of ${n} <span class="muted">· need 5+</span>`
          : "–",
      areas = ea.areas
        .filter((a) => a.years)
        .map(
          (a) =>
            `<tr><td><b>${a.name}</b> <span class="zh">${a.zh}</span></td><td>${frac(a.likelyHit, a.likely)}</td><td>${frac(a.caught, a.happened)}</td><td>${pc(a.base)}</td></tr>`,
        )
        .join(""),
      sigs = ea.signals
        .filter((x) => x.n >= 1)
        .slice(0, 12)
        .map(
          (x) =>
            `<tr><td>${esc(x.areaName)}: ${esc(x.label)}</td><td>${frac(x.hit, x.n)}</td><td>${x.n < 5 || x.lift === null ? "–" : (x.lift >= 0 ? "+" : "−") + Math.round(Math.abs(x.lift) * 100) + " pts"}</td></tr>`,
        )
        .join("");
    return `<div style="display:flex;gap:14px;align-items:baseline;flex-wrap:wrap">${ea.years >= 5 ? `<span class="big2">${pc(ea.score)}</span><span class="muted small">agreement across ${ea.years} reviewed years and 7 life areas</span>` : `<span class="big2">${ea.years}/5</span><span class="muted small">years reviewed. Review at least 5 before the overall score means much.</span>`}</div>
      <div class="scroll"><table class="acct"><thead><tr><th>Area</th><th>"Likely" came true</th><th>Events foreseen</th><th>Usual rate</th></tr></thead><tbody>${areas}</tbody></table></div>
      ${sigs ? `<h3 style="font-size:.92rem">Which signals work</h3><div class="scroll"><table class="acct"><thead><tr><th>When the year…</th><th>It happened</th><th>vs usual</th></tr></thead><tbody>${sigs}</tbody></table></div>` : ""}
      <p class="muted small">Ranges in brackets show how sure the figure is: with few years the range is wide, and it narrows as you review more. "Usual rate" is how often that area happened in all reviewed years; a signal is only useful if it beats it.</p>
      ${fit && fit.n ? "<details><summary>Overall impressions (Fit / Partly / Didn't fit)</summary>" + accHtml(fit) + "</details>" : ""}`;
  }
  function renderAccuracy(p, c, r) {
    const ea = XT.eventAccuracy([{ chart: c, reading: r, yearEvents: p.yearEvents }]),
      fit = XT.accuracy([{ chart: c, reading: r, yearFit: p.yearFit }]);
    ($("accN").textContent = ea.years ? `${ea.years} year${ea.years > 1 ? "s" : ""} reviewed` : ""),
      ($("acc").innerHTML = evAccHtml(ea, fit));
  }
  function renderCalendar(c, r) {
    const Y = view.calY,
      M = view.calM,
      days = XT.monthDays(c, r, Y, M),
      today = new Date().toISOString().slice(0, 10);
    $("calMonth").textContent = new Date(Y, M - 1, 1).toLocaleDateString([], {
      month: "long",
      year: "numeric",
    });
    const lead = (days[0].weekday + 6) % 7,
      MK = { good: "✓", fair: "·", caution: "!", avoid: "✕" };
    ($("cal").innerHTML =
      ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => `<span class="dow">${d}</span>`).join("") +
      "<span></span>".repeat(lead) +
      days
        .map(
          (d, i) =>
            `<button type="button" class="${d.label}${d.date === today ? " today" : ""}${view.calSel === i ? " sel" : ""}" data-day="${i}" aria-label="${d.date}, ${d.label}"><b>${d.d}</b><span class="zh">${d.pillar.zh}</span><span class="mk">${MK[d.label]}</span></button>`,
        )
        .join("")),
      ($("dayInfo").hidden = view.calSel === null || view.calSel === void 0),
      $("dayInfo").hidden || showDay(days[view.calSel]),
      (lastDays = days);
  }
  let lastDays = [];
  function showDay(d) {
    if (!d) return;
    const L = {
        good: "Good day",
        fair: "Fair day",
        caution: "Take care",
        avoid: "Avoid for important things",
      }[d.label],
      box = $("dayInfo");
    (box.innerHTML =
      closeBtn +
      `<h3><span class="glyph e-${EL(E.STEMS[d.pillar.stem].el)}">${d.pillar.zh}</span>${new Date(d.date + "T00:00:00").toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" })}</h3>
      <p><b>${L}.</b> ${d.pillar.label} day brings ${E.TEN_GODS[d.god].name} ${GOD_ZH[d.god]} and is ${d.rating} for this person's elements.</p>
      ${d.flags.length ? `<ul>${d.flags.map((f) => `<li>${esc(f.text)}</li>`).join("")}</ul>` : '<p class="muted small">No clashes or special markers on this day.</p>'}`),
      (box.hidden = !1),
      enter(box);
  }
  function renderDirections(c) {
    const k = XT.kua(c),
      ang = { N: 0, NE: 45, E: 90, SE: 135, S: 180, SW: 225, W: 270, NW: 315 },
      cx = 130,
      cy = 130,
      R = 112,
      r0 = 40,
      pt = (a, rad) => [cx + rad * Math.sin((a * Math.PI) / 180), cy - rad * Math.cos((a * Math.PI) / 180)],
      secs = k.directions
        .map((d) => {
          const a = ang[d.dir],
            [x1, y1] = pt(a - 22.5, R),
            [x2, y2] = pt(a + 22.5, R),
            [x3, y3] = pt(a + 22.5, r0),
            [x4, y4] = pt(a - 22.5, r0),
            [tx, ty] = pt(a, 88),
            [kx, ky] = pt(a, 66);
          return `<path class="sec ${d.good ? "good" : "bad"}" d="M${x1} ${y1} A${R} ${R} 0 0 1 ${x2} ${y2} L${x3} ${y3} A${r0} ${r0} 0 0 0 ${x4} ${y4}Z"/><text x="${tx}" y="${ty + 4}" class="${d.good ? "g" : "b"}">${d.dir}</text><text class="k ${d.good ? "g" : "b"}" x="${kx}" y="${ky + 4}">${d.zh || d.name}</text>`;
        })
        .join("");
    $("dirs").innerHTML =
      `<p>Kua number <b>${k.kua}</b> · ${k.group} group <span class="zh">${k.groupZh}</span> <span class="muted small">(birth year ${k.year})</span></p>
      <div class="compass"><svg viewBox="0 0 260 260" role="img" aria-label="Compass of favourable and unfavourable directions">${secs}<circle cx="${cx}" cy="${cy}" r="${r0 - 4}" fill="var(--surface)" stroke="var(--line)"/><text x="${cx}" y="${cy + 4}" class="k">${k.kua}</text></svg>
      <div class="dirlists">${[
        [!0, "Good directions 吉方"],
        [!1, "Directions to avoid 凶方"],
      ]
        .map(
          ([g, h]) =>
            `<div class="dgroup ${g ? "g" : "b"}"><h3>${h}</h3><ul class="dirlist">${k.directions
              .filter((d) => d.good === g)
              .map(
                (d) =>
                  `<li><span class="dk ${d.good ? "g" : "b"}">${d.dir}</span><span><b>${d.name}</b> <span class="zh">${d.zh}</span> · ${d.dirName}: ${d.use}.</span></li>`,
              )
              .join("")}</ul></div>`,
        )
        .join("")}</div></div>`;
  }
  function renderToday() {
    const now = new Date(),
      today = now.toISOString().slice(0, 10),
      dp = E.dayPillar(today),
      ap = E.annualPillar(now.getFullYear()),
      mps = E.monthlyPillars(now.getFullYear() - 1).concat(E.monthlyPillars(now.getFullYear()));
    let mp = null;
    mps.forEach((m) => {
      m.startsCST.slice(0, 10) <= today && (mp = m);
    }),
      ($("tdDate").innerHTML =
        esc(now.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long", year: "numeric" })) +
        ` · <span class="zh">农历 ${E.solarToLunar(today).zh}</span>`);
    const t = (lab, p) =>
      `<div class="t"><small>${lab}</small><span class="zh">${p.zh}</span><small>${p.label} · ${E.BRANCHES[p.branch].animal}</small></div>`;
    $("tdHead").innerHTML = t("Day 日", dp) + (mp ? t("Month 月", mp) : "") + t("Year 年", ap);
    const ps = people();
    if (!ps.length) {
      ($("tmList").innerHTML =
        `<div class="empty"><p>Add people to see what this month holds for them.</p><button class="btn accent" type="button" data-act="add">${icon("plus")}Add a person</button></div>`),
        ($("accAll").innerHTML = "");
      return;
    }
    const list = ps.map((p) => Object.assign({ id: p.id, nick: p.nick }, chartOf(p))),
      sum = XT.monthSummary(list, now);
    ($("tmList").innerHTML = sum
      .map((x) => {
        const dm = E.STEMS[x.chart.dayMaster],
          its = [
            x.month
              ? `<span class="it ${x.month.rating === "supportive" ? "good" : x.month.rating === "challenging" ? "bad" : ""}">Month: ${x.month.rating}</span>`
              : "",
            `<span class="it ${x.year.rating === "supportive" ? "good" : x.year.rating === "challenging" ? "bad" : ""}">Year: ${x.year.rating}</span>`,
          ]
            .concat(
              x.items.map(
                (i) =>
                  `<span class="it ${i.tone || ""}">${i.scope === "month" ? "This month" : "This year"}: ${esc(i.text)}</span>`,
              ),
            )
            .join("");
        return `<button type="button" class="who2" data-open="${esc(x.id)}"><span class="badge e-${EL(dm.el)}"><span class="han">${dm.zh}</span></span><span><b>${esc(x.nick)}</b><span class="its">${its}</span></span><span class="chev">${icon("chev")}</span></button>`;
      })
      .join("")),
      ($("accAll").innerHTML =
        evAccHtml(
          XT.eventAccuracy(ps.map((p) => Object.assign({ yearEvents: p.yearEvents }, chartOf(p)))),
          XT.accuracy(ps.map((p) => Object.assign({ yearFit: p.yearFit }, chartOf(p)))),
        ) + fitAllHtml(ps));
  }
  const PYS = E.STEMS.map((s) => s.py.toLowerCase()),
    PYB = E.BRANCHES.map((b) => b.py.toLowerCase());
  function parsePillars(tokens) {
    const out = [];
    let buf = "";
    for (const raw of tokens) {
      const t = raw.replace(/[-_,/]/g, "");
      if (/^[一-鿿]{2}$/.test(t)) {
        out.push(t), (buf = "");
        continue;
      }
      buf += t.toLowerCase();
      for (let i = 1; i < buf.length; i++) {
        const a = PYS.indexOf(buf.slice(0, i)),
          b = PYB.indexOf(buf.slice(i));
        if (a >= 0 && b >= 0) {
          out.push(E.STEMS[a].zh + E.BRANCHES[b].zh), (buf = "");
          break;
        }
      }
    }
    return buf ? null : out;
  }
  function runCheck() {
    const rows = [];
    let okN = 0,
      n = 0;
    $("ckText")
      .value.split(
        `
`,
      )
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith("#"))
      .forEach((line) => {
        const tk = line.split(/\s+/),
          [date, time, g] = tk,
          exp = parsePillars(tk.slice(3));
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "") || !exp || !/^[MF]$/i.test(g || "")) {
          rows.push(`<tr><td colspan="3" class="fail">Could not read: ${esc(line)}</td></tr>`);
          return;
        }
        const got = E.computeChart({
            date,
            time: /^\d{1,2}:\d{2}$/.test(time) ? time.padStart(5, "0") : null,
            gender: g.toUpperCase(),
            zone: "Asia/Kuala_Lumpur",
            longitude: 101.69,
            useSolarTime: db.settings.useSolarTime,
            ziRule: db.settings.ziRule,
          })
            .pillars.filter(Boolean)
            .map((x) => x.zh),
          same = got.length === exp.length && got.every((x, i) => x === exp[i]);
        n++,
          same && okN++,
          rows.push(
            `<tr><td>${date}<br><span class="muted">${esc(time)}</span></td><td><span class="zh">${exp.map((z, i) => (got[i] === z ? z : `<b class="fail">${z}</b>`)).join(" ")}</span>${same ? "" : `<br><span class="muted">engine: <span class="zh">${got.join(" ")}</span></span>`}</td><td class="${same ? "pass" : "fail"}">${same ? "✓ Match" : "✗ Differs"}</td></tr>`,
          );
      }),
      ($("ckOut").innerHTML =
        `<thead><tr><th>Birth</th><th>Your pillars</th><th>${okN} of ${n}</th></tr></thead><tbody>${rows.join("")}</tbody>`);
  }
  function yearAhead(c, r) {
    const today = localISO(new Date()),
      nowY = +today.slice(0, 4),
      ms = [nowY - 1, nowY, nowY + 1]
        .flatMap((Y) => TM.monthExpectations(c, r, Y))
        .filter((m) => m.end > today)
        .slice(0, 12),
      mon = (m) =>
        new Date(m.start + "T00:00:00").toLocaleDateString([], {
          month: "short",
          year: m.start.slice(0, 4) === String(nowY) ? void 0 : "numeric",
        }),
      score = (m) =>
        ({ supportive: 2, mixed: 0, challenging: -2 })[m.rating] +
        m.signals.filter((x) => x.tone === "good").length -
        m.signals.filter((x) => x.tone === "bad").length * 1.5,
      sorted = ms.slice().sort((a, b) => score(b) - score(a)),
      best = sorted.filter((m) => score(m) > 0).slice(0, 3),
      worst = sorted
        .reverse()
        .filter((m) => score(m) < 0)
        .slice(0, 3),
      keys = ms.filter((m) => m.isKey),
      list = (l) =>
        l.length
          ? l
              .sort((a, b) => (a.start < b.start ? -1 : 1))
              .map((m) => `<b>${mon(m)}</b>`)
              .join(", ")
          : "none stand out",
      RL2 = { supportive: "supportive", mixed: "mixed", challenging: "challenging" };
    return `<div id="yaSec"><h3>The year ahead <span class="zh">未来一年</span></h3>
      <p class="small"><b>Best months:</b> ${list(best)} · <b>Hardest months:</b> ${list(worst)}${keys.length ? ` · <b>Key months:</b> ${keys.map((m) => `<b>${mon(m)}</b> (${m.key.map((k) => k.name.toLowerCase()).join(", ")})`).join("; ")}` : ""}</p>
      <ol class="ya">${ms
        .map(
          (
            m,
          ) => `<li class="${m.rating}"><div class="yah"><b>${mon(m)}</b> <span class="zh">${m.pillar.zh}</span> <span class="rate r-${m.rating}">${RL2[m.rating]}</span>${m.isKey ? ' <span class="mtag key">★ Key month</span>' : ""}</div>
        <div>${esc(m.headline)}</div><div class="small yad"><span class="g">✓ ${esc(m.dos.length > 2 ? m.dos[2] : m.dos[1])}</span><span class="w">✗ ${esc(m.donts[0])}</span></div></li>`,
        )
        .join("")}</ol></div>`;
  }
  const TOUR = [
    [
      "pH",
      "Your four pillars",
      "This is the birth chart. Four columns stand for the year, month, day and hour you were born. Each has a top character (heavenly stem) and a bottom one (earthly branch), and each belongs to one of the five elements.",
    ],
    [
      "sH",
      "The Day Master is you",
      "The top character of the day pillar stands for you. Whether it is strong or weak decides which elements help you, and almost every reading below starts from here.",
    ],
    [
      "planH",
      "What to lean on",
      "Your helpful elements turn into everyday actions: the kind of work, habits and people that suit you, and what to go easy on.",
    ],
    [
      "tlH",
      "Good and hard periods",
      "Ten-year luck and the year planner below show which periods suit you. Mark how past years went: after a few reviewed years the app tunes its timing to you.",
    ],
  ];
  let tourAt = -1;
  function tourSeen() {
    try {
      return localStorage.getItem("bazi.tour.v1") === "1";
    } catch {
      return !0;
    }
  }
  function maybeTour() {
    tourSeen() || setTimeout(() => startTour(), 500);
  }
  function startTour() {
    (tourAt = 0), ($("tour").hidden = !1), tourStep();
  }
  function tourStep() {
    document.querySelectorAll(".tour-on").forEach((x) => x.classList.remove("tour-on"));
    const [id, h, t] = TOUR[tourAt],
      sec = $(id) && $(id).closest("section");
    if (
      (($("tourN").textContent = `${tourAt + 1} / ${TOUR.length}`),
      ($("tourH").textContent = h),
      ($("tourT").textContent = t),
      ($("tourBack").hidden = tourAt === 0),
      ($("tourNext").textContent = tourAt === TOUR.length - 1 ? "Done" : "Next"),
      sec && sec.classList.contains("closed") && setFold(id, !0),
      sec && !sec.hidden)
    ) {
      sec.classList.add("tour-on");
      try {
        sec.scrollIntoView({
          block: "start",
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        });
      } catch {}
    }
  }
  function endTour() {
    ($("tour").hidden = !0),
      (tourAt = -1),
      document.querySelectorAll(".tour-on").forEach((x) => x.classList.remove("tour-on"));
    try {
      localStorage.setItem("bazi.tour.v1", "1");
    } catch {}
  }
  document.addEventListener("keydown", (e) => {
    e.key === "Escape" && tourAt >= 0 && endTour();
  });
  function renderReport() {
    const p = byId(view.id);
    if (!p) return go("list");
    const { chart: c, reading: r } = chartOf(p),
      dm = E.STEMS[c.dayMaster],
      nowY = new Date().getFullYear(),
      first = (card) =>
        card.reasons
          .filter((x) => !x.caveat)
          .slice(0, 2)
          .map((x) => `<li>${esc(x.plain || x.text)}</li>`)
          .join(""),
      yrs = [0, 1, 2].map((k) => TM.yearView(c, r, nowY + k)),
      pill = c.pillars
        .map((x, i) => `<div>${x ? x.zh : "??"}<small>${["Year", "Month", "Day", "Hour"][i]}</small></div>`)
        .join("");
    ($("reportBody").innerHTML =
      `<header><div><h2 style="font-size:1.4rem">${esc(p.nick)} <span class="zh">八字</span></h2>
        <p class="muted small">Born ${p.date}${p.time ? " " + p.time : " (time unknown)"}, ${esc(p.place.name)} · ${p.gender === "M" ? "male" : "female"} · report made ${new Date().toLocaleDateString()}</p></div></header>
      <div class="rp">${pill}</div>
      <p><b>Day Master:</b> ${dm.zh} ${dm.py}, ${yy(dm.yang)} ${EL(dm.el)} · <b>${r.strength.verdict} ${r.strength.zh}</b><br>
        <b>Helpful:</b> ${[...r.strength.usefulEls].map((e) => `${EL(e)} ${EL_ZH[e]}`).join(", ")} · <b>Go easy on:</b> ${[...r.strength.unfavEls].map((e) => `${EL(e)} ${EL_ZH[e]}`).join(", ")}</p>
      ${r.cards
        .filter((k) => k.id !== "now")
        .map((k) => `<div><h3>${k.title} <span class="zh">${k.zh}</span></h3><ul>${first(k)}</ul></div>`)
        .join("")}
      ${yearAhead(c, r)}
      <div><h3>Coming years <span class="zh">流年</span></h3><ul>${yrs
        .map((v) => {
          const ex = TM.yearExpectations(c, r, v.year).areas.filter((a) => a.level === "likely");
          return `<li><b>${v.year} ${v.pillar.zh}</b>: ${v.rating}${ex.length ? "; likely: " + esc(ex.map((a) => a.name.toLowerCase()).join(", ")) : "; no strong signals"}</li>`;
        })
        .join("")}</ul></div>
      ${
        TM.natalStars(c).length
          ? `<div><h3>Special stars <span class="zh">神煞</span></h3><ul>${TM.natalStars(c)
              .map((s) => `<li>${s.name} ${s.zh} (${s.where.join(", ")})</li>`)
              .join("")}</ul></div>`
          : ""
      }
      ${p.notes ? `<div><h3>Notes</h3><p style="white-space:pre-wrap">${esc(p.notes)}</p></div>` : ""}
      <p class="muted small">Pillars are calculated exactly; readings come from fixed classical rules with some of my own weighting. A guide for reflection, not a prediction or professional advice.</p>`),
      ($("printBtn").hidden = inArtifact);
  }
  async function saveReport() {
    const p = byId(view.id);
    if (!p) return;
    const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(p.nick)} BaZi report</title><style>body{font:15px/1.55 "Barlow",-apple-system,"Segoe UI",sans-serif;color:#1b1812;background:#efe5cc;max-width:680px;margin:24px auto;padding:0 16px}h2,h3{font-family:"Young Serif","Songti SC","Noto Serif SC",serif;font-weight:400;margin:0 0 6px}h3{border-bottom:1px solid #1b1812;padding-bottom:4px}.muted{color:#5c533f}.small{font-size:.85rem}ul{padding-left:18px}.rp{display:grid;grid-template-columns:repeat(4,1fr);max-width:360px;text-align:center;border:1.5px solid #1b1812;background:#f8f1de}.rp div{border-left:1px solid #1b1812;padding:6px 0;font:900 1.3rem/1.2 "Songti SC","Noto Serif SC",serif}.rp div:first-child{border-left:0}.rp small{display:block;font:600 .68rem/1.2 "Barlow Condensed","Arial Narrow",sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#5c533f}.report{display:grid;gap:14px}.zh{font-family:"Songti SC","Noto Serif SC",serif}</style></head><body><div class="report">${$("reportBody").innerHTML}</div></body></html>`,
      name = `bazi-report-${p.nick.replace(/[^\w一-鿿-]+/g, "_")}-${new Date().toISOString().slice(0, 10)}.html`;
    let saved = !1;
    if (inArtifact)
      try {
        const dl = await window.claude.use("downloads");
        dl && (await dl.save({ filename: name, data: html }), (saved = !0));
      } catch {}
    else
      try {
        const url = URL.createObjectURL(new Blob([html], { type: "text/html" })),
          a = document.createElement("a");
        (a.href = url),
          (a.download = name),
          document.body.appendChild(a),
          a.click(),
          a.remove(),
          setTimeout(() => URL.revokeObjectURL(url), 2e3),
          (saved = !0);
      } catch {}
    toast(saved ? "Report saved" : "Could not save the file here", saved ? "ok" : "err");
  }
  (view.cmode = "pair"), (view.sort = "love");
  function renderComparePage() {
    return (
      $("modePair").setAttribute("aria-pressed", view.cmode === "pair"),
      $("modeAll").setAttribute("aria-pressed", view.cmode === "all"),
      view.cmode === "all" && people().length >= 2
        ? (($("cmpEmpty").hidden = !0),
          ($("pickers").hidden = !0),
          ($("cmpBody").hidden = !0),
          ($("allBody").hidden = !1),
          renderAll())
        : (($("allBody").hidden = !0), renderPairPage())
    );
  }
  function renderAll() {
    const ps = people()
      .slice()
      .sort((a, b) => a.nick.localeCompare(b.nick));
    byId(view.one) || (view.one = view.a && byId(view.a) ? view.a : ps[0].id),
      ($("pickOne").innerHTML = ps
        .map(
          (p) =>
            `<option value="${esc(p.id)}"${p.id === view.one ? " selected" : ""}>${esc(p.nick)}</option>`,
        )
        .join(""));
    const rk = view.rank || "spouse";
    $("rankBy").value = rk;
    const type = rk.startsWith("boss") ? "boss" : rk,
      opts = rk === "bossMe" ? { boss: "A" } : rk === "bossThem" ? { boss: "B" } : {},
      me = byId(view.one),
      A = Object.assign({ nick: me.nick }, chartOf(me)),
      rows = ps
        .filter((p) => p.id !== me.id)
        .map((p) => {
          const B2 = Object.assign({ nick: p.nick }, chartOf(p)),
            v = CP.relation(A, B2, type, opts, new Date()),
            t = CP.explainView(v, A, B2)
              .groups.flatMap((x) => x.items)
              .sort((a, b) => Math.abs(b.pts) - Math.abs(a.pts))[0];
          return { p, score: v.score, label: v.label, top: t ? { text: t.plain } : null };
        })
        .sort((x, y) => y.score - x.score),
      bar = (v) => `<span class="mbar" aria-hidden="true"><i style="width:${v}%"></i></span>`;
    $("allGrid").innerHTML =
      "<thead><tr><th>Person</th><th>Score</th><th>Main reason</th></tr></thead><tbody>" +
      rows
        .map(
          (x) =>
            `<tr data-pair="${esc(x.p.id)}" data-rank="${rk}" tabindex="0"><td><b>${esc(x.p.nick)}</b></td><td>${x.score}${bar(x.score)} <span class="zh small">${x.label[1]}</span></td><td style="white-space:normal;min-width:180px" class="small">${x.top ? esc(x.top.text.slice(0, 110)) + (x.top.text.length > 110 ? "…" : "") : "–"}</td></tr>`,
        )
        .join("") +
      "</tbody>";
  }
  ($("pickOne").onchange = () => {
    (view.one = $("pickOne").value), renderAll();
  }),
    ($("rankBy").onchange = () => {
      (view.rank = $("rankBy").value), renderAll();
    });
  function renderPairYears(A, B, type) {
    const from = new Date().getFullYear(),
      py = TM.pairYears(A, B, from, 12, type);
    (lastPair = { py, A, B }),
      ($("pstrip").innerHTML = py
        .map(
          (
            y,
            i,
          ) => `<button type="button" class="pchip${y.best ? " best" : ""}" data-py="${i}" style="--i:${i}" aria-label="${y.year}: ${nickTwo.A} ${y.a}, ${nickTwo.B} ${y.b}${y.best ? ", good for both" : ""}">
      ${y.best ? '<span class="star">★</span>' : y.hard ? '<span class="star fl">!</span>' : y.rel > 0 ? '<span class="star">♥</span>' : ""}<b style="font-size:.85rem">${y.year}</b><span class="zh">${y.pillar.zh}</span>
      <span class="two"><span>A</span><span class="rd ${y.a}"></span><span>B</span><span class="rd ${y.b}"></span></span></button>`,
        )
        .join("")),
      ($("pyInfo").hidden = !0),
      enter($("pstrip"));
  }
  let lastPair = null;
  function showPairYear(i) {
    const y = lastPair.py[i];
    if (!y) return;
    document.querySelectorAll("#pstrip .pchip").forEach((b, k) => b.classList.toggle("sel", k === i));
    const line = (w, rt, fl) =>
        `<li><b>${esc(nickTwo[w])}</b>: <span class="rate r-${rt}">${rt}</span>${fl.length ? " · " + esc(fl.map((f) => f.text.split(":")[0]).join("; ")) : ""}</li>`,
      box = $("pyInfo");
    (box.innerHTML =
      closeBtn +
      `<h3><span class="glyph e-${EL(E.STEMS[y.pillar.stem].el)}">${y.pillar.zh}</span>${y.year} · ${y.pillar.label}</h3>
      ${y.bond.length ? `<p><b>For the two of you</b></p><ul>${y.bond.map((b) => `<li style="color:var(--${b.tone})">${esc(b.text.replace(/\{W\}/g, nickTwo[b.who] || ""))}</li>`).join("")}</ul>` : `<p class="muted small">The year does not touch the palaces that carry this bond, so it mainly works through each person's own year below.</p>`}
      <p><b>Each of you</b></p><ul>${line("A", y.a, y.aFlags)}${line("B", y.b, y.bFlags)}</ul>
      <p class="muted small">${y.best ? "Supportive for both of you: a good year to start or commit to something together." : y.a === "challenging" && y.b === "challenging" ? "Challenging for both: lean on each other and avoid big shared risks." : "Mixed: one of you may need to carry more this year."}</p>`),
      (box.hidden = !1),
      enter(box);
  }
  function renderPairPage() {
    const ps = people()
        .slice()
        .sort((a, b) => a.nick.localeCompare(b.nick)),
      enough = ps.length >= 2;
    if (
      (($("cmpEmpty").hidden = enough),
      ($("pickers").hidden = !enough),
      ($("cmpBody").hidden = !enough),
      !enough)
    )
      return;
    byId(view.a) || (view.a = ps[0].id),
      (!byId(view.b) || view.b === view.a) && (view.b = (ps.find((p) => p.id !== view.a) || ps[1]).id);
    const opts = (sel) =>
      ps
        .map((p) => `<option value="${esc(p.id)}"${p.id === sel ? " selected" : ""}>${esc(p.nick)}</option>`)
        .join("");
    ($("pickA").innerHTML = opts(view.a)), ($("pickB").innerHTML = opts(view.b)), renderCompare();
  }
  ($("pickA").onchange = () => {
    (view.a = $("pickA").value), renderCompare();
  }),
    ($("pickB").onchange = () => {
      (view.b = $("pickB").value), renderCompare();
    });
  let lastCross = [];
  function renderCompare() {
    const pa = byId(view.a),
      pb = byId(view.b);
    if (!pa || !pb) return;
    const A = Object.assign({ nick: pa.nick }, chartOf(pa)),
      B = Object.assign({ nick: pb.nick }, chartOf(pb)),
      res = CP.compare(A, B, new Date());
    (posTwo = { A: {}, B: {} }),
      (nickTwo = res.nick),
      [
        ["A", A],
        ["B", B],
      ].forEach(([w, d]) => {
        d.chart.pillars.forEach((x) => {
          x && (posTwo[w][x.palace] = x);
        }),
          d.reading.current.luck && (posTwo[w].luck = d.reading.current.luck);
      }),
      resetWhy("two");
    const same = pa.id === pb.id,
      hd =
        "<div></div>" +
        ["year", "month", "day", "hour"]
          .map((k) => `<div class="hd"><span class="zh">${PALACE[k][2]}</span>${PALACE[k][0]}</div>`)
          .join(""),
      who = (w, d) => {
        const dm = E.STEMS[d.chart.dayMaster];
        return `<div class="who"><span class="tag${w === "B" ? " b" : ""}">${w}</span>${esc(res.nick[w])}<small>${dm.zh} ${yy(dm.yang)} ${EL(dm.el)} · ${d.reading.strength.zh}</small></div>`;
      },
      cell = (w, k, part) => {
        const P = posTwo[w][k];
        if (!P) return "";
        const x = part === "stem" ? E.STEMS[P.stem] : E.BRANCHES[P.branch];
        return `<div class="c e-${EL(x.el)}" data-pos="${w}-${k}-${part}">${x.zh}<small>${part === "stem" ? EL(x.el) : x.animal}</small></div>`;
      },
      row = (w, d, branchFirst) =>
        who(w, d) +
        ["year", "month", "day", "hour"]
          .map((k) =>
            posTwo[w][k]
              ? `<div class="pc${k === "day" ? " dm" : ""}">${branchFirst ? cell(w, k, "branch") + cell(w, k, "stem") : cell(w, k, "stem") + cell(w, k, "branch")}</div>`
              : '<div class="pc none">?</div>',
          )
          .join("");
    ($("cmpCharts").innerHTML = hd + row("A", A, !1) + '<div class="spacer"></div>' + row("B", B, !0)),
      (lastCross = res.cross),
      (window.requestAnimationFrame || setTimeout)(drawLines),
      ($("cmpNotes").innerHTML = (
        same ? ["You picked the same person twice. Choose two different people."] : []
      )
        .concat(res.caveat)
        .map((n) => `<div class="note">${esc(n)}</div>`)
        .join(""));
    const C = 2 * Math.PI * 32,
      tile = (
        title,
        zh,
        ic,
        v,
      ) => `<div class="score"><span class="lab2">${icon(ic)} ${title} <span class="zh">${zh}</span></span>
      <div class="ringwrap"><svg viewBox="0 0 76 76" role="img" aria-label="${v.score} out of 100"><circle class="tr" cx="38" cy="38" r="32"/><circle class="val" cx="38" cy="38" r="32" stroke-dasharray="${C}" stroke-dashoffset="${C}" data-to="${C * (1 - v.score / 100)}"/></svg>
      <span class="big" data-count="${v.score}">${v.score}<small> / 100</small></span></div>
      <span class="small"><b>${v.label[0]}</b> <span class="zh">${v.label[1]}</span></span></div>`;
    ($("lineInfo").hidden = !0),
      ($("dyn").innerHTML = res.shared
        .concat(res.dynamics)
        .map((r) => reasonLi(r, "two"))
        .join("")),
      renderRelation(A, B, res);
  }
  const REL_KEY = "bazi.rel.v1";
  function relGet(a, b) {
    try {
      return JSON.parse(localStorage.getItem(REL_KEY) || "{}")[[a, b].sort().join("|")] || null;
    } catch {
      return null;
    }
  }
  function relSet(a, b, v) {
    try {
      const m = JSON.parse(localStorage.getItem(REL_KEY) || "{}");
      (m[[a, b].sort().join("|")] = v), localStorage.setItem(REL_KEY, JSON.stringify(m));
    } catch {}
  }
  function relState() {
    const saved = relGet(view.a, view.b) || { type: "spouse" };
    return {
      type: saved.type,
      boss: saved.boss === view.a ? "A" : saved.boss === view.b ? "B" : "A",
      parent: saved.parent === view.a ? "A" : saved.parent === view.b ? "B" : null,
    };
  }
  function renderRelation(A, B, res) {
    const st = relState();
    renderPairYears(A, B, st.type),
      document
        .querySelectorAll(".relseg button")
        .forEach((b) => b.setAttribute("aria-pressed", b.dataset.rel === st.type));
    const role = $("relRole");
    st.type === "boss"
      ? ((role.hidden = !1),
        (role.innerHTML =
          '<span class="small" style="font-weight:600">Who is the boss?</span>' +
          ["A", "B"]
            .map(
              (w) =>
                `<button type="button" class="fit" data-role="boss-${w}" aria-pressed="${st.boss === w}">${esc(res.nick[w])}</button>`,
            )
            .join("")))
      : st.type === "family"
        ? ((role.hidden = !1),
          (role.innerHTML =
            '<span class="small" style="font-weight:600">Parent and child?</span>' +
            ["A", "B"]
              .map(
                (w) =>
                  `<button type="button" class="fit" data-role="parent-${w}" aria-pressed="${st.parent === w}">${esc(res.nick[w])} is the parent</button>`,
              )
              .join("") +
            `<button type="button" class="fit" data-role="parent-none" aria-pressed="${!st.parent}">Siblings or other</button>`))
        : ((role.hidden = !0), (role.innerHTML = ""));
    const v = CP.relation(A, B, st.type, { boss: st.boss, parent: st.parent }, new Date()),
      C = 2 * Math.PI * 32;
    $("scores").classList.add("one"),
      ($("scores").innerHTML =
        `<div class="score"><span class="lab2">${icon(v.icon)} ${v.name} <span class="zh">${v.zh}</span>${v.extraTitle ? ` · <span class="muted">${esc(v.extraTitle)}</span>` : ""}</span>
      <div class="ringwrap"><svg viewBox="0 0 76 76" role="img" aria-label="${v.score} out of 100"><circle class="tr" cx="38" cy="38" r="32"/><circle class="val" cx="38" cy="38" r="32" stroke-dasharray="${C}" stroke-dashoffset="${C}" data-to="${C * (1 - v.score / 100)}"/></svg>
      <span class="big" data-count="${v.score}">${v.score}<small> / 100</small></span></div>
      <span class="small"><b>${v.label[0]}</b> <span class="zh">${v.label[1]}</span></span>
      <div class="minis">${st.type !== "spouse" ? `<span>As spouses: ${res.love.score}</span>` : ""}${st.type !== "colleague" && st.type !== "boss" ? `<span>As colleagues: ${res.work.score}</span>` : ""}</div></div>`),
      ($("relH").innerHTML = `${icon(v.icon)}${v.name} guide <span class="zh">${v.zh}</span>`),
      ($("relFocus").textContent = "Looks at: " + v.focus);
    const g = CP.explainView(v, A, B);
    $("relSum").innerHTML =
      `<div class="gsh">${icon("sparkle")}In short <span class="zh">简单说</span></div><p>${esc(g.summary)}</p>`;
    const swList = (arr, cls, head, zh, ic, none) =>
      `<div class="swcol ${cls}"><div class="gsh">${icon(ic)}${head} <span class="zh">${zh}</span></div>${arr.length ? `<ul>${arr.map((i) => `<li>${esc(i.plain)}${i.tip ? `<div class="gtip"><b>Try:</b> ${esc(i.tip)}</div>` : ""}</li>`).join("")}</ul>` : `<p class="muted small">${none}</p>`}</div>`;
    ($("relSW").innerHTML =
      swList(
        g.strengths,
        "good",
        "Works well",
        "优点",
        "check",
        "Nothing stands out as a strength; it depends more on effort than chemistry.",
      ) +
      swList(
        g.watch,
        "bad",
        "Watch out for",
        "注意",
        "alert",
        "No real warning signs for this relationship.",
      )),
      ($("relR").innerHTML = g.groups.length
        ? '<div class="gsh gall">All the details by topic <span class="zh">详细</span></div>' +
          g.groups
            .map(
              (gr) =>
                `<div class="ggrp"><h3>${esc(gr.title)}</h3><ul class="reasons">${gr.items.map(guideLi).join("")}</ul></div>`,
            )
            .join("")
        : '<p class="muted">No strong signals either way for this relationship.</p>'),
      animateScores();
  }
  function animateScores() {
    const rings = [...document.querySelectorAll("#scores .val")],
      nums = [...document.querySelectorAll("#scores [data-count]")];
    rings.forEach((c) => c.setAttribute("stroke-dashoffset", c.dataset.to)),
      nums.forEach((n) => (n.firstChild.textContent = n.dataset.count));
  }
  function showLine(i) {
    const x = lastCross[i];
    if (!x) return;
    document
      .querySelectorAll("#cmpLines g.lab")
      .forEach((g) => g.classList.toggle("sel", +g.dataset.i === i)),
      clearLit(),
      ["A", "B"].forEach((w) =>
        document
          .querySelector(`#cmpCharts [data-pos="${w}-${w === "A" ? x.a : x.b}-branch"]`)
          ?.classList.add("lit"),
      );
    const k = RL.KIND[x.kind],
      box = $("lineInfo");
    (box.innerHTML =
      closeBtn +
      `<h3><span class="glyph" style="background:var(--${x.tone === "good" ? "good" : "bad"}-soft);color:var(--${x.tone === "good" ? "good" : "bad"})">${x.ab}${x.bb}</span>${k.name} ${k.zh}</h3>
      <p>${esc(nickTwo.A)}'s ${x.a} branch ${x.ab} (${E.BRANCHES[E.BRANCHES.findIndex((b) => b.zh === x.ab)].animal}) and ${esc(nickTwo.B)}'s ${x.b} branch ${x.bb} (${E.BRANCHES[E.BRANCHES.findIndex((b) => b.zh === x.bb)].animal}): ${k.meaning}.</p>
      <p class="muted small">Areas: ${RL.PAL[x.a].life} / ${RL.PAL[x.b].life}.${x.el !== void 0 ? ` Leans towards ${EL(x.el)} ${EL_ZH[x.el]}.` : ""}</p>`),
      (box.hidden = !1),
      enter(box);
  }
  const LINE = {
    combo: ["good", "合"],
    half: ["good", "半合"],
    triple: ["good", "三合"],
    clash: ["bad", "冲"],
    harm: ["soft", "害"],
    punish: ["soft", "刑"],
    selfpunish: ["soft", "自刑"],
  };
  function drawLines() {
    const svg = $("cmpLines"),
      wrap = $("cmpWrap");
    if (!svg || $("vCompare").hidden) return;
    const box = wrap.getBoundingClientRect();
    svg.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
    const seen = {};
    let li = 0;
    const items = lastCross.map((x, idx) => {
      if (!LINE[x.kind]) return "";
      const a = document.querySelector(`#cmpCharts [data-pos="A-${x.a}-branch"]`),
        b = document.querySelector(`#cmpCharts [data-pos="B-${x.b}-branch"]`);
      if (!a || !b) return "";
      const ra = a.getBoundingClientRect(),
        rb = b.getBoundingClientRect(),
        key = x.a + x.b;
      seen[key] = (seen[key] || 0) + 1;
      const n = seen[key] - 1,
        off = (n - 0.5) * 6 * (seen[key] > 1 ? 1 : 0),
        x1 = ra.left + ra.width / 2 - box.left + off,
        y1 = ra.bottom - box.top,
        x2 = rb.left + rb.width / 2 - box.left + off,
        y2 = rb.top - box.top,
        [cls, lab] = LINE[x.kind],
        t = 0.5 + ((n % 3) - 1) * 0.18 + (x.a === x.b ? 0 : 0.08),
        mx = x1 + (x2 - x1) * t,
        my = y1 + (y2 - y1) * t,
        w = lab.length * 13 + 8,
        k = li++;
      return `<g><title>${x.name} ${x.ab}–${x.bb}</title><line class="${cls}" style="--i:${k}"${cls === "good" ? ' pathLength="1"' : ""} x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"></line></g><g class="lab" data-i="${idx}" style="--i:${k}" tabindex="0" role="button" aria-label="${x.name} ${x.ab} ${x.bb}"><rect class="hit" x="${mx - Math.max(w, 44) / 2}" y="${my - 22}" width="${Math.max(w, 44)}" height="44"></rect><rect x="${mx - w / 2}" y="${my - 11}" width="${w}" height="22" rx="6"></rect><text x="${mx}" y="${my + 4}" text-anchor="middle">${lab}</text></g>`;
    });
    (svg.innerHTML = items.join("")),
      (!drawLines.done || drawLines.key !== view.a + view.b) &&
        (enter(svg), (drawLines.key = view.a + view.b), (drawLines.done = !0));
  }
  window.ResizeObserver
    ? new ResizeObserver(() => drawLines()).observe($("cmpWrap"))
    : window.addEventListener("resize", drawLines);
  function renderSettings() {
    renderInstall();
    const o = db.settings;
    ($(o.snakeOrder === "metal" ? "snMetal" : "snEarth").checked = !0),
      ($(o.luckRound === "days" ? "lrDays" : "lrMin").checked = !0),
      ($({ both: "sbBoth", year: "sbYear", day: "sbDay" }[o.starBase]).checked = !0),
      ($("bal").value = o.balance),
      balText(),
      ($(o.punishMode === "full" ? "puFull" : "puPairs").checked = !0),
      ($(o.siling === "off" ? "slOff" : "slOn").checked = !0),
      ($(o.transform === "off" ? "tfOff" : "tfOn").checked = !0),
      ($(o.climate === "tiebreak" ? "clTie" : "clAdd").checked = !0),
      ($("solar").checked = db.settings.useSolarTime),
      ($(
        { early: "ziEarly", splitSame: "ziSame", split: "ziSplit" }[db.settings.ziRule] || "ziSplit",
      ).checked = !0);
    const cfg = syncCfg();
    ($("syncUnavailable").hidden = !inArtifact),
      ["ghOwner", "ghRepo", "ghToken", "ghRemember", "connectBtn"].forEach(
        (id) => ($(id).disabled = inArtifact),
      ),
      cfg &&
        (($("ghOwner").value = cfg.owner),
        ($("ghRepo").value = cfg.repo),
        ($("ghRemember").checked = cfg.remember),
        ($("ghToken").value = token ? "••••••••" : "")),
      ($("syncNowBtn").hidden = !cfg || inArtifact),
      ($("disconnectBtn").hidden = !cfg),
      ($("connectLbl").textContent = cfg ? "Save and sync" : "Connect and sync"),
      ($("wipeEverywhereBtn").hidden = !cfg || inArtifact);
    const m = ST.getMeta();
    ($("lastExport").textContent = m.lastExported
      ? `Last exported from this device: ${new Date(m.lastExported).toLocaleString()}.`
      : "Not exported from this device yet. Export now and then as a backup."),
      showSyncStatus();
  }
  function balText() {
    const v = +$("bal").value;
    $("balTxt").textContent = `${Math.round(v * 100)}% support${v === 0.5 ? " (default)" : ""}`;
  }
  function saveSchool() {
    const v = (n) => document.querySelector(`input[name=${n}]:checked`).value;
    commit(
      ST.setSettings(db, {
        snakeOrder: v("snake"),
        luckRound: v("lr"),
        starBase: v("sb"),
        balance: +$("bal").value,
        punishMode: v("pu"),
        siling: v("sl"),
        transform: v("tf"),
        climate: v("cl"),
      }),
    ),
      toast("School rules updated");
  }
  [
    "snEarth",
    "snMetal",
    "lrMin",
    "lrDays",
    "sbBoth",
    "sbYear",
    "sbDay",
    "puPairs",
    "puFull",
    "slOn",
    "slOff",
    "tfOn",
    "tfOff",
    "clAdd",
    "clTie",
  ].forEach((id) => ($(id).onchange = saveSchool)),
    ($("bal").oninput = balText),
    ($("bal").onchange = saveSchool);
  function saveChartSettings() {
    commit(
      ST.setSettings(db, {
        useSolarTime: $("solar").checked,
        ziRule: document.querySelector("input[name=zi]:checked").value,
      }),
    ),
      chartCache.clear();
  }
  ($("solar").onchange = saveChartSettings),
    ($("ziSplit").onchange = saveChartSettings),
    ($("ziEarly").onchange = saveChartSettings),
    ($("ziSame").onchange = saveChartSettings);
  async function doExport() {
    const text = ST.exportText(db),
      name = ST.exportName();
    let saved = !1;
    if (inArtifact)
      try {
        const dl = await window.claude.use("downloads");
        dl && (await dl.save({ filename: name, data: text }), (saved = !0));
      } catch {
        saved = !1;
      }
    else
      try {
        const url = URL.createObjectURL(new Blob([text], { type: "application/json" })),
          a = document.createElement("a");
        (a.href = url),
          (a.download = name),
          document.body.appendChild(a),
          a.click(),
          a.remove(),
          setTimeout(() => URL.revokeObjectURL(url), 2e3),
          (saved = !0);
      } catch {
        saved = !1;
      }
    saved
      ? ($("exportBox").hidden = !0)
      : (($("exportName").textContent = name), ($("exportText").value = text), ($("exportBox").hidden = !1)),
      ST.setMeta({ lastExported: Date.now() }),
      renderSettings(),
      backupMsg(
        saved ? `Exported ${people().length} people to ${name}.` : "Copy the text below to keep your backup.",
        "ok",
      );
  }
  function backupMsg(t, kind) {
    const s = $("backupStatus");
    (s.textContent = t), (s.className = "status " + (kind || "")), (s.hidden = !1);
  }
  let pendingImport = null;
  $("importFile").addEventListener("change", async () => {
    const f = $("importFile").files[0];
    if ((($("importFile").value = ""), !!f))
      try {
        const text = await f.text();
        (pendingImport = ST.parseImport(text)),
          ($("importInfo").textContent =
            `${f.name} holds ${pendingImport.count} ${pendingImport.count === 1 ? "person" : "people"}${pendingImport.skipped ? ` (${pendingImport.skipped} unreadable entries skipped)` : ""}. You have ${people().length} here.`),
          ($("importAsk").hidden = !1),
          ($("backupStatus").hidden = !0);
      } catch (e) {
        backupMsg(e.message, "err");
      }
  });
  function finishImport(mode) {
    pendingImport &&
      (commit(ST.importInto(db, pendingImport.db, mode)),
      chartCache.clear(),
      ($("importAsk").hidden = !0),
      backupMsg(
        `${mode === "replace" ? "Replaced with" : "Merged in"} the file. You now have ${people().length} people.`,
        "ok",
      ),
      toast("Import done"),
      (pendingImport = null));
  }
  let token = "",
    syncState = { kind: "off", text: "This device only" },
    syncTimer = null,
    syncing = !1,
    again = !1;
  function syncCfg() {
    const c = ST.getSyncConfig();
    return c && c.owner && c.repo ? c : null;
  }
  (function () {
    const c = syncCfg();
    token = c && c.token ? c.token : "";
  })();
  const deviceLabel = () => {
    const u = navigator.userAgent;
    return /iPhone/.test(u)
      ? "iPhone"
      : /iPad/.test(u)
        ? "iPad"
        : /Android/.test(u)
          ? "Android"
          : /Mac/.test(u)
            ? "Mac"
            : /Windows/.test(u)
              ? "Windows"
              : "a browser";
  };
  function setSync(kind, text) {
    (syncState = { kind, text }),
      ($("syncDot").className = "dot " + ({ ok: "ok", busy: "busy", err: "err" }[kind] || "")),
      $("syncBadge").classList.toggle("busy", kind === "busy"),
      $("syncNowBtn").classList.toggle("busy", kind === "busy"),
      ($("syncText").textContent =
        kind === "ok"
          ? "Synced"
          : kind === "busy"
            ? "Syncing…"
            : kind === "err"
              ? "Sync problem"
              : kind === "need"
                ? "Token needed"
                : "This device only"),
      showSyncStatus();
  }
  function showSyncStatus() {
    const el = $("syncStatus");
    if (el) {
      if (syncState.kind === "off") {
        el.hidden = !0;
        return;
      }
      (el.hidden = !1),
        (el.className =
          "status " +
          (syncState.kind === "err" || syncState.kind === "need"
            ? "err"
            : syncState.kind === "ok"
              ? "ok"
              : "")),
        (el.textContent = syncState.text);
    }
  }
  async function runSync() {
    const cfg = syncCfg();
    if (!(!cfg || inArtifact)) {
      if (!token) {
        setSync("need", "Paste your token above to sync on this device.");
        return;
      }
      if (syncing) {
        again = !0;
        return;
      }
      (syncing = !0), setSync("busy", "Syncing with GitHub…");
      try {
        const r = await ST.sync(db, Object.assign({}, cfg, { token }), void 0, deviceLabel()),
          changed = !ST.sameDb(r.db, db);
        (db = r.db),
          ST.saveDb(db),
          applyOptions(),
          calibrate(),
          changed && (chartCache.clear(), refreshView()),
          setSync(
            "ok",
            `Synced ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · ${people().length} people · ${cfg.owner}/${cfg.repo}`,
          );
      } catch (e) {
        setSync("err", e.message || "Sync failed."), e.code === "auth" && (token = "");
      } finally {
        (syncing = !1), again && ((again = !1), runSync());
      }
    }
  }
  function scheduleSync() {
    !syncCfg() || inArtifact || (clearTimeout(syncTimer), (syncTimer = setTimeout(runSync, 1200)));
  }
  function refreshView() {
    view.name === "list"
      ? renderList()
      : view.name === "profile"
        ? byId(view.id)
          ? renderProfile()
          : go("list")
        : view.name === "compare"
          ? renderComparePage()
          : view.name === "settings"
            ? renderSettings()
            : view.name === "today" && renderToday();
  }
  function connect() {
    const owner = $("ghOwner").value.trim(),
      repo = $("ghRepo").value.trim(),
      t = $("ghToken").value.trim();
    if (!/^[A-Za-z0-9-]{1,39}$/.test(owner))
      return setSync("err", "Enter your GitHub username (letters, numbers and dashes).");
    if (!/^[A-Za-z0-9._-]{1,100}$/.test(repo))
      return setSync("err", "Enter the name of your private data repo, for example bazi-data.");
    if ((t && t !== "••••••••" && (token = t), !token)) return setSync("need", "Paste your access token.");
    ST.setSyncConfig({ owner, repo, path: "profiles.json", token, remember: $("ghRemember").checked }),
      renderSettings(),
      runSync();
  }
  function disconnect() {
    ST.setSyncConfig(null), (token = ""), ($("ghToken").value = ""), setSync("off", ""), renderSettings();
  }
  document.addEventListener("click", (e) => {
    const open = e.target.closest("[data-open]");
    if (open) return go("profile", { id: open.dataset.open });
    const cell = e.target.closest("[data-cell]");
    if (cell) {
      const [pp, pt] = cell.dataset.cell.split("-");
      return showCell(pp, pt);
    }
    const node = e.target.closest(".wheel .node");
    if (node) return showElement(+node.dataset.el);
    const lk = e.target.closest("[data-luck]");
    if (lk)
      return (
        document.querySelectorAll("#tline .tchip").forEach((t) => t.classList.toggle("sel", t === lk)),
        showLuck(+lk.dataset.luck)
      );
    const lab = e.target.closest("#cmpLines g.lab");
    if (lab) return showLine(+lab.dataset.i);
    const yc = e.target.closest("[data-year]");
    if (yc) {
      (view.year = +yc.dataset.year), (view.month = null);
      const p = byId(view.id),
        { chart: c, reading: r } = chartOf(p);
      return (
        document
          .querySelectorAll("#ystrip .ychip")
          .forEach((b) => b.classList.toggle("sel", +b.dataset.year === view.year)),
        renderYearDetail(p, c, r)
      );
    }
    const mr = e.target.closest("[data-month]");
    if (mr) {
      const i = +mr.dataset.month;
      view.month = view.month === i ? null : i;
      const p = byId(view.id),
        { chart: c, reading: r } = chartOf(p);
      return renderMonths(c, r);
    }
    const pc = e.target.closest("[data-py]");
    if (pc) return showPairYear(+pc.dataset.py);
    const fb = e.target.closest("[data-fit]");
    if (fb) {
      const p = byId(view.id),
        yf = Object.assign({}, p.yearFit || {});
      yf[view.year] === fb.dataset.fit ? delete yf[view.year] : (yf[view.year] = fb.dataset.fit),
        commit(ST.upsert(db, { id: p.id, yearFit: yf }).db);
      const q = byId(view.id),
        { chart: c, reading: r } = chartOf(q);
      if ((renderYearDetail(q, c, r), renderAccuracy(q, c, r), yf[view.year] === fb.dataset.fit)) {
        const nb = document.querySelector(`.fitrow [data-fit="${fb.dataset.fit}"]`);
        nb && nb.classList.add("stamp");
      }
      return;
    }
    const rf = e.target.closest("[data-rfit]");
    if (rf) {
      tick();
      const p = byId(view.id);
      if (!p) return;
      const m = Object.assign({}, p.readFit || {}),
        k = rf.dataset.rfit;
      return (
        m[k] === rf.dataset.v ? delete m[k] : (m[k] = rf.dataset.v),
        commit(ST.upsert(db, { id: p.id, readFit: m }).db),
        rf.parentNode
          .querySelectorAll("button")
          .forEach((b) => b.setAttribute("aria-pressed", m[k] === b.dataset.v)),
        m[k] === rf.dataset.v && (rf.classList.remove("stamp"), rf.offsetWidth, rf.classList.add("stamp")),
        renderFitSummary(byId(view.id))
      );
    }
    const hr = e.target.closest("[data-hour]");
    if (hr) {
      const k = +hr.dataset.hour;
      return (view.hourSel = view.hourSel === k ? null : k), renderHours(byId(view.id));
    }
    const dy = e.target.closest("[data-day]");
    if (dy)
      return (
        (view.calSel = +dy.dataset.day),
        document.querySelectorAll("#cal button").forEach((b) => b.classList.toggle("sel", b === dy)),
        showDay(lastDays[view.calSel])
      );
    const rb = e.target.closest("[data-rel]");
    if (rb) {
      const cur = relGet(view.a, view.b) || {};
      return relSet(view.a, view.b, Object.assign({}, cur, { type: rb.dataset.rel })), renderCompare();
    }
    const ro = e.target.closest("[data-role]");
    if (ro) {
      const [k, w] = ro.dataset.role.split("-"),
        cur = relGet(view.a, view.b) || { type: "spouse" };
      return (
        (cur[k] = w === "none" ? null : w === "A" ? view.a : view.b),
        relSet(view.a, view.b, cur),
        renderCompare()
      );
    }
    const pr = e.target.closest("[data-pair]");
    if (pr) {
      (view.a = view.one), (view.b = pr.dataset.pair), (view.cmode = "pair");
      {
        const rk = pr.dataset.rank || "spouse",
          cur = relGet(view.a, view.b) || {};
        (cur.type = rk.startsWith("boss") ? "boss" : rk),
          rk === "bossMe" && (cur.boss = view.a),
          rk === "bossThem" && (cur.boss = view.b),
          relSet(view.a, view.b, cur);
      }
      return renderComparePage();
    }
    const a = e.target.closest("[data-act]");
    if (!a) return;
    const act = a.dataset.act;
    if (act === "yPrev" || act === "yNext") {
      (view.yearFrom += act === "yPrev" ? -12 : 12),
        (view.yearFrom = Math.max(1901, Math.min(2088, view.yearFrom))),
        (view.year < view.yearFrom || view.year > view.yearFrom + 11) &&
          (view.year = view.yearFrom + (act === "yPrev" ? 11 : 0)),
        (view.month = null);
      const p = byId(view.id),
        { chart: c, reading: r } = chartOf(p);
      return renderYears(p, c, r);
    }
    if (act === "saveYearNote") {
      const p = byId(view.id),
        yn = Object.assign({}, p.yearNotes || {}),
        v = $("yNote").value.trim();
      v ? (yn[view.year] = v) : delete yn[view.year], commit(ST.upsert(db, { id: p.id, yearNotes: yn }).db);
      const q = byId(view.id),
        { chart: c, reading: r } = chartOf(q);
      renderYears(q, c, r), toast(v ? `Note saved for ${view.year}` : `Note removed for ${view.year}`);
      return;
    }
    if (act === "report") return go("report", { id: view.id });
    if (act === "yearAhead") {
      go("report", { id: view.id });
      const y = $("yaSec");
      y && y.scrollIntoView && y.scrollIntoView({ block: "start" });
      return;
    }
    if (act === "calWest" || act === "calLunar") {
      if (act === "calWest" && lunarMode)
        try {
          $("date").value = lunarDate();
        } catch {}
      return setCal(act === "calLunar");
    }
    if (act === "saveEvents" || act === "clearEvents") {
      const p = byId(view.id),
        ye = Object.assign({}, p.yearEvents || {});
      if (act === "clearEvents") delete ye[view.year];
      else {
        const picked = [...document.querySelectorAll("#ydetail [data-ev]:checked")]
            .map((x) => x.dataset.ev)
            .filter((k) => k !== "none"),
          none = !!document.querySelector('#ydetail [data-ev="none"]:checked');
        if (!picked.length && !none) {
          toast('Tick what happened, or "Nothing major happened"', "err");
          return;
        }
        ye[view.year] = picked;
      }
      commit(ST.upsert(db, { id: p.id, yearEvents: ye }).db);
      const q = byId(view.id),
        { chart: c, reading: r } = chartOf(q);
      renderYears(q, c, r),
        renderAccuracy(q, c, r),
        toast(act === "clearEvents" ? `Cleared ${view.year}` : `Saved what happened in ${view.year}`);
      return;
    }
    if (act === "useHour" || act === "clearHour") {
      const p = byId(view.id),
        t = act === "useHour" ? a.dataset.time : null;
      return (
        commit(ST.upsert(db, { id: p.id, time: t, timeEstimated: !!t }).db),
        (view.hourSel = null),
        toast(t ? `Using ${t} as an estimate` : "Birth time set back to unknown"),
        renderProfile()
      );
    }
    if (act === "calPrev" || act === "calNext") {
      let m = view.calM + (act === "calNext" ? 1 : -1),
        y = view.calY;
      m < 1 && ((m = 12), y--),
        m > 12 && ((m = 1), y++),
        (view.calM = m),
        (view.calY = y),
        (view.calSel = null);
      const { chart: c, reading: r } = chartOf(byId(view.id));
      return renderCalendar(c, r);
    }
    if (act === "runCheck") return runCheck();
    if (act === "install") {
      installEvt &&
        (installEvt.prompt(),
        installEvt.userChoice.finally(() => {
          (installEvt = null), ($("installBtn").hidden = !0);
        }));
      return;
    }
    if (act === "closeInfo" && a.closest("#hours")) return (view.hourSel = null), renderHours(byId(view.id));
    if (act === "closeInfo" && a.closest("#dayInfo")) {
      (view.calSel = null),
        document.querySelectorAll("#cal button.sel").forEach((b) => b.classList.remove("sel")),
        ($("dayInfo").hidden = !0);
      return;
    }
    if (act === "backToProfile") return go("profile", { id: view.id });
    if (act === "saveReport") return saveReport();
    if (act === "askOpen") {
      tick(), drawAskBar(), ($("askBar").hidden = !1), enter($("askBar"));
      return;
    }
    if (act === "askClear") return (chatLog.length = 0), drawChat();
    if (act === "tourNext") return tourAt >= TOUR.length - 1 ? endTour() : (tourAt++, tourStep());
    if (act === "tourBack") return (tourAt = Math.max(0, tourAt - 1)), tourStep();
    if (act === "tourEnd") return endTour();
    if (act === "tourAgain") {
      const p0 = people()[0];
      return p0
        ? (go("profile", { id: p0.id }), startTour())
        : toast("Add a person first, then the tour walks through their chart", "err");
    }
    if (act === "printReport") {
      try {
        window.print();
      } catch {}
      return;
    }
    if (act === "modePair" || act === "modeAll")
      return (view.cmode = act === "modeAll" ? "all" : "pair"), renderComparePage();
    if (act === "closeInfo" && a.closest(".mdetail")) {
      view.month = null;
      const p = byId(view.id),
        { chart: c, reading: r } = chartOf(p);
      return renderMonths(c, r);
    }
    if (act === "closeInfo") {
      if (
        ((a.closest(".info").hidden = !0),
        clearLit(),
        document
          .querySelectorAll(".tchip.sel, #cmpLines g.lab.sel")
          .forEach((x) => x.classList.remove("sel")),
        a.closest("#wheelInfo") && lastReading)
      ) {
        const { c, r } = lastReading,
          cnt = [0, 0, 0, 0, 0];
        c.pillars.forEach((x) => {
          x && (cnt[E.STEMS[x.stem].el]++, cnt[E.BRANCHES[x.branch].el]++);
        }),
          drawWheel(c, r, cnt, null);
      }
      return;
    }
    if (
      (act === "add" && openEdit(null),
      act === "cancelEdit" &&
        (view.editId && byId(view.editId) ? go("profile", { id: view.editId }) : go("list")),
      act === "toList" && go("list"),
      act === "editThis" && openEdit(view.id),
      act === "compareThis")
    ) {
      const other = people().find((p) => p.id !== view.id);
      go("compare", { a: view.id, b: other ? other.id : null });
    }
    if (
      (act === "askDelete" &&
        (($("delName").textContent = byId(view.editId).nick), ($("delConfirm").hidden = !1)),
      act === "noDelete" && ($("delConfirm").hidden = !0),
      act === "doDelete")
    ) {
      const nk = byId(view.editId).nick;
      commit(ST.remove(db, view.editId)), go("list"), toast(`Deleted ${nk}`);
    }
    if ((act === "swap" && (([view.a, view.b] = [view.b, view.a]), renderComparePage()), act === "samples")) {
      let d = db;
      (d = ST.upsert(d, {
        nick: "Sample A (invented)",
        date: "1988-08-08",
        time: "08:08",
        gender: "M",
        place: { name: "Kuala Lumpur", zone: "Asia/Kuala_Lumpur", lon: 101.69 },
        notes: "Invented example. Delete when you add real people.",
      }).db),
        (d = ST.upsert(d, {
          nick: "Sample B (invented)",
          date: "1990-05-17",
          time: "14:30",
          gender: "F",
          place: { name: "Kuala Lumpur", zone: "Asia/Kuala_Lumpur", lon: 101.69 },
          notes: "Invented example. Delete when you add real people.",
        }).db),
        commit(d),
        renderList(),
        toast("Added two invented samples");
    }
    if ((act === "export" && doExport(), act === "copyExport")) {
      const ta = $("exportText");
      navigator.clipboard &&
        navigator.clipboard
          .writeText(ta.value)
          .then(() => backupMsg("Copied. Paste it into a new file and save it with the name shown.", "ok"))
          .catch(() => {
            ta.select(), backupMsg("Select all the text and copy it.", "");
          }),
        navigator.clipboard || ta.select();
    }
    act === "importMerge" && finishImport("merge"),
      act === "importReplace" && finishImport("replace"),
      act === "importCancel" && ((pendingImport = null), ($("importAsk").hidden = !0)),
      act === "connect" && connect(),
      act === "syncNow" &&
        runSync().then(() => {
          syncState.kind === "ok"
            ? toast("Synced with GitHub")
            : syncState.kind === "err" && toast(syncState.text, "err");
        }),
      act === "disconnect" && disconnect(),
      act === "askWipe" && ($("wipeAsk").hidden = !1),
      act === "noWipe" && ($("wipeAsk").hidden = !0),
      act === "wipeEverywhere" &&
        (commit(ST.removeAll(db)),
        chartCache.clear(),
        ($("wipeAsk").hidden = !0),
        runSync(),
        backupMsg("All profiles deleted here and in the synced file.", "ok"),
        renderSettings()),
      act === "wipeDevice" &&
        (ST.setSyncConfig(null),
        (token = ""),
        ST.wipeLocal(),
        (db = ST.emptyDb()),
        chartCache.clear(),
        setSync("off", ""),
        ($("wipeAsk").hidden = !0),
        renderSettings(),
        backupMsg("All data removed from this device, and sync disconnected here.", "ok"));
  }),
    document.addEventListener("visibilitychange", () => {
      document.visibilityState === "visible" && scheduleSync();
    }),
    window.addEventListener("focus", scheduleSync),
    window.addEventListener("online", scheduleSync),
    setInterval(() => {
      document.visibilityState !== "hidden" && runSync();
    }, 300 * 1e3),
    document.addEventListener("change", (e) => {
      const cb = e.target.closest && e.target.closest("#ydetail [data-ev]");
      if (!(!cb || !cb.checked))
        if (cb.dataset.ev === "none")
          document
            .querySelectorAll('#ydetail [data-ev]:not([data-ev="none"])')
            .forEach((x) => (x.checked = !1));
        else {
          const n = document.querySelector('#ydetail [data-ev="none"]');
          n && (n.checked = !1);
        }
    });
  let installEvt = null;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(), (installEvt = e), ($("installBtn").hidden = !1);
  }),
    window.addEventListener("appinstalled", () => {
      (installEvt = null), ($("installBtn").hidden = !0), toast("Installed on this device");
    });
  function renderInstall() {
    const standalone = (() => {
      try {
        return matchMedia("(display-mode: standalone)").matches || navigator.standalone === !0;
      } catch {
        return !1;
      }
    })();
    ($("installArt").hidden = !inArtifact),
      ($("installBox").hidden = inArtifact),
      ($("installed").hidden = !standalone),
      ($("installSteps").hidden = standalone);
  }
  if (!inArtifact && "serviceWorker" in navigator && location.protocol === "https:")
    try {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    } catch {}
  if (window.BAZI_LANG === "en") {
    const CJK = /[㐀-鿿]/,
      PY = {};
    E.STEMS.forEach((s) => (PY[s.zh] = s.py)), E.BRANCHES.forEach((b) => (PY[b.zh] = b.py));
    const userText = () =>
        db.profiles
          .flatMap((p) => [p.nick, p.place, p.notes].concat(Object.values(p.yearNotes || {})))
          .filter((t) => t && CJK.test(t))
          .sort((a, b) => b.length - a.length),
      strip = (t) =>
        t
          .replace(/\s*·\s*(?=[㐀-鿿]+\s*$)|(?<=[㐀-鿿])\s*·\s*(?=[㐀-鿿])/g, " ")
          .replace(/^(\s*[㐀-鿿]+)\s*·\s*/, "$1 ")
          .replace(/\s*·\s*$/, "")
          .replace(/[㐀-鿿·，：；、（）]+/g, (run) => {
            const c = [...run.replace(/[·，：；、（）]/g, "")];
            if (!c.length) return run === "·" ? run : " "; // a lone separator dot is English punctuation too
            return c.every((x) => PY[x]) ? " " + c.map((x) => PY[x]).join(" ") + " " : " ";
          })
          .replace(/\(\s*\)|\[\s*\]/g, "")
          .replace(/\(\s+/g, "(")
          .replace(/\s+([,.:;)!?])/g, "$1")
          .replace(/\b(\w+(?: \w+)?) \1\b/g, "$1")
          .replace(/:\s*:/g, ":")
          .replace(/ {2,}/g, " "),
      enText = (t) => {
        if (!CJK.test(t) || [...t.replace(/\s/g, "")].every((x) => PY[x])) return t;
        const keep = userText().filter((u) => t.includes(u)),
          lead = /^\s/.test(t) ? " " : "",
          trail = /\s$/.test(t) ? " " : "",
          out = keep.length
            ? t
                .split(new RegExp(`(${keep.map((u) => u.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`))
                .map((s) => (keep.includes(s) ? s : strip(s)))
                .join("")
            : strip(t);
        return out.trim() ? lead + out.trim() + trail : out.trim();
      },
      skip = (n) =>
        n.parentElement && n.parentElement.closest(".han, .glyph, .keep, script, style, textarea"),
      fix = (root) => {
        const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        for (let n = w.nextNode(); n; n = w.nextNode())
          if (!skip(n)) {
            const v = enText(n.nodeValue);
            v !== n.nodeValue && (n.nodeValue = v);
          }
        (root.querySelectorAll ? root.querySelectorAll("[title], [aria-label], [placeholder]") : []).forEach(
          (el) =>
            ["title", "aria-label", "placeholder"].forEach((a) => {
              const v = el.getAttribute(a);
              v && CJK.test(v) && el.setAttribute(a, enText(v));
            }),
        );
      };
    fix(document.body),
      (document.title = enText(document.title)),
      new MutationObserver((ms) =>
        ms.forEach((m) =>
          m.type === "characterData"
            ? !skip(m.target) &&
              CJK.test(m.target.nodeValue) &&
              (m.target.nodeValue = enText(m.target.nodeValue))
            : m.addedNodes.forEach((n) =>
                n.nodeType === 3
                  ? !skip(n) && (n.nodeValue = enText(n.nodeValue))
                  : n.nodeType === 1 && fix(n),
              ),
        ),
      ).observe(document.body, { childList: !0, subtree: !0, characterData: !0 });
  }
  function drawModes() {
    const m = window.getMode ? window.getMode() : "auto";
    document
      .querySelectorAll("#modeSeg [data-mode]")
      .forEach((b) => b.setAttribute("aria-pressed", b.dataset.mode === m));
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("#modeSeg [data-mode]");
    !b || !window.setMode || (tick(), window.setMode(b.dataset.mode), drawModes());
  }),
    (() => {
      let t = new Date(document.lastModified);
      const now = Date.now();
      (location.protocol !== "https:" || isNaN(t) || Math.abs(now - t) < 6e4) &&
        (t = new Date(1793374969375));
      const p = (n) => String(n).padStart(2, "0"),
        M = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      $("updated").textContent =
        window.BAZI_LANG === "zh"
          ? `最后更新：${t.getFullYear()}年${t.getMonth() + 1}月${t.getDate()}日 ${p(t.getHours())}:${p(t.getMinutes())}`
          : `Last updated on ${p(t.getHours())}:${p(t.getMinutes())} ${t.getDate()} ${M[t.getMonth()]} ${t.getFullYear()}`;
    })(),
    drawModes(),
    document
      .querySelectorAll("[data-setlang]")
      .forEach((a) => a.setAttribute("aria-pressed", a.dataset.setlang === (window.BAZI_LANG || "mix"))),
    document.addEventListener("click", (e) => {
      const b = e.target.closest && e.target.closest("[data-setlang]");
      if (b) {
        try {
          localStorage.setItem("bazi.lang.v1", b.dataset.setlang);
        } catch {}
        location.reload();
      }
    }),
    applyOptions(),
    calibrate(),
    ST.storageWorks() || ($("storageWarn").hidden = !1),
    syncCfg() &&
      !inArtifact &&
      (token ? runSync() : setSync("need", "Paste your token in Settings to sync on this device.")),
    go("list");
})();
