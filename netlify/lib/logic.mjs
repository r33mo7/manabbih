const WD = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
const AR = ["الأولى", "الثانية", "الثالثة", "الرابعة", "الخامسة", "السادسة", "السابعة"];

export function localParts(ts, tz) {
  const f = new Intl.DateTimeFormat("en-GB", {
    timeZone: tz, weekday: "short", year: "numeric", month: "2-digit",
    day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  });
  const o = {};
  for (const x of f.formatToParts(new Date(ts))) o[x.type] = x.value;
  return { wd: WD[o.weekday], date: `${o.year}-${o.month}-${o.day}`, min: +o.hour * 60 + +o.minute };
}

// يعيد قائمة الإشعارات المستحقة الآن، ويحدّث rec.sent و rec.tasks
export function due(rec, now) {
  let L;
  try { L = localParts(now, rec.tz); } catch { rec.tz = "Asia/Riyadh"; L = localParts(now, rec.tz); }
  const out = [];
  rec.sent = rec.sent || {};
  for (const k of Object.keys(rec.sent)) if (!k.startsWith(L.date)) delete rec.sent[k];

  if (L.wd <= 4 && Array.isArray(rec.days) && rec.days[L.wd] && Array.isArray(rec.p)) {
    rec.p.forEach((p, i) => {
      if (!p || !p[1] || !(p[2] && p[2][L.wd])) return;
      const [h, m] = String(p[0]).split(":").map(Number);
      if (Number.isNaN(h) || Number.isNaN(m)) return;
      const d = L.min - (h * 60 + m);
      const key = `${L.date}-${i}`;
      if (d >= 0 && d <= 2 && !rec.sent[key]) {
        rec.sent[key] = 1;
        out.push({ body: "حان وقت تحضير الطالبات للحصة " + AR[i] });
      }
    });
  }
  if (L.wd <= 4 && Array.isArray(rec.days) && rec.days[L.wd] && rec.hd) {
    const HD = "تذكير حضوري: ادخلي على تطبيق «حضوري» وتأكدي من لوحة الأداء.";
    if (rec.hd.amOn) {
      const [h, m] = String(rec.hd.am || "06:45").split(":").map(Number);
      const d = L.min - (h * 60 + m);
      const key = `${L.date}-am`;
      if (!Number.isNaN(d) && d >= 0 && d <= 2 && !rec.sent[key]) { rec.sent[key] = 1; out.push({ body: HD }); }
    }
    if (rec.hd.endOn && Array.isArray(rec.p)) {
      let last = null;
      rec.p.forEach((p) => {
        if (p && p[1] && p[2] && p[2][L.wd]) {
          const [h, m] = String(p[0]).split(":").map(Number);
          const e = h * 60 + m + (rec.dur || 45);
          if (!Number.isNaN(e) && (last === null || e > last)) last = e;
        }
      });
      const key = `${L.date}-end`;
      if (last !== null) {
        const d = L.min - last;
        if (d >= 0 && d <= 2 && !rec.sent[key]) { rec.sent[key] = 1; out.push({ body: HD }); }
      }
    }
  }
  const keep = [];
  for (const t of rec.tasks || []) {
    if (now >= t.at) {
      if (now - t.at <= 10 * 60000) out.push({ body: "تذكير: " + String(t.text || "مهمة").slice(0, 120) });
    } else keep.push(t);
  }
  rec.tasks = keep;
  return out;
}
