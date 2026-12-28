# How the readings are made, and how far to trust them

Every reading in the app comes from a fixed rule in `src/js/`. No reading is written by AI at view time. This file lists the rules, says where each one comes from, and says what has been checked.

Each rule is marked as one of two kinds:

- **Standard**: a method or association taught in the classical texts (for example 子平真诠, 滴天髓, 渊海子平, 三命通会, 穷通宝鉴) and in most modern courses. The wording in the app is our own.
- **Own**: the app's own weighting or summary. These are labelled in the app as "the app's own count" or similar. Treat them as a rough guide.

## 1. The chart itself: checked

| What | How it was checked | Result |
|------|--------------------|--------|
| Four pillars | `src/test/test-calendar.js`: 3,000 random births against lunar-javascript and tyme4ts | 0 differences |
| Four pillars | `src/test/check-sxtwl.py`: 4,786 random births against sxtwl, a separate library by another author, to the minute | 0 differences |
| Month change at the solar term | 560 births two minutes either side of a term | all correct |
| Hidden stems and ten gods | against lunar-javascript on every test chart | all correct |
| Luck pillar start age and direction | against tyme4ts, to the minute | all correct |
| Stars, Life Palace, Conception Palace, Gua, directions, 12 stages, 2026 month start days | against one real Joey Yap 2026 chart sheet (kept private) | all match |
| Malaysian clock changes (UTC+7:30 before 1982) | edge-case tests | correct |

The chart calculation can be trusted. If a reading is wrong, the cause is in the interpretation, not the calendar.

Run the checks:

```
npm test
node src/test/sxtwl-dump.js | python3 src/test/check-sxtwl.py
```

## 2. Strength and helpful elements: standard method, one school choice

The app weighs season (得令), roots (得地) and visible support (得势), with the month branch counted most. This is the standard 子平 approach.

Schools differ on one point: whether the month is weighed by the hidden stem in command (人元司令) or by fixed weights. The app uses 人元司令 by default. On about 2% of charts the two methods give a different answer. The app then says so in a "School check" line and lowers the reliability score. Those charts are the ones most worth checking against real life.

Special charts (follow 从格, dominant 专旺) use the standard tests. Climate (调候, from 穷通宝鉴) breaks ties only.

## 3. Profile readings: standard associations, own wording

| Card | Rules | Basis |
|------|-------|-------|
| Personality | p1 Day Master image; p2 strong or weak temperament; pat chart pattern 格局 | standard |
| Personality | p3 strongest ten god | own ranking (month branch counted double) |
| Work | w1 month stem, w2 month branch, w3 strength, w4 伤官见官, w5 杀印相生, w9 官杀混杂 and its combinations, w10 官印相生 | standard |
| Work | w6 heavy pressure on a weak Day Master, w7 strong Output, w8 strong Resource | own summary of standard ideas |
| Money | m2 faint Wealth, m3 身旺能任财, m4 财多身弱, m5, m6 正财 vs 偏财, m7, m8 食伤生财, m9 比劫夺财 | standard |
| Money | m1 Wealth share, m10 Wealth hidden in branches | own |
| Love | l1 spouse palace, l2 to l6 partner stars, l7 clashes on the spouse palace | standard |
| Health | h1 organ links, h4 to h16 | standard five-element associations; not medical advice |
| Health | h2, h3 element shares; h17 luck and year both unhelpful; h18 disclaimer | own |
| Interactions | combinations, clashes, harms, punishments, destructions; 合化 only when the element is rooted or in season | standard |

Nothing here was found to contradict the classical texts. The "own" rules stay, because each is labelled in the app.

## 4. Year and month predictions: standard signals, own weights

This is the part to be most careful with.

**Year and decade rating.** Each element of the pillar's stem and branch main qi counts +1 if helpful and −1 if unhelpful. The result is "supportive", "mixed" or "challenging". This is the standard way of judging luck by the helpful element (用神). It is simple: it does not yet weigh the luck branch more than the stem, which some schools do.

**Life-area signals** (`yearExpectations` in `src/js/timing.js`). Each area adds points from signals like these:

| Area | Main signals (all standard) |
|------|-----------------------------|
| Career | year clashes or combines the month pillar; 天克地冲 on the month pillar; Officer star on the year stem; Sky Horse with a clash; 岁运并临 |
| Money | year clashes or combines the pillar that holds Wealth; Wealth star on the year; Rival star on the year |
| Love | year clashes or combines the spouse palace; Peach Blossom; partner star; 伏吟; combination with the Day Master |
| Move | Sky Horse; clash on the day or year branch; clash with the luck pillar |
| Study | Resource star on the year; Academic star |
| Health | clash or harm on the day branch; own animal year 本命年; unhelpful elements |
| Family | clash or harm on the year branch; own animal year |

The signals are standard. **The points are the app's own**: strong 3, medium 1.5, weak 0.75. "Likely" needs at least 3 points and one strong signal. "Possible" needs 1.5 points.

A clash is read as welcome when it hits an unhelpful element, and as a loss when it hits a helpful one. This follows the standard rule that clashing away an unhelpful element is good.

Over 10,000 random person-years, each area is "likely" in 0–17% of years. So "likely" is a real flag, not something that shows every year.

## 5. How to find out if it works for your circle

The only real test is past years of people you know. The app already has the tools:

1. Open a person who is 30 or older and whose life you know well.
2. Go to the year planner and step back through past years.
3. For each year, tick what actually happened (job change, move, new relationship, and so on).
4. Do this for 5 to 10 people and about 10 years each.
5. Open the Today screen and look at "How well the readings fit". It shows, per area, how often "likely" years had the event, compared with how often the event happens in any year.

If "likely" years have the event clearly more often than the base rate, that area works. If not, treat that area as noise. From 8 ticked years, the app also reweights each signal that has come up at least 3 times, to match your results.

## 6. Changes from this audit

- The source is now readable in `src/`, with a build script and tests.
- Pillars are cross-checked against a third independent calendar library.
- A dead CSS class in the interactions list was removed.
- The person page now puts the prediction sections first: Ten-year luck, Year planner, Partner and children timing, Month by month, Good days and How well the readings fit, right after Day Master. They open by default. Personal directions moved to the end.
- English: headings like "Mind · …" and "Season · …" keep their separator dot.
- Chinese: the nayin and Fetal origin lines no longer repeat the same characters.
