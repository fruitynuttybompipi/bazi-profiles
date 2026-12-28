(function () {
  ["gesturestart", "gesturechange"].forEach(function (t) {
    document.addEventListener(
      t,
      function (e) {
        e.preventDefault();
      },
      { passive: !1 },
    );
  });
  var EL_INK =
      ';--wood:var(--ink);--fire:var(--ink);--earth:var(--ink);--metal:var(--ink);--water:var(--ink);--wood-bg:var(--surface);--fire-bg:var(--surface);--earth-bg:var(--surface);--metal-bg:var(--surface);--water-bg:var(--surface);--std:var(--ink);--std-soft:var(--surface);--good:var(--ink);--good-soft:var(--surface);--warn-soft:var(--surface);--bad-soft:var(--surface);--accent-soft:color-mix(in srgb,var(--accent) 10%,var(--surface));--hl:var(--ink);--r-card:2px;--r-ctl:2px;--r-pill:2px;--display:"Young Serif","Songti SC","Noto Serif SC","STSong","SimSun",serif;--body:"Barlow",-apple-system,"PingFang SC","Noto Sans SC","Segoe UI",sans-serif;--han:"Songti SC","Noto Serif SC","STSong","SimSun",serif',
    THEMES = {
      almanac: [
        "--bg:#efe5cc;--surface:#f8f1de;--ink:#1b1812;--muted:#5c533f;--line:#cdbf9d;--accent:#b0291a;--warn:#8a5a08;--bad:#6f6550;color-scheme:light" +
          EL_INK,
        "--bg:#16130e;--surface:#211c14;--ink:#f0e6cc;--muted:#b3a687;--line:#3d3526;--accent:#ee6c54;--warn:#e2b24c;--bad:#a69a7e;color-scheme:dark" +
          EL_INK,
      ],
    },
    ACCENTS = (window.BAZI_ACCENTS = {}),
    AKEY = "bazi.accent.v1",
    MKEY = "bazi.mode.v1",
    st = document.createElement("style");
  document.currentScript.parentNode.insertBefore(st, document.currentScript);
  var mode = "auto";
  try {
    mode = localStorage.getItem(MKEY) || "auto";
  } catch {}
  function paint() {
    var T = THEMES[window.BAZI_ACCENT];
    mode === "light" || mode === "dark"
      ? document.documentElement.setAttribute("data-theme", mode)
      : document.documentElement.removeAttribute("data-theme"),
      (st.textContent =
        ":root{" +
        T[0] +
        '}@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){' +
        T[1] +
        '}}:root[data-theme="dark"]{' +
        T[1] +
        "}");
    var mt = document.querySelector('meta[name="theme-color"]');
    mt && (mt.content = window.isDarkLook() ? "#16130e" : "#efe5cc");
  }
  (window.setAccent = function (k, save) {
    if (((window.BAZI_ACCENT = "almanac"), paint(), save !== !1))
      try {
        localStorage.setItem(AKEY, window.BAZI_ACCENT);
      } catch {}
  }),
    (window.getMode = function () {
      return mode;
    }),
    (window.setMode = function (m) {
      mode = ["light", "dark"].includes(m) ? m : "auto";
      try {
        localStorage.setItem(MKEY, mode);
      } catch {}
      paint();
    }),
    (window.isDarkLook = function () {
      if (mode === "dark") return !0;
      if (mode === "light") return !1;
      try {
        return matchMedia("(prefers-color-scheme: dark)").matches;
      } catch {
        return !1;
      }
    });
  var acc = null;
  try {
    acc = localStorage.getItem(AKEY);
  } catch {}
  window.setAccent("almanac", !1);
  var KEY = "bazi.lang.v1",
    lang = null;
  try {
    lang = localStorage.getItem(KEY);
  } catch {}
  function boot(l) {
    (window.BAZI_LANG = l),
      (document.documentElement.lang = l === "zh" ? "zh-Hans" : "en"),
      l === "zh" && (document.title = "八字档案");
    var tpl = document.getElementById(l === "zh" ? "tpl-zh" : "tpl-mix");
    !tpl.content.childNodes.length && tpl.dataset.src
      ? fetch(tpl.dataset.src)
          .then(function (r) {
            if (!r.ok) throw r.status;
            return r.text();
          })
          .then(function (t) {
            (tpl.innerHTML = t), start(tpl);
          })
          .catch(function () {
            document.body.insertAdjacentHTML(
              "beforeend",
              '<p style="padding:24px;text-align:center">中文版本无法加载，请联网后刷新。 Could not load the Chinese version: go online and reload.</p>',
            );
          })
      : start(tpl);
  }
  function start(tpl) {
    var frag = tpl.content.cloneNode(!0);
    frag.querySelectorAll("script").forEach(function (s) {
      var n = document.createElement("script");
      (n.textContent = s.textContent), s.parentNode.replaceChild(n, s);
    }),
      document.body.appendChild(frag);
  }
  if (lang === "mix" || lang === "en" || lang === "zh") return boot(lang);
  var pick = document.getElementById("langPick");
  (pick.hidden = !1),
    pick.addEventListener("click", function (e) {
      var b = e.target.closest("[data-pick]");
      if (b) {
        try {
          localStorage.setItem(KEY, b.dataset.pick);
        } catch {}
        pick.remove(), boot(b.dataset.pick);
      }
    });
})();
