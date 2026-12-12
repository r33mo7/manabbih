import { getStore } from "@netlify/blobs";
import { setup } from "../lib/vapid.mjs";
import { due } from "../lib/logic.mjs";

const PLATFORM = "https://sites.moe.gov.sa/Sharqia/services/service-23/";

// تعمل كل دقيقة وترسل إشعارات الحصص المستحقة
export default async () => {
  const keys = await getStore("config").get("vapid", { type: "json" });
  if (!keys) return;
  const webpush = setup(keys);
  const store = getStore("subs");
  const { blobs } = await store.list();
  const now = Date.now();
  await Promise.all(blobs.map(async ({ key }) => {
    let rec;
    try { rec = await store.get(key, { type: "json" }); } catch { return; }
    if (!rec || !rec.sub) return;
    const before = JSON.stringify([rec.sent, rec.tasks]);
    const items = due(rec, now);
    for (const it of items) {
      try {
        await webpush.sendNotification(
          rec.sub,
          JSON.stringify({ title: "منبّه المعلمة", body: it.body, url: PLATFORM }),
          { TTL: 300, urgency: "high" }
        );
      } catch (e) {
        if (e && (e.statusCode === 404 || e.statusCode === 410)) { await store.delete(key); return; }
      }
    }
    if (JSON.stringify([rec.sent, rec.tasks]) !== before) await store.setJSON(key, rec);
  }));
};

export const config = { schedule: "* * * * *" };
