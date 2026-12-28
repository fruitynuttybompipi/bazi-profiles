(function (root, factory) {
  typeof module == "object" && module.exports
    ? (module.exports = factory(require("./engine.js")))
    : (root.BaziRules = factory(root.BaziEngine));
})(typeof self < "u" ? self : this, function (E) {
  "use strict";
  const S = E.STEMS,
    B = E.BRANCHES,
    EL = E.ELEMENTS,
    EL_ZH = ["木", "火", "土", "金", "水"],
    GOD_ZH = {
      F: "比肩",
      RW: "劫财",
      EG: "食神",
      HO: "伤官",
      IW: "偏财",
      DW: "正财",
      SK: "七杀",
      DO: "正官",
      IR: "偏印",
      DR: "正印",
    },
    GROUP_OF = {
      F: "Peer",
      RW: "Peer",
      EG: "Output",
      HO: "Output",
      IW: "Wealth",
      DW: "Wealth",
      SK: "Officer",
      DO: "Officer",
      IR: "Resource",
      DR: "Resource",
    },
    GROUP_ZH = { Peer: "比劫", Output: "食伤", Wealth: "财星", Officer: "官杀", Resource: "印星" },
    PAL = {
      year: { name: "year", life: "family background and social circle" },
      month: { name: "month", life: "career and parents" },
      day: { name: "day", life: "yourself and your partner" },
      hour: { name: "hour", life: "children, own projects and later life" },
      luck: { name: "10-year luck", life: "this decade" },
      annual: { name: "this year's", life: "this year" },
    },
    godName = (k) => E.TEN_GODS[k].name,
    godTxt = (k) => `${godName(k)} (${GOD_ZH[k]})`,
    elTxt = (i) => `${EL[i]} ${EL_ZH[i]}`,
    roleEl = (dmEl, role) => (dmEl + { Peer: 0, Output: 1, Wealth: 2, Officer: 3, Resource: 4 }[role]) % 5,
    DM_TEXT = [
      "Yang Wood (甲) is the tall tree: upright, principled and growth-minded. You like to stand on your own and lead, and you can dig in when pushed.",
      "Yin Wood (乙) is the climbing vine: flexible, gentle and good with people. You find a way around obstacles rather than through them.",
      "Yang Fire (丙) is the sun: warm, open and generous. You light up a room and like to be seen, but can promise more than time allows.",
      "Yin Fire (丁) is the candle: focused, thoughtful and caring towards people close to you. Your warmth is steady rather than loud.",
      "Yang Earth (戊) is the mountain: calm, dependable and protective. People lean on you; change comes slowly and on your terms.",
      "Yin Earth (己) is garden soil: practical, nurturing and accommodating. You help others grow, sometimes at your own expense.",
      "Yang Metal (庚) is raw steel: direct, decisive and loyal. You act first and talk later, and your honesty can land bluntly.",
      "Yin Metal (辛) is fine jewellery: refined, detail-minded and image-aware. You value quality and feel criticism more than you show.",
      "Yang Water (壬) is the river: quick, resourceful and big-picture. You need movement and variety and can get restless.",
      "Yin Water (癸) is the rain: quiet, intuitive and perceptive. You notice what others miss and keep much of it to yourself.",
    ],
    GOD_TRAIT = {
      F: "self-reliant and fair-minded; you work best alongside equals rather than under a boss",
      RW: "bold and competitive; you are energised by people and challenges",
      EG: "easy-going and creative; you enjoy craft, comfort and doing things well",
      HO: "sharp and expressive; you question rules and like to perform or innovate",
      IW: "sociable and opportunity-minded; you spot openings and share freely",
      DW: "careful and practical; you value steady effort and keeping promises",
      SK: "driven and intense; you rise to pressure and take charge in a crisis",
      DO: "orderly and responsible; you respect rules and care about your name",
      IR: "unconventional and intuitive; you go deep into niche ideas",
      DR: "thoughtful and kind; you love learning and value security",
    },
    GOD_WORK = {
      F: "You work best with autonomy or as a peer in a flat team. Solo roles, partnerships and self-employment suit you.",
      RW: "You thrive on targets and competition. Sales, business development and fast-moving teams suit you; avoid roles with no room to move.",
      EG: "You do your best work through a craft. Design, food, teaching, content and any role where quality of output is the measure suit you.",
      HO: "You need room to challenge and improve things. Media, law, consulting, performance or innovation roles suit you better than rigid hierarchies.",
      IW: "You are a natural deal-maker. Trading, sales, investment and roles with variable rewards suit you.",
      DW: "You prefer clear tasks and steady rewards. Finance, operations, administration and long-term roles suit you.",
      SK: "You perform under pressure. Leadership, enforcement, surgery, startups or turnaround roles suit you.",
      DO: "You fit structured organisations. Management, government, compliance and roles with a clear ladder suit you.",
      IR: "You suit specialist or behind-the-scenes work. Research, technical, metaphysics, healing or strategy roles fit.",
      DR: "You suit roles built on knowledge and care. Education, advisory, HR, healthcare and public service fit.",
    },
    SPOUSE_PALACE = {
      F: "Your spouse palace holds a Friend: you want a partner who feels like an equal and a best friend.",
      RW: "Your spouse palace holds a Rival: the relationship is lively but can turn competitive, especially over money or friends.",
      EG: "Your spouse palace holds Talent: you want an easy, warm home life with good food and shared comfort.",
      HO: "Your spouse palace holds a Rebel: you have high standards for a partner and say what you think, which can sting.",
      IW: "Your spouse palace holds Windfall Wealth: you are generous and charming in love and enjoy a social partner.",
      DW: "Your spouse palace holds Steady Wealth: you are loyal and practical in love and look for a dependable partner.",
      SK: "Your spouse palace holds Pressure: you are drawn to strong partners, and the relationship can feel intense.",
      DO: "Your spouse palace holds Authority: you take commitment seriously and want a respectable, steady partner.",
      IR: "Your spouse palace holds Odd Support: you need space and a partner who understands your private side.",
      DR: "Your spouse palace holds Support: you want a caring, protective partner, and you look after each other.",
    },
    bi = (zh) => B.findIndex((b) => b.zh === zh),
    si = (zh) => S.findIndex((s) => s.zh === zh),
    pairs = (list, extra = (x) => x) => list.map(([a, b, ...r]) => ({ a: bi(a), b: bi(b), ...extra(r) })),
    SIX_COMBO = pairs(
      [
        ["子", "丑", 2],
        ["寅", "亥", 0],
        ["卯", "戌", 1],
        ["辰", "酉", 3],
        ["巳", "申", 4],
        ["午", "未", 1],
      ],
      ([el]) => ({ el }),
    ),
    CLASH = pairs([
      ["子", "午"],
      ["丑", "未"],
      ["寅", "申"],
      ["卯", "酉"],
      ["辰", "戌"],
      ["巳", "亥"],
    ]),
    HARM = pairs([
      ["子", "未"],
      ["丑", "午"],
      ["寅", "巳"],
      ["卯", "辰"],
      ["申", "亥"],
      ["酉", "戌"],
    ]),
    PUNISH = pairs([
      ["寅", "巳"],
      ["巳", "申"],
      ["寅", "申"],
      ["丑", "戌"],
      ["戌", "未"],
      ["丑", "未"],
    ]),
    PUNISH_ZM = pairs([["子", "卯"]]),
    PUNISH_GROUPS = [
      ["寅", "巳", "申"],
      ["丑", "戌", "未"],
    ].map((g) => g.map(bi)),
    DESTROY = pairs([
      ["子", "酉"],
      ["卯", "午"],
      ["辰", "丑"],
      ["未", "戌"],
      ["寅", "亥"],
      ["巳", "申"],
    ]),
    SELF_PUNISH = ["辰", "午", "酉", "亥"].map(bi),
    TRIPLE = [
      ["申子辰", 4],
      ["亥卯未", 0],
      ["寅午戌", 1],
      ["巳酉丑", 3],
    ].map(([s, el]) => ({ set: [...s].map(bi), el })),
    SEASON = [
      ["寅卯辰", 0],
      ["巳午未", 1],
      ["申酉戌", 3],
      ["亥子丑", 4],
    ].map(([s, el]) => ({ set: [...s].map(bi), el })),
    STEM_COMBO = [
      ["甲", "己", 2],
      ["乙", "庚", 3],
      ["丙", "辛", 4],
      ["丁", "壬", 0],
      ["戊", "癸", 1],
    ].map(([a, b, el]) => ({ a: si(a), b: si(b), el })),
    STEM_CLASH = [
      ["甲", "庚"],
      ["乙", "辛"],
      ["丙", "壬"],
      ["丁", "癸"],
    ].map(([a, b]) => ({ a: si(a), b: si(b) })),
    KIND = {
      combo: {
        name: "Combination",
        zh: "六合",
        tone: "good",
        meaning: "a bond that draws these areas together; it brings support but can also tie you down",
      },
      half: {
        name: "Half harmony",
        zh: "半合",
        tone: "good",
        meaning: "two members of a team pulling in the same direction",
      },
      triple: {
        name: "Full harmony",
        zh: "三合",
        tone: "good",
        meaning: "a complete team that strongly builds one element",
      },
      season: {
        name: "Seasonal group",
        zh: "三会",
        tone: "good",
        meaning: "a full season gathered, making one element very strong",
      },
      clash: {
        name: "Clash",
        zh: "六冲",
        tone: "bad",
        meaning: "push and pull between these areas; it brings change, movement and disagreements",
      },
      harm: {
        name: "Harm",
        zh: "六害",
        tone: "bad",
        meaning: "hidden friction; small misunderstandings and feeling let down",
      },
      punish: {
        name: "Punishment",
        zh: "相刑",
        tone: "bad",
        meaning: "testing pressure; stress, strict situations or being hard on yourself",
      },
      selfpunish: {
        name: "Self-punishment",
        zh: "自刑",
        tone: "bad",
        meaning: "inner pressure; overthinking or creating your own obstacles",
      },
      destroy: {
        name: "Destruction",
        zh: "六破",
        tone: "bad",
        meaning: "small breakages; plans or agreements that fall apart and need mending",
      },
      stemcombo: {
        name: "Stem combination",
        zh: "天干五合",
        tone: "good",
        meaning: "open attraction and cooperation",
      },
      stemclash: {
        name: "Stem clash",
        zh: "天干相冲",
        tone: "bad",
        meaning: "open disagreement or competing aims",
      },
      arch: {
        name: "Arching combination",
        zh: "拱合",
        tone: "good",
        meaning:
          "two ends of a team reaching for the missing middle; a hidden pull that grows when that branch arrives in a year or luck pillar",
      },
      hidden: {
        name: "Hidden combination",
        zh: "暗合",
        tone: "good",
        meaning:
          "a quiet bond through their main hidden stems; cooperation or attraction that happens behind the scenes",
      },
    },
    match = (tbl, x, y) => tbl.find((t) => (t.a === x && t.b === y) || (t.a === y && t.b === x));
  function findInteractions(positions, outer) {
    const L = positions.filter(Boolean),
      out = [],
      isOuter = (x) => outer && outer.includes(x.p),
      keep = (list) => !outer || list.some(isOuter);
    for (let i = 0; i < L.length; i++)
      for (let j = i + 1; j < L.length; j++) {
        const A = L[i],
          C = L[j];
        if (!keep([A, C])) continue;
        const add = (kind, part, extra = {}) =>
          out.push(Object.assign({ kind, ...KIND[kind], between: [A.p, C.p], part }, extra));
        let t;
        (t = match(SIX_COMBO, A.branch, C.branch)) && add("combo", "branch", { el: t.el }),
          match(CLASH, A.branch, C.branch) && add("clash", "branch"),
          match(HARM, A.branch, C.branch) && add("harm", "branch"),
          (match(PUNISH_ZM, A.branch, C.branch) ||
            (OPTS.punishMode !== "full" && match(PUNISH, A.branch, C.branch))) &&
            add("punish", "branch"),
          match(DESTROY, A.branch, C.branch) && add("destroy", "branch"),
          A.branch === C.branch && SELF_PUNISH.includes(A.branch) && add("selfpunish", "branch"),
          TRIPLE.forEach((tr) => {
            A.branch !== C.branch &&
              tr.set.includes(A.branch) &&
              tr.set.includes(C.branch) &&
              [A.branch, C.branch].includes(tr.set[1]) &&
              add("half", "branch", { el: tr.el });
          }),
          (t = match(STEM_COMBO, A.stem, C.stem)) && add("stemcombo", "stem", { el: t.el }),
          TRIPLE.forEach((tr) => {
            A.branch !== C.branch &&
              [A.branch, C.branch].includes(tr.set[0]) &&
              [A.branch, C.branch].includes(tr.set[2]) &&
              add("arch", "branch", { el: tr.el, toward: tr.set[1] });
          });
        const hA = B[A.branch].hidden[0],
          hC = B[C.branch].hidden[0];
        match(STEM_COMBO, hA, hC) &&
          !match(SIX_COMBO, A.branch, C.branch) &&
          !TRIPLE.some((tr) => tr.set.includes(A.branch) && tr.set.includes(C.branch)) &&
          add("hidden", "branch", { el: match(STEM_COMBO, hA, hC).el }),
          match(STEM_CLASH, A.stem, C.stem) && add("stemclash", "stem");
      }
    return (
      OPTS.punishMode === "full" &&
        PUNISH_GROUPS.forEach((g) => {
          const who = g.map((b) => L.find((x) => x.branch === b));
          who.every(Boolean) &&
            keep(who) &&
            out.push({
              kind: "punish",
              ...KIND.punish,
              zh: "三刑",
              between: who.map((x) => x.p),
              part: "branch",
            });
        }),
      [
        [TRIPLE, "triple"],
        [SEASON, "season"],
      ].forEach(([tbl, kind]) =>
        tbl.forEach((tr) => {
          const who = tr.set.map((b) => L.find((x) => x.branch === b));
          if (
            who.every(Boolean) &&
            keep(who) &&
            (out.push({ kind, ...KIND[kind], between: who.map((x) => x.p), part: "branch", el: tr.el }),
            kind === "triple")
          )
            for (let k = out.length - 2; k >= 0; k--)
              out[k].kind === "half" && out[k].el === tr.el && out.splice(k, 1);
        }),
      ),
      out
    );
  }
  const PAIR_TXT = {
      "year-month": [
        "Your family background helps your career: upbringing, family contacts or your early environment give you a head start.",
        "Your path pulls away from what your family expected: leaving home early, changing direction, or family duties competing with work.",
      ],
      "year-day": [
        "You stay close to your family and wider circle, and family tends to welcome your partner.",
        "There is distance or friction between you (or your partner) and the wider family or in-laws.",
      ],
      "year-hour": [
        "Family ways carry on through you: what you inherit tends to pass on to the next generation.",
        "Your later life looks quite different from your upbringing; long-term plans can clash with family duties.",
      ],
      "month-day": [
        "Work and personal life fit together: you may meet a partner through work, or your partner helps your career.",
        "Work and home compete for your time: a job change can shake the relationship, or the relationship can change your work.",
      ],
      "month-hour": [
        "Your career feeds your own projects: what you build at work carries on into later life.",
        "Career and personal projects pull against each other; expect a change of direction somewhere in mid-life.",
      ],
      "day-hour": [
        "A warm bond with children and your own projects; later life tends to feel settled.",
        "Some friction or distance with children, or restlessness about your own plans: you may start over more than once.",
      ],
    },
    FLAVOUR = {
      selfpunish: "",
      combo:
        "The tie is strong: it supports you, but can also make it hard to separate these two parts of life.",
      half: "They work as a team, quietly building in the same direction.",
      triple: "",
      season: "",
      clash: "Expect real changes and movement here, not just tension.",
      harm: "It shows as quiet hurt and things left unsaid rather than open fights.",
      punish: "It shows as pressure, high standards or strict situations.",
      destroy: "It shows as small breakages: plans or agreements that need mending.",
      stemcombo: "This bond is visible: people around you can see it in how you act.",
      stemclash: "This is visible: it shows in how you talk and act, not only in circumstances.",
      hidden: "The bond is quiet and works behind the scenes.",
    },
    TIP = {
      clash:
        "Plan changes in these areas rather than letting them happen to you, and avoid big decisions there when you are upset.",
      harm: "Say small things early before they turn into resentment.",
      punish: "Lower the bar a little for yourself and others in these areas.",
      selfpunish: "Notice when you replay the same worry; write it down and move on.",
      destroy: "Double-check agreements and keep small promises.",
      stemclash:
        "Choose your words carefully when you disagree; the friction is about style as much as substance.",
    },
    ORDER = ["year", "month", "day", "hour", "luck", "annual"],
    SHORT = {
      year: "family circle",
      month: "career",
      day: "relationship",
      hour: "children and later life",
      luck: "this decade",
      annual: "this year",
    },
    listTxt = (a) =>
      a.length < 2
        ? a.join("")
        : a.length === 2 && a.some((t) => / and /.test(t))
          ? `${a[0]}, and ${a[1]}`
          : a.slice(0, -1).join(", ") + " and " + a[a.length - 1],
    orTxt = (a) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " or " + a[a.length - 1]),
    yrTxt = (Y, now) => (Y === now ? `${Y}, this year` : `${Y}`),
    yearsWith = (branches, from, n = 2) => {
      const out = [];
      for (let Y = from; out.length < n && Y < from + 24; Y++)
        branches.includes((((Y - 4) % 12) + 12) % 12) && out.push(Y);
      return out;
    };
  function plainInteraction(x, positions, ctx = {}) {
    const good = x.tone === "good",
      q = (p) => positions.find((z) => z && z.p === p),
      pals = x.between.slice().sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
    let plain,
      noHua = 0,
      tip = TIP[x.kind] || "";
    if (x.kind === "selfpunish")
      plain = `The same branch appears twice, so you tend to be hard on yourself about ${listTxt([...new Set(pals.map((p) => SHORT[p]))])}, and can replay the same worries.`;
    else if (x.kind === "arch") {
      const nx = yearsWith([x.toward], ctx.year || 2026, 1)[0];
      (plain = `A hidden pull links ${listTxt(pals.map((p) => SHORT[p]))}. It is waiting for ${B[x.toward].zh} (${B[x.toward].animal}) to complete it, so it shows up most in ${B[x.toward].animal} years${nx ? ` (next: ${yrTxt(nx, ctx.year)})` : ""} or a ${B[x.toward].animal} luck pillar.`),
        (tip = "");
    } else if (pals.length >= 3)
      (plain = good
        ? `Three parts of your life (${listTxt(pals.map((p) => SHORT[p]))}) work as one team.`
        : `Pressure links three parts of your life: ${listTxt(pals.map((p) => SHORT[p]))}.`),
        FLAVOUR[x.kind] && (plain += " " + FLAVOUR[x.kind]);
    else {
      const pt = PAIR_TXT[pals.join("-")];
      if (["harm", "punish", "destroy"].includes(x.kind)) {
        const a = SHORT[pals[0]],
          b = SHORT[pals[1]],
          ab = listTxt([a, b]);
        plain = {
          harm: `Quiet friction between ${ab}: hurt feelings and things left unsaid rather than open fights.`,
          punish: `Pressure between ${ab}: high standards, strict situations, or being hard on yourself about them.`,
          destroy: `Small breakages between ${ab}: plans or agreements here need mending more often than usual.`,
        }[x.kind];
      } else
        (plain = pt
          ? pt[good ? 0 : 1]
          : `${SHORT[pals[0]]} and ${SHORT[pals[1]]} are ${good ? "linked" : "at odds"}.`),
          FLAVOUR[x.kind] && (plain += " " + FLAVOUR[x.kind]);
    }
    if (x.kind === "stemcombo") {
      const N = ["year", "month", "day", "hour"],
        ia = N.indexOf(pals[0]),
        ib = N.indexOf(pals[1]);
      if (ia >= 0 && ib >= 0) {
        const d = Math.abs(ia - ib),
          mq = q("month"),
          root = pals.some((p) => B[q(p).branch].hidden.some((h) => S[h].el === x.el)),
          mon = !!mq && (B[mq.branch].el === x.el || (B[mq.branch].el + 1) % 5 === x.el);
        if (d === 1 && (root || mon))
          plain += ` They sit side by side (正合), and ${root ? `${elTxt(x.el)} is rooted in the branches below them` : `the month backs ${elTxt(x.el)}`}, so by classic rules the pair can transform (合化) into ${elTxt(x.el)}.`;
        else
          (noHua = 1),
            (plain +=
              d === 1
                ? ` They sit side by side (正合), but ${elTxt(x.el)} has no root below them and the month does not back it, so they combine without transforming (合而不化): each holds the other back, and both act weaker.`
                : d === 2
                  ? ` One pillar sits between them (隔合), so the pull is weaker and does not transform.`
                  : ` They sit at opposite ends of the chart (遥合): a distant pull, too weak to transform.`);
      }
    }
    if (x.el !== void 0 && ctx.str && x.kind !== "arch" && !noHua) {
      const st = ctx.str;
      st.usefulEls.has(x.el)
        ? (plain += ` It builds ${elTxt(x.el)}, one of your helpful elements, so it works in your favour.`)
        : st.unfavEls.has(x.el) &&
          (plain += ` It builds ${elTxt(x.el)}, which you already have enough of, so the bond adds to an imbalance rather than fixing it.`);
    }
    let when = "";
    if (x.part === "branch" && x.kind !== "arch" && ctx.year) {
      const brs = [...new Set(pals.map((p) => q(p).branch))],
        ys = yearsWith(brs, ctx.year, 2);
      ys.length &&
        (when = `Most noticeable in ${orTxt(brs.map((b) => `${B[b].animal} ${B[b].zh}`))} years (next: ${ys.map((Y) => yrTxt(Y, ctx.year)).join("; ")}), and during a 10-year luck pillar with that branch.`);
    }
    return { plain, tip: good ? "" : tip, when };
  }
  function describeInteraction(x, positions, ctx) {
    const name = (p) => PAL[p].name,
      what = x.between
        .map((p) => {
          const q = positions.find((z) => z && z.p === p);
          return x.part === "stem" ? S[q.stem].zh : B[q.branch].zh;
        })
        .join(" "),
      where =
        x.between.length === 2
          ? `your ${name(x.between[0])} and ${name(x.between[1])} pillars`
          : `your ${x.between.map(name).join(", ")} pillars`,
      lives = [...new Set(x.between.map((p) => PAL[p].life))].join(" / "),
      el = x.el !== void 0 ? ` It leans towards ${elTxt(x.el)}.` : "",
      out = {
        title: `${x.name} ${x.zh}: ${what}`,
        text: `Between ${where}: ${x.meaning}. Areas: ${lives}.${el}`,
        tone: x.tone,
        why: x.between.map((p) => ({ p, part: x.part })),
        basis: "standard",
        kind: x.kind,
      };
    return ctx && Object.assign(out, plainInteraction(x, positions, ctx)), out;
  }
  const PICTURE = [
      [
        "a tree in spring: the season itself is Wood, so it grows at full strength",
        "a tree in winter: well watered, gathering strength for spring",
        "a tree in summer heat: pouring its energy into fire",
        "a tree on hard, dry ground: working hard for little return",
        "a tree in autumn, the season of the axe: cut back and held in check",
      ],
      [
        "the summer sun: the season itself is Fire, bright and strong",
        "a fire with plenty of wood to burn: well fed",
        "a fire in the late seasons: its warmth goes into the earth",
        "a fire trying to melt hard metal: tiring work",
        "a flame in winter rain: the season works against it",
      ],
      [
        "a mountain in the turn of the seasons: solid and settled",
        "warm earth under the summer sun: well fed",
        "earth in autumn: giving its strength to the metal inside it",
        "earth holding back winter floods: hard, draining work",
        "earth broken up by spring roots: loosened and held in check",
      ],
      [
        "a blade in autumn: the season itself is Metal, sharp and hard",
        "ore inside the mountain: protected and growing",
        "metal in winter water: its strength flows away",
        "metal cutting through a spring forest: tiring work",
        "metal in the summer furnace: being melted down",
      ],
      [
        "a river in winter: the season itself is Water, deep and full",
        "a spring fed through autumn rock: well supplied",
        "water feeding a spring forest: giving itself away",
        "water under the summer sun: slowly evaporating",
        "water dammed by earth: blocked and held in check",
      ],
    ],
    MEANING = {
      strong:
        "You have plenty of your own energy. You do best when that energy has somewhere to go: a challenge, a craft, responsibility or results to chase. Without an outlet you can become stubborn or restless. Extra support (more of your own element, more pampering) adds little.",
      leanStrong:
        "You have a good base of your own energy, slightly more than you need. You do best with clear goals and something to produce; too much comfort or too many people like you makes you complacent.",
      leanWeak:
        "You have a fair base, slightly less than you need. You do best with backing: a mentor, a good team, enough rest. Take on demands in measured steps rather than all at once.",
      weak: "Your own energy is limited compared with what the chart asks of you. You do best with support: people who back you, learning, rest and a calm base. Heavy pressure, chasing money or giving too much drains you quickly; pace yourself and choose battles.",
      follow:
        "Your Day Master has almost no support, so classical rules say not to fight it: go with the strongest forces in the chart. People like this often thrive by fitting into a strong system, partner or field rather than standing alone.",
      dominant:
        "Your Day Master is overwhelmingly strong, so classical rules say to go with that strength rather than restrain it. You do best leading from your own strengths; forcing yourself into a tightly controlled role works against you.",
    },
    USE = [
      {
        colours: "green",
        work: "education, design, healthcare, publishing, plants and agriculture",
        life: "parks and greenery, reading, growing things",
        dir: "East",
      },
      {
        colours: "red, orange, purple",
        work: "media, marketing, food and drink, energy, beauty, screens and tech",
        life: "sunlight, social events, lively places, exercise",
        dir: "South",
      },
      {
        colours: "yellow, beige, brown",
        work: "property, construction, administration, insurance, consulting, HR",
        life: "a steady routine, cooking, home and garden",
        dir: "Centre, North-east and South-west",
      },
      {
        colours: "white, gold, silver, grey",
        work: "finance, law, engineering, machinery, IT hardware, jewellery",
        life: "order and decluttering, clear rules, crisp clean spaces",
        dir: "West and North-west",
      },
      {
        colours: "black, navy, blue",
        work: "logistics, travel, trading, communications, drinks, research",
        life: "water and swimming, travel, quiet thinking time",
        dir: "North",
      },
    ],
    SEASON_STATE = {
      Peer: ["Prosperous", "旺", 2],
      Resource: ["Supported", "相", 1],
      Output: ["Resting", "休", -1],
      Wealth: ["Confined", "囚", -1],
      Officer: ["Weakened", "死", -2],
    };
  function strength(chart) {
    const P = chart.pillars,
      dm = chart.dayMaster,
      dmEl = S[dm].el,
      role = (el) => E.elementRole(dmEl, el),
      helps = (el) => ["Peer", "Resource"].includes(role(el)),
      mRole = role(B[P[1].branch].el),
      st = SEASON_STATE[mRole],
      deLing = st[2] > 0,
      roots = [];
    P.forEach((p) => {
      p &&
        B[p.branch].hidden.forEach((s, i) => {
          S[s].el === dmEl && roots.push({ p: p.palace, level: i === 0 ? "main" : "minor" });
        });
    });
    const deDi = roots.filter((r2) => r2.level === "main").length >= 1 || roots.length >= 2,
      others = P.filter((p) => p && p.palace !== "day"),
      helpers = others.filter((p) => helps(S[p.stem].el)),
      deShi = helpers.length >= Math.ceil(others.length / 2) && helpers.length >= 2,
      r = chart.strength.ratio,
      met = [deLing, deDi, deShi].filter(Boolean).length,
      codeOf = (r2) =>
        r2 >= 0.7 || met === 3
          ? "s"
          : r2 <= 0.3 || met === 0
            ? "w"
            : deLing && met >= 2
              ? "s"
              : !deLing && met <= 1
                ? "w"
                : r2 >= OPTS.balance
                  ? "ls"
                  : "lw",
      VERDICT = { s: "Strong", w: "Weak", ls: "Balanced, leaning strong", lw: "Balanced, leaning weak" },
      code = codeOf(r);
    let verdict = VERDICT[code];
    const officerW = chart.strength.items
      .filter((x) => x.role === "Officer")
      .reduce((a, x) => a + x.weight, 0);
    let special = null;
    r <= 0.15 && !deLing && roots.length === 0 && helpers.length === 0
      ? (special = "follow")
      : r >= 0.85 && deLing && officerW === 0 && (special = "dominant"),
      special === "follow" && (verdict = "Follow chart (very weak)"),
      special === "dominant" && (verdict = "Dominant chart (very strong)");
    const zh = {
        Strong: "身强",
        Weak: "身弱",
        "Balanced, leaning strong": "中和偏强",
        "Balanced, leaning weak": "中和偏弱",
        "Follow chart (very weak)": "从格",
        "Dominant chart (very strong)": "专旺格",
      }[verdict],
      leanStrong = special === "dominant" || (special !== "follow" && (code === "s" || code === "ls")),
      reasons = [
        {
          text: `Season 得令: born in a ${elTxt(B[P[1].branch].el)} month, which ${deLing ? "supports" : "does not support"} ${elTxt(dmEl)}. Seasonal state: ${st[0]} ${st[1]}.`,
          why: [
            { p: "month", part: "branch" },
            { p: "day", part: "stem" },
          ],
          basis: "standard",
          ok: deLing,
        },
        {
          text: `Roots 得地: ${roots.length ? roots.map((x) => `${x.level} root in the ${x.p} branch`).join(", ") : "no branch holds your element"}.`,
          why: (roots.length ? roots.map((x) => ({ p: x.p, part: "branch" })) : []).concat([
            { p: "day", part: "stem" },
          ]),
          basis: "standard",
          ok: deDi,
        },
        {
          text: `Help from stems 得势: ${helpers.length} of ${others.length} other stems are your element or feed it.`,
          why: others.map((p) => ({ p: p.palace, part: "stem" })),
          basis: "standard",
          ok: deShi,
        },
        {
          text: `Weighted balance: ${Math.round(r * 100)}% of the chart's weight supports you (my scale; used only to settle close cases).`,
          why: P.filter(Boolean).map((p) => ({ p: p.palace, part: "both" })),
          basis: "own",
        },
      ];
    chart.siling &&
      reasons.push({
        text: `Month in command 人元司令: born on day ${Math.floor(chart.siling.days) + 1} after the month's solar term, so ${S[chart.siling.stem].zh} (${elTxt(S[chart.siling.stem].el)}) is in charge of the ${B[P[1].branch].zh} month and carries most of its weight.`,
        why: [{ p: "month", part: "branch" }],
        basis: "standard",
      }),
      (chart.transform ? chart.transform.notes : []).forEach((n) =>
        reasons.push(
          n.kind === "stem"
            ? {
                text: `Transformation 合化: ${S[n.stems[0]].zh}${S[n.stems[1]].zh} in your year and month stems combine in a ${elTxt(n.el)} month and turn into ${elTxt(n.el)}; both count as ${elTxt(n.el)} here.`,
                why: [
                  { p: "year", part: "stem" },
                  { p: "month", part: "stem" },
                ],
                basis: "standard",
              }
            : {
                text: `Full frame ${n.zh}: ${n.branches.map((b) => B[b].zh).join("")} are all in your chart, so these branches count as ${elTxt(n.el)}.`,
                why: n.palaces.map((p) => ({ p, part: "branch" })),
                basis: "standard",
              },
        ),
      );
    const altR = chart.altStrength ? chart.altStrength.ratio : r,
      altLean = ["s", "ls"].includes(codeOf(altR)),
      alt = {
        ratio: altR,
        siling: chart.altStrength ? chart.altStrength.siling : null,
        lean: altLean,
        flip: !special && altLean !== leanStrong,
        useful: (altLean ? ["Output", "Wealth", "Officer"] : ["Resource", "Peer"]).map((rl) =>
          roleEl(dmEl, rl),
        ),
      },
      flipReason = alt.flip && {
        rule: "schoolFlip",
        text:
          alt.siling === "off"
            ? `School check: this reading weighs the month by the hidden stem in command (人元司令), giving ${Math.round(r * 100)}%. With fixed month weights instead, the balance is ${Math.round(altR * 100)}% and your Day Master reads as ${altLean ? "leaning strong" : "leaning weak"}, which would make ${alt.useful.map(elTxt).join(", ")} the helpful elements. Both methods are taught; this chart sits on the line between them.`
            : `School check: this reading uses fixed month weights, giving ${Math.round(r * 100)}%. Weighing the month by the hidden stem in command (人元司令) instead gives ${Math.round(altR * 100)}%, and your Day Master reads as ${altLean ? "leaning strong" : "leaning weak"}, which would make ${alt.useful.map(elTxt).join(", ")} the helpful elements. Both methods are taught; this chart sits on the line between them.`,
        why: [
          { p: "month", part: "branch" },
          { p: "day", part: "stem" },
        ],
        basis: "own",
        tone: "warn",
      };
    let order = leanStrong ? ["Output", "Wealth", "Officer"] : ["Resource", "Peer"],
      avoid = leanStrong ? ["Resource", "Peer"] : ["Officer", "Wealth", "Output"];
    special === "follow" && ((order = ["Wealth", "Output", "Officer"]), (avoid = ["Resource", "Peer"])),
      special === "dominant" && ((order = ["Peer", "Resource", "Output"]), (avoid = ["Officer", "Wealth"]));
    const useful = order.map((rl) => ({ role: rl, el: roleEl(dmEl, rl) })),
      unfav = avoid.map((rl) => ({ role: rl, el: roleEl(dmEl, rl) })),
      mb = B[P[1].branch].zh;
    let climate = null;
    "巳午未".includes(mb) &&
      (climate = {
        el: 4,
        text: `Born in a hot month (${mb}), so Water ${EL_ZH[4]} also helps to cool the chart.`,
      }),
      "亥子丑".includes(mb) &&
        (climate = {
          el: 1,
          text: `Born in a cold month (${mb}), so Fire ${EL_ZH[1]} also helps to warm the chart.`,
        });
    const usefulReasons = [
      {
        text: `A ${leanStrong ? "strong" : "weak"} Day Master is balanced by ${leanStrong ? "spending" : "adding"} energy, so the helpful elements are ${useful.map((u) => elTxt(u.el)).join(", ")} and the ones to go easy on are ${unfav.map((u) => elTxt(u.el)).join(", ")}.`,
        why: [
          { p: "day", part: "stem" },
          { p: "month", part: "branch" },
        ],
        basis: "standard",
      },
    ];
    special &&
      (usefulReasons[0] = {
        text:
          special === "follow"
            ? `Your Day Master has almost no support (${Math.round(r * 100)}%, no season, no roots, no helping stems). Classical rules treat this as a follow chart 从格: instead of fighting the chart, it goes with the strongest forces, so ${useful.map((u) => elTxt(u.el)).join(", ")} help and ${unfav.map((u) => elTxt(u.el)).join(", ")} disturb. Treat this as a candidate and confirm with your teacher.`
            : `Your Day Master is overwhelmingly strong (${Math.round(r * 100)}%, in season, nothing controls it). Classical rules treat this as a dominant chart 专旺格: it does best going with its own strength, so ${useful.map((u) => elTxt(u.el)).join(", ")} help and ${unfav.map((u) => elTxt(u.el)).join(", ")} disturb. Treat this as a candidate and confirm with your teacher.`,
        why: P.filter(Boolean).map((p) => ({ p: p.palace, part: "both" })),
        basis: "own",
      }),
      flipReason && usefulReasons.push(flipReason);
    const clash = climate && unfav.some((u) => u.el === climate.el);
    clash && OPTS.climate === "tiebreak" && (climate = null),
      climate &&
        usefulReasons.push({ text: climate.text, why: [{ p: "month", part: "branch" }], basis: "standard" }),
      clash &&
        climate &&
        usefulReasons.push({
          rule: "climateConflict",
          text: `Climate and strength disagree about ${elTxt(climate.el)}: by strength it is one to go easy on, by climate it is ${climate.el === 1 ? "needed to warm the chart" : "needed to cool the chart"}. This reading lets climate win (Settings: climate first); with strength first it would stay an element to go easy on.`,
          why: [
            { p: "month", part: "branch" },
            { p: "day", part: "stem" },
          ],
          basis: "own",
          tone: "warn",
        });
    const sh = elementShares(chart),
      pct = (e) => Math.round(sh[e] * 100),
      first = [];
    let bridge = null,
      medicine = null;
    if (!special) {
      const own = sh[dmEl],
        fights = [
          ["Officer", "Resource"],
          ["Wealth", "Output"],
        ]
          .map(([foe, via]) => ({ foe, via, f: roleEl(dmEl, foe), v: roleEl(dmEl, via) }))
          .filter((x) => own >= 0.25 && sh[x.f] >= 0.25)
          .sort((a, b) => Math.min(own, sh[b.f]) - Math.min(own, sh[a.f]));
      if (fights.length) {
        const x = fights[0];
        (bridge = { el: x.v, foe: x.f, role: x.via }),
          first.push(x.v),
          usefulReasons.push({
            text:
              x.foe === "Officer"
                ? `Bridge 通关: your own element ${elTxt(dmEl)} (${pct(dmEl)}%) and the element that controls it, ${elTxt(x.f)} (${pct(x.f)}%), are both heavy and locked in a fight. ${elTxt(x.v)} sits between them: ${elTxt(x.f)} feeds it and it feeds you, so it turns the pressure into support.`
                : `Bridge 通关: your own element ${elTxt(dmEl)} (${pct(dmEl)}%) and the element you control, ${elTxt(x.f)} (${pct(x.f)}%), are both heavy and locked in a tug of war. ${elTxt(x.v)} sits between them: you feed it and it feeds ${elTxt(x.f)}, so your effort flows into results instead of a struggle.`,
            why: whereEl(chart, x.f).concat([{ p: "day", part: "stem" }]),
            basis: "standard",
            tone: "good",
          });
      }
      const ill = unfav
        .map((u) => u.el)
        .filter((e) => sh[e] >= 0.35)
        .sort((a, b) => sh[b] - sh[a])[0];
      if (ill !== void 0) {
        const m = (ill + 3) % 5;
        unfav.some((u) => u.el === m) ||
          ((medicine = { el: m, ill }),
          first.push(m),
          usefulReasons.push({
            text: `Problem and cure 病药: the biggest imbalance in your chart is too much ${elTxt(ill)} (${pct(ill)}%). ${elTxt(m)} keeps ${elTxt(ill)} in check, so it is the most useful single element for you.`,
            why: whereEl(chart, ill),
            basis: "standard",
            tone: "good",
          }));
      }
    }
    const usefulEls = new Set(
        first.concat(
          useful.map((u) => u.el),
          climate ? [climate.el] : [],
        ),
      ),
      unfavEls = new Set(unfav.map((u) => u.el).filter((e) => !usefulEls.has(e))),
      stateIdx = { Peer: 0, Resource: 1, Output: 2, Wealth: 3, Officer: 4 }[mRole],
      picture = PICTURE[dmEl][stateIdx],
      groups = { Peer: 0, Resource: 0, Output: 0, Wealth: 0, Officer: 0 };
    chart.strength.items.forEach((x) => (groups[x.role] += x.weight));
    const kind =
        special ||
        (verdict === "Strong"
          ? "strong"
          : verdict === "Weak"
            ? "weak"
            : leanStrong
              ? "leanStrong"
              : "leanWeak"),
      helperStems = helpers.map((p) => p.palace);
    return {
      verdict,
      zh,
      leanStrong,
      special,
      balanced: !special && (code === "ls" || code === "lw"),
      ratio: r,
      alt,
      deLing,
      deDi,
      deShi,
      roots,
      reasons,
      useful,
      unfav,
      climate,
      usefulReasons,
      usefulEls,
      unfavEls,
      bridge,
      medicine,
      season: { role: mRole, name: st[0], zh: st[1], branch: P[1].branch },
      picture,
      meaning: MEANING[kind],
      groups,
      helperStems,
      otherStems: others.length,
    };
  }
  function godWeights(chart) {
    const w = {};
    Object.keys(GOD_ZH).forEach((k) => (w[k] = 0));
    const where = {};
    Object.keys(GOD_ZH).forEach((k) => (where[k] = [])),
      chart.pillars.forEach((p) => {
        p &&
          (p.palace !== "day" &&
            ((w[p.stemGod] += 1), where[p.stemGod].push({ p: p.palace, part: "stem", visible: !0 })),
          p.hidden.forEach((h, i) => {
            (w[h.god] += [1, 0.5, 0.3][i]),
              where[h.god].some((x) => x.p === p.palace && x.part === "branch") ||
                where[h.god].push({ p: p.palace, part: "branch", visible: !1 });
          }));
      });
    const groups = {};
    return (
      Object.entries(w).forEach(([k, v]) => (groups[GROUP_OF[k]] = (groups[GROUP_OF[k]] || 0) + v)),
      { w, where, groups, rank: godRank(chart) }
    );
  }
  function godRank(chart, extra = []) {
    const w = {};
    return (
      Object.keys(GOD_ZH).forEach((k) => (w[k] = 0)),
      chart.pillars.concat(extra).forEach((p) => {
        p &&
          (p.palace !== "day" && (w[E.tenGod(chart.dayMaster, p.stem)] += 1),
          B[p.branch].hidden.forEach(
            (h, i) => (w[E.tenGod(chart.dayMaster, h)] += [1, 0.5, 0.3][i] * (p.palace === "month" ? 2 : 1)),
          ));
      }),
      Object.keys(w).forEach((k) => (w[k] = Math.round(w[k] * 10) / 10)),
      w
    );
  }
  function branchRelations(chart) {
    const dmEl = S[chart.dayMaster].el;
    return chart.pillars.filter(Boolean).map((p) => {
      const main = B[p.branch].hidden[0],
        isRoot = B[p.branch].hidden.some((s) => S[s].el === dmEl);
      return {
        p: p.palace,
        branch: p.branch,
        mainGod: p.hidden[0].god,
        role: E.elementRole(dmEl, B[p.branch].el),
        root: isRoot ? (S[main].el === dmEl ? "main root" : "minor root") : "",
      };
    });
  }
  function topGods(gw, n) {
    const vis = (k) => (gw.where[k].some((x) => x.visible) ? 1 : 0);
    return Object.entries(gw.rank || gw.w)
      .sort((a, b) => b[1] - a[1] || vis(b[0]) - vis(a[0]))
      .slice(0, n)
      .filter((x) => x[1] > 0)
      .map((x) => x[0]);
  }
  const spot = (gw, k) => gw.where[k].map((x) => ({ p: x.p, part: x.part })),
    PATTERN = {
      DO: [
        "Direct Officer pattern",
        "正官格",
        "You are built for structure: fair, dutiful and good with rules and rank. You rise steadily inside organisations.",
        "management, government, law, banking and any role with a clear ladder",
      ],
      SK: [
        "Seven Killings pattern",
        "七杀格",
        "You are built for pressure: decisive, brave and at your best in a crisis. Needs discipline to turn force into authority.",
        "military, police, surgery, turnarounds, competitive sales and leading under pressure",
      ],
      DW: [
        "Direct Wealth pattern",
        "正财格",
        "You are built for steady results: practical, careful with money and reliable.",
        "finance, accounting, operations, property and steady business",
      ],
      IW: [
        "Indirect Wealth pattern",
        "偏财格",
        "You are built for opportunity: generous, sociable and quick to spot a deal.",
        "trading, sales, investing, entrepreneurship and work with many contacts",
      ],
      EG: [
        "Eating God pattern",
        "食神格",
        "You are built for craft and enjoyment: easy-going, creative and good at making things people like.",
        "food, design, teaching, writing, hospitality and creative crafts",
      ],
      HO: [
        "Hurting Officer pattern",
        "伤官格",
        "You are built for talent and expression: clever, outspoken and original; you dislike being boxed in.",
        "performing, media, law, consulting, technology and independent work",
      ],
      DR: [
        "Direct Resource pattern",
        "正印格",
        "You are built for learning and care: kind, steady and respected for knowledge.",
        "education, healthcare, research, advisory and public service",
      ],
      IR: [
        "Indirect Resource pattern",
        "偏印格",
        "You are built for specialist depth: intuitive, unconventional and good at niche skills.",
        "research, technology, metaphysics, medicine, design and niche expertise",
      ],
      F: [
        "Self-made pattern",
        "建禄格",
        "Your month holds your own element: independent and self-made, you rely on your own effort more than family help.",
        "running your own work, partnerships, sales and roles where effort is rewarded directly",
      ],
      RW: [
        "Blade pattern",
        "羊刃格",
        "Your month holds your own element at full force: bold, competitive and hard to stop; it needs a firm outlet or a firm hand.",
        "competitive fields, sport, leadership, enforcement and high-stakes work",
      ],
    },
    PAT_RULE = {
      DO: [
        ["DW", "IW", "DR", "IR"],
        ["HO"],
        "Wealth or Resource supports the Officer, so rank and reputation come naturally.",
        "Hurting Officer sits openly in the chart and clashes with the Officer: watch your words with bosses and rules.",
      ],
      SK: [
        ["EG", "DR", "IR"],
        [],
        "Eating God or Resource tames the Seven Killings, so pressure turns into authority.",
        "Nothing tames the Seven Killings, so pressure can feel heavy: build discipline and allies.",
      ],
      DW: [
        ["DO", "SK", "EG", "HO"],
        ["RW", "F"],
        "Officer or Output protects and feeds the Wealth, so money builds steadily.",
        "Rob Wealth or Friend sits openly and competes for the money: be careful with partnerships and lending.",
      ],
      IW: [
        ["DO", "SK", "EG", "HO"],
        ["RW", "F"],
        "Officer or Output protects and feeds the Wealth, so opportunities pay off.",
        "Rob Wealth or Friend sits openly and competes for the money: be careful with partnerships and lending.",
      ],
      EG: [
        ["DW", "IW"],
        ["IR"],
        "Wealth follows the Eating God, so talent turns into income.",
        "Indirect Resource sits openly and blocks the Eating God (枭神夺食): ideas stall unless you finish what you start.",
      ],
      HO: [
        ["DR", "IR", "DW", "IW"],
        ["DO"],
        "Resource or Wealth channels the Hurting Officer, so cleverness turns into results.",
        "Direct Officer sits openly and clashes with the Hurting Officer (伤官见官): friction with authority and rules.",
      ],
      DR: [
        ["DO", "SK"],
        ["DW", "IW"],
        "Officer feeds the Resource, so learning brings status.",
        "Wealth sits openly and spoils the Resource (财破印): money matters can get in the way of study and support.",
      ],
      IR: [
        ["DO", "SK"],
        ["DW", "IW"],
        "Officer feeds the Resource, so specialist skills bring status.",
        "Wealth sits openly and spoils the Resource: money matters can get in the way of your deeper interests.",
      ],
      F: [
        ["DO", "SK", "EG", "HO", "DW", "IW"],
        [],
        "Officer, Output or Wealth gives your strength somewhere to go.",
        "Your strength has no clear outlet in the chart, so it needs one in life: a goal, a craft or a firm structure.",
      ],
      RW: [
        ["DO", "SK"],
        [],
        "Officer or Seven Killings keeps the Blade in check, so boldness becomes leadership.",
        "Nothing keeps the Blade in check: channel the force into sport, competition or a demanding goal.",
      ],
    };
  function chartPattern(chart) {
    const P = chart.pillars,
      dm = chart.dayMaster,
      mb = B[P[1].branch],
      shown = P.filter((p) => p && p.palace !== "day").map((p) => p.stem),
      peer = (h) => ["F", "RW"].includes(E.tenGod(dm, h));
    let pick =
      shown.includes(mb.hidden[0]) && !peer(mb.hidden[0])
        ? mb.hidden[0]
        : mb.hidden.find((h, i) => i > 0 && shown.includes(h) && !peer(h));
    const via = pick !== void 0 || shown.includes(mb.hidden[0]) ? "revealed" : "main";
    pick === void 0 && (pick = mb.hidden[0]);
    const god = E.tenGod(dm, pick);
    let [name, zh, about, work] = PATTERN[god];
    const [help, hurt, okTxt, badTxt] = PAT_RULE[god];
    god === "RW" && !S[dm].yang && ([name, zh] = ["Month Rival pattern", "月劫格"]);
    const gods = P.filter((p) => p && p.palace !== "day").map((p) => E.tenGod(dm, p.stem)),
      helpers = help.filter((g) => gods.includes(g)),
      breakers = hurt.filter((g) => gods.includes(g)),
      formed =
        helpers.length > 0 &&
        !(breakers.length && !(god === "DO" && gods.some((g) => g === "DR" || g === "IR"))),
      fit = breakers.length && !formed ? "broken" : formed ? "formed" : "plain",
      note =
        fit === "formed"
          ? okTxt
          : fit === "broken" || god === "F" || god === "RW"
            ? badTxt
            : "The pattern has no strong helper in the chart, so it shows best when luck pillars bring one.",
      text = `Chart pattern 格局: ${name} ${zh}. ${about} ` + note;
    return {
      god,
      name,
      zh,
      via,
      fit,
      helpers,
      breakers,
      about,
      work,
      text,
      note,
      why: [{ p: "month", part: "branch" }].concat(
        P.filter((p) => p && p.palace !== "day" && p.stem === pick).map((p) => ({
          p: p.palace,
          part: "stem",
        })),
      ),
    };
  }
  function confidence(chart, str, pat, extra = {}) {
    const R = [];
    chart.pillars[3]
      ? extra.estimated
        ? R.push([1, "The birth hour is an estimate, not a recorded time."])
        : chart.hourEdgeMin !== null &&
          chart.hourEdgeMin < 10 &&
          R.push([
            1,
            `Born within ${Math.round(chart.hourEdgeMin)} minutes of an hour change: a small clock error would give a different hour pillar.`,
          ])
      : R.push([2, "Birth time unknown: the hour pillar is missing, so a quarter of the chart is not read."]),
      chart.termGapH < 24 &&
        R.push([1, "Born within a day of a solar term: the month pillar depends on the exact time."]),
      str.special
        ? R.push([1, "A rare chart type (从格 or 专旺格): schools disagree most about these."])
        : str.balanced &&
          R.push([1, "Strong and weak are close, so the helpful elements could fairly be read either way."]),
      str.alt &&
        str.alt.flip &&
        R.push([
          1,
          "School-sensitive: the 人元司令 setting changes strong and weak, and with it the helpful elements.",
        ]),
      pat.fit === "broken" &&
        R.push([1, "The chart pattern is broken (破格): readings vary more with luck pillars."]);
    const pts = R.reduce((a, x) => a + x[0], 0),
      level = pts <= 0 ? "high" : pts <= 2 ? "medium" : "low";
    return {
      level,
      points: pts,
      reasons: R.map((x) => x[1]),
      text: {
        high: "High: the chart is clear-cut, so the rules apply cleanly.",
        medium:
          "Medium: a few points could be read more than one way; treat the details as likely, not certain.",
        low: "Low: several uncertain points; use this reading as a rough guide and check it against your life.",
      }[level],
    };
  }
  function personality(chart, str, gw) {
    const dm = chart.dayMaster,
      R = [];
    return (
      R.push({ rule: "p1", text: DM_TEXT[dm], why: [{ p: "day", part: "stem" }], basis: "standard" }),
      R.push({
        rule: "p2",
        text: str.leanStrong
          ? "Your Day Master is well supported, so you tend to back yourself, set your own direction and push through resistance."
          : "Your Day Master needs support, so you tend to work through people, read the room well, and do best with allies or a mentor.",
        why: str.reasons.slice(0, 3).flatMap((r) => r.why),
        basis: "standard",
      }),
      topGods(gw, 2).forEach((k, i) =>
        R.push({
          rule: "p3",
          text: `${i === 0 ? "The strongest influence" : "A second strong influence"} in your chart is ${godTxt(k)}: ${GOD_TRAIT[k]}.`,
          why: spot(gw, k),
          basis: "own",
        }),
      ),
      R
    );
  }
  function workStyle(chart, str, gw) {
    const P = chart.pillars,
      R = [],
      m = P[1];
    R.push({
      rule: "w1",
      text: `Your career pillar shows ${godTxt(m.stemGod)} on top. ${GOD_WORK[m.stemGod]}`,
      why: [{ p: "month", part: "stem" }],
      basis: "standard",
    });
    const mb = m.hidden[0].god;
    mb !== m.stemGod &&
      R.push({
        rule: "w2",
        text: `Underneath, the month branch holds ${godTxt(mb)}: ${GOD_TRAIT[mb]}. This is the quieter side of how you work.`,
        why: [{ p: "month", part: "branch" }],
        basis: "standard",
      }),
      R.push({
        rule: "w3",
        text: str.leanStrong
          ? "With a well-supported Day Master you can carry heavy workloads and responsibility, and you do well when you have room to lead."
          : "With a Day Master that needs support you do best in a team with clear backing, good mentors and a manageable pace.",
        why: [
          { p: "day", part: "stem" },
          { p: "month", part: "branch" },
        ],
        basis: "standard",
      });
    const g = gw.groups,
      offW = g.Officer,
      outW = g.Output,
      resW = g.Resource;
    return (
      gw.w.HO >= 1 &&
        gw.w.DO >= 1 &&
        gw.where.HO.some((x) => x.visible) &&
        gw.where.DO.some((x) => x.visible) &&
        R.push({
          rule: "w4",
          text: "Rebel (伤官) and Authority (正官) both stand out: you see what is wrong with the system and may clash with bosses. Roles where questioning is welcome suit you best.",
          why: spot(gw, "HO").concat(spot(gw, "DO")),
          basis: "standard",
        }),
      gw.w.SK >= 1 &&
        resW >= 1 &&
        R.push({
          rule: "w5",
          text: "Pressure (七杀) is backed by Support (印): you can turn pressure into authority and do well leading in demanding settings.",
          why: spot(gw, "SK").concat(spot(gw, "DR"), spot(gw, "IR")),
          basis: "standard",
        }),
      offW >= 1.5 &&
        !str.leanStrong &&
        R.push({
          rule: "w6",
          text: "There is a lot of authority pressure on a Day Master that needs support. Clear structure, fair bosses and good rest matter more for you than for most.",
          why: spot(gw, "DO").concat(spot(gw, "SK")),
          basis: "own",
        }),
      outW >= 1.5 &&
        R.push({
          rule: "w7",
          text: "Output stars (食伤) are strong: you need a visible result, a craft or a voice in your work, not just routine.",
          why: spot(gw, "EG").concat(spot(gw, "HO")),
          basis: "own",
        }),
      resW >= 1.5 &&
        R.push({
          rule: "w8",
          text: "Resource stars (印) are strong: you learn quickly and do well in roles where knowledge, qualifications or advice are the product.",
          why: spot(gw, "DR").concat(spot(gw, "IR")),
          basis: "own",
        }),
      (() => {
        const N = ["year", "month", "day", "hour"],
          VS = [0, 1, 3].filter((i) => P[i]).map((i) => ({ i, g: P[i].stemGod, s: P[i].stem })),
          has = (g) => VS.some((v) => v.g === g),
          tied = (v) =>
            [v.i - 1, v.i + 1].some(
              (j) =>
                P[j] &&
                STEM_COMBO.some(
                  (c) => (c.a === v.s && c.b === P[j].stem) || (c.b === v.s && c.a === P[j].stem),
                ),
            ),
          at = (g) => VS.filter((v) => v.g === g).map((v) => ({ p: N[v.i], part: "stem" }));
        if (has("DO") && has("SK")) {
          const sk = VS.filter((v) => v.g === "SK").every(tied),
            dO = VS.filter((v) => v.g === "DO").every(tied);
          R.push({
            rule: "w9",
            text:
              sk && !dO
                ? "Authority (正官) and Pressure (七杀) both show, but Pressure is tied up by a next-door combination, leaving Authority clean (合杀留官). Classic texts count this as a mark of standing: rules and rank tend to work in your favour."
                : dO && !sk
                  ? "Authority (正官) and Pressure (七杀) both show, and Authority is tied up by a next-door combination, leaving Pressure in charge (合官留杀): drive and toughness lead, so you do best where pressure is high and results are clear."
                  : "Authority (正官) and Pressure (七杀) both show (官杀混杂): mixed signals from authority, such as two bosses, shifting rules or competing demands. Classic texts favour one clean line of authority, so roles with a clear chain of command suit you best.",
            why: at("DO").concat(at("SK")),
            basis: "standard",
          });
        } else
          has("DO") &&
            (has("DR") || has("IR")) &&
            R.push({
              rule: "w10",
              text: "Authority (正官) feeds Support (印), and Support feeds you (官印相生): recognition tends to come through qualifications, a good name and steady promotion.",
              why: at("DO").concat(at("DR"), at("IR")),
              basis: "standard",
            });
      })(),
      R
    );
  }
  function moneyStyle(chart, str, gw) {
    const R = [],
      g = gw.groups,
      wealth = g.Wealth || 0,
      peers = g.Peer || 0,
      wSpots = spot(gw, "DW").concat(spot(gw, "IW")),
      visible = gw.where.DW.concat(gw.where.IW).some((x) => x.visible),
      wEl = roleEl(S[chart.dayMaster].el, "Wealth");
    return (
      R.push({
        rule: "m1",
        text: `Your Wealth element is ${elTxt(wEl)}, the element your Day Master controls. It makes up about ${Math.round(elementShares(chart)[wEl] * 100)}% of your chart in the app's own count (stems 1, hidden stems 1 / 0.5 / 0.3; an even share would be 20%).`,
        why: wSpots.length ? wSpots : [{ p: "day", part: "stem" }],
        basis: "own",
      }),
      wealth < 0.5
        ? R.push({
            rule: "m2",
            text: "Wealth stars (财) are faint in your chart. Money comes from what you build or offer rather than from chasing it; the luck pillars that bring Wealth matter more for you.",
            why: [{ p: "day", part: "stem" }],
            basis: "standard",
          })
        : str.leanStrong
          ? R.push({
              rule: "m3",
              text: "Your Day Master is strong enough to hold the Wealth in your chart (身旺能任财): effort tends to turn into savings.",
              why: wSpots.concat([{ p: "day", part: "stem" }]),
              basis: "standard",
            })
          : wealth >= 2
            ? R.push({
                rule: "m4",
                text: "Plenty of Wealth on a Day Master that needs support (财多身弱): opportunities come, but so does strain. Partners, systems and not over-stretching protect your money.",
                why: wSpots.concat([{ p: "day", part: "stem" }]),
                basis: "standard",
              })
            : R.push({
                rule: "m5",
                text: "Wealth is present and your Day Master needs support: steady, manageable income suits you better than high-risk bets.",
                why: wSpots.concat([{ p: "day", part: "stem" }]),
                basis: "standard",
              }),
      gw.w.DW > gw.w.IW &&
        gw.w.DW >= 0.5 &&
        R.push({
          rule: "m6",
          text: "Steady Wealth (正财) outweighs Windfall Wealth: salary, savings and slow compounding suit you more than speculation.",
          why: spot(gw, "DW"),
          basis: "standard",
        }),
      gw.w.IW > gw.w.DW &&
        gw.w.IW >= 0.5 &&
        R.push({
          rule: "m7",
          text: "Windfall Wealth (偏财) outweighs Steady Wealth: you are comfortable with deals, commissions or investments, and generous with what comes in.",
          why: spot(gw, "IW"),
          basis: "standard",
        }),
      wealth >= 0.5 &&
        (g.Output || 0) >= 1 &&
        R.push({
          rule: "m8",
          text: "Output feeds Wealth (食伤生财): your skills and ideas are your best route to money.",
          why: spot(gw, "EG").concat(spot(gw, "HO"), wSpots),
          basis: "standard",
        }),
      str.leanStrong &&
        peers >= 2 &&
        wealth >= 0.5 &&
        R.push({
          rule: "m9",
          text: "Many Peer stars (比劫) around your Wealth: money can leak to friends, siblings or shared ventures. Keep clear agreements.",
          why: spot(gw, "F").concat(spot(gw, "RW")),
          basis: "standard",
        }),
      wealth >= 0.5 &&
        !visible &&
        R.push({
          rule: "m10",
          text: "Your Wealth stars are hidden in branches, not shown on stems: you tend to keep money matters private.",
          why: wSpots,
          basis: "own",
        }),
      R
    );
  }
  function loveStyle(chart, str, gw, natalX) {
    const R = [],
      male = chart.input.gender === "M",
      dayB = chart.pillars[2].hidden[0].god;
    R.push({ rule: "l1", text: SPOUSE_PALACE[dayB], why: [{ p: "day", part: "branch" }], basis: "standard" });
    const [main, alt] = male ? ["DW", "IW"] : ["DO", "SK"],
      label = male
        ? "Wealth stars (财) represent a partner for a man"
        : "Officer stars (官杀) represent a partner for a woman",
      n = gw.w[main] + gw.w[alt],
      sp = spot(gw, main).concat(spot(gw, alt));
    n < 0.5
      ? R.push({
          rule: "l2",
          text: `${label}, and yours are faint. Relationships may start later or through introductions; the luck pillars that bring these stars are the usual timing.`,
          why: [{ p: "day", part: "branch" }],
          basis: "standard",
        })
      : gw.w[main] >= 0.5 && gw.w[alt] >= 0.5
        ? R.push({
            rule: "l3",
            text: `${label}. You have both kinds (${godTxt(main)} and ${godTxt(alt)}), which can mean mixed signals about what you want in a partner.`,
            why: sp,
            basis: "standard",
          })
        : R.push({
            rule: "l4",
            text: `${label}. Yours is mainly ${godTxt(gw.w[main] >= gw.w[alt] ? main : alt)}${gw.w[main] >= gw.w[alt] ? ", a steady, committed pattern" : ", a passionate but less settled pattern"}.`,
            why: sp,
            basis: "standard",
          }),
      !male &&
        gw.where.HO.some((x) => x.visible) &&
        gw.w.DO >= 0.5 &&
        R.push({
          rule: "l5",
          text: "Rebel (伤官) sits beside your partner star (正官): you expect a lot and can be critical. Choosing a partner who welcomes honesty helps.",
          why: spot(gw, "HO").concat(spot(gw, "DO")),
          basis: "standard",
        }),
      male &&
        gw.where.RW.some((x) => x.visible) &&
        R.push({
          rule: "l6",
          text: "A visible Rival (劫财) competes with your Wealth star: keep friends and money apart from the relationship.",
          why: spot(gw, "RW"),
          basis: "standard",
        });
    const onDay = natalX.filter((x) => x.part === "branch" && x.between.includes("day"));
    return (
      [!0, !1]
        .map((good) => onDay.filter((x) => (x.tone === "good") === good))
        .filter((l) => l.length)
        .forEach((l) => {
          const good = l[0].tone === "good",
            what = l
              .map(
                (x) =>
                  `${x.name} (${x.zh}) with the ${x.between
                    .filter((p) => p !== "day")
                    .map((p) => PAL[p].name)
                    .join(" and ")} pillar`,
              )
              .join("; ");
          R.push({
            rule: "l7",
            text: `On your spouse palace: ${what}. ${good ? "Together, a strong pull towards partnership and closeness." : "The home and relationship see more change or friction; patience and space help."}`,
            why: l.flatMap((x) => x.between.map((p) => ({ p, part: "branch" }))),
            basis: "standard",
          });
        }),
      R
    );
  }
  const LIFE_THEME = {
      Peer: () => "friends, teamwork and competition; money tends to go out through sharing and spending",
      Output: (f) => `creativity, speaking up and showing your skills${f ? "; also children" : ""}`,
      Wealth: (f) => `money, deals and getting results${f ? "" : "; for a man, also romance"}`,
      Officer: (f) =>
        `career, responsibility and recognition, with more pressure from rules and bosses${f ? "; for a woman, also romance" : ""}`,
      Resource: () => "learning, help from others, documents and property, and rest",
    },
    RATING_TXT = {
      supportive:
        "Overall supportive 顺: it brings elements your chart needs, so effort tends to pay off. A good time to start things and push forward.",
      mixed: "Overall mixed 平: some help, some strain. Results depend more on your choices than on timing.",
      challenging:
        "Overall challenging 逆: it brings more of what your chart already has plenty of, so things take extra effort. Better for steady work, saving and finishing things than for big new risks.",
    },
    ACT = {
      year: [
        "help from family and your wider circle; good for social life and networking",
        "unsettled circumstances, family matters or a change of environment",
      ],
      month: [
        "support at work, such as a new role, helpful colleagues or a boss who backs you",
        "changes at work, a new role, or tension with colleagues or parents",
      ],
      day: [
        "closeness, a new relationship or a deeper commitment",
        "changes or friction at home and in your relationship; a common time to move house",
      ],
      hour: [
        "progress with your own projects, or good news about children",
        "plans and projects need re-working; matters with children need attention",
      ],
    },
    VERB_NOW = {
      clash: "clashes with",
      harm: "quietly rubs against",
      punish: "puts pressure on",
      destroy: "chips away at",
      stemclash: "clashes with",
    };
  function currentPeriod(chart, str, now) {
    const R = [],
      dm = chart.dayMaster,
      female = chart.input.gender === "F",
      dateStr = now.toISOString().slice(0, 10),
      y = now.getFullYear(),
      luck = E.currentLuck(chart, dateStr),
      annual = E.annualPillar(y),
      rate = (p) => {
        const els = [S[p.stem].el, B[p.branch].el],
          u = els.filter((e) => str.usefulEls.has(e)).length,
          b = els.filter((e) => str.unfavEls.has(e)).length;
        return u > b ? "supportive" : b > u ? "challenging" : "mixed";
      },
      zhRate = { supportive: "顺", mixed: "平", challenging: "逆" },
      theme = (g) => LIFE_THEME[GROUP_OF[g]](female),
      describe = (p, label, key) => {
        const sg = E.tenGod(dm, p.stem),
          bg = E.tenGod(dm, B[p.branch].hidden[0]),
          r = rate(p);
        return {
          sg,
          bg,
          text: `${label}: ${S[p.stem].zh}${B[p.branch].zh} ${S[p.stem].py} ${B[p.branch].py}, bringing ${godTxt(sg)} on top and ${godTxt(bg)} below. ${S[p.stem].el === B[p.branch].el ? `Both halves are ${elTxt(S[p.stem].el)}` : `Its elements are ${elTxt(S[p.stem].el)} and ${elTxt(B[p.branch].el)}`}, which makes it ${r} (${zhRate[r]}) for you.`,
          why: [{ p: key, part: "both" }],
          basis: "standard",
          rating: r,
        };
      };
    let luckRating = null;
    if (luck) {
      const d = describe(luck, "Your 10-year luck pillar 大运", "luck");
      luckRating = d.rating;
      const y0 = +luck.from.slice(0, 4),
        a0 = Math.floor(luck.ageFrom),
        mid = y0 + 5,
        same = GROUP_OF[d.sg] === GROUP_OF[d.bg];
      d.plain =
        `Your 10-year luck 大运 runs ${y0}–${y0 + 10} (about ages ${a0}–${a0 + 10}). ` +
        (same
          ? `The whole decade is about ${theme(d.sg)}. `
          : `${y0}–${mid} leans towards ${theme(d.sg)}. From about ${mid} the focus shifts to ${theme(d.bg)}. `) +
        RATING_TXT[d.rating];
      const idx = (chart.luck.pillars || []).findIndex((q) => q.from === luck.from),
        nx = idx >= 0 ? chart.luck.pillars[idx + 1] : null;
      nx &&
        (d.plain += ` Next decade, from ${nx.from.slice(0, 4)} (age ${Math.floor(nx.ageFrom)}): ${nx.zh}, which looks ${rate(nx)}.`),
        R.push(d);
    } else
      R.push({
        text: `Your first 10-year luck pillar starts on ${chart.luck.startDate}; until then the natal chart and yearly pillars set the tone.`,
        plain: `Your 10-year luck pillars have not started yet: the first one begins on ${chart.luck.startDate}. Until then, the birth chart and each year's energy set the tone.`,
        why: [{ p: "month", part: "both" }],
        basis: "standard",
      });
    const ad = describe(annual, `This year ${y} 流年`, "annual"),
      ny = E.annualPillar(y + 1);
    (ad.plain =
      `${y} (${S[annual.stem].zh}${B[annual.branch].zh}) ` +
      (GROUP_OF[ad.sg] === GROUP_OF[ad.bg]
        ? `is about ${theme(ad.sg)}. `
        : `brings ${theme(ad.sg)} on the surface, and ${theme(ad.bg)} underneath. `) +
      RATING_TXT[ad.rating] +
      ` Next year ${y + 1} (${S[ny.stem].zh}${B[ny.branch].zh}) looks ${rate(ny)}.`),
      R.push(ad);
    const positions = chart.pillars.map((p) => p && { p: p.palace, stem: p.stem, branch: p.branch });
    luck && positions.push({ p: "luck", stem: luck.stem, branch: luck.branch }),
      positions.push({ p: "annual", stem: annual.stem, branch: annual.branch }),
      annual.branch === chart.pillars[0].branch &&
        R.push({
          text: "This is your own animal year (本命年): the year's branch repeats your year branch, a year when people traditionally take extra care with big moves.",
          plain: `This is your own animal year 本命年 (${B[annual.branch].animal}). Traditionally it is an unsettled year: people take extra care with big moves, contracts and health, and wear red for luck.`,
          tip: "Prepare big decisions carefully rather than rushing them this year.",
          why: [
            { p: "annual", part: "branch" },
            { p: "year", part: "branch" },
          ],
          basis: "standard",
        });
    const rank = (k) => ((i) => (i < 0 ? 99 : i))(LINK_RANK.indexOf(k)),
      xs0 = findInteractions(positions, ["luck", "annual"]).filter(
        (x) =>
          x.part === "branch" &&
          !(x.between.includes("luck") && x.between.includes("annual") && x.between.length === 2),
      );
    return (
      xs0
        .filter(
          (x) =>
            !(
              x.kind === "arch" &&
              xs0.some(
                (t) =>
                  (t.kind === "triple" || t.kind === "season") &&
                  x.between.every((p) => t.between.includes(p)),
              )
            ),
        )
        .sort((a, b) => rank(a.kind) - rank(b.kind))
        .slice(0, 5)
        .forEach((x) => {
          const d = describeInteraction(x, positions),
            natal = x.between.filter((p) => ACT[p]).sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)),
            good = x.tone === "good",
            src = x.between.includes("annual")
              ? `This year (${B[annual.branch].zh})`
              : `This decade (${B[luck.branch].zh})`;
          let plain;
          x.kind === "selfpunish"
            ? (plain = `${src} repeats a branch from your ${listTxt(natal.map((p) => SHORT[p]))} side of the chart, so old worries there can come back. Be kind to yourself.`)
            : good
              ? (plain = `${src} links up with your ${listTxt(natal.map((p) => SHORT[p]))}: ${natal.map((p) => ACT[p][0]).join("; ")}.`)
              : (plain =
                  `${src} ${VERB_NOW[x.kind] || "presses on"} your ${listTxt(natal.map((p) => SHORT[p]))}` +
                  (x.kind === "clash"
                    ? `: ${natal.map((p) => ACT[p][1]).join("; ")}.`
                    : `. Milder than a clash, so expect small versions of: ${natal.map((p) => ACT[p][1]).join("; ")}.`)),
            natal.length || (plain = d.text),
            x.el !== void 0 &&
              good &&
              (str.usefulEls.has(x.el)
                ? (plain += ` It also builds ${elTxt(x.el)}, which helps you.`)
                : str.unfavEls.has(x.el) &&
                  (plain += ` It builds ${elTxt(x.el)} though, which you have enough of, so take the good with some caution.`)),
            R.push({
              text: `${d.title}. ${d.text}`,
              plain,
              tip: good ? "" : TIP[x.kind] || "",
              why: d.why,
              basis: "standard",
              tone: d.tone,
            });
        }),
      { reasons: R, luck, annual, luckRating, annualRating: ad.rating }
    );
  }
  const BODY = [
      {
        sys: "liver and gallbladder, tendons and eyes",
        emo: "frustration and anger",
        care: "regular movement, stretching and time outdoors",
        lowEmo: "indecision and low drive",
        lowCare: "gentle daily exercise, greenery and setting small goals",
      },
      {
        sys: "heart and small intestine, blood vessels and tongue",
        emo: "restlessness and over-excitement",
        care: "rest, cooling down in the evening and steady sleep",
        lowEmo: "low joy and motivation",
        lowCare: "sunlight, warmth and time with cheerful people",
      },
      {
        sys: "spleen and stomach, muscles and mouth",
        emo: "worry and overthinking",
        care: "regular meals, eating slowly and putting worries on paper",
        lowEmo: "feeling ungrounded or unsettled",
        lowCare: "a steady routine, warm cooked meals and a settled home base",
      },
      {
        sys: "lungs and large intestine, skin and nose",
        emo: "sadness and holding on to the past",
        care: "fresh air, breathing exercises and letting go of old things",
        lowEmo: "difficulty setting boundaries",
        lowCare: "fresh air, deep breathing and clear routines",
      },
      {
        sys: "kidneys and bladder, bones and ears",
        emo: "fear and insecurity",
        care: "enough water, warmth, rest and not over-working",
        lowEmo: "tiredness and running on empty",
        lowCare: "early nights, enough water and real rest days",
      },
    ],
    HL = { high: 0.3, low: 0.07 };
  function elementShares(chart) {
    const w = [0, 0, 0, 0, 0],
      tf = chart.transform || { stem: {}, branch: {} };
    chart.pillars.forEach((p) => {
      p &&
        ((w[tf.stem[p.palace] !== void 0 ? tf.stem[p.palace] : S[p.stem].el] += 1),
        tf.branch[p.palace] !== void 0
          ? (w[tf.branch[p.palace]] += [1, 0.5, 0.3]
              .slice(0, B[p.branch].hidden.length)
              .reduce((a, b) => a + b, 0))
          : B[p.branch].hidden.forEach((h, i) => (w[S[h].el] += [1, 0.5, 0.3][i])));
    });
    const t = w.reduce((a, b) => a + b, 0) || 1;
    return w.map((x) => x / t);
  }
  function whereEl(chart, el) {
    const out = [];
    return (
      chart.pillars.forEach((p) => {
        p &&
          (S[p.stem].el === el && out.push({ p: p.palace, part: "stem" }),
          B[p.branch].hidden.some((h) => S[h].el === el) && out.push({ p: p.palace, part: "branch" }));
      }),
      out
    );
  }
  function health(chart, str, gw, natalX, cur) {
    const R = [],
      dmEl = S[chart.dayMaster].el,
      sh = elementShares(chart),
      systems = sh.map((v, el) => ({
        el,
        share: v,
        status: v >= HL.high ? "strong" : v <= HL.low ? "low" : "balanced",
      })),
      dmWhy = [{ p: "day", part: "stem" }];
    R.push({
      rule: "h1",
      text: `In traditional Chinese thought, your Day Master element, ${elTxt(dmEl)}, is associated with the ${BODY[dmEl].sys}.`,
      why: dmWhy,
      basis: "standard",
    }),
      systems
        .filter((x) => x.status === "strong")
        .forEach((x) =>
          R.push({
            rule: "h2",
            text: `${elTxt(x.el)} has a large share of your chart (about ${Math.round(x.share * 100)}% in the app's own count; an even share is 20%). Traditional reading links too much ${EL[x.el]} with ${BODY[x.el].emo}, and suggests ${BODY[x.el].care}.`,
            why: whereEl(chart, x.el),
            basis: "own",
          }),
        ),
      systems
        .filter((x) => x.status === "low")
        .forEach((x) =>
          R.push({
            rule: "h3",
            text: `${elTxt(x.el)} is ${x.share === 0 ? "missing" : "thin"} in your chart (about ${Math.round(x.share * 100)}% in the app's own count). Traditional reading links too little ${EL[x.el]} with ${BODY[x.el].lowEmo}, and suggests ${BODY[x.el].lowCare}.`,
            why: whereEl(chart, x.el).length ? whereEl(chart, x.el) : dmWhy,
            basis: "own",
          }),
        );
    const ctrl = (dmEl + 3) % 5;
    !str.leanStrong &&
      sh[ctrl] >= 0.25 &&
      R.push({
        rule: "h4",
        text: `The element that controls you (${elTxt(ctrl)}) is heavy on a Day Master that needs support. Traditional reading takes this as pressure that wears on you: build recovery into busy periods.`,
        why: whereEl(chart, ctrl).concat(dmWhy),
        basis: "standard",
        tone: "bad",
      }),
      natalX
        .filter((x) => x.kind === "clash")
        .forEach((x) => {
          const els = [
            ...new Set(x.between.map((p) => B[chart.pillars.find((q) => q && q.palace === p).branch].el)),
          ];
          R.push({
            rule: "h5",
            text: `Clash 冲 between your ${x.between.join(" and ")} branches: traditional reading links clashes with strain on the elements involved (${els.map((e) => EL[e]).join(" and ")}). Treat it as a reminder to pace yourself, not as a health signal.`,
            why: x.between.map((p) => ({ p, part: "branch" })),
            basis: "standard",
            tone: "bad",
          });
        }),
      sh[1] >= 0.28 &&
        sh[4] <= 0.1 &&
        R.push({
          rule: "h6",
          text: "A hot, dry chart (much Fire, little Water). Traditional reading associates this with heat and restlessness, and suggests cooling food, water and calm evenings.",
          why: whereEl(chart, 1),
          basis: "standard",
        }),
      sh[4] >= 0.28 &&
        sh[1] <= 0.1 &&
        R.push({
          rule: "h7",
          text: "A cold, damp chart (much Water, little Fire). Traditional reading associates this with low energy in grey weather, and suggests warmth, sunlight and movement.",
          why: whereEl(chart, 4),
          basis: "standard",
        });
    const vis = (k) => gw.where[k].some((x) => x.visible),
      sp = (k) => gw.where[k].map((x) => ({ p: x.p, part: x.part }));
    if (
      (gw.w.SK + gw.w.DO >= 1.5 &&
        !str.leanStrong &&
        R.push({
          rule: "h8",
          text: "Mind: many pressure stars (官杀) on a Day Master that needs support. You may carry stress quietly and feel responsible for everything. Saying no and asking for help protect your wellbeing.",
          why: sp("SK").concat(sp("DO")),
          basis: "standard",
          tone: "bad",
        }),
      gw.w.IR >= 1 && gw.w.EG >= 0.5
        ? R.push({
            rule: "h9",
            text: 'Mind: Odd Support (偏印) meets Talent (食神), the classic "owl takes the food" pattern (枭神夺食). Traditional reading links it with mood and appetite moving together; routines and enjoyable hobbies keep you steady.',
            why: sp("IR").concat(sp("EG")),
            basis: "standard",
            tone: "bad",
          })
        : gw.w.IR >= 1.5 &&
          R.push({
            rule: "h10",
            text: "Mind: strong Odd Support (偏印). You think deeply and need time alone, but can over-think and withdraw. Quiet time is healthy; isolation is not.",
            why: sp("IR"),
            basis: "standard",
          }),
      vis("HO") &&
        gw.w.HO >= 1 &&
        R.push({
          rule: "h11",
          text: "Mind: a visible Rebel (伤官). A quick, critical mind that rarely switches off. Creative outlets and talking things through release the pressure.",
          why: sp("HO"),
          basis: "standard",
        }),
      gw.w.EG >= 1 &&
        !(gw.w.IR >= 1) &&
        R.push({
          rule: "h12",
          text: "Mind: Talent (食神) is strong. You have a natural way to unwind through food, craft and simple pleasures; protect that time.",
          why: sp("EG"),
          basis: "standard",
          tone: "good",
        }),
      str.leanStrong &&
        (gw.groups.Output || 0) < 0.5 &&
        R.push({
          rule: "h13",
          text: "Mind: plenty of energy with little outlet (no Output stars 食伤). Exercise and a hobby that produces something help you release tension.",
          why: dmWhy,
          basis: "standard",
        }),
      (gw.groups.Resource || 0) >= 1 &&
        !str.leanStrong &&
        R.push({
          rule: "h14",
          text: "Mind: Resource stars (印) are your support. Rest, learning and trusted mentors restore you faster than pushing harder.",
          why: sp("DR").concat(sp("IR")),
          basis: "standard",
          tone: "good",
        }),
      natalX.some((x) => x.kind === "selfpunish"))
    ) {
      const x = natalX.find((q) => q.kind === "selfpunish");
      R.push({
        rule: "h15",
        text: "Mind: a self-punishment (自刑) pair. A tendency to be hard on yourself and replay mistakes; kindness to yourself is part of staying well.",
        why: x.between.map((p) => ({ p, part: "branch" })),
        basis: "standard",
      });
    }
    return (
      cur.annual &&
        findInteractions([
          { p: "day", stem: chart.pillars[2].stem, branch: chart.pillars[2].branch },
          { p: "annual", stem: cur.annual.stem, branch: cur.annual.branch },
        ]).some((x) => x.kind === "clash" && x.part === "branch") &&
        R.push({
          rule: "h16",
          text: "This year's branch clashes your day branch: traditionally a year to pace yourself and keep a steady routine.",
          why: [
            { p: "annual", part: "branch" },
            { p: "day", part: "branch" },
          ],
          basis: "standard",
          tone: "bad",
        }),
      cur.annualRating === "challenging" &&
        cur.luckRating === "challenging" &&
        R.push({
          rule: "h17",
          text: "Both your 10-year luck and this year lean against your helpful elements: keep a steady routine and extra rest this year.",
          why: [
            { p: "luck", part: "both" },
            { p: "annual", part: "both" },
          ],
          basis: "own",
        }),
      R.push({
        rule: "h18",
        text: "These are traditional five-element associations for reflection and self-care, not a medical or mental-health assessment. For any symptom or ongoing low mood, please see a doctor or counsellor.",
        why: [],
        basis: "own",
        caveat: !0,
      }),
      { reasons: R, systems }
    );
  }
  function readChart(chart, now = new Date()) {
    const str = strength(chart),
      gw = godWeights(chart),
      positions = chart.pillars.map((p) => p && { p: p.palace, stem: p.stem, branch: p.branch }),
      natalX = findInteractions(positions),
      interactions = natalX.map((x) => describeInteraction(x, positions, { str, year: now.getFullYear() })),
      cur = currentPeriod(chart, str, now),
      pat = chartPattern(chart),
      cards = [
        { id: "personality", title: "Personality", zh: "性格", reasons: personality(chart, str, gw) },
        { id: "work", title: "Work style", zh: "事业", reasons: workStyle(chart, str, gw) },
        { id: "money", title: "Money style", zh: "财运", reasons: moneyStyle(chart, str, gw) },
        { id: "love", title: "Love style", zh: "感情", reasons: loveStyle(chart, str, gw, natalX) },
        Object.assign(
          { id: "health", title: "Health and wellbeing", zh: "健康与心态" },
          health(chart, str, gw, natalX, cur),
        ),
        { id: "now", title: "Current period", zh: "当前运势", reasons: cur.reasons },
      ];
    chart.pillars[3] ||
      cards.forEach((c) =>
        c.reasons.push({
          text: "Birth time unknown: this card leaves out the hour pillar, so treat it as partial.",
          why: [],
          basis: "own",
          caveat: !0,
        }),
      );
    const pr = {
      text: pat.text,
      why: pat.why,
      basis: "standard",
      tone: pat.fit === "formed" ? "good" : pat.fit === "broken" ? "bad" : void 0,
    };
    return (
      cards[1].reasons.unshift(
        Object.assign({}, pr, { rule: "pat", text: `${pat.text} Suits: ${pat.work}.` }),
      ),
      cards[0].reasons.splice(
        1,
        0,
        Object.assign({}, pr, {
          rule: "pat",
          text: `Chart pattern 格局: ${pat.name} ${pat.zh}. ${pat.about}`,
        }),
      ),
      {
        strength: str,
        gods: gw,
        interactions,
        branches: branchRelations(chart),
        cards,
        current: cur,
        pattern: pat,
        confidence: confidence(chart, str, pat, { estimated: !!chart.input.timeEstimated }),
      }
    );
  }
  const OPTS = { balance: 0.5, punishMode: "pairs", climate: "add" };
  function setOptions(o) {
    o.climate && (OPTS.climate = o.climate === "tiebreak" ? "tiebreak" : "add"),
      Number.isFinite(+o.balance) && (OPTS.balance = Math.min(0.6, Math.max(0.4, +o.balance))),
      o.punishMode && (OPTS.punishMode = o.punishMode === "full" ? "full" : "pairs");
  }
  const STAGES = [
      ["Birth", "长生"],
      ["Bath", "沐浴"],
      ["Coming of age", "冠带"],
      ["Taking office", "临官"],
      ["Peak", "帝旺"],
      ["Decline", "衰"],
      ["Sickness", "病"],
      ["Death", "死"],
      ["Storage", "墓"],
      ["Ending", "绝"],
      ["Conception", "胎"],
      ["Nurture", "养"],
    ],
    STAGE_START = [11, 6, 2, 9, 2, 9, 5, 0, 8, 3],
    STAGE_NOTE = [
      "new growth and promise",
      "exposure, change and some instability",
      "gaining confidence and form",
      "capable and established",
      "at full strength",
      "past the peak, steady but slowing",
      "low energy, needs care",
      "quiet and inactive",
      "stored away; reserves and hidden assets",
      "cut off; a reset",
      "a new beginning forming",
      "being looked after and building up",
    ];
  function lifeStage(stem, branch) {
    const yang = S[stem].yang,
      start = STAGE_START[stem],
      k = yang ? (((branch - start) % 12) + 12) % 12 : (((start - branch) % 12) + 12) % 12;
    return {
      index: k,
      name: STAGES[k][0],
      zh: STAGES[k][1],
      note: STAGE_NOTE[k],
      strong: [0, 2, 3, 4].includes(k),
      weak: [6, 7, 9].includes(k),
    };
  }
  const DECADE_GOD = {
      F: "more people like you around: friends, peers and partners. You feel independent and sure of yourself, but money and credit tend to be shared",
      RW: "competition and bold moves. You push harder and take more risks; rivals and shared money are the weak spot",
      EG: "an easier, creative stretch. Skills, hobbies and enjoyment grow, and life feels less forced",
      HO: "breaking out of old moulds. You speak up, change direction and show your talent; friction with bosses and rules is likely",
      IW: "openings and fast money: deals, side income, travel and new contacts. Money comes in quickly and goes out just as quickly",
      DW: "steady earning and building up assets. Patient work turns into savings and solid results",
      SK: "high pressure and high stakes: tough bosses, rivals or a crisis to handle. You can rise fast if you can carry the load",
      DO: "structure, position and reputation: promotions, titles and official matters. Doing things properly pays off",
      IR: "specialist, inward years: unusual skills, research and deeper interests. It can feel lonely or misunderstood at times",
      DR: "support, learning and security: qualifications, mentors, property and documents. A protected stretch",
    },
    DECADE_SEX = {
      M: {
        DW: "For a man, a common decade for a steady partner or marriage.",
        IW: "For a man, romance tends to come easily.",
      },
      F: {
        DO: "For a woman, a common decade for a steady partner or marriage.",
        SK: "For a woman, romance can be intense or complicated.",
        EG: "For a woman, children often come into focus.",
        HO: "For a woman, children often come into focus.",
      },
    },
    DECADE_DO = {
      F: "Build partnerships and a strong circle",
      RW: "Compete for big goals and back yourself",
      EG: "Turn a skill or hobby into something lasting",
      HO: "Change what is not working and show your talent",
      IW: "Take good openings, network and try side income",
      DW: "Save, invest steadily and build assets",
      SK: "Take on hard challenges and leadership",
      DO: "Go for promotion, titles and qualifications",
      IR: "Specialise and go deep in one field",
      DR: "Study, get qualified, and lean on mentors",
    },
    DECADE_DONT = {
      F: "Don't share money or sign joint loans lightly",
      RW: "Don't gamble, lend big sums or start fights over money",
      EG: "Don't drift or get too comfortable",
      HO: "Don't burn bridges with bosses or break rules",
      IW: "Don't over-borrow or spread yourself too thin",
      DW: "Don't be so careful you miss your chances",
      SK: "Don't take reckless risks or fight every battle",
      DO: "Don't cut corners with rules, tax or contracts",
      IR: "Don't cut yourself off from people",
      DR: "Don't wait for others to decide for you",
    },
    RATE_PLAN = {
      supportive: ["Start the big things: launches, moves and long-term commitments get a tailwind", ""],
      mixed: ["Pick your moves carefully: time big steps for supportive years inside this decade", ""],
      challenging: [
        "Build slowly: save, upskill and keep fixed costs low",
        "Don't stake everything on one big gamble in this decade",
      ],
    },
    LINK_RANK = [
      "clash",
      "stemclash",
      "triple",
      "season",
      "combo",
      "half",
      "stemcombo",
      "punish",
      "selfpunish",
      "harm",
      "destroy",
    ];
  function luckStory(chart, str, i) {
    const L = chart.luck.pillars,
      p = L[i],
      dm = chart.dayMaster,
      sex = chart.input.gender === "F" ? "F" : "M",
      rate = (q) => {
        const els = [S[q.stem].el, B[q.branch].el],
          u = els.filter((e) => str.usefulEls.has(e)).length,
          b = els.filter((e) => str.unfavEls.has(e)).length;
        return u > b ? "supportive" : b > u ? "challenging" : "mixed";
      },
      y0 = +p.from.slice(0, 4),
      a0 = Math.floor(p.ageFrom),
      rating = rate(p),
      sg = E.tenGod(dm, p.stem),
      bg = E.tenGod(dm, B[p.branch].hidden[0]),
      fit = (el) =>
        str.usefulEls.has(el)
          ? `${elTxt(el)} is one of your helpful elements, so this part works in your favour.`
          : str.unfavEls.has(el)
            ? `${elTxt(el)} is something you already have plenty of, so this part takes more effort.`
            : `${elTxt(el)} is neutral for you.`,
      half = (g, el, from, to) => ({
        years: `${from}–${to}`,
        ages: `${a0 + from - y0}–${a0 + to - y0}`,
        god: godTxt(g),
        text: `${DECADE_GOD[g].charAt(0).toUpperCase() + DECADE_GOD[g].slice(1)}.${DECADE_SEX[sex][g] ? " " + DECADE_SEX[sex][g] : ""}`,
        fit: fit(el),
        tone: str.usefulEls.has(el) ? "good" : str.unfavEls.has(el) ? "bad" : "",
      }),
      halves = [half(sg, S[p.stem].el, y0, y0 + 5), half(bg, B[p.branch].el, y0 + 5, y0 + 10)],
      stg = lifeStage(dm, p.branch),
      stage =
        `${stg.name} ${stg.zh}: ${stg.note}. ` +
        (stg.strong
          ? "Your own energy runs high, so you can take on more."
          : stg.weak
            ? "Your own energy runs low, so pace yourself and protect your health."
            : "Your own energy is moderate."),
      pos = chart.pillars
        .filter(Boolean)
        .map((x) => ({ p: x.palace, stem: x.stem, branch: x.branch }))
        .concat([{ p: "luck", stem: p.stem, branch: p.branch }]),
      links = findInteractions(pos, ["luck"])
        .filter((x) => x.kind !== "arch")
        .map((x) => {
          const natal = x.between.filter((q) => ACT[q]).sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)),
            good = x.tone === "good",
            where = listTxt(natal.map((q) => SHORT[q]));
          if (!natal.length) return null;
          let plain,
            tag = "";
          if (
            (x.kind === "selfpunish"
              ? (plain = `This decade repeats a branch from your ${where} side, so old worries there can come back.`)
              : good
                ? (plain = `It links up with your ${where}: ${natal.map((q) => ACT[q][0]).join("; ")}.`)
                : (plain =
                    `It ${VERB_NOW[x.kind] || "presses on"} your ${where}` +
                    (x.kind === "clash" || x.kind === "stemclash"
                      ? `: ${natal.map((q) => ACT[q][1]).join("; ")}.`
                      : `. Milder than a clash, so expect small versions of: ${natal.map((q) => ACT[q][1]).join("; ")}.`)),
            x.kind === "clash" || x.kind === "stemclash")
          ) {
            const q = pos.find((z) => z.p === natal[0]),
              el = x.part === "stem" ? S[q.stem].el : B[q.branch].el;
            str.unfavEls.has(el)
              ? ((tag = "welcome"),
                (plain += ` It shakes loose ${elTxt(el)}, which works against you, so the change tends to be for the better.`))
              : str.usefulEls.has(el) &&
                ((tag = "costly"),
                (plain += ` It shakes loose ${elTxt(el)}, one of your helpful elements, so guard what you have built.`));
          }
          return (
            x.el !== void 0 &&
              good &&
              (str.usefulEls.has(x.el)
                ? (plain += ` It also builds ${elTxt(x.el)}, which helps you.`)
                : str.unfavEls.has(x.el) &&
                  (plain += ` It builds ${elTxt(x.el)} though, which you have enough of.`)),
            {
              title: `${x.name} ${x.zh}`,
              plain,
              tone: x.tone,
              tag,
              between: x.between,
              part: x.part,
              kind: x.kind,
            }
          );
        })
        .filter(Boolean)
        .sort((a, b) => LINK_RANK.indexOf(a.kind) - LINK_RANK.indexOf(b.kind))
        .slice(0, 4),
      dos = [DECADE_DO[sg], DECADE_DO[bg], RATE_PLAN[rating][0]].filter((v, k, a) => v && a.indexOf(v) === k),
      donts = [DECADE_DONT[sg], DECADE_DONT[bg], RATE_PLAN[rating][1]].filter(
        (v, k, a) => v && a.indexOf(v) === k,
      ),
      nx = L[i + 1],
      pv = L[i - 1],
      turn = pv
        ? `The switch into this decade around ${y0} often brings a clear change of direction${rate(pv) !== rating ? `, here from ${rate(pv)} to ${rating}` : ""}.`
        : "";
    return {
      y0,
      a0,
      rating,
      sg,
      bg,
      halves,
      stage,
      links,
      dos,
      donts,
      turn,
      next: nx
        ? { zh: nx.zh, from: nx.from.slice(0, 4), age: Math.floor(nx.ageFrom), rating: rate(nx) }
        : null,
    };
  }
  return {
    USE,
    topGods,
    godRank,
    chartPattern,
    confidence,
    readChart,
    findInteractions,
    luckStory,
    RATING_TXT,
    strength,
    godWeights,
    elementShares,
    BODY,
    GOD_ZH,
    GOD_TRAIT,
    GROUP_OF,
    GROUP_ZH,
    KIND,
    EL_ZH,
    PAL,
    setOptions,
    lifeStage,
    STAGES,
  };
});
