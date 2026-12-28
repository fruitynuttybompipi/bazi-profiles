(function (root, factory) {
  typeof module == "object" && module.exports ? (module.exports = factory()) : (root.BaziStore = factory());
})(typeof self < "u" ? self : this, function () {
  "use strict";
  const KEY_DB = "bazi.profiles.v1",
    KEY_SYNC = "bazi.sync.v1",
    KEY_META = "bazi.meta.v1",
    mem = {};
  let storageOk = !0;
  function lsGet(k) {
    try {
      const v = localStorage.getItem(k);
      return v === null ? (k in mem ? mem[k] : null) : v;
    } catch {
      return (storageOk = !1), k in mem ? mem[k] : null;
    }
  }
  function lsSet(k, v) {
    mem[k] = v;
    try {
      return localStorage.setItem(k, v), !0;
    } catch {
      return (storageOk = !1), !1;
    }
  }
  function lsDel(k) {
    delete mem[k];
    try {
      localStorage.removeItem(k);
    } catch {
      storageOk = !1;
    }
  }
  const parse = (s, d) => {
      try {
        return s ? JSON.parse(s) : d;
      } catch {
        return d;
      }
    },
    normSettings = (x) => {
      x = x && typeof x == "object" ? x : {};
      const bal = Number(x.balance);
      return {
        ziRule: ["early", "splitSame"].includes(x.ziRule) ? x.ziRule : "split",
        useSolarTime: !!x.useSolarTime,
        snakeOrder: x.snakeOrder === "metal" ? "metal" : "earth",
        luckRound: x.luckRound === "days" ? "days" : "minute",
        balance: Number.isFinite(bal) ? Math.min(0.6, Math.max(0.4, Math.round(bal * 100) / 100)) : 0.5,
        starBase: ["year", "day"].includes(x.starBase) ? x.starBase : "both",
        punishMode: x.punishMode === "full" ? "full" : "pairs",
        siling: x.siling === "off" ? "off" : "on",
        transform: x.transform === "off" ? "off" : "on",
        climate: x.climate === "tiebreak" ? "tiebreak" : "add",
        updatedAt: Number(x.updatedAt) || 0,
      };
    },
    emptyDb = () => ({ schema: 1, profiles: [], settings: normSettings({}) }),
    newId = () => "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
    clean = (s) => String(s ?? "");
  function normProfile(p) {
    if (!p || typeof p != "object" || typeof p.id != "string" || !/^[\w-]{1,64}$/.test(p.id)) return null;
    const updatedAt = Number(p.updatedAt) || 0;
    if (p.deleted) return { id: p.id, deleted: !0, updatedAt };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(p.date || "")) return null;
    const time = /^\d{2}:\d{2}$/.test(p.time || "") ? p.time : null,
      place =
        p.place && typeof p.place == "object"
          ? {
              name: clean(p.place.name).slice(0, 60),
              zone: clean(p.place.zone).slice(0, 60) || "Asia/Kuala_Lumpur",
              lon:
                Number.isFinite(+p.place.lon) && p.place.lon !== null && p.place.lon !== ""
                  ? +p.place.lon
                  : null,
            }
          : { name: "Kuala Lumpur", zone: "Asia/Kuala_Lumpur", lon: 101.69 },
      yearNotes = {};
    p.yearNotes &&
      typeof p.yearNotes == "object" &&
      Object.keys(p.yearNotes)
        .filter((k) => /^\d{4}$/.test(k) && +k >= 1901 && +k <= 2100)
        .sort()
        .slice(0, 200)
        .forEach((k) => {
          const v = clean(p.yearNotes[k]).trim().slice(0, 500);
          v && (yearNotes[k] = v);
        });
    const out = {
      id: p.id,
      nick: clean(p.nick).trim().slice(0, 30) || "Unnamed",
      date: p.date,
      time,
      gender: p.gender === "F" ? "F" : "M",
      place,
      notes: clean(p.notes).slice(0, 2e3),
      createdAt: Number(p.createdAt) || updatedAt,
      updatedAt,
    };
    Object.keys(yearNotes).length && (out.yearNotes = yearNotes);
    const yearFit = {};
    p.yearFit &&
      typeof p.yearFit == "object" &&
      Object.keys(p.yearFit)
        .filter(
          (k) =>
            /^\d{4}$/.test(k) && +k >= 1901 && +k <= 2100 && ["fit", "partly", "miss"].includes(p.yearFit[k]),
        )
        .sort()
        .slice(0, 200)
        .forEach((k) => (yearFit[k] = p.yearFit[k])),
      Object.keys(yearFit).length && (out.yearFit = yearFit);
    const readFit = {};
    p.readFit &&
      typeof p.readFit == "object" &&
      Object.keys(p.readFit)
        .filter(
          (k) =>
            /^(personality|work|money|love|health):[a-z0-9-]{1,12}$/.test(k) &&
            ["y", "n"].includes(p.readFit[k]),
        )
        .slice(0, 300)
        .forEach((k) => (readFit[k] = p.readFit[k])),
      Object.keys(readFit).length && (out.readFit = readFit);
    const AREA = ["career", "money", "love", "move", "study", "health", "family"],
      yearEvents = {};
    return (
      p.yearEvents &&
        typeof p.yearEvents == "object" &&
        Object.keys(p.yearEvents)
          .filter((k) => /^\d{4}$/.test(k) && +k >= 1901 && +k <= 2100 && Array.isArray(p.yearEvents[k]))
          .sort()
          .slice(0, 200)
          .forEach((k) => (yearEvents[k] = [...new Set(p.yearEvents[k].filter((x) => AREA.includes(x)))])),
      Object.keys(yearEvents).length && (out.yearEvents = yearEvents),
      p.timeEstimated && time && (out.timeEstimated = !0),
      out
    );
  }
  function normDb(d) {
    const out = emptyDb();
    if (!d || typeof d != "object") return out;
    const seen = new Map();
    return (
      (Array.isArray(d.profiles) ? d.profiles : []).forEach((x) => {
        const p = normProfile(x);
        p && (!seen.has(p.id) || seen.get(p.id).updatedAt < p.updatedAt) && seen.set(p.id, p);
      }),
      (out.profiles = [...seen.values()]),
      d.settings && typeof d.settings == "object" && (out.settings = normSettings(d.settings)),
      out
    );
  }
  function merge(a, b) {
    (a = normDb(a)), (b = normDb(b));
    const map = new Map();
    a.profiles.concat(b.profiles).forEach((p) => {
      const cur = map.get(p.id);
      (!cur || p.updatedAt > cur.updatedAt || (p.updatedAt === cur.updatedAt && p.deleted && !cur.deleted)) &&
        map.set(p.id, p);
    });
    const settings = b.settings.updatedAt > a.settings.updatedAt ? b.settings : a.settings;
    return {
      schema: 1,
      profiles: [...map.values()].sort(
        (x, y) => (x.createdAt || 0) - (y.createdAt || 0) || (x.id < y.id ? -1 : 1),
      ),
      settings,
    };
  }
  const canon = (d) =>
      JSON.stringify(
        normDb(d)
          .profiles.slice()
          .sort((x, y) => (x.id < y.id ? -1 : 1)),
      ) + JSON.stringify(normDb(d).settings),
    sameDb = (a, b) => canon(a) === canon(b),
    live = (d) => d.profiles.filter((p) => !p.deleted);
  function loadDb() {
    return normDb(parse(lsGet(KEY_DB), null));
  }
  function saveDb(d) {
    return lsSet(KEY_DB, JSON.stringify(normDb(d)));
  }
  function upsert(d, fields, now = Date.now()) {
    const db = normDb(d),
      id = fields.id || newId(),
      old = db.profiles.find((p2) => p2.id === id),
      p = normProfile(
        Object.assign({}, old && !old.deleted ? old : {}, fields, {
          id,
          updatedAt: Math.max(now, old ? old.updatedAt + 1 : 0),
          createdAt: old && old.createdAt ? old.createdAt : now,
        }),
      );
    if (!p) throw new Error("Profile is missing a valid date.");
    return (db.profiles = db.profiles.filter((x) => x.id !== id).concat([p])), { db, id };
  }
  function remove(d, id, now = Date.now()) {
    const db = normDb(d),
      old = db.profiles.find((p) => p.id === id);
    return (
      (db.profiles = db.profiles
        .filter((x) => x.id !== id)
        .concat([{ id, deleted: !0, updatedAt: Math.max(now, old ? old.updatedAt + 1 : 0) }])),
      db
    );
  }
  function removeAll(d, now = Date.now()) {
    const db = normDb(d);
    return (
      (db.profiles = db.profiles.map((p) => ({
        id: p.id,
        deleted: !0,
        updatedAt: Math.max(now, p.updatedAt + 1),
      }))),
      db
    );
  }
  function setSettings(d, s, now = Date.now()) {
    const db = normDb(d);
    return (
      (db.settings = normSettings(
        Object.assign({}, db.settings, s, { updatedAt: Math.max(now, db.settings.updatedAt + 1) }),
      )),
      db
    );
  }
  function wipeLocal() {
    lsDel(KEY_DB), lsDel(KEY_META);
  }
  function exportText(d) {
    const db = normDb(d);
    return JSON.stringify(
      {
        app: "bazi-profiles",
        schema: 1,
        exportedAt: new Date().toISOString(),
        profiles: db.profiles,
        settings: db.settings,
      },
      null,
      2,
    );
  }
  function exportName(date = new Date()) {
    const p = (n) => String(n).padStart(2, "0");
    return `bazi-profiles-${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}.json`;
  }
  function parseImport(text) {
    let raw;
    try {
      raw = JSON.parse(text);
    } catch {
      throw new Error("That file is not valid JSON.");
    }
    if (!raw || !Array.isArray(raw.profiles))
      throw new Error("That file has no profiles list. Use a file exported from this app.");
    const db = normDb(raw);
    return { db, count: live(db).length, skipped: raw.profiles.length - db.profiles.length };
  }
  function importInto(local, incoming, mode) {
    return merge(mode === "replace" ? removeAll(local) : local, incoming);
  }
  function getMeta() {
    return parse(lsGet(KEY_META), {}) || {};
  }
  function setMeta(m) {
    lsSet(KEY_META, JSON.stringify(Object.assign(getMeta(), m)));
  }
  function getSyncConfig() {
    const c = parse(lsGet(KEY_SYNC), null);
    return c && typeof c == "object"
      ? {
          owner: clean(c.owner),
          repo: clean(c.repo),
          path: clean(c.path) || "profiles.json",
          branch: clean(c.branch),
          token: clean(c.token),
          remember: !!c.remember,
        }
      : null;
  }
  function setSyncConfig(c) {
    if (!c) {
      lsDel(KEY_SYNC);
      return;
    }
    const save = {
      owner: c.owner,
      repo: c.repo,
      path: c.path || "profiles.json",
      branch: c.branch || "",
      remember: !!c.remember,
    };
    c.remember && (save.token = c.token), lsSet(KEY_SYNC, JSON.stringify(save));
  }
  function b64encode(str) {
    if (typeof Buffer < "u" && typeof window > "u") return Buffer.from(str, "utf8").toString("base64");
    const bytes = new TextEncoder().encode(str);
    let bin = "";
    for (let i = 0; i < bytes.length; i += 32768)
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
    return btoa(bin);
  }
  function b64decode(b64) {
    const s = b64.replace(/\s/g, "");
    if (typeof Buffer < "u" && typeof window > "u") return Buffer.from(s, "base64").toString("utf8");
    const bin = atob(s),
      bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  class SyncError extends Error {
    constructor(code, message) {
      super(message), (this.code = code);
    }
  }
  function explain(status, body) {
    return status === 401
      ? new SyncError("auth", "GitHub rejected the token. Check it has not expired and paste it again.")
      : status === 403
        ? /rate limit/i.test(body)
          ? new SyncError("rate", "GitHub rate limit reached. Try again in a few minutes.")
          : new SyncError(
              "perm",
              'The token cannot write to this repo. Give it "Contents: Read and write" on the data repo.',
            )
        : status === 404
          ? new SyncError(
              "notfound",
              "Repo not found. Check the owner and repo name, and that the token includes this repo.",
            )
          : new SyncError("http", `GitHub answered ${status}. Try again later.`);
  }
  function client(cfg, fetchFn) {
    const f = fetchFn || (typeof fetch < "u" ? fetch.bind(globalThis) : null),
      base = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${cfg.path.split("/").map(encodeURIComponent).join("/")}`,
      headers = {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${cfg.token}`,
        "X-GitHub-Api-Version": "2022-11-28",
      };
    async function get() {
      let r;
      try {
        r = await f(
          base +
            (cfg.branch ? `?ref=${encodeURIComponent(cfg.branch)}` : "") +
            (cfg.branch ? "&" : "?") +
            "t=" +
            Date.now(),
          { headers, cache: "no-store" },
        );
      } catch {
        throw new SyncError("network", "Could not reach GitHub. Check your connection.");
      }
      if (r.status === 404) {
        let repoOk = !1;
        try {
          repoOk = (
            await f(
              `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}`,
              { headers },
            )
          ).ok;
        } catch {}
        if (repoOk) return { db: null, sha: null };
        throw explain(404, "");
      }
      if (!r.ok) throw explain(r.status, await r.text().catch(() => ""));
      const j = await r.json();
      let data;
      try {
        data = JSON.parse(b64decode(j.content || ""));
      } catch {
        throw new SyncError(
          "corrupt",
          "The profiles file on GitHub is not valid JSON. Fix or delete it in the repo.",
        );
      }
      return { db: normDb(data), sha: j.sha };
    }
    async function put(db, sha, message) {
      const body = { message, content: b64encode(exportText(db)) };
      sha && (body.sha = sha), cfg.branch && (body.branch = cfg.branch);
      let r;
      try {
        r = await f(base, {
          method: "PUT",
          headers: Object.assign({ "Content-Type": "application/json" }, headers),
          body: JSON.stringify(body),
        });
      } catch {
        throw new SyncError("network", "Could not reach GitHub. Check your connection.");
      }
      if (r.status === 409 || r.status === 422) return { conflict: !0 };
      if (!r.ok) throw explain(r.status, await r.text().catch(() => ""));
      const j = await r.json();
      return { sha: j.content && j.content.sha };
    }
    return { get, put };
  }
  async function sync(local, cfg, fetchFn, deviceLabel = "a device") {
    const gh = client(cfg, fetchFn);
    for (let attempt = 0; attempt < 3; attempt++) {
      const remote = await gh.get(),
        merged = remote.db ? merge(local, remote.db) : normDb(local),
        pulled = remote.db ? !sameDb(merged, local) : !1;
      if (remote.db && sameDb(merged, remote.db)) return { db: merged, pushed: !1, pulled };
      const n = live(merged).length;
      if (
        !(await gh.put(merged, remote.sha, `Update ${n} profile${n === 1 ? "" : "s"} from ${deviceLabel}`))
          .conflict
      )
        return { db: merged, pushed: !0, pulled };
      local = merged;
    }
    throw new SyncError(
      "conflict",
      "Another device kept saving at the same time. Tap Sync now to try again.",
    );
  }
  return {
    SCHEMA: 1,
    emptyDb,
    newId,
    normProfile,
    normDb,
    merge,
    sameDb,
    live,
    loadDb,
    saveDb,
    upsert,
    remove,
    removeAll,
    setSettings,
    wipeLocal,
    exportText,
    exportName,
    parseImport,
    importInto,
    getMeta,
    setMeta,
    getSyncConfig,
    setSyncConfig,
    b64encode,
    b64decode,
    client,
    sync,
    SyncError,
    storageWorks: () => {
      lsGet(KEY_DB);
      try {
        localStorage.setItem("bazi.t", "1"), localStorage.removeItem("bazi.t");
      } catch {
        storageOk = !1;
      }
      return storageOk;
    },
  };
});
