import { getStore } from "@netlify/blobs";
import { createHash } from "node:crypto";

export default async (req) => {
  if (req.method !== "POST") return new Response("method", { status: 405 });
  let b;
  try { b = await req.json(); } catch { return new Response("bad", { status: 400 }); }
  const ep = b && b.sub && b.sub.endpoint;
  if (typeof ep !== "string" || !ep.startsWith("https://")) return new Response("bad", { status: 400 });
  const id = createHash("sha256").update(ep).digest("hex");
  const store = getStore("subs");
  if (b.remove) { await store.delete(id); return Response.json({ ok: true }); }
  if (!Array.isArray(b.days) || b.days.length !== 5 || !Array.isArray(b.p) || b.p.length !== 7) {
    return new Response("bad", { status: 400 });
  }
  let old = null;
  try { old = await store.get(id, { type: "json" }); } catch {}
  await store.setJSON(id, {
    sub: b.sub,
    tz: String(b.tz || "Asia/Riyadh").slice(0, 60),
    days: b.days.map((x) => (x ? 1 : 0)),
    p: b.p.map((p) => [String(p[0]).slice(0, 5), p[1] ? 1 : 0, Array.isArray(p[2]) ? p[2].map((x) => (x ? 1 : 0)) : [1, 1, 1, 1, 1]]),
    tasks: Array.isArray(b.tasks) ? b.tasks.slice(0, 20).map((t) => ({ text: String(t.text || "").slice(0, 120), at: Number(t.at) || 0 })) : [],
    hd: { am: String((b.hd && b.hd.am) || "06:45").slice(0, 5), amOn: b.hd && b.hd.amOn ? 1 : 0, endOn: b.hd && b.hd.endOn ? 1 : 0 },
    dur: Number(b.dur) === 35 ? 35 : 45,
    sent: (old && old.sent) || {},
    at: Date.now(),
  });
  return Response.json({ ok: true });
};
