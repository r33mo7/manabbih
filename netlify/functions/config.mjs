import { getStore } from "@netlify/blobs";
import { generate } from "../lib/vapid.mjs";

// يعيد المفتاح العام، وينشئ مفاتيح الخادم تلقائياً في أول استخدام
export default async () => {
  const store = getStore("config");
  let keys = await store.get("vapid", { type: "json" });
  if (!keys) {
    keys = generate();
    await store.setJSON("vapid", keys);
  }
  return Response.json({ publicKey: keys.publicKey });
};
