# Cross-check app pillars against sxtwl (pip install sxtwl). Run: node src/test/sxtwl-dump.js | python3 src/test/check-sxtwl.py
import json, sys, sxtwl
G = "甲乙丙丁戊己庚辛壬癸"; Z = "子丑寅卯辰巳午未申酉戌亥"
gz = lambda g: G[g.tg] + Z[g.dz]
cs = json.load(sys.stdin); bad = []
for c in cs:
    day = sxtwl.fromSolar(c['y'], c['m'], c['d'])
    ym = day
    if day.hasJieQi():  # term falls this day: before its minute, year and month are still the previous day's
        t = sxtwl.JD2DD(day.getJieQiJD())
        if c['h'] * 60 + c['mi'] < t.h * 60 + t.m + t.s / 60: ym = day.before(1)
    dd = day.after(1) if c['h'] == 23 else day  # 23:00 starts the next day (early-Zi rule)
    hr = day.getHourGZ(c['h'])
    p = ' '.join([gz(ym.getYearGZ(False)), gz(ym.getMonthGZ()), gz(dd.getDayGZ()), gz(hr)])
    if p != c['p']: bad.append((c, p))
print(f"{len(cs)} charts vs sxtwl: {len(bad)} differ")
for b in bad[:10]: print(b)
sys.exit(1 if bad else 0)
